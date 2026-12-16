# API Documentation — Strapi 5 Dealership Backend

Base URL: `http://localhost:1337/api`

Protected endpoints require header:
`Authorization: Bearer <JWT>` (obtained via `POST /api/auth/local`).

---

## 1. Authentication & Staff
| Method | Endpoint | Auth / Roles | Description |
|---|---|---|---|
| `POST` | `/auth/local` | Public | Staff sign-in (`identifier`, `password`) -> `{ jwt, user }` |
| `GET` | `/users/me` | Authenticated | Current authenticated staff profile including `staffRole` |
| `GET` | `/staff/users` | `owner` | List all staff accounts |
| `POST` | `/staff/users` | `owner` | Create staff account with `staffRole` |
| `PUT` | `/staff/users/:id` | `owner` | Update staff role or active/blocked status |

## 2. Public Customer Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/vehicles/public` | Filterable public inventory (`search`, `make`, `bodyType`, `fuelType`, `transmission`, `minPrice`, `maxPrice`, `sort`, `page`, `pageSize`). Strips acquisition cost & profit fields. |
| `GET` | `/vehicles/public/:slug` | Single public vehicle detail by `slug` or `documentId`. |
| `GET` | `/cms/public` | Combined `siteSetting`, `homePage`, published `cms-articles`, `cms-pages`, and active `cms-redirects`. |
| `GET` | `/cms-articles/public/:slug` | Single published buyer guide article by slug. |
| `GET` | `/cms-pages/public/:slug` | Single published dynamic CMS page by slug. |
| `POST` | `/enquiries/submit` | Submit customer enquiry (`customerName`, `customerEmail`, `customerPhone`, `enquiryType`, `message`, optional `vehicleDocumentId`). |
| `POST` | `/test-drives/book` | Book showroom test drive (`vehicleDocumentId`, `customerName`, `customerEmail`, `customerPhone`, `preferredDate`, `preferredTimeSlot`). |
| `POST` | `/reservations/checkout` | Initiate Stripe (or local demo) refundable deposit checkout inside DB transaction. |
| `POST` | `/reservations/confirm-demo` | Confirm local demo deposit when `STRIPE_SECRET_KEY` is unset (`reservationCode`). |
| `GET` | `/reservations/status/:code` | Public reservation hold status lookup. |
| `POST` | `/payments/stripe-webhook` | Stripe webhook handler (`checkout.session.completed`, `payment_intent.payment_failed`). |

## 3. Admin Inventory & Expenses
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/vehicles/admin` | All staff | Full inventory with `totalExpenses` and `profitSummary`. |
| `GET` | `/vehicles/admin/:id` | All staff | Detailed vehicle record including expenses, leads, reservation, sale. |
| `POST` | `/vehicles/admin` | `owner`, `inventory_manager` | Add company-owned vehicle. |
| `PUT` | `/vehicles/admin/:id` | `owner`, `inventory_manager`, `sales_manager` | Update vehicle specs, status, or acquisition cost. |
| `DELETE` | `/vehicles/admin/:id` | `owner`, `inventory_manager` | Delete vehicle (blocked with `409` if sold or actively reserved). |
| `GET` | `/vehicle-expenses` | All staff | Filterable vehicle expense ledger (`vehicleDocumentId`, `category`, `status`, `from`, `to`). |
| `POST` | `/vehicle-expenses` | `owner`, `inventory_manager`, `accountant` | Record expense linked to a vehicle. |
| `PUT` | `/vehicle-expenses/:id` | `owner`, `inventory_manager`, `accountant` | Update expense entry. |
| `DELETE` | `/vehicle-expenses/:id` | `owner`, `inventory_manager`, `accountant` | Delete expense entry. |

## 4. Leads, Holds, Payments & Sales
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/enquiries` | `owner`, `sales_manager`, `staff` | List customer enquiries. |
| `PUT` | `/enquiries/:id` | `owner`, `sales_manager`, `staff` | Update status, internal notes, or assignee. |
| `GET` | `/test-drives` | `owner`, `sales_manager`, `staff` | List test drive appointments. |
| `PUT` | `/test-drives/:id` | `owner`, `sales_manager`, `staff` | Confirm/complete/cancel booking or verify driver licence. |
| `GET` | `/reservations` | `owner`, `sales_manager`, `accountant`, `staff` | List vehicle reservations. |
| `PUT` | `/reservations/:id` | `owner`, `sales_manager` | Release/cancel/refund hold and restore vehicle to `available`. |
| `GET` | `/payments` | `owner`, `sales_manager`, `accountant` | List deposits & payments. |
| `POST` | `/payments` | `owner`, `sales_manager`, `accountant` | Record manual payment and auto-sync `Sale.paymentStatus`. |
| `GET` | `/sales` | `owner`, `sales_manager`, `accountant`, `staff` | List sales with snapshotted cost & gross profit. |
| `POST` | `/sales/complete` | `owner`, `sales_manager` | Atomically complete sale, snapshot profit, mark vehicle `sold`. |
| `PUT` | `/sales/:id/cancel` | `owner` | Cancel sale and return vehicle to `available`. |

## 5. Reports & CMS Management
| Method | Endpoint | Roles | Description |
|---|---|---|---|
| `GET` | `/reports/overview` | All staff | KPIs, monthly revenue/profit, inventory status mix, expense breakdown, per-vehicle profit table. |
| `GET` | `/reports/export-sales-csv` | `owner`, `sales_manager`, `accountant` | Download CSV sales & gross profit report. |
| `PUT` | `/site-setting` | `owner`, `sales_manager` | Update dealership branding, WhatsApp, hours, deposit amount, GA4/GTM/SEO. |
| `PUT` | `/home-page` | `owner`, `sales_manager` | Update public homepage hero, copy, testimonials, FAQs. |
| `GET/POST/PUT/DELETE` | `/cms-articles/admin` | `owner`, `sales_manager` | Manage buyer guide articles. |
| `GET/POST/PUT/DELETE` | `/cms-pages/admin` | `owner`, `sales_manager` | Manage dynamic CMS pages (`/p/[slug]`). |
| `GET/POST/DELETE` | `/cms-redirects/admin` | `owner`, `sales_manager` | Manage SEO URL redirects. |
| `GET/POST/PUT` | `/customers` | `owner`, `sales_manager`, `accountant`, `staff` | Manage unified Customer CRM directory. |
| `POST` | `/upload` | Authenticated staff | Upload images to Strapi Media Library (or S3 when `UPLOAD_PROVIDER=aws-s3`). |
