# SeatFlow

Smart Restaurant Reservation & Seating Management System — full-stack delivery.

## Stack

**Frontend:** React 18 + Vite 5 + TypeScript + Tailwind + React Router + Recharts  
**Backend:** NestJS + TypeORM + PostgreSQL (migrations only — no `synchronize`)  
**Auth:** JWT (roles: owner, manager, host, server, guest)

## Quick start

### 1. Database

```bash
docker compose up -d
```

Postgres is exposed on **localhost:5433** (avoids conflict with local 5432).

### 2. API

```bash
cd backend
cp .env.example .env   # if needed
npm install
npm run migration:run
npm run seed
npm run start:dev
```

API: [http://127.0.0.1:3000/api/v1](http://127.0.0.1:3000/api/v1)

Seeded users:
- Admin: `admin@seatflow.local` / `password123`
- Staff: `staff@seatflow.local` / `password123`
- Customer OTP: phone `9999999999` / OTP `1234`

### 3. Frontend

```bash
# from repo root
cp .env.example .env
npm install
npm run dev
```

UI: [http://127.0.0.1:5173](http://127.0.0.1:5173)

**App flow:** Landing (`/`) → **Login** (email or mobile OTP) → role home.  
Customers can **Create account** at `/register` (mobile + OTP `1234`). Admin manages users at `/users`.

When the API is reachable, the UI switches to **API mode** (8s polling sync). Otherwise it falls back to LocalStorage demo data.

## API routes (`/api/v1`)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/login` | — | Staff login |
| POST | `/auth/register` | — | Register user |
| GET | `/auth/me` | JWT | Current user |
| GET | `/state` | — | Full snapshot (multi-device sync poll) |
| GET | `/tables` | — | List tables |
| PATCH | `/tables/:id/status` | JWT | Update floor status |
| GET | `/reservations` | — | List / filter reservations |
| POST | `/reservations` | — | Guest booking |
| POST | `/reservations/staff` | JWT | Staff booking |
| PATCH | `/reservations/:id` | JWT | Edit reservation |
| PATCH | `/reservations/:id/status` | JWT | Status transition |
| GET/POST | `/waitlist` | JWT | Waitlist |
| POST | `/waitlist/:id/assign` | JWT | Seat from waitlist |
| DELETE | `/waitlist/:id` | JWT | Remove from waitlist |
| GET | `/activity` | JWT | Activity feed |
| GET/PATCH | `/settings` | GET public / PATCH owner\|manager | Dining duration & buffer |

## Project layout

```
backend/          NestJS API
  src/
    auth/         JWT login/register/roles
    tables/       floor tables
    reservations/ booking + allocation
    waitlist/     walk-ins
    settings/     dining/cleaning config
    state/        sync snapshot
    migrations/   TypeORM migrations
src/              React frontend
docker-compose.yml
```

## Business rules

- Holding statuses (`pending`, `confirmed`, `seated`) block a table for **diningMinutes + cleaningBufferMinutes** (default 90 + 15).
- Allocation picks the **smallest capacity ≥ party size**, prefers matching zone.
- Completing a reservation → table **cleaning**.
- Cancelling / no-show releases the table.

## Scripts

```bash
# backend
npm run migration:run
npm run migration:revert
npm run seed
npm run start:dev

# frontend
npm run dev
npm run build
```
