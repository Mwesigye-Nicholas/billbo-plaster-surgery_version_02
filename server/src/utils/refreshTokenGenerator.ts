import { REFRESH_TOKEN_SECRET_KEY } from "../config/env.js";
import jwt from "jsonwebtoken";
import type { RefreshTokenPayload } from "../types/express/tokenPayload.js";

const refreshTokenGenerator = (payload: RefreshTokenPayload): string => {
  const fullPayload: RefreshTokenPayload = {
    ...payload,
  };
  return jwt.sign(fullPayload, REFRESH_TOKEN_SECRET_KEY, {
    expiresIn: "7d",
  });
};
export default refreshTokenGenerator;
