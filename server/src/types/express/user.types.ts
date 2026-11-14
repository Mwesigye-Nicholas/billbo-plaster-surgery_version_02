export type TokenPayload = {
  name: string;
  email: string;
  role: "surgeon" | "nurse" | "doctor" | "admin";
  sub: string;
  jti?: string;
};
