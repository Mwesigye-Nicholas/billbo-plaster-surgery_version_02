import type { Response } from "express";
const clearRefreshTokenCookie = (res: Response) => {
  return res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/v_02/token"
  });
};
export default clearRefreshTokenCookie;