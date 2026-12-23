import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-change-in-production";

export interface JwtPayload {
  userId: string;
  username: string;
  role: "ADMIN" | "STUDENT" | "INSTRUCTOR";
  /** User.tokenVersion at sign-in; missing on tokens issued before it existed. */
  version?: number;
}

export const signToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
};

export const verifyToken = (token: string): JwtPayload => {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
};
