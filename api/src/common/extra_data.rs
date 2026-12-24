use crate::common::user_agent::get_user_agent_info;
use crate::redis::models::ExtraData;
use crate::security::error::Error;

/// Keeps the coarse client details that help reproduce a problem. The address
/// and the raw user agent are deliberately never stored.
pub fn get_extra_data(user_agent: &str) -> Result<ExtraData, Error> {
    let info = get_user_agent_info(user_agent)?;

    Ok(ExtraData {
        os: info.os,
        device: info.device,
        browser: info.browser,
    })
}

#[cfg(test)]
mod tests {
    use super::get_extra_data;

    #[test]
    fn stores_no_address_or_raw_user_agent() {
        let raw = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 \
                   (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
        let stored = serde_json::to_value(get_extra_data(raw).unwrap()).unwrap();
        let mut keys: Vec<_> = stored.as_object().unwrap().keys().cloned().collect();
        keys.sort();

        assert_eq!(keys, ["browser", "device", "os"]);
        assert!(!stored.to_string().contains(raw));
    }
}
