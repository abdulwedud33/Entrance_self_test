import { Request, Response, NextFunction } from "express";
import { verifyToken, JwtPayload } from "../utils/jwt";
import prisma from "../utils/prisma";
import { Prisma } from "@prisma/client";

/** Everything the requests need to know about the signed-in user, read once per request. */
const accountSelect = {
  id: true, username: true, role: true, fullName: true, isActive: true, tokenVersion: true, mustChangePassword: true, createdAt: true,
  student: true,
  instructor: { select: { id: true, subjectId: true, subjects: { select: { subjectId: true } } } },
} satisfies Prisma.UserSelect;

// Extend Express Request to include user
declare global {
  namespace Express {
    interface InstructorScope {
      id: string;
      /** Every subject the instructor teaches. */
      subjectIds: string[];
    }

    interface Request {
      user?: JwtPayload;
      account?: Prisma.UserGetPayload<{ select: typeof accountSelect }>;
      instructorScope?: InstructorScope;
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const token = req.cookies?.token || req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }

  let payload: JwtPayload;
  try {
    payload = verifyToken(token);
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  try {
    // Checked on every request so that deactivating an account or resetting its password works at once.
    const user = await prisma.user.findUnique({ where: { id: payload.userId }, select: accountSelect });
    if (!user || user.tokenVersion !== (payload.version ?? 0)) {
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }
    if (!user.isActive) {
      res.status(401).json({ error: "This account is inactive. Please contact the administrator." });
      return;
    }
    if (user.mustChangePassword && req.baseUrl !== "/api/auth") {
      res.status(403).json({ error: "Please set a new password before you continue." });
      return;
    }
    req.user = { userId: payload.userId, username: user.username, role: user.role, version: user.tokenVersion };
    req.account = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
};

export const requireInstructor = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role !== "INSTRUCTOR" && req.user?.role !== "ADMIN") {
    res.status(403).json({ error: "Instructor access required" });
    return;
  }
  next();
};

export const requireAdminOrInstructor = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role !== "ADMIN" && req.user?.role !== "INSTRUCTOR") {
    res.status(403).json({ error: "Admin or instructor access required" });
    return;
  }
  next();
};

export const attachInstructorScope = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role === "INSTRUCTOR") {
    const instructor = req.account?.instructor;
    if (!instructor) {
      res.status(404).json({ error: "Instructor profile not found" });
      return;
    }
    req.instructorScope = {
      id: instructor.id,
      subjectIds: [...new Set([instructor.subjectId, ...instructor.subjects.map((s) => s.subjectId)])],
    };
  }
  next();
};

export const requireStudent = (req: Request, res: Response, next: NextFunction): void => {
  if (req.user?.role !== "STUDENT") {
    res.status(403).json({ error: "Student access required" });
    return;
  }
  next();
};
