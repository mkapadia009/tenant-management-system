"use client";

import React, { useState, useEffect } from 'react';
import api from '../../../../lib/api';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function CreateClientPage() {
    const router = useRouter();
    const [formData, setFormData] = useState({
        name: '', // Contact Person Name
        companyName: '',
        email: '',
        phone: '',
        address: '',
        taxId: '',
        logo: '',
        externalApiUrl: '',
        subscriptionPlanId: '',
        commissionModel: 'PER_TRANSACTION',
        commissionType: 'FLAT_PERCENTAGE',
        commissionFlatRate: '',
        commissionTriggerThreshold: ''
    });
    const [plans, setPlans] = useState<any[]>([]);

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                // Assuming an endpoint exists or we mock it for now if not available
                // simpler to just hardcode or fetch from a known endpoint if exists. 
                // Using a mock list if endpoint fails or just trying to fetch.
                // For now, let's assume /subscription-plans exists or similar, 
                // if not we will handle it.
                // Actually the plan didn't explicitly say we'd create the GET plans endpoint, 
                // checking schema implies they exist.
                // Let's try to fetch, if empty array, user can't select.
                // const res = await api.get('/subscription-plans'); 
                // setPlans(res.data);

                // For this iteration, I'll mock plans if the API isn't ready or just leave empty
                // But better to at least try.
                // Given the instructions, I should ensure it works. 
                // I'll enable the fetch call but wrap in try/catch safely.
                const res = await api.get('/subscriptions/plans');
                setPlans(res.data);
            } catch (err) {
                console.error('Failed to fetch plans', err);
                toast.error('Failed to load subscription plans');
            }
        };
        fetchPlans();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/clients', formData);
            toast.success('Client created successfully');
            router.push('/dashboard/clients');
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Failed to create client';
            toast.error(msg);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/dashboard/clients" className="text-gray-600 hover:text-gray-700">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <h2 className="text-2xl font-bold text-gray-800">New Tenant</h2>
            </div>

            <div className="bg-white rounded-lg shadow p-6 max-w-2xl">
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Info */}
                    <div>
                        <h3 className="text-lg font-medium text-gray-900 border-b pb-2 mb-4">Basic Information</h3>
                        <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                                <label className="block text-sm font-medium text-gray-900">Company Name</label>
                                <input
                                    type="text"
                                    required
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.companyName}
                                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-sm font-medium text-gray-900">Contact Person Name</label>
                                <input
                                    type="text"
                                    required
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900">Email</label>
                                <input
                                    type="email"
                                    required
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900">Phone</label>
                                <input
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="block text-sm font-medium text-gray-900">Address</label>
                                <textarea
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    rows={3}
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900">GST/TIN (Tax ID)</label>
                                <input
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.taxId}
                                    onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900">Brand Logo URL</label>
                                <input
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.logo}
                                    onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                                    placeholder="https://..."
                                />
                            </div>
                            <div className="sm:col-span-2 border-t pt-4 mt-2">
                                <label className="block text-sm font-medium text-gray-900">External SaaS API URL</label>
                                <p className="text-xs text-gray-500 mb-1">Specific URL for this tenant's system (for config sync). Leave empty to use system default.</p>
                                <input
                                    type="text"
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.externalApiUrl}
                                    onChange={(e) => setFormData({ ...formData, externalApiUrl: e.target.value })}
                                    placeholder="http://15.206.223.0:7000"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Subscription */}
                    <div>
                        <h3 className="text-lg font-medium text-gray-900 border-b pb-2 mb-4">Subscription Plan</h3>
                        <div>
                            <label className="block text-sm font-medium text-gray-900">Plan</label>
                            <select
                                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                value={formData.subscriptionPlanId}
                                onChange={(e) => setFormData({ ...formData, subscriptionPlanId: e.target.value })}
                            >
                                <option value="">Select a Plan</option>
                                {plans.map(plan => (
                                    <option key={plan.id} value={plan.id}>{plan.name} - {plan.price} {plan.currency}/{plan.interval}</option>
                                ))}
                            </select>
                            <p className="mt-2 text-sm text-gray-500">
                                If no plans are currently available, you can add them later.
                            </p>
                        </div>
                    </div>

                    {/* Commission Settings */}
                    <div>
                        <h3 className="text-lg font-medium text-gray-900 border-b pb-2 mb-4">Commission Settings</h3>
                        <div className="grid grid-cols-1 gap-y-4 gap-x-4 sm:grid-cols-2">
                            <div>
                                <label className="block text-sm font-medium text-gray-900">Commission Model</label>
                                <select
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.commissionModel}
                                    onChange={(e) => setFormData({ ...formData, commissionModel: e.target.value })}
                                >
                                    <option value="PER_TRANSACTION">Per Transaction</option>
                                    <option value="DEAL_CLOSURE">Deal Closure</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900">Commission Type</label>
                                <select
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.commissionType}
                                    onChange={(e) => setFormData({ ...formData, commissionType: e.target.value })}
                                >
                                    <option value="FLAT_PERCENTAGE">Flat Percentage</option>
                                    <option value="FLAT_FEE">Flat Fee</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900">Rate / Fee Value</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                    value={formData.commissionFlatRate}
                                    onChange={(e) => setFormData({ ...formData, commissionFlatRate: e.target.value })}
                                    placeholder="e.g. 5 or 100"
                                />
                            </div>
                            {formData.commissionModel === 'DEAL_CLOSURE' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-900">Trigger Threshold</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm text-gray-900"
                                        value={formData.commissionTriggerThreshold}
                                        onChange={(e) => setFormData({ ...formData, commissionTriggerThreshold: e.target.value })}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <Link href="/dashboard/clients" className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            Create Tenant
                        </button>
                    </div>
                </form>
            </div >
        </div >
    );
}
