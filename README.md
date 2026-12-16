# Apex Motors — Digital Automotive Dealership Platform

Production-ready full-stack single-dealer automotive dealership platform built with **Next.js (App Router)**, **Tailwind CSS + shadcn/ui**, **Ant Design**, **Strapi 5**, and **PostgreSQL**.

## Quick Start (Local Development)

### 1. Backend (`backend/` — Strapi 5)
```bash
cd backend
npm install
npm run build
npm run develop
```
Strapi boots at `http://localhost:1337` and automatically seeds dealership settings, CMS pages, staff accounts, 8 sample showroom vehicles, expenses, reservations, enquiries, test drives, and completed sale profit history.

> For PostgreSQL locally or in production, configure `DATABASE_CLIENT=postgres` and connection variables in `backend/.env` (see `backend/.env.example`) or run `docker compose up -d postgres`.

### 2. Frontend (`frontend/` — Public Showroom & Ant Design Admin)
```bash
cd frontend
npm install
npm run dev
```
- **Customer Showroom**: `http://localhost:3000`
- **Staff Admin Dashboard**: `http://localhost:3000/admin` (Login at `/admin/login`)

## Running Automated Tests
```bash
# Backend unit & RBAC policy tests
cd backend && npm test

# Frontend unit & component tests
cd frontend && npm test
```

## Documentation
- [Architecture](docs/architecture.md)
- [Database Schema](docs/database-schema.md)
- [API Documentation](docs/api-documentation.md)
- [Deployment Guide](docs/deployment-guide.md)
- [Staff User Manual](docs/user-manual.md)
