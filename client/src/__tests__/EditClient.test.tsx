import '@testing-library/jest-dom'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import EditClientPage from '../app/dashboard/clients/[id]/edit/page'

// Mock useRouter
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
    useRouter() {
        return {
            push: mockPush,
            replace: jest.fn(),
        };
    },
    useParams() {
        return { id: '123' };
    },
}));

// Mock API
import api from '../lib/api';
jest.mock('../lib/api', () => ({
    get: jest.fn(),
    put: jest.fn(),
    post: jest.fn(),
    interceptors: {
        request: { use: jest.fn() }
    }
}));

// Mock React.use for params
jest.spyOn(require('react'), 'use').mockImplementation(() => ({ id: '123' }));

describe('EditClientPage', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders edit form with fetched data', async () => {
        (api.get as jest.Mock).mockResolvedValue({
            data: {
                name: 'Existing Client',
                email: 'existing@example.com',
                phone: '555-1234',
                address: 'Old Address',
                taxId: 'TAX-OLD'
            }
        });

        render(<EditClientPage params={{ id: '123' }} />)

        await waitFor(() => {
            expect(screen.getByDisplayValue('Existing Client')).toBeInTheDocument();
        });

        expect(screen.getByDisplayValue('existing@example.com')).toBeInTheDocument();
    });

    it('submits updated data', async () => {
        (api.get as jest.Mock).mockResolvedValue({
            data: {
                name: 'Existing Client',
                email: 'existing@example.com'
            }
        });
        (api.put as jest.Mock).mockResolvedValue({ data: {} });

        render(<EditClientPage params={{ id: '123' }} />)

        await waitFor(() => {
            expect(screen.getByDisplayValue('Existing Client')).toBeInTheDocument();
        });

        const nameInput = screen.getByDisplayValue('Existing Client');
        fireEvent.change(nameInput, { target: { value: 'Updated Client' } });

        const saveButton = screen.getByRole('button', { name: /Save Changes/i });
        fireEvent.click(saveButton);

        await waitFor(() => {
            expect(api.put).toHaveBeenCalledWith('/clients/123', expect.objectContaining({
                name: 'Updated Client'
            }));
            expect(mockPush).toHaveBeenCalledWith('/dashboard/clients');
        });
    })
})
