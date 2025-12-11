# Tenant Management System - Technical Documentation

## 1. Executive Summary
The **Tenant Management System (TMS)** is a centralized control plane designed to manage "Investment SaaS" platforms. It allows administrators to onboard investment firms (Tenants), manage their subscription lifecycles, configure feature limits (e.g., Active Deals, Investor Counts), and track financial compliance via automated ledgering and commission tracking.

## 2. System Architecture

The system follows a typical 3-tier architecture:

*   **Frontend**: Next.js 14 (App Router) with Shadcn/UI & Tailwind CSS.
*   **Backend**: Node.js with Express & TypeScript.
*   **Database**: PostgreSQL managed via Prisma ORM.

```mermaid
graph TD
    user[Admin User] -->|HTTPS| fe[Next.js Frontend]
    fe -->|REST API| be[Node.js Backend]
    be -->|Prisma| db[(PostgreSQL)]
    
    subgraph "External Integrations"
        be -->|Push Config| ext_api[External SaaS Platform]
        ext_webhook[External Payment Gateway] -->|Webhook (Commission)| be
    end
```

## 3. Domain Model (Investment SaaS)

The platform is tailored for the Investment domain:

*   **Client (Tenant)**: An Investment Firm (e.g., "CapitalRoute Ventures").
*   **Subscription Plan**: Defines the tier ("Launchpad", "Growth", "Institutional").
    *   *Features*: JSON-based limits (e.g., `deal_limit: 5`, `investor_limit: 100`).
*   **Addons**: Modular capabilities (e.g., "e-KYC Module", "Tax Reporting").
    *   *Features*: Specific operation grants (e.g., `kyc_check: 500`).
*   **Transaction**: Financial records, including subscription payments and **commission charges** from external deal closures.

## 4. Key Features & Implementation Details

### 4.1. Granular Feature Configuration
Plans and Addons utilize a flexible JSON schema in the database (`features` column) to define capabilities.
*   **UI**: Admin can edit this JSON directly in the Dashboard.
*   **Storage**: Stored as structured JSON in Postgres to allow schema-less evolution of product features.

### 4.2. SaaS Configuration Sync (Outbound Integration)
Whenever a tenant's subscription or addon changes, the system **pushes** the new configuration to the External SaaS Platform.

*   **Trigger Points**: Subscription Change, Addon Applied/Removed.
*   **Function**: `syncSaasConfig(clientId)`
*   **Destination**: `POST [EXTERNAL_API_URL]/admin/tms/saas-config`
*   **Payload**:
    ```json
    {
      "tenant": { ... },
      "subscription": {
        "plan": "plan_growth_v1",
        "features": { "deal_limit": 20, ... }
      },
      "addons": [ ... ]
    }
    ```
*   **Audit**: Every sync attempt is logged in `AuditLog`.

### 4.3. Transaction Webhook (Inbound Integration)
The system exposes a secure webhook to receive transaction events from the external platform (e.g., when a deal is closed, and commission is due).

*   **Endpoint**: `POST /api/webhooks/transactions`
*   **Security**: Requires header `x-webhook-secret`.
*   **Logic**:
    1.  Validates Tenant ID.
    2.  Calculates **Commission** (`amount * percentage / 100`).
    3.  Creates a `Transaction` (Status: `DRAFT`) for the Commission amount.
    4.  Stores the full external payload in `metadata` for reference.
    5.  Idempotency: Uses `order_id` as a unique key (`externalId`) to prevent duplicate charges.

**Example Payload:**
```json
{
  "tenant_id": "uuid...",
  "amount": 1000000,
  "percentage": 2.5,
  "order_id": "deal_123_close",
  "config": { ... }
}
```

## 5. Database Schema Key Highlights

### `SubscriptionPlan` & `Addon`
- `features` (Json): Stores the limits/capabilities.
- `systemName` (String): Immutable identifier for code references (e.g., `plan_growth_v1`).

### `Transaction`
- `externalId` (String, Unique): ID from the external system (e.g., `order_id`) to ensure exactly-once processing.
- `metadata` (Json): Stores the raw webhook payload for debugging/auditing.
- `type`: `CHARGE` (for commissions), `PAYMENT` (for wallet credits).

## 6. Setup & Verification

### Prerequisites
- Node.js > 18
- PostgreSQL

### Installation
1.  **Backend**:
    ```bash
    cd server
    npm install
    # Setup .env with DATABASE_URL and WEBHOOK_SECRET
    npx prisma migrate dev
    npx prisma db seed # Seeds "Investment SaaS" data
    npm run dev
    ```
2.  **Frontend**:
    ```bash
    cd client
    npm install
    npm run dev
    ```

### Testing the Webhook
```bash
curl -X POST http://localhost:3001/api/webhooks/transactions \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: your-webhook-secret" \
  -d '{
    "tenant_id": "EXISTING_CLIENT_ID",
    "amount": 50000,
    "percentage": 10,
    "order_id": "test_order_01",
    "payment_collection_id": "pc_123",
    "product_id": "prod_abc",
    "user_id": "u_123",
    "config": {}
  }'
```
Expected: HTTP 200 `{"status": "success"}`. Database has a new Transaction of 5000.
