import z from "zod";

export const refreshTokenSchema = z.object({
  sub: z.string(),
  name: z.string(),
  email: z.email(),
  role: z.enum(["surgeon", "nurse", "doctor", "admin"]),
  jti: z.string(),
  sid: z.string(),
  iat: z.number(),
  exp: z.number(),
});

export type RefreshTokenData = z.infer<typeof refreshTokenSchema>;
