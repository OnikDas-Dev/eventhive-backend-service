import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../errors/AppError.js";
import type { AuthenticatedUser } from "../types/express.js";

function extractToken(authHeader?: string): string | null {
  if (!authHeader) {
    return null;
  }

  const trimmed = authHeader.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.toLowerCase().startsWith("bearer ")) {
    const token = trimmed.slice(7).trim();
    return token || null;
  }

  if (trimmed.includes(" ")) {
    return null;
  }

  return trimmed;
}

function isValidRole(role: unknown): role is AuthenticatedUser["role"] {
  return role === "attendee" || role === "organizer";
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    next(new AppError("Authentication token is missing", 401));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      !isValidRole(decoded.role)
    ) {
      next(new AppError("Invalid or expired token", 401));
      return;
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
}

export function authorizeRoles(...allowedRoles: AuthenticatedUser["role"][]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError("Authentication required", 401));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError("You do not have permission to access this resource", 403)
      );
      return;
    }

    next();
  };
}

