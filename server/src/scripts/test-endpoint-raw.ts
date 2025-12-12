
import axios from 'axios';

async function run() {
    const url = 'http://15.206.223.0:7000/admin/tms/saas-config';

    // Authorization and Tenant ID taken from previous logs for this Client ID
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': 'Basic sk_b9ff26f02ca8782004b5eeb0e31915e166c878c516108aebd25f1b91eeacd1f1',
        'x-tenant-id': '1cdf55c9-f192-4d39-8cca-204f9f57a81c'
    };

    // User provided payload (Sanitized smart quotes)
    const payload = {
        "tenant": {
            "id": "1cdf55c9-f192-4d39-8cca-204f9f57a81c",
            "name": "Next Gen Fintech",
            "platform": "finance",
            "url": "http://15.206.223.0:7000/",
            "commission_type": "percentage",
            "commission_value": "10"
        },
        "subscription": {
            "plan_id": "1414e182-e7be-4231-acba-d39f9c990dea",
            "plan_name": "Jest Plan 1765370100629",
            "status": "active",
            "start_date": "2025-07-25",
            "expiry_date": "2025-08-25",
            "addons": [
                {
                    "addon_id": "52058eb5-ed6c-44b4-bb50-78fa2cc6f3de",
                    "system_name": "user",
                    "display_name": "Users",
                    "status": "active",
                    "start_date": "2025-07-12",
                    "expiry_date": "2025-08-12",
                    "features": [
                        {
                            "feature_id": "103",
                            "system_name": "invite_users",
                            "display_name": "Invite User",
                            "status": "active",
                            "operations": [
                                {
                                    "name": "invite",
                                    "limit": 5
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    };

    console.log(`Sending Payload to ${url}...`);
    try {
        const response = await axios.post(url, payload, { headers });
        console.log('SUCCESS!');
        console.log('Status:', response.status);
        console.log('Data:', JSON.stringify(response.data, null, 2));
    } catch (error: any) {
        console.log('FAILED!');

        if (error.response) {
            console.log('Status:', error.response.status);
            console.log('Data:', error.response.data);
            console.log('Headers:', error.response.headers);
        } else if (error.request) {
            console.log('No response received:', error.message);
        } else {
            console.log('Error setting up request:', error.message);
        }
    }
}

run();
