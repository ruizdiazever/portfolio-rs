-- Removes the visitor fields that older versions stored with each comment.
-- Returns {comments, cleaned}. HSET keeps the expiry of the key.
local comments, cleaned = 0, 0
for _, key in ipairs(redis.call("KEYS", "feedback:*")) do
  if redis.call("TYPE", key).ok == "hash" then
    local rows = redis.call("HGETALL", key)
    for i = 1, #rows, 2 do
      comments = comments + 1
      local ok, entry = pcall(cjson.decode, rows[i + 1])
      local extra = ok and type(entry) == "table" and entry.extra_data
      if type(extra) == "table" and (extra.ip or extra.user_agent or extra.location) then
        extra.ip, extra.user_agent, extra.location = nil, nil, nil
        redis.call("HSET", key, rows[i], cjson.encode(entry))
        cleaned = cleaned + 1
      end
    end
  end
end
return { comments, cleaned }
