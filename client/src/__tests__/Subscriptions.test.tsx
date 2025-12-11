import '@testing-library/jest-dom'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import SubscriptionsPage from '../app/dashboard/subscriptions/page'
import api from '../lib/api'

// Mock API
jest.mock('../lib/api', () => ({
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    interceptors: {
        request: { use: jest.fn() }
    }
}));

// Mock Toaster
jest.mock('react-hot-toast', () => ({
    toast: {
        success: jest.fn(),
        error: jest.fn()
    }
}));

describe('SubscriptionsPage', () => {
    beforeEach(() => {
        (api.get as jest.Mock).mockClear();
        (api.get as jest.Mock).mockImplementation((url) => {
            if (url === '/subscriptions/plans') {
                return Promise.resolve({ data: [{ id: '1', name: 'Test Plan', price: 10, interval: 'MONTHLY', description: 'desc' }] });
            }
            if (url === '/subscriptions/addons') {
                return Promise.resolve({ data: [{ id: 'a1', name: 'Test Addon', price: 5, description: 'addon desc' }] });
            }
            return Promise.reject(new Error('not found'));
        });
    });

    it('renders plans and addons', async () => {
        render(<SubscriptionsPage />);
        await waitFor(() => {
            expect(screen.getByText('Test Plan')).toBeInTheDocument();
            expect(screen.getByText('₹10')).toBeInTheDocument();
            expect(screen.getByText('Test Addon')).toBeInTheDocument();
        });
    });

    it('opens create plan form', async () => {
        render(<SubscriptionsPage />);
        await waitFor(() => screen.getByText('New Plan'));

        fireEvent.click(screen.getByText('New Plan'));
        expect(screen.getByText('Create New Plan')).toBeInTheDocument();
        expect(screen.getByLabelText('Name')).toBeInTheDocument();
    });
});
