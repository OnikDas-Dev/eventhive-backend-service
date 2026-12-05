import { pool } from "../../config/db.js";
import type { AccountRole } from "./auth.schemas.js";

export interface PublicUserAccount {
  id: number;
  name: string;
  email: string;
  role: AccountRole;
  created_at: Date;
  updated_at: Date;
}

export interface StoredUserAccount extends PublicUserAccount {
  password_hash: string;
}

export interface NewUserRecordParams {
  name: string;
  email: string;
  passwordHash: string;
  role: AccountRole;
}

export async function findAccountByEmail(
  normalizedEmail: string
): Promise<StoredUserAccount | null> {
  const sql = `
    SELECT id, name, email, password_hash, role, created_at, updated_at
    FROM users
    WHERE LOWER(email) = LOWER($1)
    LIMIT 1
  `;

  const result = await pool.query<StoredUserAccount>(sql, [normalizedEmail]);
  return result.rows[0] ?? null;
}

export async function insertAccount(
  params: NewUserRecordParams
): Promise<PublicUserAccount> {
  const sql = `
    INSERT INTO users (name, email, password_hash, role)
    VALUES ($1, $2, $3, $4)
    RETURNING id, name, email, role, created_at, updated_at
  `;

  const result = await pool.query<PublicUserAccount>(sql, [
    params.name,
    params.email,
    params.passwordHash,
    params.role,
  ]);

  const created = result.rows[0];
  if (!created) {
    throw new Error("Failed to insert user record");
  }

  return created;
}

