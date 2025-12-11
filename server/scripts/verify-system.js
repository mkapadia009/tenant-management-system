"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const API_URL = 'http://localhost:3001/api';
let token = '';
let createdClientId = '';
let createdPlanId = '';
function runStep(name, fn) {
    return __awaiter(this, void 0, void 0, function* () {
        process.stdout.write(`TEST: ${name} ... `);
        try {
            yield fn();
            console.log('✅ PASS');
            return true;
        }
        catch (error) {
            console.log('❌ FAIL');
            if (error.response) {
                console.error(`   Status: ${error.response.status}`);
                console.error(`   Data: ${JSON.stringify(error.response.data)}`);
            }
            else {
                console.error(`   Error: ${error.message}`);
            }
            return false;
        }
    });
}
function verify() {
    return __awaiter(this, void 0, void 0, function* () {
        console.log('🚀 Starting System Verification...\n');
        let passed = 0;
        let total = 0;
        // 1. Authentication
        total++;
        const authSuccess = yield runStep('Admin Login', () => __awaiter(this, void 0, void 0, function* () {
            const res = yield axios_1.default.post(`${API_URL}/auth/login`, {
                email: 'admin@example.com',
                password: 'password123'
            });
            token = res.data.token;
            if (!token)
                throw new Error('No token received');
        }));
        if (authSuccess)
            passed++;
        if (!token) {
            console.error('ABORTING: Cannot proceed without authentication.');
            process.exit(1);
        }
        const authHeader = { headers: { Authorization: `Bearer ${token}` } };
        // 2. Subscription Plans
        total++;
        const planSuccess = yield runStep('Create Subscription Plan', () => __awaiter(this, void 0, void 0, function* () {
            const res = yield axios_1.default.post(`${API_URL}/subscriptions/plans`, {
                name: `Test Plan ${Date.now()}`,
                description: 'Automated Test Plan',
                price: 50.00,
                interval: 'MONTHLY'
            }, authHeader);
            createdPlanId = res.data.id;
            if (!createdPlanId)
                throw new Error('No plan ID returned');
        }));
        if (planSuccess)
            passed++;
        // 3. Client Management
        total++;
        const clientSuccess = yield runStep('Create Client', () => __awaiter(this, void 0, void 0, function* () {
            const res = yield axios_1.default.post(`${API_URL}/clients`, {
                name: `Test Client ${Date.now()}`,
                email: `client${Date.now()}@test.com`,
                phone: '123-456-7890',
                address: '123 Test St',
                taxId: 'TAX-123'
            }, authHeader);
            createdClientId = res.data.id;
            if (!createdClientId)
                throw new Error('No client ID returned');
        }));
        if (clientSuccess)
            passed++;
        // 4. Assign Subscription
        if (createdClientId && createdPlanId) {
            total++;
            const subSuccess = yield runStep('Assign Subscription to Client', () => __awaiter(this, void 0, void 0, function* () {
                yield axios_1.default.post(`${API_URL}/clients/${createdClientId}/subscriptions`, {
                    planId: createdPlanId,
                    startDate: new Date().toISOString()
                }, authHeader);
            }));
            if (subSuccess)
                passed++;
        }
        // 5. Ledger Transaction
        if (createdClientId) {
            total++;
            const ledgerSuccess = yield runStep('Record Ledger Transaction', () => __awaiter(this, void 0, void 0, function* () {
                yield axios_1.default.post(`${API_URL}/ledger`, {
                    clientId: createdClientId,
                    description: 'Initial Setup Fee',
                    amount: 100.00,
                    type: 'DEBIT'
                }, authHeader);
            }));
            if (ledgerSuccess)
                passed++;
        }
        // 6. Instance Creation
        total++;
        const instanceSuccess = yield runStep('Provision Instance', () => __awaiter(this, void 0, void 0, function* () {
            yield axios_1.default.post(`${API_URL}/instances`, {
                name: `Instance-${Date.now()}`,
                status: 'PROVISIONING'
            }, authHeader);
        }));
        if (instanceSuccess)
            passed++;
        // 7. Dashboard Metrics
        total++;
        const dashSuccess = yield runStep('Fetch Dashboard Metrics', () => __awaiter(this, void 0, void 0, function* () {
            const res = yield axios_1.default.get(`${API_URL}/dashboard`, authHeader);
            if (typeof res.data.stats.totalClients !== 'number')
                throw new Error('Invalid dashboard stats');
        }));
        if (dashSuccess)
            passed++;
        // 8. Audit Logs
        total++;
        const auditSuccess = yield runStep('Verify Audit Logs', () => __awaiter(this, void 0, void 0, function* () {
            const res = yield axios_1.default.get(`${API_URL}/dashboard/audit-logs`, authHeader);
            if (!Array.isArray(res.data) || res.data.length === 0)
                throw new Error('No audit logs found');
            // Check if our recent actions are logged
            const hasLogin = res.data.some((log) => log.action.includes('login'));
            // Note: Login isn't usually logged by audit middleware since it's in a controller not covered or if middleware applied globally.
            // We applied middleware globally.
            // Let's check for "POST /api/clients"
            const hasClientCreate = res.data.some((log) => log.action.includes('POST /api/clients'));
            if (!hasClientCreate)
                throw new Error('Client creation not found in audit logs');
        }));
        if (auditSuccess)
            passed++;
        console.log('\n----------------------------------------');
        console.log(`SUMMARY: ${passed}/${total} Tests Passed`);
        console.log('----------------------------------------');
    });
}
verify();
