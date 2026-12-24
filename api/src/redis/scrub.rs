//! One-off cleanup of the IP address, user agent and location that older
//! versions stored with each comment. Safe to run on every start. Remove this
//! module, its Lua script and its route once production has reported `clean`.

use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

use anyhow::{bail, Context};
use axum::{routing::get, Json, Router};
use serde_json::{json, Value};

const SCRIPT: &str = include_str!("scrub_feedback.lua");
const ATTEMPTS: u32 = 5;
const RETRY_DELAY: Duration = Duration::from_secs(30);

static CLEAN: AtomicBool = AtomicBool::new(false);

/// Runs in the background, so a slow Redis never delays the API.
pub fn spawn(client: redis::Client) {
    tokio::spawn(async move {
        for attempt in 1..=ATTEMPTS {
            match scrub(&client).await {
                Ok((comments, cleaned)) => {
                    CLEAN.store(true, Ordering::Relaxed);
                    tracing::info!("Feedback scrub done: {cleaned} of {comments} comments cleaned");
                    return;
                }
                Err(error) => {
                    tracing::error!("Feedback scrub attempt {attempt} failed: {error:#}");
                    tokio::time::sleep(RETRY_DELAY).await;
                }
            }
        }
    });
}

/// Says only whether the cleanup finished, never what it found.
pub fn routes<S: Clone + Send + Sync + 'static>() -> Router<S> {
    Router::new().route("/feedback/scrub", get(status))
}

async fn status() -> Json<Value> {
    Json(json!({ "clean": CLEAN.load(Ordering::Relaxed) }))
}

async fn scrub(client: &redis::Client) -> anyhow::Result<(u64, u64)> {
    let mut connection = client.get_multiplexed_async_connection().await?;

    let mut eval = redis::cmd("EVAL");
    eval.arg(SCRIPT).arg(0);
    let (comments, cleaned): (u64, u64) = eval.query_async(&mut connection).await?;
    let (_, left): (u64, u64) = eval.query_async(&mut connection).await?;
    if left != 0 {
        bail!("{left} comments still held visitor data");
    }

    // The append-only file and the snapshot keep the old values until they are
    // written again.
    let _: String = redis::cmd("BGREWRITEAOF")
        .query_async(&mut connection)
        .await
        .context("rewriting the append-only file")?;
    let _: String = redis::cmd("BGSAVE")
        .arg("SCHEDULE")
        .query_async(&mut connection)
        .await
        .context("saving the snapshot")?;

    for _ in 0..60 {
        tokio::time::sleep(Duration::from_secs(1)).await;
        let info: String = redis::cmd("INFO")
            .arg("persistence")
            .query_async(&mut connection)
            .await?;
        if let Some(ok) = persistence_result(&info) {
            if !ok {
                bail!("Redis could not write its files again");
            }
            return Ok((comments, cleaned));
        }
    }
    bail!("Redis did not finish writing its files in time")
}

/// `None` while a rewrite or a snapshot is running or waiting to run.
fn persistence_result(info: &str) -> Option<bool> {
    let is = |line: &str| info.lines().any(|current| current.trim() == line);
    let idle = is("rdb_bgsave_in_progress:0")
        && is("aof_rewrite_in_progress:0")
        && is("aof_rewrite_scheduled:0");
    idle.then(|| is("rdb_last_bgsave_status:ok") && is("aof_last_bgrewrite_status:ok"))
}

#[cfg(test)]
mod tests {
    use super::*;

    const DONE: &str = "rdb_bgsave_in_progress:0\r\nrdb_last_bgsave_status:ok\r\naof_rewrite_in_progress:0\r\naof_rewrite_scheduled:0\r\naof_last_bgrewrite_status:ok\r\n";

    #[test]
    fn waits_for_redis_to_finish_writing() {
        assert_eq!(persistence_result(DONE), Some(true));
        assert_eq!(
            persistence_result(&DONE.replace("scheduled:0", "scheduled:1")),
            None
        );
        assert_eq!(
            persistence_result(&DONE.replace("bgrewrite_status:ok", "bgrewrite_status:err")),
            Some(false)
        );
    }

    /// Needs an empty Redis: `TEST_REDIS_URL=redis://… cargo test -- --ignored`.
    #[tokio::test]
    #[ignore = "needs Redis"]
    async fn removes_visitor_data_and_keeps_the_comment() {
        let client = redis::Client::open(std::env::var("TEST_REDIS_URL").unwrap()).unwrap();
        let mut connection = client.get_multiplexed_async_connection().await.unwrap();
        let old = json!({
            "id": "a", "title": "Título \"x\" / 中文", "message": "Hola\nñandú 🐱",
            "extra_data": { "ip": "203.0.113.7", "user_agent": "UA", "location": "Rome", "os": "Linux" },
        });
        let new = json!({ "id": "b", "message": "ok", "extra_data": { "os": "Linux" } });
        let _: () = redis::pipe()
            .cmd("FLUSHDB")
            .hset("feedback:1", "a", old.to_string())
            .hset("feedback:1", "b", new.to_string())
            .rpush("feedback:1:ids", "a")
            .expire("feedback:1", 5000)
            .query_async(&mut connection)
            .await
            .unwrap();

        assert_eq!(scrub(&client).await.unwrap(), (2, 1));
        assert_eq!(scrub(&client).await.unwrap(), (2, 0));

        let (stored, untouched, ttl, ids): (String, String, i64, Vec<String>) = redis::pipe()
            .hget("feedback:1", "a")
            .hget("feedback:1", "b")
            .ttl("feedback:1")
            .lrange("feedback:1:ids", 0, -1)
            .query_async(&mut connection)
            .await
            .unwrap();
        let mut expected = old;
        expected["extra_data"] = json!({ "os": "Linux" });
        assert_eq!(serde_json::from_str::<Value>(&stored).unwrap(), expected);
        assert_eq!(untouched, new.to_string());
        assert!(ttl > 4900);
        assert_eq!(ids, ["a"]);
    }
}
