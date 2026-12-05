# EventHive Backend Service

A clean, modular backend service for **EventHive** built with Express 5, TypeScript, and PostgreSQL (using the native `pg` connection pool without an ORM).

## Tech Stack

- **Runtime:** Node.js (ESM)
- **Framework:** Express 5
- **Language:** TypeScript (`strict: true`, `noImplicitAny: true`)
- **Database:** PostgreSQL (`pg` Pool)
- **Validation & Auth:** Zod, JSON Web Tokens (`jsonwebtoken`), `bcrypt`

## Getting Started

1. Copy `.env.example` to `.env` and fill in your environment variables.
2. Initialize your PostgreSQL database using `schema.sql`.
3. Install dependencies and start the development server:

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start development server with `tsx watch`
- `npm run build` — Compile TypeScript to `dist/`
- `npm start` — Run compiled production build from `dist/`

