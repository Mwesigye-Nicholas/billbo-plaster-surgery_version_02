import redis from "../config/redisClient";
import AppError from "./appError";

const isRefreshTokenBlacklisted = async (jti: string) => {
  try {
    const key = `bl:${jti}`;
    const isTokenBlacklisted = await redis.exists(key);

     return isTokenBlacklisted === 1;

  } catch (error: unknown) {
    throw error instanceof AppError ? error : new AppError("Internal Server Error", 500);
  }
};

export default isRefreshTokenBlacklisted;
