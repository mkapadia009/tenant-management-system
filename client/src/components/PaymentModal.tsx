"use client";

import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { toast } from 'react-hot-toast';
import { X, Check, CreditCard, Banknote } from 'lucide-react';

interface PaymentModalProps {
    onClose: () => void;
    onSuccess: () => void;
    transaction: any;
}

export default function PaymentModal({ onClose, onSuccess, transaction }: PaymentModalProps) {
    const [loading, setLoading] = useState(false);
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('ONLINE');
    const [description, setDescription] = useState('');

    useEffect(() => {
        if (transaction) {
            setAmount(transaction.balanceDue || transaction.amount);
        }
    }, [transaction]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post(`/transactions/${transaction.id}/payment`, {
                amount: parseFloat(amount),
                method,
                description
            });
            toast.success('Payment recorded');
            onSuccess();
        } catch (error: any) {
            const msg = error.response?.data?.message || 'Failed to record payment';
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
                <div className="flex justify-between items-center mb-4 border-b pb-3">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center">
                        <CreditCard className="w-5 h-5 mr-2 text-indigo-600" />
                        Record Payment
                    </h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-gray-500 hover:text-gray-700" /></button>
                </div>

                <div className="mb-6 bg-gray-50 p-4 rounded-md">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Total Amount:</span>
                        <span className="font-medium">₹{Number(transaction.amount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>Already Paid:</span>
                        <span className="font-medium text-green-600">₹{Number(transaction.amountPaid || 0).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold text-gray-900 mt-2 pt-2 border-t border-gray-200">
                        <span>Balance Due:</span>
                        <span className="text-red-600">₹{Number(transaction.balanceDue || transaction.amount).toFixed(2)}</span>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-900">Payment Amount</label>
                        <div className="mt-1 relative rounded-md shadow-sm">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <span className="text-gray-500 sm:text-sm">₹</span>
                            </div>
                            <input
                                type="number"
                                step="0.01"
                                required
                                max={transaction.balanceDue}
                                className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-7 pr-12 sm:text-sm border-gray-300 rounded-md py-2"
                                placeholder="0.00"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Payment Method</label>
                        <select
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                        >
                            <option value="ONLINE">Online</option>
                            <option value="BANK_TRANSFER">Bank Transfer</option>
                            <option value="CASH">Cash</option>
                            <option value="Check">Check</option>
                            <option value="UPI">UPI</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Description (Optional)</label>
                        <textarea
                            rows={2}
                            className="mt-1 block w-full shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border border-gray-300 rounded-md p-2"
                            placeholder="e.g., Partial payment for invoice #123"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading || Number(amount) <= 0}
                            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'Processing...' : (
                                <>
                                    <Banknote className="w-4 h-4 mr-2" />
                                    Pay ₹{amount || '0'}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
