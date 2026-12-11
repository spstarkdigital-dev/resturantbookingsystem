# SeatFlow — project memory

## Stack
- Frontend: React 18 + Vite 5 + TS + Tailwind + RR6 + Recharts
- Backend: NestJS 10 + TypeORM + PostgreSQL (docker compose port **5433**)
- Venue brand: **Khasbagh Hotel** (`HOTEL_NAME` / settings.name); logo `/public/khasbagh-logo.jpg` (orange KH mark) via `HotelLogo`; favicon `favicon.ico` + 16/32 PNG + apple-touch from logo
- Verified 2026-12-11: assets 200 + orange pixels; landing/login logos load; OTP login → `/book`; booking T2 7pm → `SF-EZ2TON2R`; `/health` + admin login OK
- Lint/tsc: IDE ReadLints clean; FE+BE `tsc --noEmit` clean; root eslint ignores `backend/**`; backend Nest-standard `tsconfig.json` + `tsconfig.build.json` (nest-cli `tsConfigPath`)
- Auth: JWT roles `admin` | `staff` | `customer`
- Login: email/password OR mobile OTP (OTP fixed `1234`)
- Demo: admin@ / staff@ seatflow.local · password123 · customer `+919999999999`
- API prefix: `/api/v1` · migrations only

## Architecture
- Flow: `/` → Login/Register → role home (admin/staff `/dashboard`, customer `/book`)
- Landing: full-bleed dining hero, brand-first SeatFlow, Guest vs Team paths, 3 plain “what it does” points; no Book CTA in hero
- Customer nav: Reserve `/book` · My bookings `/my-bookings` · Profile `/profile` (no Home; landing only after Logout)
- `/book` requires customer login (redirect → `/login` with `from: /book`)
- My bookings: `GET /api/v1/reservations/mine` (JWT, match user phone) · local fallback by phone
- Admin `/users` create accounts · customer `/register` with phone+OTP
- Frontend API mode + LocalStorage fallback

## Modules
auth, tables, reservations, waitlist, activity, settings, state, analytics

## Admin analytics
- Route `/analytics` (admin only) · sidebar **Data analyser**
- Filters: day (default) / week / month / year / custom `from`–`to`
- API: `GET /api/v1/analytics/bookings`, export `GET /api/v1/analytics/bookings/export` (CSV)
- FE falls back to local `state.reservations` + client CSV if API down

## Run
```
docker compose up -d
cd backend && npm run migration:run && npm run seed && npm run start:dev
# root: npm run dev
```

## Notes
- Host 5432 was busy → mapped 5433
- Seed uses TRUNCATE CASCADE
- Security: JWT required for `/state`, tables, settings, reservations; auth rate-limited; OTP hint hidden in prod; CORS via `CORS_ORIGINS`; `/health` public
- Perf: state poll **15s** + pause when tab hidden; login itself is 1 query + bcrypt (fine under moderate concurrency)
- Booking times: 12-hour UI · slots from settings `openTime`–`closeTime` (default 11:00–22:00)
- Table hold: **60 min** (dining 60 + buffer 0) so 6:00 booking frees same table at 7:00; FE+BE use `holdFromSettings`
- Table picker on book/staff forms: available (green), booked (rose), unavailable (amber), too small (gray)
- Phone: exactly **10 digits** FE (`limitPhoneInput` + maxLength) + BE (`IsPhone10` / `normalizePhone` → `+91…`); booking shows digit counter only (no “Exactly 10 digits” hint)
- Customer booking name field placeholder: `Full name`
- Customer booking: Your name + Phone required; logged-in customer → autofill + read-only from profile
- Customer UI: brand left; Reserve/Bookings/Profile + red Logout grouped far right
- Staff/admin UI: dark slate sidebar + teal accents, soft main bg, PageHeader, gradient StatCards, greeting dashboard; red logout (`btn-danger`); no Live API sync / Reset demo
- Responsive: mobile nav/stack CTAs, reservation cards & floor grid on small screens, safe-area sticky book CTA, overflow-x locked
