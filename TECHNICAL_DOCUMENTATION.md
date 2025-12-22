# Tenant Management System (TMS) - Technical Documentation

## Overview
The TMS is a multi-tenant SaaS management platform designed to handle tenant onboarding, subscription billing, add-on management, and commission calculations. It serves as a central hub for managing downstream SaaS applications (e.g., e-commerce stores) and syncing their configuration and status.

## Architecture

### Backend (`/server`)
- **Runtime:** Node.js + Express
- **Language:** TypeScript
- **Database:** PostgreSQL (managed via Prisma ORM)
- **Authentication:** JWT (JSON Web Tokens)
- **Key Libraries:**
  - `prisma`: Database ORM and migrations.
  - `express`: API framework.
  - `axios`: For external SaaS synchronization.
  - `bcrypt`: Password hashing.
  - `jest`: Testing framework.

### Frontend (`/client`)
- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **UI Library:** Shadcn/UI + Tailwind CSS
- **State Management:** React Hooks + Context
- **Data Fetching:** Axios

## Key Modules

### 1. Authentication & RBAC
- **Endpoints:** `/api/auth/login`, `/api/auth/profile`
- **Roles:** `ADMIN`, `DEVOPS`, `USER`.
- **Middleware:** `authenticateToken`, `requireRole`.

### 2. Client (Tenant) Management
- **Endpoints:** `/api/clients`
- **Functionality:** CRUD operations for tenants.
- **Syncing:** Changes to Client status or config trigger background sync calls to the external SaaS platform defined in `externalApiUrl`.

### 3. Subscriptions & Add-ons
- **Models:** `SubscriptionPlan`, `Addon`, `ClientSubscription`, `ClientAddon`.
- **Logic:**
  - Plans and Add-ons define features and pricing.
  - Assigning a plan/addon creates a record and triggers a sync.
- **Sync Payload:** Includes `plan_id`, `features`, and `expiry`.

### 4. Financial Ledger & FIFO Reconciliation
- **Objective:** Track payments and allocate them to invoices automatically.
- **Components:**
  - `Ledger`: Records Credits (Payments) and Debits (Adjustments).
  - `Transaction`: Records Invoices/Charges (Debits).
  - `TransactionAllocation`: Mapping table between Ledger entries and Transactions.
- **Logic (`reconciliationService.ts`):**
  - Incoming Payment -> Create Ledger Entry (Credit) -> Fetch UNPAID Transactions (Oldest First) -> Allocate amount until exhausted -> Update Statuses (`PARTIAL`/`PAID`).

### 5. Webhooks
- **Endpoint:** `/api/webhooks/transactions`
- **Purpose:** receive real-time transaction data from the external SaaS (e.g., an order placed in a tenant's store).
- **Security:** Validates `x-webhook-secret` header against the tenant's stored secret.
- **Processing:** records the transaction and calculates commission based on the `CommissionConfig`.

## Deployment
- **Database:** PostgreSQL 14+
- **Environment Variables:**
  - `DATABASE_URL`: Connection string.
  - `JWT_SECRET`: Signing key.
  - `PORT`: (Default 3001).

## Testing
- **Unit/Integration:** Run `npm test` in `/server`.
- **Coverage:** Covers Auth, Client CRUD, Subscription flows, and Ledger reconciliation.
