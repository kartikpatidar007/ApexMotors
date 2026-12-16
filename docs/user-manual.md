# Dealership Staff User Manual

## 1. Accessing the Admin Dashboard
Navigate to `/admin/login` on the website (or click **Staff Portal** in the public header).

Seeded local development staff accounts (default password `ApexStaff2026!`):
- **Owner**: `owner@apexmotors.example.com` — Full system, financial, and staff RBAC access.
- **Sales Manager**: `sales@apexmotors.example.com` — Enquiries, test drives, holds, payments, sales, CMS, reports.
- **Inventory Manager**: `inventory@apexmotors.example.com` — Vehicles, acquisition costs, reconditioning expenses.
- **Accountant**: `finance@apexmotors.example.com` — Vehicle expenses, payment ledger, financial reports & CSV export.

## 2. Managing Vehicle Inventory & Costs (`/admin/inventory`)
1. Click **Add Vehicle** to register a newly acquired car (`in_prep` or `draft` while undergoing inspection).
2. Enter **Stock Number**, **VIN**, specs, asking price, and confidential **Acquisition Cost / Date / Source** (never exposed on the public site).
3. Toggle **Featured on Home** and change status to **Available** once reconditioning and 150-point certification are complete.

## 3. Recording Vehicle Expenses (`/admin/expenses`)
1. Click **Record Vehicle Expense**, select the vehicle, category (`mechanical`, `detailing`, `inspection`, `transport`, etc.), amount, vendor, and invoice number.
2. Approved/paid expenses automatically add to the vehicle's **Total Cost Basis** and recalculate its projected or realized **Gross Profit**.

## 4. Enquiries, Test Drives & Reservations
- **Enquiries (`/admin/enquiries`)**: Update lead status (`new` -> `contacted` -> `qualified` -> `converted`) and record private call notes.
- **Test Drives (`/admin/test-drives`)**: Confirm requested showroom time slots and mark **Licence Verified** on arrival.
- **Reservations (`/admin/reservations`)**: Monitor active 48-hour holds placed via Stripe; release expired holds or issue refunds to automatically restore vehicle availability.

## 5. Completing a Vehicle Sale (`/admin/sales`)
1. Click **Complete Vehicle Sale** and select the vehicle.
2. Any active reservation deposit auto-populates into **Deposit Applied**.
3. Review the live **Acquisition + Expenses + Realized Gross Profit** preview, enter settlement details, and submit.
4. The system transactionally creates the sale, snapshots cost & profit, marks the vehicle `sold`, converts any active hold, and records any initial payment.

## 6. Reports, Website CMS & Staff Management
- **Business Reports (`/admin/reports`)**: Filter by date range, inspect monthly revenue vs. gross profit, and click **Export Sales CSV**.
- **Website CMS (`/admin/cms`)**: Edit dealership contact info, GA4/GTM IDs, homepage hero copy, and buyer guide articles without developer deployments.
- **Staff & RBAC (`/admin/staff`)**: Owners can onboard new team members, assign roles, or disable accounts immediately.
