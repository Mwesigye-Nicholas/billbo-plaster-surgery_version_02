import type { SessionInput } from "../types/express/sessionInput.types.js";
import redis from "../config/redisClient.js";
import AppError from "./appError.js";

const userSession = async (sessionDetails: SessionInput): Promise<void> => {
  try {
    const SESSION_TTL = 7 * 24 * 60 * 60;

    const sessionKey = `session:${sessionDetails.sid}`;
    const now = Date.now();

    const sessionData = {
      userId: sessionDetails.userId,
      sid: sessionDetails.sid,
      currentRefreshTokenJti: sessionDetails.jti,
      createdAt: now,
      expiresAt: now + SESSION_TTL * 1000,
    };

    const sessionObject = JSON.stringify(sessionData);
    await redis.set(sessionKey, sessionObject, "EX", SESSION_TTL);
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError("Internal server error", 500);
  }
};
export default userSession;
