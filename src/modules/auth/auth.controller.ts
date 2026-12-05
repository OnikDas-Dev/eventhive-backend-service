import type { NextFunction, Request, Response } from "express";
import { registerRequestSchema } from "./auth.schemas.js";
import { createUserAccount } from "./auth.service.js";

export async function signupController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = registerRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const registeredUser = await createUserAccount(parsed.data);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: registeredUser,
  });
}
