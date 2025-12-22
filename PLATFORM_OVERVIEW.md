# Platform Overview: Tenant Management System

## What is this platform?
This Tenant Management System (TMS) is a dashboard for administrators to manage their B2B customers ("Tenants") who use your SaaS product (e.g., an e-commerce platform). Think of it as the "Control Center" for your business operations.

## Key Features

### 1. Tenant Management (Clients)
- **Central Database:** View all your customers in one place.
- **Onboarding:** Create new accounts for businesses signing up for your service.
- **Status Control:** Instantly activate or deactivate a customer's access. If a customer stops paying, you can disable their account here, and it will automatically lock their store.

### 2. Billing & Subscriptions
- **Plans:** Manage different tiers of service (e.g., "Growth", "Enterprise").
- **Add-ons:** Assign extra features (e.g., "Advanced Analytics", "Priority Support") to specific customers.
- **Dates:** Track when subscriptions start and end. The system knows when a plan expires.

### 3. Financial Ledger & Payments
- **Invoicing:** The system tracks how much each customer owes based on their plan or usage.
- **Smart Payments:** When you record a payment (via Bank Transfer, Check, or Online), the system automatically applies it to their oldest unpaid bills ("First-In, First-Out").
- **History:** View a complete statement of account for every customer, just like a bank statement.

### 4. Instance Management (DevOps)
- **Cloud Resources:** Track which server or IP address handles which customer.
- **Status:** See if their dedicated server is Running, Provisioning, or Stopped.

### 5. Automated Syncing
- **No Manual Work:** When you change a setting here (like upgrading a plan), the system talks to the customer's actual store/software and updates it instantly. No need to login to multiple places.

## How to Use

### Adding a New Customer
1. Go to **Tenants** -> **New Tenant**.
2. Enter their Company Name and Email.
3. Click Create. The system generates API keys they will need.

### Extending a Subscription
1. Click on the Customer's name.
2. Go to the **Overview** tab.
3. In the "Subscriptions" card, click "+ Assign Plan" or edit the existing one.
4. Set the new dates and save.

### Recording a Payment
1. Go to the **Finance** tab in the Customer profile.
2. Click **Record Payment**.
3. Enter the amount received and the method (e.g., "Wire Transfer").
4. The system will automatically mark their oldest invoices as PAID.

## Support
For technical issues, please contact the DevOps team or refer to the *Technical Documentation*.
