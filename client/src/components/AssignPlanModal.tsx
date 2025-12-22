"use client";

import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { toast } from 'react-hot-toast';
import { X, Check } from 'lucide-react';

interface AssignPlanModalProps {
    clientId: string;
    onClose: () => void;
    onSuccess: () => void;
}

interface Plan {
    id: string;
    name: string;
    price: number;
    interval: string;
}

export default function AssignPlanModal({ clientId, onClose, onSuccess, editingSubscription }: AssignPlanModalProps & { editingSubscription?: any }) {
    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        planId: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        status: 'ACTIVE'
    });

    useEffect(() => {
        const fetchPlans = async () => {
            try {
                const res = await api.get('/subscriptions/plans');
                setPlans(res.data);
            } catch (error) {
                console.error(error);
                toast.error('Failed to load plans');
            } finally {
                setLoading(false);
            }
        };
        fetchPlans();

        if (editingSubscription) {
            setFormData({
                planId: editingSubscription.planId,
                startDate: new Date(editingSubscription.startDate).toISOString().split('T')[0],
                endDate: editingSubscription.endDate ? new Date(editingSubscription.endDate).toISOString().split('T')[0] : '',
                status: editingSubscription.status
            });
        }
    }, [editingSubscription]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingSubscription) {
                await api.put(`/clients/${clientId}/subscriptions/${editingSubscription.id}`, {
                    planId: formData.planId,
                    startDate: formData.startDate,
                    endDate: formData.endDate || null,
                    status: formData.status
                });
                toast.success('Subscription updated successfully');
            } else {
                await api.post(`/clients/${clientId}/subscriptions`, {
                    planId: formData.planId,
                    startDate: formData.startDate,
                    endDate: formData.endDate || null,
                    status: formData.status
                });
                toast.success('Plan assigned successfully');
            }
            onSuccess();
        } catch (error: unknown) {
            const msg = (error as any).response?.data?.message || 'Failed to save subscription';
            toast.error(msg);
        }
    };

    if (loading) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">{editingSubscription ? 'Edit Subscription' : 'Assign Subscription Plan'}</h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-gray-900" /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-900">Select Plan</label>
                        <select
                            required
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            value={formData.planId}
                            onChange={(e) => setFormData({ ...formData, planId: e.target.value })}
                        >
                            <option value="">-- Select a Plan --</option>
                            {plans.map(plan => (
                                <option key={plan.id} value={plan.id}>
                                    {plan.name} - ${plan.price}/{plan.interval}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Start Date</label>
                        <input
                            type="date"
                            required
                            min={!editingSubscription ? new Date().toISOString().split('T')[0] : undefined}
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">End Date (Optional)</label>
                        <input
                            type="date"
                            min={formData.startDate}
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            value={formData.endDate}
                            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        />
                    </div>

                    {editingSubscription && (
                        <div>
                            <label className="block text-sm font-medium text-gray-900">Status</label>
                            <select
                                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            >
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="INACTIVE">INACTIVE</option>
                                <option value="EXPIRED">EXPIRED</option>
                            </select>
                        </div>
                    )}

                    <div className="flex justify-end space-x-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 rounded-md text-gray-900 hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center"
                        >
                            <Check className="w-4 h-4 mr-2" /> {editingSubscription ? 'Update' : 'Assign'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
