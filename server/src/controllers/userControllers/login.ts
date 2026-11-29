import accessTokenGenerator from "../../utils/accessTokenGenerator.js";
import refreshTokenGenerator from "../../utils/refreshTokenGenerator.js";
import AppError from "../../utils/appError.js";
import userData from "../../models/userData.js";
import { loginSchema } from "../../zodSchemaType/login.schema.js";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import type { BaseTokenPayload, RefreshTokenPayload } from "../../types/express/tokenPayload.js";
import { randomUUID } from "node:crypto";
import userSession from "../../utils/createUserSession.js";
import redis from "../../config/redisClient.js";


const loginController = async (req: Request, res: Response, next: NextFunction) => {
  let sessionKey: string | null = null;
  let isSessionKeyGenerated: boolean = false;

  try {
    const loginData = loginSchema.parse(req.body);

    const { email, password } = loginData;
    const user = await userData.findOne({ email });

    if (!user) {
      return next(new AppError("Invalid user credentials", 401));
    }
    const isMatching = await bcrypt.compare(password, user.password);

    if (!isMatching) {
      return next(new AppError("Invalid user credentials", 401));
    }

    const jti = randomUUID();
    const sid = randomUUID();

    await userSession({
      userId: user._id.toString(),
      sid,
      jti,
    });

    sessionKey = `session:${sid}`;

    isSessionKeyGenerated = true;

    const accessTokenPayload: BaseTokenPayload = {
      sub: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    const refreshTokenPayload: RefreshTokenPayload = {
      sub: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      jti,
      sid,
    };

    const accessToken = accessTokenGenerator(accessTokenPayload);
    const refreshToken = refreshTokenGenerator(refreshTokenPayload);

    return res
      .cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/api/v_02/token",
      })
      .status(200)
      .json({
        success: true,
        message: `${user.name} logged in successfully.`,
        data: {
          accessToken,
          userDetails: {
            name: user.name,
            role: user.role,
            email: user.email,
          },
        },
      });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return res.status(400).json({
        errors: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
    } else if (isSessionKeyGenerated && sessionKey !== null) {
      try {
        await redis.del(sessionKey);
      } catch (error: unknown) {
       console.log("Redis cleanup failure error: ", error);
      }
    } 
    return next(error instanceof AppError ? error : new AppError("Internal Server Error", 500));
  }
};
export default loginController;
