import type { Request, Response, NextFunction } from "express";
import AppError from "../../utils/appError.js";
import monitorRedis from "../../utils/monitorRedis.js";
import jwt from "jsonwebtoken";
import { REFRESH_TOKEN_SECRET_KEY } from "../../config/env.js";
import type { RefreshTokenPayload } from "../../types/express/tokenPayload.js";
import { TokenExpiredError, JsonWebTokenError } from "jsonwebtoken";
import clearRefreshTokenCookie from "../../utils/clearRefreshTokenCookie.js";
import redis from "../../config/redisClient.js";

const logoutController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const refreshToken: unknown = req.cookies?.refreshToken;

  if (typeof refreshToken !== "string" || !refreshToken) {
    return clearRefreshTokenCookie(res)
      .status(200)
      .json({
        success: true,
        message: "Logged out successfully",
      });
  }

  try {
   
    const decoded = jwt.verify(
      refreshToken,
      REFRESH_TOKEN_SECRET_KEY,
    ) as RefreshTokenPayload;

    await monitorRedis(decoded.jti);
    //await redis.set(`bl:${decoded.jti}`, 1);

    return clearRefreshTokenCookie(res)
      .status(200)
      .json({
        message: "Logged out successfully",
        success: true,
      });
  } catch (error: unknown) {
    if (error instanceof TokenExpiredError || error instanceof JsonWebTokenError){
      return clearRefreshTokenCookie(res)
      .status(200)
      .json({
        message: "Logged out successfully",
        success: true,
      });
    } 
     clearRefreshTokenCookie(res);
   return next(error instanceof AppError ? error : new AppError("Internal Server Error", 500));
    
  }
};

export default logoutController;
