# EventHive Backend Service

A modular RESTful API for **EventHive** — a community event management and ticket booking platform built with Node.js, Express 5, TypeScript (`strict: true`), and PostgreSQL (`pg` connection pool with parameterized raw SQL).

## Tech Stack

- **Runtime:** Node.js (ESM)
- **Framework:** Express 5.x
- **Language:** TypeScript (`strict: true`, `noImplicitAny: true`)
- **Database:** PostgreSQL (`pg.Pool`, parameterized SQL `$1, $2` without an ORM)
- **Validation:** Zod
- **Authentication & Security:** `jsonwebtoken` (JWT), `bcrypt` (10 salt rounds)
- **Deployment:** Vercel (`@vercel/node`)

## Architecture

Each feature module follows a layered structure separating HTTP handling, business rules, and database queries:

```text
Request -> Route -> Controller -> Service -> Repository -> PostgreSQL
```

```text
src/
├── config/
│   ├── db.ts                  # PostgreSQL Pool setup & connection check
│   └── env.ts                 # Environment variable parsing with safe defaults
├── errors/
│   └── AppError.ts            # Operational HTTP error class
├── middleware/
│   ├── auth.middleware.ts     # JWT verification & role-based authorization
│   └── error.middleware.ts    # 404 handler & centralized error formatter
├── modules/
│   ├── auth/                  # User registration & login
│   ├── event/                 # Event CRUD, search & pagination
│   └── booking/               # Ticket reservation, history & cancellation
├── types/
│   └── express.d.ts           # Express Request augmentation for req.user
├── app.ts                     # Express app, route mounting & error middleware
└── server.ts                  # Local HTTP server startup & graceful shutdown
```

## Live Deployment & Links

- **Live Deployment URL:** https://eventhive-backend-service.vercel.app
- **GitHub Repository:** https://github.com/OnikDas-Dev/eventhive-backend-service
- **Technical Interview Video:** https://drive.google.com/file/d/1rbfjxjuiplww4RX1jbG-0dynAPWdZWVn/view

## Setup & Installation

### 1. Clone and install dependencies

```bash
git clone https://github.com/OnikDas-Dev/eventhive-backend-service.git
cd eventhive-backend-service
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and JWT secret:

```bash
cp .env.example .env
```

Generate a random `JWT_SECRET` using Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Initialize the database

Run [`schema.sql`](./schema.sql) in your PostgreSQL / NeonDB SQL Editor (or `psql`) to create the `users`, `events`, and `bookings` tables, constraints, indexes, and `updated_at` triggers.

### 4. Run locally or build

```bash
# Development server with hot reload
npm run dev

# TypeScript check without emitting files
npx tsc --noEmit

# Compile TypeScript to dist/
npm run build

# Run compiled production build
npm start
```

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | Port for the local Express server | `8000` |
| `DATABASE_URL` | PostgreSQL connection string (e.g. NeonDB with `?sslmode=require`) | Required |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | Required |
| `JWT_EXPIRES_IN` | Token lifetime passed to `jsonwebtoken` | `7d` |
| `NODE_ENV` | Runtime mode (`development`, `production`, `test`) | `development` (`production` on Vercel) |

## Authentication & Roles

### Roles

- **`attendee`** (default on signup): Can register, log in, browse/search public events, book tickets for events, view their own booking history, and cancel their own upcoming bookings.
- **`organizer`**: Has all `attendee` permissions except booking their own events (`403 Forbidden`), and can create, update, and delete their own events.

### Authorization Header

Signed JWTs carry `{ id, role }`. Protected endpoints read the token from the `Authorization` header in either format:

```text
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

---

## API Endpoints

Base URL (Production): `https://eventhive-backend-service.vercel.app`  
Base URL (Local): `http://localhost:8000`

- `GET /` — Returns `200 OK`: `{ "success": true, "message": "EventHive API is running", "data": null }`
- `GET /health` — Returns `200 OK` with server status and ISO timestamp.

### Status Codes

| Status | Description |
| --- | --- |
| `200` | Request succeeded |
| `201` | Resource created successfully |
| `400` | Validation failed (`"Validation Error"`), invalid route ID, past event date, insufficient seats, `total_seats < sold`, or deleting an event with confirmed bookings |
| `401` | Missing, malformed, invalid, or expired JWT token, or invalid login credentials |
| `403` | Insufficient role permissions, non-owner modification attempt, or booking own event |
| `404` | Event, booking, or route not found |
| `409` | Email already registered or booking already cancelled |
| `500` | Unexpected server error |

---

### Auth (`/api/v1/auth`)

#### 1. Register User — `POST /api/v1/auth/signup`
- **Access:** Public
- **Request Body:**
```json
{
  "name": "Amina Rahman",
  "email": "amina@example.com",
  "password": "password123",
  "role": "attendee"
}
```
> `role` is optional (`"attendee"` or `"organizer"`), defaulting to `"attendee"`.
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Amina Rahman",
    "email": "amina@example.com",
    "role": "attendee",
    "created_at": "2026-12-06T10:00:00.000Z",
    "updated_at": "2026-12-06T10:00:00.000Z"
  }
}
```
- **Errors:** `400`, `409`

#### 2. Login User — `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**
```json
{
  "email": "amina@example.com",
  "password": "password123"
}
```
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Amina Rahman",
      "email": "amina@example.com",
      "role": "attendee"
    }
  }
}
```
- **Errors:** `400`, `401` (`"Invalid email or password"`)

---

### Events (`/api/v1/events`)

#### 3. Create Event — `POST /api/v1/events`
- **Access:** Protected (`organizer` role)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `<JWT_TOKEN>`)
- **Request Body:**
```json
{
  "title": "Dhaka Tech Summit 2026",
  "description": "Annual software engineering and cloud conference",
  "category": "Technology",
  "date": "2026-12-25T10:00:00.000Z",
  "location": "Bangabandhu International Conference Center, Dhaka",
  "total_seats": 150,
  "price": 500
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "organizer_id": 2,
    "title": "Dhaka Tech Summit 2026",
    "description": "Annual software engineering and cloud conference",
    "category": "Technology",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Bangabandhu International Conference Center, Dhaka",
    "total_seats": 150,
    "available_seats": 150,
    "price": 500,
    "created_at": "2026-12-06T10:15:00.000Z",
    "updated_at": "2026-12-06T10:15:00.000Z"
  }
}
```
- **Errors:** `400`, `401`, `403`

#### 4. List Events — `GET /api/v1/events`
- **Access:** Public
- **Query Parameters (optional):**
  - `search` — case-insensitive `ILIKE` filter on `title` or `description`
  - `category` — case-insensitive match on `category`
  - `location` — case-insensitive `ILIKE` filter on `location`
  - `page` — page number (default `1`)
  - `limit` — results per page, max `100` (default `10`)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "organizer_id": 2,
      "title": "Dhaka Tech Summit 2026",
      "description": "Annual software engineering and cloud conference",
      "category": "Technology",
      "date": "2026-12-25T10:00:00.000Z",
      "location": "Bangabandhu International Conference Center, Dhaka",
      "total_seats": 150,
      "available_seats": 148,
      "price": 500,
      "created_at": "2026-12-06T10:15:00.000Z",
      "updated_at": "2026-12-06T10:20:00.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```
- **Errors:** `400`

#### 5. Get Event Details — `GET /api/v1/events/:id`
- **Access:** Public
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "organizer_id": 2,
    "title": "Dhaka Tech Summit 2026",
    "description": "Annual software engineering and cloud conference",
    "category": "Technology",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "Bangabandhu International Conference Center, Dhaka",
    "total_seats": 150,
    "available_seats": 148,
    "price": 500,
    "created_at": "2026-12-06T10:15:00.000Z",
    "updated_at": "2026-12-06T10:20:00.000Z",
    "organizer": {
      "id": 2,
      "name": "Karim Uddin",
      "email": "karim@example.com"
    }
  }
}
```
- **Errors:** `400`, `404`

#### 6. Update Event — `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` role and event owner)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `<JWT_TOKEN>`)
- **Request Body (at least one field required):**
```json
{
  "location": "ICCB Hall 1, Dhaka",
  "total_seats": 200,
  "price": 600
}
```
> When `total_seats` is updated, `available_seats` is recalculated as `new_total_seats - sold` (`sold` = sum of `tickets_booked` for confirmed bookings).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "organizer_id": 2,
    "title": "Dhaka Tech Summit 2026",
    "description": "Annual software engineering and cloud conference",
    "category": "Technology",
    "date": "2026-12-25T10:00:00.000Z",
    "location": "ICCB Hall 1, Dhaka",
    "total_seats": 200,
    "available_seats": 198,
    "price": 600,
    "created_at": "2026-12-06T10:15:00.000Z",
    "updated_at": "2026-12-06T10:25:00.000Z"
  }
}
```
- **Errors:** `400`, `401`, `403`, `404`

#### 7. Delete Event — `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` role and event owner)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `<JWT_TOKEN>`)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```
- **Errors:** `400` (invalid ID or event has confirmed bookings), `401`, `403`, `404`

---

### Bookings (`/api/v1/bookings`)

#### 8. Book Event Tickets — `POST /api/v1/bookings`
- **Access:** Protected (authenticated user; organizers cannot book their own events)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `<JWT_TOKEN>`)
- **Request Body:**
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```
- **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Booking confirmed successfully",
  "data": {
    "id": 1,
    "attendee_id": 1,
    "event_id": 1,
    "tickets_booked": 2,
    "total_price": 1000,
    "status": "confirmed",
    "created_at": "2026-12-06T10:20:00.000Z",
    "updated_at": "2026-12-06T10:20:00.000Z"
  }
}
```
- **Errors:** `400`, `401`, `403`, `404`

#### 9. Get User Bookings — `GET /api/v1/bookings`
- **Access:** Protected (returns authenticated user's bookings, newest first)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `<JWT_TOKEN>`)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "Dhaka Tech Summit 2026",
        "date": "2026-12-25T10:00:00.000Z",
        "location": "Bangabandhu International Conference Center, Dhaka"
      },
      "tickets_booked": 2,
      "total_price": 1000,
      "status": "confirmed",
      "created_at": "2026-12-06T10:20:00.000Z"
    }
  ]
}
```
- **Errors:** `401`

#### 10. Cancel Booking — `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` (or `<JWT_TOKEN>`)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "attendee_id": 1,
    "event_id": 1,
    "tickets_booked": 2,
    "total_price": 1000,
    "status": "cancelled",
    "created_at": "2026-12-06T10:20:00.000Z",
    "updated_at": "2026-12-06T10:30:00.000Z"
  }
}
```
- **Errors:** `400`, `401`, `403`, `404`, `409`
