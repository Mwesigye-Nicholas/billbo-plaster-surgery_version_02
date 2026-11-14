import jwt from "jsonwebtoken";
import { ACCESS_TOKEN_SECRET_KEY  } from "../config/env.js";
import type { BaseTokenPayload } from "../types/express/tokenPayload.js";


const accessTokenGenerator = (payload: BaseTokenPayload): string => {
  return jwt.sign(
    { ...payload },
    ACCESS_TOKEN_SECRET_KEY ,
    { expiresIn: "45m" }
  );
};

export default accessTokenGenerator;
