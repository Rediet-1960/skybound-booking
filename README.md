# SkyBound — Flight Booking & Operations System

A full-stack flight reservation and airline operations application built with **React 19, TypeScript, Tailwind CSS, TanStack Query** on the frontend and **Fastify 5, Zod, Prisma 6, PostgreSQL** on the backend.

## Architecture

```text
skybound-booking/
├── frontend/   # React 19 + TypeScript + Vite + Tailwind CSS + TanStack Query
└── backend/    # Fastify 5 + TypeScript + Zod + Prisma ORM + PostgreSQL
```

The Vite dev server proxies `/api/*` requests to `http://localhost:4000`, using HTTP-only JWT session cookies (`skybound_token`) for authentication.

## Implemented Features

- **Flight Discovery & Pricing**
  - Search flights with origin/destination swap, one-way/round-trip toggle, cabin class (`Economy`, `Business`, `First Class`), and passenger count (1–6)
  - Integer-cent fare calculation (`Economy 1×`, `Business 2.2×`, `First 3.5×` + 12% taxes)
  - Departure-time and max-price filters with ±3-day flexible date fallback
- **Interactive Booking & Checkout**
  - Visual cabin seat picker synced with live occupied seats from SQLite
  - Atomic 15-minute seat hold with database-level unique active seat protection (`activeSeatKey`)
  - Simulated payment checkout (Credit Card, Debit Card, PayPal, Bank Transfer)
  - Automatic stale-hold expiration before reads/writes
- **My Trips & Cancellations**
  - PNR/route/passenger search across the logged-in user's bookings
  - Digital printable boarding passes
  - Policy-aware cancellation & refund calculation (free ≥24h before departure; 15% fee <24h) that immediately frees held/confirmed seats
- **Unified Auth & Airline Operations Center**
  - Cookie-based JWT auth with bcrypt password hashing and role-based access control (`PASSENGER`, `STAFF`, `ADMIN`)
  - Overview KPIs (revenue, bookings, scheduled flights, occupancy)
  - Flight scheduling & batch status updates (`SCHEDULED`, `DELAYED`, `CANCELLED`, `COMPLETED`)
  - Aircraft fleet status management (`OPERATIONAL`, `MAINTENANCE`, `RETIRED`)
  - Global bookings management and refunds
  - Staff directory (admin-only creation) and flight crew assignments

## API Endpoints

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/airports`, `GET /api/flights/search`, `GET /api/flights/:id`
- `GET /api/bookings`, `GET /api/bookings/:bookingCode`, `POST /api/bookings/hold`, `POST /api/bookings/:bookingCode/pay`, `POST /api/bookings/:bookingCode/cancel`
- `GET /api/admin/overview`, `GET /api/admin/flights`, `POST /api/admin/flights`, `PATCH /api/admin/flights/status`
- `GET /api/admin/aircraft`, `PATCH /api/admin/aircraft/:id/status`
- `GET /api/admin/bookings`
- `GET /api/admin/staff`, `POST /api/admin/staff` *(ADMIN only)*
- `GET /api/admin/crew`, `POST /api/admin/crew`

## Demo Credentials (Seeded)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@skybound.aero` | `Admin123!` |
| Staff (Captain) | `captain.abebe@skybound.aero` | `Crew123!` |
| Passenger | `passenger@skybound.aero` | `Passenger123!` |

## Getting Started

### 1. Backend

```powershell
cd backend
npm install
npm run db:push
npm run db:seed
npm run dev
```

Runs at `http://localhost:4000`.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Testing & Verification

```powershell
# Backend
cd backend
npm run typecheck
npm run build
npm test

# Frontend
cd frontend
npm run typecheck
npm run build
```
