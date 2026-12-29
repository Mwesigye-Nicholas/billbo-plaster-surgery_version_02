import type { Request, Response, NextFunction } from "express";
import AppError from "../../utils/appError.js";
import jwt from "jsonwebtoken";
import { REFRESH_TOKEN_SECRET_KEY } from "../../config/env.js";
import { JsonWebTokenError } from "jsonwebtoken";
import clearRefreshTokenCookie from "../../utils/clearRefreshTokenCookie.js";
import revokeRefreshToken from "../../utils/revokeRefreshToken.js";
import redis from "../../config/redisClient.js";
import type { RefreshTokenData } from "../../zodSchemaType/refreshToken.schema.js";
import { refreshTokenSchema } from "../../zodSchemaType/refreshToken.schema.js";
import { success, ZodError } from "zod";
const logoutController = async (req: Request, res: Response, next: NextFunction) => {
  const refreshToken: unknown = req.cookies?.refreshToken;
  let sessionKey: string;

  if (typeof refreshToken !== "string" || !refreshToken) {
    return clearRefreshTokenCookie(res).status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET_KEY);

    const validatedRefreshTokenData: RefreshTokenData = refreshTokenSchema.parse(decoded);

    sessionKey = `session:${validatedRefreshTokenData.sid}`;

   await revokeRefreshToken(validatedRefreshTokenData.jti);

    const isSessionAndDeleted: number = await redis.del(sessionKey);

    if (isSessionAndDeleted === 1) {
      return clearRefreshTokenCookie(res)
        .status(200)
        .json({
          success: true,
          message: `Logged out successfully, ${validatedRefreshTokenData.name}`,
        });
    } else {
      console.log("Session didnot exist");
      return clearRefreshTokenCookie(res)
        .status(200)
        .json({
          success: true,
          message: `Logged out successfully, ${validatedRefreshTokenData.name}`,
        });
    }
  } catch (error: unknown) {
    if (error instanceof JsonWebTokenError) {
      return clearRefreshTokenCookie(res).status(200).json({
        message: "Logged out successfully",
        success: true,
      });
    } else if (error instanceof ZodError) {
      return res.status(400).json({
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    }
    clearRefreshTokenCookie(res);
    return next(error instanceof AppError ? error : new AppError("Internal Server Error", 500));
  }
};

export default logoutController;
