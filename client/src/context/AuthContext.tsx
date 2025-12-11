"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';
import { useRouter } from 'next/navigation';

interface User {
    id: string;
    email: string;
    name: string;
    role: string;
}

interface AuthContextType {
    user: User | null;
    login: (token: string, user: User) => void;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        if (token && storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setIsLoading(false);
    }, []);

    const login = (token: string, userData: User) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
        router.push('/dashboard');
    };

    const logout = async (reason = 'USER_INITIATED') => {
        try {
            // Attempt to notify backend
            await api.post('/auth/logout', { reason });
        } catch (error) {
            console.error('Logout failed', error);
        }
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        router.push('/login');
    };

    // Idle Detection
    useEffect(() => {
        let timeoutId: NodeJS.Timeout;
        const TIMEOUT_DURATION = 15 * 60 * 1000; // 15 minutes

        const handleActivity = () => {
            if (!user) return; // Only track if logged in
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                console.log('User idle timeout');
                logout('IDLE_TIMEOUT');
            }, TIMEOUT_DURATION);
        };

        const events = ['mousemove', 'keydown', 'click', 'scroll'];

        if (user) {
            // Initial start
            handleActivity();

            events.forEach(event => {
                window.addEventListener(event, handleActivity);
            });
        }

        return () => {
            clearTimeout(timeoutId);
            events.forEach(event => {
                window.removeEventListener(event, handleActivity);
            });
        };
    }, [user]); // Re-run when user changes (login/logout)

    return (
        <AuthContext.Provider value={{ user, login, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
