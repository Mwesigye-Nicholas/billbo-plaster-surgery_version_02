import jwt, { JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import { REFRESH_TOKEN_SECRET_KEY } from "../../config/env.js";
import type { Request, Response, NextFunction } from "express";
import AppError from "../../utils/appError.js";
import accessTokenGenerator from "../../utils/accessTokenGenerator.js";
import isRefreshTokenBlacklisted from "../../utils/isRefreshTokenBlacklisted.js";
import type { RefreshTokenPayload } from "../../types/express/tokenPayload.js";
import redis from "../../config/redisClient.js";

const refreshTokenController = async (req: Request, res: Response, next: NextFunction) => {


  const token: unknown = req.cookies.refreshToken;

  if (typeof token !== "string" || !token) {
    return next(new AppError("Unauthorized Access", 401));
  }

  //const key = `bl:${token}`;
  try {
    let newAccessToken:string =  null;
    const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET_KEY) as RefreshTokenPayload;

    const isTokenBlacklisted = await isRefreshTokenBlacklisted(decoded.jti);

    if (isTokenBlacklisted) {
      return next(new AppError("Refresh Token is blacklisted", 401));
    }

    const { sid, jti } = decoded;

    const storedSessionValue: string | null = await redis.get(`session:${sid}`);

    if (!storedSessionValue) {
      return next(new AppError("Refresh Token is blacklisted", 401));
    }

    const storedSessionObject = JSON.parse(storedSessionValue);

    const storedJti = storedSessionObject.currentRefreshTokenJti;

    if (jti === storedJti && newAccessToken !== null) {
      newAccessToken = accessTokenGenerator({
        sub: decoded.sub,
        name: decoded.name,
        email: decoded.email,
        role: decoded.role,
      });
    }

    return res.status(200).json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error: unknown) {
    if (error instanceof TokenExpiredError || error instanceof JsonWebTokenError) {
      return next(new AppError(error.message, 401));
    } else if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError("Internal server error", 500));
  }
};
export default refreshTokenController;
