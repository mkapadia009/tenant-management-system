"use client";

import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { toast } from 'react-hot-toast';
import { X, Check } from 'lucide-react';

interface TransactionModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

interface Client {
    id: string;
    name: string;
}

const TRANSACTION_TYPES = [
    { value: 'PAYMENT', label: 'Payment' },
    { value: 'REFUND', label: 'Refund' },
    { value: 'CHARGE', label: 'Charge' },
    { value: 'DISCOUNT', label: 'Discount' },
    { value: 'ADJ_CREDIT', label: 'Adjustment (Credit)' },
    { value: 'ADJ_DEBIT', label: 'Adjustment (Debit)' }
];

const TRANSACTION_METHODS = [
    { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
    { value: 'CASH', label: 'Cash' },
    { value: 'UPI', label: 'UPI' },
    { value: 'CHECK', label: 'Check' },
    { value: 'ONLINE', label: 'Online' },
    { value: 'OTHER', label: 'Other' }
];

export default function TransactionModal({ onClose, onSuccess, initialData }: TransactionModalProps & { initialData?: any }) {
    const [clients, setClients] = useState<Client[]>([]);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        clientId: '',
        amount: '',
        type: 'PAYMENT',
        method: 'BANK_TRANSFER',
        description: ''
    });

    useEffect(() => {
        if (initialData) {
            setFormData({
                clientId: initialData.clientId,
                amount: initialData.amount,
                type: initialData.type,
                method: initialData.method,
                description: initialData.description || ''
            });
        }
    }, [initialData]);

    useEffect(() => {
        const fetchClients = async () => {
            try {
                const res = await api.get('/clients');
                setClients(res.data);
            } catch (error) {
                console.error(error);
                toast.error('Failed to load tenants');
            }
        };
        fetchClients();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (initialData) {
                await api.put(`/transactions/${initialData.id}`, {
                    clientId: formData.clientId,
                    amount: parseFloat(formData.amount),
                    type: formData.type,
                    method: formData.method,
                    description: formData.description
                });
                toast.success('Transaction updated');
            } else {
                await api.post('/transactions', {
                    clientId: formData.clientId,
                    amount: parseFloat(formData.amount),
                    type: formData.type,
                    method: formData.method,
                    description: formData.description
                });
                toast.success('Transaction created');
            }
            onSuccess();
        } catch (error: unknown) {
            const msg = (error as any).response?.data?.message || 'Failed to save transaction';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">{initialData ? 'Edit Transaction' : 'New Transaction'}</h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-gray-900" /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-900">Tenant</label>
                        <select
                            required
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            value={formData.clientId}
                            onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                        >
                            <option value="">-- Select Tenant --</option>
                            {clients.map(client => (
                                <option key={client.id} value={client.id}>
                                    {client.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Amount</label>
                        <input
                            type="number"
                            step="0.01"
                            required
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            value={formData.amount}
                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-900">Type</label>
                            <select
                                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            >
                                {TRANSACTION_TYPES.map(t => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-900">Method</label>
                            <select
                                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                                value={formData.method}
                                onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                            >
                                {TRANSACTION_METHODS.map(m => (
                                    <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Description</label>
                        <textarea
                            rows={3}
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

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
                            disabled={loading}
                            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 flex items-center disabled:opacity-50"
                        >
                            <Check className="w-4 h-4 mr-2" /> {loading ? 'Saving...' : (initialData ? 'Update' : 'Create Transaction')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
