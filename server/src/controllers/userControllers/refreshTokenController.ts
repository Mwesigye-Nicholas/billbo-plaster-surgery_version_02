import jwt, { TokenExpiredError } from "jsonwebtoken";
import { REFRESH_TOKEN_SECRET_KEY } from "../../config/env.js";
import type { Request, Response, NextFunction } from "express";
import AppError from "../../utils/appError.js";
import accessTokenGenerator from "../../utils/accessTokenGenerator.js";
import isRefreshTokenBlacklisted from "../../utils/isRefreshTokenBlacklisted.js";
import redis from "../../config/redisClient.js";
import type { sessionDataSchemaType } from "../../zodSchemaType/sessionData.schema.type.js";
import { sessionDataSchema } from "../../zodSchemaType/sessionData.schema.type.js";
import { ZodError } from "zod";
import {
  refreshTokenSchema,
  type RefreshTokenData,
} from "../../zodSchemaType/refreshToken.schema.js";
import { randomUUID } from "node:crypto";
import refreshTokenGenerator from "../../utils/refreshTokenGenerator.js";
import userSession from "../../utils/createUserSession.js";

const refreshTokenController = async (req: Request, res: Response, next: NextFunction) => {
  let newAccessToken: string;
  let validatedDecodedPayload: RefreshTokenData;
  let validatedStoredSessionObject: sessionDataSchemaType;
  const newJti: string = randomUUID();

  const token: unknown = req.cookies.refreshToken;

  if (typeof token !== "string" || !token) {
    return next(new AppError("Unauthorized Access", 401));
  }

  //const key = `bl:${token}`;
  try {
    const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET_KEY);

    try {
      validatedDecodedPayload = refreshTokenSchema.parse(decoded);
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        console.log("Zod Error", error);

        return res.status(401).json({
          success: false,
          message: "Unauthorized acess",
        });
      }
      return next(error instanceof AppError ? error : new AppError("Internal server error", 500));
    }

    const isTokenBlacklisted = await isRefreshTokenBlacklisted(validatedDecodedPayload.jti);

    if (isTokenBlacklisted) {
      return next(new AppError("Refresh Token is blacklisted", 401));
    }

    const { sub, name, email, role, sid, jti, exp, iat } = validatedDecodedPayload;

    const newRefreshTokenPayload: RefreshTokenData = {
      sub,
      name,
      email,
      role,
      jti: newJti,
      sid,
      iat,
      exp,
    };

    const newRefreshToken = refreshTokenGenerator(newRefreshTokenPayload);

    await userSession({
      userId: sub,
      sid,
      jti: newJti,
    });

    const currentTimeInSeconds = Date.now() / 1000;

    if (exp <= currentTimeInSeconds) {
      return res.status(401).json({
        success: false,
        message: "Expired token provided, please login",
      });
    }

    const storedSessionValue: string | null = await redis.get(`session:${sid}`);

    if (!storedSessionValue) {
      return next(new AppError("Missing session", 401));
    }

    const storedSessionObject = JSON.parse(storedSessionValue);

    try {
      validatedStoredSessionObject = sessionDataSchema.parse(storedSessionObject);
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        console.log("Zod Error", error);
        return res.status(500).json({
          success: false,
          message: "Internal server error",
        });
      }
      return next(error instanceof AppError ? error : new AppError("Internal server error", 500));
    }

    if (validatedStoredSessionObject.expiresAt <= Date.now()) {
      return res.status(401).json({
        success: false,
        message: "Expired session please login.",
      });
    }

    if (
      jti === validatedStoredSessionObject.currentRefreshTokenJti &&
      sid === validatedStoredSessionObject.sid &&
      sub === validatedStoredSessionObject.userId
    ) {
      newAccessToken = accessTokenGenerator({
        sub,
        name,
        email,
        role,
      });
    } else {
      return res.status(401).json({
        success: false,
        message: "Unauthorized Accesss",
      });
    }

    return res
      .cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/v_02/token",
      })
      .status(200)
      .json({
        success: true,
        accessToken: newAccessToken,
      });
  } catch (error: unknown) {
    if (error instanceof TokenExpiredError) {
      return next(new AppError(error.message, 401));
    } else if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError("Internal server error", 500));
  }
};
export default refreshTokenController;
