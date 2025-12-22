"use client";

import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';
import { Users, LayoutDashboard, Database, CreditCard, Activity, LogOut, FileText, Receipt } from 'lucide-react';
import Link from 'next/link';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const { user, logout, isLoading } = useAuth();
    const router = useRouter();
    const [showLogoutConfirm, setShowLogoutConfirm] = React.useState(false);

    React.useEffect(() => {
        if (!isLoading && !user) {
            router.push('/login');
        }
    }, [user, isLoading, router]);

    if (isLoading || !user) {
        return <div className="flex h-screen items-center justify-center">Loading...</div>;
    }

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Tenants', href: '/dashboard/clients', icon: Users },
        { name: 'Instances', href: '/dashboard/instances', icon: Database },
        { name: 'Subscriptions', href: '/dashboard/subscriptions', icon: CreditCard },
        { name: 'Transactions', href: '/dashboard/transactions', icon: Receipt },
        { name: 'Ledger', href: '/dashboard/ledger', icon: FileText },
    ];

    if (user.role === 'ADMIN') {
        navigation.push({ name: 'Audit Logs', href: '/dashboard/audit-logs', icon: Activity });
    }

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="w-64 bg-indigo-900 text-white shadow-xl">
                <div className="flex h-16 items-center px-6 font-bold text-xl">
                    TMS
                </div>
                <nav className="mt-6 px-4 space-y-2">
                    {navigation.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-center px-4 py-3 text-gray-300 hover:bg-indigo-800 hover:text-white rounded-md transition-colors"
                        >
                            <item.icon className="mr-3 h-5 w-5" />
                            {item.name}
                        </Link>
                    ))}
                    <button
                        onClick={() => setShowLogoutConfirm(true)}
                        className="flex w-full items-center px-4 py-3 text-gray-300 hover:bg-indigo-800 hover:text-white rounded-md transition-colors mt-auto"
                    >
                        <LogOut className="mr-3 h-5 w-5" />
                        Sign out
                    </button>
                </nav>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="flex h-16 items-center justify-between bg-white px-6 shadow-sm">
                    <h1 className="text-xl font-semibold text-gray-800">Overview</h1>
                    <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-600">Welcome, {user.name}</span>
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                            {user.role}
                        </span>
                    </div>
                </header>
                <main className="flex-1 overflow-auto p-6">
                    {children}
                </main>
            </div>
            {/* Logout Confirmation Modal */}
            {showLogoutConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-xl">
                        <h3 className="text-lg font-bold mb-2 text-gray-900">Confirm Sign Out</h3>
                        <p className="text-gray-600 mb-6">Are you sure you want to sign out?</p>
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setShowLogoutConfirm(false)}
                                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded font-medium"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => logout()}
                                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 font-medium"
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
