import redis from "../config/redisClient";

const atomicRefreshTokenJtiRotation = async (
  sessionKey: string,
  oldJti: string,
  newJti: string,
): Promise<number> => {
  const luaScript: string = `
    local redisSession = redis.call('GET', KEYS[1])
     if redisSession == false then return 0 end 
     local ok, sessionObject = pcall(function()
        return cjson.decode(redisSession) end
     )
    if not ok then return -2 end
     local sessionRemainingTime = redis.call('PTTL', KEYS[1])
    if type(sessionObject) ~= "table" or type(sessionObject.currentRefreshTokenJti) ~= "string" then return -1 end
     if sessionObject.currentRefreshTokenJti ~= ARGV[1] then return 0 end
     sessionObject.currentRefreshTokenJti = ARGV[2]
     local ok, newRedisSession = pcall(function()
        return cjson.encode(sessionObject)end
     )
    if not ok then return -2 end
     if sessionRemainingTime <= 0 then return 0 end
    local ok, updatedSession = pcall(function()
      return redis.call('SET', KEYS[1], newRedisSession, 'PX', sessionRemainingTime)
    )
    if not ok then return -3 end
    if updatedSession ~= "OK" then return -3 end
    return sessionRemainingTime
     `;

  const result: unknown = await redis.eval(luaScript, 1, sessionKey, oldJti, newJti);

  if (typeof result === "number") {
    if (result >= 0) return result;
  }

  throw new Error("Unexpected error happened during token rotation");
};

export default atomicRefreshTokenJtiRotation;
