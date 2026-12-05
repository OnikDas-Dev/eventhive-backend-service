import type { NextFunction, Request, Response } from "express";
import { loginRequestSchema, registerRequestSchema } from "./auth.schemas.js";
import { authenticateUser, createUserAccount } from "./auth.service.js";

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

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = loginRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    next(parsed.error);
    return;
  }

  const result = await authenticateUser(parsed.data);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
}

