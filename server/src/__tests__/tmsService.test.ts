import axios from 'axios';
import { Client } from '@prisma/client'; // Added Client import

describe('TMS Service', () => {
    let syncClientStatus: any; // Declared here
    let mockCreate: jest.Mock; // Declared here
    let mockedAxios: jest.Mocked<typeof axios>; // Declared here

    const mockClient = {
        id: 'client-123',
        name: 'Test Client',
        email: 'test@example.com',
        phone: '1234567890',
        status: 'INACTIVE'
    } as any;

    beforeEach(() => {
        jest.resetModules(); // Important: Clears the module cache so tmsService is re-evaluated

        mockCreate = jest.fn(); // Initialized here

        // Mock Prisma Client BEFORE importing the service
        jest.mock('@prisma/client', () => ({
            PrismaClient: jest.fn(() => ({
                auditLog: {
                    create: mockCreate
                }
            }))
        }));

        // Mock Axios
        jest.mock('axios');
        mockedAxios = require('axios') as jest.Mocked<typeof axios>; // Assigned here

        // Set env vars
        process.env.EXTERNAL_TMS_API_URL = 'http://mock-api.com';
        process.env.TMS_SECRET_KEY = 'secret';

        // Dynamic import of the service
        // This causes 'new PrismaClient()' to run using our fresh mock
        const serviceModule = require('../services/tmsService');
        syncClientStatus = serviceModule.syncClientStatus;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    test('should call external API and log success', async () => {
        mockedAxios.post.mockResolvedValue({ data: {} });

        await syncClientStatus(mockClient);

        expect(mockedAxios.post).toHaveBeenCalledTimes(1);
        expect(mockedAxios.post).toHaveBeenCalledWith(
            'http://mock-api.com',
            {
                tenant_contact: 'test@example.com',
                tenant_status: 'inactive'
            },
            expect.objectContaining({
                headers: expect.objectContaining({
                    'Authorization': 'Basic secret',
                    'x-tenant-id': 'client-123'
                })
            })
        );

        expect(mockCreate).toHaveBeenCalledTimes(1);
        expect(mockCreate).toHaveBeenCalledWith({
            data: {
                action: 'TMS_SYNC_SUCCESS',
                entity: 'CLIENT',
                entityId: 'client-123',
                details: {
                    status: 'INACTIVE',
                    payload: {
                        tenant_contact: 'test@example.com',
                        tenant_status: 'inactive'
                    }
                }
            }
        });
    });

    test('should swallow errors and log failure', async () => {
        mockedAxios.post.mockRejectedValue(new Error('Network Error'));
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

        await expect(syncClientStatus(mockClient)).resolves.not.toThrow();

        expect(consoleSpy).toHaveBeenCalled();
        expect(mockCreate).toHaveBeenCalledWith({
            data: {
                action: 'TMS_SYNC_FAILED',
                entity: 'CLIENT',
                entityId: 'client-123',
                details: {
                    error: 'Network Error',
                    payload: {
                        tenant_contact: 'test@example.com',
                        tenant_status: 'inactive'
                    }
                }
            }
        });

        consoleSpy.mockRestore();
    });

    test('should skip if env vars missing', async () => {
        delete process.env.EXTERNAL_TMS_API_URL;
        await syncClientStatus(mockClient);
        expect(mockedAxios.post).not.toHaveBeenCalled();
        expect(mockCreate).not.toHaveBeenCalled();
    });
});
