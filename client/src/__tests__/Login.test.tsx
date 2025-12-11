import '@testing-library/jest-dom'
import { render, screen, fireEvent } from '@testing-library/react'
import LoginPage from '../app/login/page'
import { AuthProvider } from '../context/AuthContext'

// Mock useRouter
jest.mock('next/navigation', () => ({
    useRouter() {
        return {
            push: jest.fn(),
            replace: jest.fn(),
        };
    },
}));

// Mock API
jest.mock('../lib/api', () => ({
    post: jest.fn(),
    get: jest.fn(),
    interceptors: {
        request: { use: jest.fn() }
    }
}));

describe('LoginPage', () => {
    it('renders login form', () => {
        render(
            <AuthProvider>
                <LoginPage />
            </AuthProvider>
        )

        expect(screen.getByPlaceholderText('Email address')).toBeInTheDocument()
        expect(screen.getByPlaceholderText('Password')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /Sign in/i })).toBeInTheDocument()
    })

    it('updates input values', () => {
        render(
            <AuthProvider>
                <LoginPage />
            </AuthProvider>
        )

        const emailInput = screen.getByPlaceholderText('Email address') as HTMLInputElement
        const passwordInput = screen.getByPlaceholderText('Password') as HTMLInputElement

        fireEvent.change(emailInput, { target: { value: 'test@test.com' } })
        fireEvent.change(passwordInput, { target: { value: 'password' } })

        expect(emailInput.value).toBe('test@test.com')
        expect(passwordInput.value).toBe('password')
    })
})
