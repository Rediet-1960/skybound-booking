# SkyBound — Flight Booking & Operations System

A modern, ground-up full-stack flight reservation and airline operations application built with **React, TypeScript, Tailwind CSS, TanStack Query** on the frontend and **Fastify, Zod, Prisma, SQLite** on the backend.

> **Status:** Active phased development (Frontend Step 1 complete; remaining UI & backend phases in progress).

## Architecture

```text
skybound-booking/
├── frontend/   # React 19 + TypeScript + Vite + Tailwind CSS + TanStack Query
└── backend/    # Fastify + TypeScript + Zod + Prisma ORM + SQLite
```

## Key Features (Implemented & Planned)

- **Implemented (Frontend Step 1):**
  - Flight search with origin/destination swap, one-way/round-trip toggle, cabin class (`Economy`, `Business`, `First Class`), and passenger count
  - Class-adjusted fare calculation in integer cents (`Economy 1×`, `Business 2.2×`, `First 3.5×` + 12% taxes)
  - Search results with departure-time and max-price filters plus ±3-day flexible date fallback
  - Redesigned Prisma relational schema (`User`, `Airport`, `Aircraft`, `Flight`, `FlightCrew`, `Booking`, `Ticket`, `Payment`) and realistic seed script
- **Planned Next Phases:**
  - Interactive visual cabin seat map & booking wizard with 15-minute seat hold
  - My Trips, PNR lookup, printable boarding pass & policy-aware cancellation
  - Unified authentication & Admin/Operations dashboard
  - Live Fastify REST API + transactional SQLite persistence + automated tests

## Getting Started (Frontend Preview)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
