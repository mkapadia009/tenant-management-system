import axios from 'axios';

const API_URL = 'http://localhost:3001/api';
let token = '';
let createdClientId = '';
let createdPlanId = '';

async function runStep(name: string, fn: () => Promise<void>) {
    process.stdout.write(`TEST: ${name} ... `);
    try {
        await fn();
        console.log('✅ PASS');
        return true;
    } catch (error: any) {
        console.log('❌ FAIL');
        if (error.response) {
            console.error(`   Status: ${error.response.status}`);
            console.error(`   Data: ${JSON.stringify(error.response.data)}`);
        } else {
            console.error(`   Error: ${error.message}`);
        }
        return false;
    }
}

async function verify() {
    console.log('🚀 Starting System Verification...\n');
    let passed = 0;
    let total = 0;

    // 1. Authentication
    total++;
    const authSuccess = await runStep('Admin Login', async () => {
        const res = await axios.post(`${API_URL}/auth/login`, {
            email: 'admin@example.com',
            password: 'password123'
        });
        token = res.data.token;
        if (!token) throw new Error('No token received');
    });
    if (authSuccess) passed++;

    if (!token) {
        console.error('ABORTING: Cannot proceed without authentication.');
        process.exit(1);
    }

    const authHeader = { headers: { Authorization: `Bearer ${token}` } };

    // 2. Subscription Plans
    total++;
    const planSuccess = await runStep('Create Subscription Plan', async () => {
        const res = await axios.post(`${API_URL}/subscriptions/plans`, {
            name: `Test Plan ${Date.now()}`,
            description: 'Automated Test Plan',
            price: 50.00,
            interval: 'MONTHLY'
        }, authHeader);
        createdPlanId = res.data.id;
        if (!createdPlanId) throw new Error('No plan ID returned');
    });
    if (planSuccess) passed++;

    // 3. Client Management
    total++;
    const clientSuccess = await runStep('Create Client', async () => {
        const res = await axios.post(`${API_URL}/clients`, {
            name: `Test Client ${Date.now()}`,
            email: `client${Date.now()}@test.com`,
            phone: '123-456-7890',
            address: '123 Test St',
            taxId: 'TAX-123'
        }, authHeader);
        createdClientId = res.data.id;
        if (!createdClientId) throw new Error('No client ID returned');
    });
    if (clientSuccess) passed++;

    // 4. Assign Subscription
    if (createdClientId && createdPlanId) {
        total++;
        const subSuccess = await runStep('Assign Subscription to Client', async () => {
            await axios.post(`${API_URL}/clients/${createdClientId}/subscriptions`, {
                planId: createdPlanId,
                startDate: new Date().toISOString()
            }, authHeader);
        });
        if (subSuccess) passed++;
    }

    // 5. Ledger Transaction
    if (createdClientId) {
        total++;
        const ledgerSuccess = await runStep('Record Ledger Transaction', async () => {
            await axios.post(`${API_URL}/ledger`, {
                clientId: createdClientId,
                description: 'Initial Setup Fee',
                amount: 100.00,
                type: 'DEBIT'
            }, authHeader);
        });
        if (ledgerSuccess) passed++;
    }

    // 6. Instance Creation
    total++;
    const instanceSuccess = await runStep('Provision Instance', async () => {
        await axios.post(`${API_URL}/instances`, {
            name: `Instance-${Date.now()}`,
            status: 'PROVISIONING'
        }, authHeader);
    });
    if (instanceSuccess) passed++;

    // 7. Dashboard Metrics
    total++;
    const dashSuccess = await runStep('Fetch Dashboard Metrics', async () => {
        const res = await axios.get(`${API_URL}/dashboard`, authHeader);
        if (typeof res.data.stats.totalClients !== 'number') throw new Error('Invalid dashboard stats');
    });
    if (dashSuccess) passed++;

    // 8. Audit Logs
    total++;
    const auditSuccess = await runStep('Verify Audit Logs', async () => {
        const res = await axios.get(`${API_URL}/dashboard/audit-logs`, authHeader);
        if (!Array.isArray(res.data) || res.data.length === 0) throw new Error('No audit logs found');
        // Check if our recent actions are logged
        const hasLogin = res.data.some((log: any) => log.action.includes('login'));
        // Note: Login isn't usually logged by audit middleware since it's in a controller not covered or if middleware applied globally.
        // We applied middleware globally.
        // Let's check for "POST /api/clients"
        const hasClientCreate = res.data.some((log: any) => log.action.includes('POST /api/clients'));

        if (!hasClientCreate) throw new Error('Client creation not found in audit logs');
    });
    if (auditSuccess) passed++;

    console.log('\n----------------------------------------');
    console.log(`SUMMARY: ${passed}/${total} Tests Passed`);
    console.log('----------------------------------------');
}

verify();
