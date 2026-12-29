import redis from "../config/redisClient.js";
import AppError from "./appError.js";

const TOKEN_TTL = 7 * 24 * 60 * 60; // 7 days

const revokeRefreshToken = async (jti: string): Promise<string> => {
  try {
    
    const key = `bl:${jti}`; 

    return await redis.set(key, "1", "EX", TOKEN_TTL);
  } catch (error) {
    throw error instanceof AppError
      ? error
      : new AppError("Internal Server Error", 500);
  }
};

export default revokeRefreshToken;