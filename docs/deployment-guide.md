# Deployment Guide — Apex Motors Platform

Because `frontend/` (Next.js App Router) and `backend/` (Strapi 5) communicate solely over HTTP REST APIs, they can be deployed independently (**Vercel Free Tier** + **AWS Free Tier**) or together via Docker Compose.

---

## 1. Prerequisites
- Node.js `>= 22.0.0` (LTS `22.x`)
- PostgreSQL `15+` or `16+` (for production / Amazon RDS)
- Git repository hosted on GitHub (for Vercel auto-deploy and EC2 cloning)
- Stripe account (optional for live reservation deposit checkout; demo checkout works when `STRIPE_ALLOW_DEMO_CHECKOUT=true`)
- SMTP credentials (optional for live transactional email delivery)

---

## 2. Recommended Free-Tier Cloud Setup: Vercel Hobby + AWS Free Tier

This architecture hosts:
- **Public Website & Staff Admin Portal (`frontend/`)** on **Vercel Hobby (Free Tier)** over HTTPS (`https://<your-app>.vercel.app`)
- **Strapi 5 Backend API (`backend/`)** on **AWS EC2 Free Tier** (`t2.micro` or `t3.micro`, Ubuntu 24.04 LTS, 1 GB RAM + 2 GB swap via `scripts/aws-ec2-setup.sh`)
- **PostgreSQL Database** on **Amazon RDS Free Tier** (`db.t3.micro` or `db.t4g.micro`, Single-AZ, 20 GB `gp2` storage)
- **Media Storage**: AWS S3 Free Tier (5 GB) via `@strapi/provider-upload-aws-s3` (recommended so uploads persist across restarts/redeploys) or local EC2 disk (`UPLOAD_PROVIDER=local`)

> **Important Mixed-Content Proxy Note**: Because Vercel serves your frontend over `https://`, browsers will block direct `http://<EC2-IP>` API calls. Setting `NEXT_PUBLIC_STRAPI_URL=/strapi-proxy` (or leaving it unset on Vercel) and `STRAPI_INTERNAL_URL=http://<EC2_PUBLIC_IP>` causes Next.js to proxy `/strapi-proxy/api/*` and `/uploads/*` server-to-server to EC2 cleanly over HTTPS. Once you attach a custom domain + Let's Encrypt HTTPS to EC2, you can point `NEXT_PUBLIC_STRAPI_URL` directly at `https://api.yourdomain.com`.

### Step A: Set Up an AWS Billing Alarm First
1. Open the AWS Console -> **Billing and Cost Management** -> **Budgets** -> **Create budget** (Zero spend budget or `$1` threshold alert) so you are notified immediately if usage ever approaches paid limits.

### Step B: Provision Amazon RDS PostgreSQL (Free Tier)
1. Open **AWS RDS** -> **Create database** -> **Standard create** -> **PostgreSQL** (`16.x`).
2. **Templates**: choose **Free tier**.
3. **DB instance identifier**: `apex-motors-db`.
4. **Master username**: `apexadmin` (set a strong password).
5. **Instance configuration**: verify **Burstable classes (`db.t3.micro` or `db.t4g.micro`)**, **20 GB gp2**, **Single-AZ** (do NOT enable Multi-AZ or Performance Insights on Free Tier).
6. **Connectivity**: leave **Public access = No**, attach a dedicated VPC security group `apex-rds-sg` allowing inbound **PostgreSQL (TCP 5432)** ONLY from the EC2 security group (`apex-ec2-sg`).
7. **Additional configuration** -> **Initial database name**: `apex_motors`.
8. Copy the RDS **Endpoint** (e.g., `apex-motors-db.xxxxxx.ap-southeast-2.rds.amazonaws.com`).

### Step C: Provision AWS EC2 (`t2.micro` / `t3.micro`) & Bootstrap Strapi 5
1. Open **AWS EC2** -> **Launch instance**:
   - **OS**: Ubuntu Server 24.04 LTS
   - **Instance type**: `t2.micro` or `t3.micro` (Free tier eligible)
   - **Key pair**: Create/download `.pem` key for SSH
   - **Security group (`apex-ec2-sg`)**:
     - SSH (`22`) from **My IP**
     - HTTP (`80`) from `0.0.0.0/0`
     - HTTPS (`443`) from `0.0.0.0/0`
     - Custom TCP (`1337`) optionally from **My IP** (only if debugging Strapi directly without Nginx)
   - **Storage**: `20`–`30 GB gp3` (within 30 GB Free Tier EBS allowance)
2. SSH into your EC2 instance and run the repository bootstrap script:
   ```bash
   ssh -i your-key.pem ubuntu@<EC2_PUBLIC_IP>
   git clone https://github.com/<your-org>/<your-repo>.git OnlineCarShop
   cd OnlineCarShop
   chmod +x scripts/aws-ec2-setup.sh
   ./scripts/aws-ec2-setup.sh
   ```
   `scripts/aws-ec2-setup.sh` creates a **2 GB swap file** (required so `strapi build` does not run out of memory on 1 GB RAM), installs **Node.js 22**, **PM2**, and **Nginx** on port `80 -> 127.0.0.1:1337`.
3. Create `~/OnlineCarShop/backend/.env` with strong generated secrets (`openssl rand -base64 32`):
   ```env
   HOST=0.0.0.0
   PORT=1337
   PUBLIC_URL=http://<EC2_PUBLIC_IP>
   FRONTEND_URL=https://<your-vercel-project>.vercel.app
   ALLOW_LAN_CORS=true

   APP_KEYS=<key1>,<key2>,<key3>,<key4>
   API_TOKEN_SALT=<random-base64>
   ADMIN_JWT_SECRET=<random-base64>
   TRANSFER_TOKEN_SALT=<random-base64>
   JWT_SECRET=<random-base64>
   ENCRYPTION_KEY=<random-base64>

   DATABASE_CLIENT=postgres
   DATABASE_HOST=<RDS_ENDPOINT>
   DATABASE_PORT=5432
   DATABASE_NAME=apex_motors
   DATABASE_USERNAME=apexadmin
   DATABASE_PASSWORD=<RDS_PASSWORD>
   DATABASE_SSL=true
   DATABASE_SSL_REJECT_UNAUTHORIZED=false

   # Storage: use aws-s3 (Free Tier 5 GB) or local
   UPLOAD_PROVIDER=local
   # UPLOAD_PROVIDER=aws-s3
   # AWS_ACCESS_KEY_ID=
   # AWS_ACCESS_SECRET=
   # AWS_REGION=ap-southeast-2
   # AWS_BUCKET=apex-motors-media

   STRIPE_SECRET_KEY=
   STRIPE_WEBHOOK_SECRET=
   STRIPE_ALLOW_DEMO_CHECKOUT=true

   SMTP_HOST=
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=
   SMTP_PASS=
   EMAIL_FROM=noreply@apexmotors.example.com

   REVALIDATE_SECRET=<shared-revalidate-secret>
   SEED_ON_BOOT=true
   ```
   *(Set `SEED_ON_BOOT=false` after the initial seed completes so staff edits aren't overwritten on restarts, or keep `true` if `seedIfEmpty` only inserts missing records.)*
4. Install, build, and launch Strapi with PM2:
   ```bash
   cd ~/OnlineCarShop/backend
   npm ci
   NODE_OPTIONS="--max-old-space-size=1536" npm run build
   pm2 start npm --name apex-strapi -- run start
   pm2 save
   pm2 startup
   ```
5. Verify Strapi responds via Nginx:
   ```bash
   curl http://localhost/api/vehicles/public
   ```

### Step D: Deploy `frontend/` to Vercel (Free Hobby Tier)
1. Push your repository to GitHub:
   ```bash
   git add .
   git commit -m "Prepare Vercel and AWS Free Tier deployment"
   git remote add origin https://github.com/<your-org>/<your-repo>.git
   git push -u origin main
   ```
2. Log in to [vercel.com](https://vercel.com) -> **Add New... -> Project** -> import your GitHub repository.
3. Set **Root Directory** to `frontend` (leave Build Command as `npm run build` / Next.js default).
4. Add **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_STRAPI_URL` = `/strapi-proxy`
   - `STRAPI_INTERNAL_URL` = `http://<EC2_PUBLIC_IP>` *(uses Nginx port 80; update to `https://api.yourdomain.com` once HTTPS is enabled)*
   - `NEXT_PUBLIC_SITE_URL` = `https://<your-vercel-project>.vercel.app`
   - `REVALIDATE_SECRET` = `<same-shared-revalidate-secret-as-backend>`
   - Optional: `NEXT_PUBLIC_GA4_ID`, `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_DSN`
5. Click **Deploy**.
6. Once deployed, verify `backend/.env` has `FRONTEND_URL` set to your exact `https://<your-vercel-project>.vercel.app` URL (note `backend/config/middlewares.ts` also permits `*.vercel.app` origins while `ALLOW_LAN_CORS !== 'false'`), then restart Strapi (`pm2 restart apex-strapi`) if you changed `FRONTEND_URL`.

---

## 3. Deploying Locally/Self-Hosted with Docker Compose (PostgreSQL + Strapi + Next.js)
1. Generate strong Strapi secrets for `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, and `ENCRYPTION_KEY`.
2. Configure environment variables or edit `docker-compose.yml`.
3. Launch the stack:
   ```bash
   docker compose up -d --build
   ```
   - Frontend: `http://localhost:3000`
   - Strapi API & Admin: `http://localhost:1337`
   - PostgreSQL: `localhost:5432`

---

## 4. Stripe Webhook Configuration (Production)
When live Stripe payments are enabled, configure a Webhook endpoint in the Stripe Dashboard pointing to:
- `https://<your-vercel-project>.vercel.app/strapi-proxy/api/payments/stripe-webhook` (or `https://api.your-dealership-domain.com/api/payments/stripe-webhook`)

Subscribe to:
- `checkout.session.completed`
- `payment_intent.payment_failed`

---

## 5. Security Checklist Before Go-Live
- Change the default seeded staff password (`STAFF_SEED_PASSWORD` or update passwords in `/admin/staff`).
- Set `STRIPE_ALLOW_DEMO_CHECKOUT=false` in production when live/test Stripe keys are configured.
- Lock `ALLOW_LAN_CORS=false` in `backend/.env` once you assign a custom domain to `FRONTEND_URL` so only your exact dealership domain is allowed by CORS.
- Enable HTTPS/TLS termination (`certbot --nginx`) on EC2 when a custom domain is attached.
