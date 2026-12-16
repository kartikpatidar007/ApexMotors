# System Architecture — Apex Motors Digital Automotive Dealership Platform

## 1. Overview
Apex Motors is a full-stack, single-dealer automotive dealership platform inspired by modern digital-first dealerships such as Carbarn. It combines:
- **Public Customer Showroom (`frontend/app/(public)`)**: Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form + Zod, and TanStack Query.
- **Staff Administration Dashboard (`frontend/app/(admin)/admin`)**: Next.js protected routes powered by Ant Design (`antd`), role-aware navigation, and live financial reporting.
- **Backend & CMS (`backend/`)**: Strapi 5 (TypeScript) providing relational business APIs, custom controllers/services/routes/policies, CMS management, Stripe checkout & webhooks, Nodemailer email alerts, and Sentry monitoring.
- **Relational Database**: PostgreSQL (`pg`) in production/Docker with indexed tables, foreign keys, and ACID database transactions (`strapi.db.transaction(...)`). SQLite (`better-sqlite3`) is supported as a zero-install local development fallback.

## 2. Repository Structure
```
OnlineCarShop/
├── frontend/
│   ├── app/
│   │   ├── (public)/          # Customer website (Showroom, Detail, Financing, Contact, Hold Status)
│   │   └── (admin)/admin/     # Protected Ant Design Dealership Console
│   ├── components/            # shadcn/ui primitives, layout, VehicleCard, FinanceCalculator
│   ├── features/              # Enquiry, TestDrive, Reservation, Catalog, Admin Auth/Shell
│   ├── hooks/
│   ├── lib/                   # Formatters, Zod validation schemas, cn()
│   ├── services/              # Typed REST client for Strapi 5 endpoints
│   └── types/                 # Shared TypeScript interfaces
├── backend/
│   ├── config/                # Strapi database, CORS/CSP, plugins, server config
│   └── src/
│       ├── api/               # vehicle, vehicle-expense, enquiry, test-drive, reservation, payment, sale, report, staff, partner-dealer, site-setting, home-page, cms-article
│       ├── bootstrap/         # Permission sync & idempotent dealership seeding
│       ├── extensions/        # users-permissions staffRole extension
│       ├── policies/          # global::require-staff-role RBAC policy
│       └── utils/             # profit.ts, stripe.ts, email.ts, sentry.ts
├── docs/
└── docker-compose.yml
```

## 3. Security & Role-Based Access Control (RBAC)
1. **Public Data Isolation**: `GET /api/vehicles/public` and `GET /api/vehicles/public/:slug` execute `sanitizeVehicleForPublic()` to strip `acquisitionCost`, `acquisitionSource`, `acquisitionNotes`, `reconditioningBudget`, expenses, and internal relations before leaving the server.
2. **Staff JWT + Policy Enforcement**: Protected endpoints require a valid Strapi `users-permissions` JWT AND pass `global::require-staff-role`, which re-queries the authoritative database user record to verify `!blocked`, `isActiveStaff !== false`, and `staffRole` membership:
   - `owner`: Full access including staff/RBAC management and sale cancellation.
   - `sales_manager`: Enquiries, test drives, reservations, payments, sales completion, CMS, reports.
   - `inventory_manager`: Vehicle CRUD, acquisition costs, vehicle expenses, reports.
   - `accountant`: Expenses, payments, sales read, reports & CSV export.
   - `staff`: Read-only dashboard & assigned enquiry/test-drive management.
3. **Next.js Route Protection**: `frontend/middleware.ts` enforces `apex_staff_token` cookie presence on `/admin/*` (excluding `/admin/login`), paired with `AdminAuthContext` token verification against `/api/users/me`.

## 4. Transactional Integrity
Critical operations execute inside `strapi.db.transaction(...)`:
- **Reservation Initiation & Confirmation**: Locks vehicle availability (`status === 'available'`), creates `Reservation` + `Payment`, and on Stripe webhook / demo confirmation atomically updates `Payment.status = 'succeeded'`, `Reservation.status = 'active'`, and `Vehicle.status = 'reserved'`.
- **Sale Completion**: Verifies vehicle is not already sold, snapshots `acquisitionCost` + sum of non-cancelled `VehicleExpense` records, computes `netAmountDue`, `grossProfit`, and `profitMarginPercent`, creates `Sale`, marks `Vehicle.status = 'sold'`, converts any active `Reservation` to `converted_to_sale`, and optionally records initial settlement `Payment`.

## 5. Phase 2 Multi-Vendor Marketplace Readiness
Although Phase 1 strictly enforces `ownershipType: 'company_owned'` and links stock to the primary `PartnerDealer` (`APEX-PRIMARY`), the `partner-dealers` table, `ownershipType` enum (`company_owned | partner_consignment`), and `commissionRate` field are already modelled with foreign keys and database indexes so partner consignment inventory can be enabled in Phase 2 without schema rebuilds.
