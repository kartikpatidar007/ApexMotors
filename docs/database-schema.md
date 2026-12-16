# Database Schema — Digital Automotive Dealership

All business entities are managed by Strapi 5 (`draftAndPublish: false` for transactional consistency) and backed by PostgreSQL in production with foreign keys and explicit B-tree indexes.

## Entity Relationship Overview

```
partner_dealers (1) ──────< (N) vehicles
vehicles (1) ─────────────< (N) vehicle_expenses >──── (1) up_users (recordedBy)
vehicles (1) ─────────────< (N) enquiries >─────────── (1) up_users (assignedTo)
vehicles (1) ─────────────< (N) test_drives >───────── (1) up_users (assignedTo)
vehicles (1) ─────────────< (N) reservations ─────────< (N) payments
vehicles (1) ─────────────  (1) sales >─────────────── (1) up_users (salesperson)
sales    (1) ─────────────< (N) payments
```

## Tables & Indexes

### 1. `vehicles` (`api::vehicle.vehicle`)
| Column | Type | Constraints / Notes |
|---|---|---|
| `title` | string | Required |
| `slug` | uid | Target: `title`, Required |
| `stock_number` | string | Unique, Required |
| `vin` | string | Unique, Required |
| `make`, `model`, `trim` | string | `make` & `model` required |
| `year`, `mileage` | integer | Required |
| `price`, `original_price` | decimal | `price` required |
| `fuel_type`, `transmission`, `drivetrain`, `body_type`, `condition` | enum | Indexed for showroom filters |
| `status` | enum | `draft \| in_prep \| available \| reserved \| sold \| delivered \| archived` |
| `status_history` | json | Chronological transition audit trail (`fromStatus`, `toStatus`, `changedBy`, `changedAt`, `note`) |
| `ownership_type` | enum | `company_owned \| partner_consignment` (Phase 2 ready) |
| `acquisition_cost`, `reconditioning_budget`, `reservation_deposit_amount` | decimal | Staff-only cost & hold fields |
| `acquisition_date`, `acquisition_source`, `acquisition_notes` | date/text | Staff-only |
- **Indexes**: `idx_vehicles_status`, `idx_vehicles_make_model`, `idx_vehicles_price`, `idx_vehicles_year`, `idx_vehicles_featured_status`, `idx_vehicles_ownership`.

### 2. `vehicle_expenses` (`api::vehicle-expense.vehicle-expense`)
- Tracks per-vehicle expenses (`reconditioning`, `mechanical`, `bodywork`, `detailing`, `inspection`, `registration`, `transport`, `marketing`, `other`).
- Relations: `vehicle` (`manyToOne`), `recordedBy` (`manyToOne` -> `up_users`).
- **Indexes**: `idx_vehicle_expenses_date`, `idx_vehicle_expenses_category`, `idx_vehicle_expenses_status`.

### 3. `enquiries` (`api::enquiry.enquiry`)
- Customer leads (`vehicle_enquiry`, `finance`, `trade_in`, `general`) with `reference_code` (unique), `status` (`new | contacted | qualified | converted | closed`), optional `vehicle`, and `assignedTo`.
- **Indexes**: `idx_enquiries_status`, `idx_enquiries_type`, `idx_enquiries_email`.

### 4. `test_drives` (`api::test-drive.test-drive`)
- Showroom test drive bookings (`booking_code` unique, `preferred_date`, `preferred_time_slot`, `driver_license_verified`, `status`: `pending | confirmed | completed | cancelled | no_show`).
- **Indexes**: `idx_test_drives_status`, `idx_test_drives_date`.

### 5. `reservations` (`api::reservation.reservation`)
- 48-hour vehicle holds (`reservation_code` unique, `deposit_amount`, `currency`, `status`: `pending_payment | active | expired | converted_to_sale | cancelled | refunded`, `expires_at`, `stripe_session_id`, `stripe_payment_intent_id`).
- **Indexes**: `idx_reservations_status`, `idx_reservations_stripe_session`.

### 6. `payments` (`api::payment.payment`)
- Financial ledger (`payment_reference` unique, `payment_type`, `payment_method`, `amount`, `status`: `pending | succeeded | failed | refunded`, `paid_at`, `stripe_payment_intent_id`).
- Relations: `vehicle`, `reservation`, `sale`, `recordedBy`.
- **Indexes**: `idx_payments_status`, `idx_payments_type`, `idx_payments_stripe_intent`, `idx_payments_paid_at`.

### 7. `sales` (`api::sale.sale`)
- Completed vehicle sales (`sale_number` unique, `sale_price`, `discount_amount`, `trade_in_allowance`, `fees_and_taxes`, `deposit_applied`, `net_amount_due`, `sale_date`, `payment_status`, `status`).
- Immutable Profit Snapshot Columns: `acquisition_cost_snapshot`, `total_expenses_snapshot`, `gross_profit`, `profit_margin_percent`.
- **Indexes**: `idx_sales_sale_date`, `idx_sales_status`, `idx_sales_payment_status`.

### 8. `partner_dealers` (`api::partner-dealer.partner-dealer`)
- Phase 2 multi-vendor partner entity (`code` unique, `commission_rate`, `is_active`, `is_primary_company`).

### 9. `customers` (`api::customer.customer`)
- Unified buyer CRM records (`full_name`, `email` unique, `phone`, `address`, `notes`, `source`) auto-upserted from enquiries, test drives, reservations, and sales.
- **Indexes**: `idx_customers_email`, `idx_customers_phone`.

### 10. CMS Tables & Staff Extension
- `site_settings` (Single Type, including `whatsapp_number` and `navigation_links`), `home_pages` (Single Type), `cms_articles` (Collection Type), `cms_pages` (Collection Type for `/p/[slug]`), and `cms_redirects` (Collection Type).
- `up_users` extended with `staff_role`, `full_name`, `phone`, `department`, `is_active_staff`.
