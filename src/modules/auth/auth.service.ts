import bcrypt from "bcrypt";
import { AppError } from "../../errors/AppError.js";
import {
  findAccountByEmail,
  insertAccount,
  type PublicUserAccount,
} from "./auth.repository.js";
import {
  ALLOWED_SIGNUP_ROLES,
  type AccountRole,
  type RegisterRequestInput,
} from "./auth.schemas.js";

const HASH_COST_ROUNDS = 10;

function isPgUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

function resolveSignupRole(requestedRole?: AccountRole): AccountRole {
  if (requestedRole === undefined) {
    return "attendee";
  }

  if (!ALLOWED_SIGNUP_ROLES.includes(requestedRole)) {
    throw new AppError("Role must be either 'attendee' or 'organizer'", 400);
  }

  return requestedRole;
}

export async function createUserAccount(
  input: RegisterRequestInput
): Promise<PublicUserAccount> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const resolvedRole = resolveSignupRole(input.role);

  const existingAccount = await findAccountByEmail(normalizedEmail);
  if (existingAccount) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(input.password, HASH_COST_ROUNDS);

  try {
    return await insertAccount({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: resolvedRole,
    });
  } catch (error) {
    if (isPgUniqueConstraintError(error)) {
      throw new AppError("An account with this email already exists", 409);
    }
    throw error;
  }
}
