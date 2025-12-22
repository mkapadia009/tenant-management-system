import React, { useState } from 'react';
import { X, Loader2, Banknote, AlertCircle } from 'lucide-react';
import api from '../lib/api';
import { toast } from 'react-hot-toast';

interface LedgerPaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    clientId: string;
    onSuccess: () => void;
}

export default function LedgerPaymentModal({ isOpen, onClose, clientId, onSuccess }: LedgerPaymentModalProps) {
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('ONLINE');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!amount || Number(amount) <= 0) {
            setError('Please enter a valid amount');
            return;
        }

        setLoading(true);

        try {
            await api.post(`/clients/${clientId}/ledger`, {
                amount: Number(amount),
                method,
                description: description || 'Manual Payment'
            });

            toast.success('Payment recorded and reconciled!');
            setAmount('');
            setDescription('');
            onSuccess();
            onClose();
        } catch (err: any) {
            console.error('Payment Error:', err);
            setError(err.response?.data?.message || 'Failed to record payment');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
                <div className="flex justify-between items-center mb-4 border-b pb-3">
                    <h3 className="text-xl font-bold text-gray-900 flex items-center">
                        <Banknote className="w-5 h-5 mr-2 text-green-600" />
                        Record Payment
                    </h3>
                    <button onClick={onClose}><X className="w-5 h-5 text-gray-500 hover:text-gray-700" /></button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                        <div className="p-3 text-sm bg-red-50 text-red-600 rounded flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            {error}
                        </div>
                    )}

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Payment Amount</label>
                        <div className="mt-1 relative rounded-md shadow-sm">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <span className="text-gray-500 sm:text-sm">₹</span>
                            </div>
                            <input
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                className="block w-full pl-7 pr-12 sm:text-lg border-gray-300 rounded-md py-2 focus:ring-indigo-500 focus:border-indigo-500 border"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            This amount will be automatically applied to the oldest open invoices (FIFO).
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Payment Method</label>
                        <select
                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md border"
                            value={method}
                            onChange={(e) => setMethod(e.target.value)}
                        >
                            <option value="ONLINE">Online / Card</option>
                            <option value="BANK_TRANSFER">Bank Transfer / NEFT</option>
                            <option value="UPI">UPI</option>
                            <option value="CASH">Cash</option>
                            <option value="CHECK">Check</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-900">Description (Optional)</label>
                        <textarea
                            rows={3}
                            placeholder="e.g. Received via PhonePe"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="mt-1 block w-full shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm border border-gray-300 rounded-md p-2"
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-4 border-t mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium"
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center font-medium disabled:opacity-50"
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processing...
                                </>
                            ) : (
                                <>
                                    Record & Reconcile
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
