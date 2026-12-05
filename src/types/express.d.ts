import "express";

export interface AuthenticatedUser {
  id: number;
  role: "attendee" | "organizer";
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

