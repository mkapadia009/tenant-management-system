"use client";

import React, { useState, useEffect } from 'react';
import api from '../../../lib/api';
import TransactionModal from '../../../components/TransactionModal';
import PaymentModal from '../../../components/PaymentModal';
import { Plus, CheckCircle, XCircle, Search, Filter, Pencil, Trash, Banknote } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Transaction {
    id: string;
    client: { name: string };
    amount: string;
    type: string;
    method: string;
    status: string;
    description: string;
    transactionDate: string;
    amountPaid?: string;
    balanceDue?: string;
    paymentId?: string;
    providerTransactionId?: string;
}

export default function TransactionsPage() {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [paymentTransaction, setPaymentTransaction] = useState<Transaction | null>(null);
    const [filterStatus, setFilterStatus] = useState('');
    const [filterPaymentId, setFilterPaymentId] = useState('');
    const [filterTransactionId, setFilterTransactionId] = useState('');

    const fetchTransactions = async () => {
        setLoading(true);
        try {
            const queryParams = new URLSearchParams();
            if (filterStatus) queryParams.append('status', filterStatus);
            if (filterPaymentId) queryParams.append('paymentId', filterPaymentId);
            if (filterTransactionId) queryParams.append('providerTransactionId', filterTransactionId);

            const res = await api.get(`/transactions?${queryParams.toString()}`);
            setTransactions(res.data);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load transactions');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchTransactions();
        }, 500); // Debounce search
        return () => clearTimeout(timer);
    }, [filterStatus, filterPaymentId, filterTransactionId]);

    const handleStatusUpdate = async (id: string, newStatus: string) => {
        if (!confirm(`Are you sure you want to mark this transaction as ${newStatus}?`)) return;

        try {
            await api.put(`/transactions/${id}/status`, { status: newStatus });
            toast.success(`Transaction ${newStatus.toLowerCase()}`);
            fetchTransactions();
        } catch (error: unknown) {
            console.error(error);
            toast.error('Failed to update status');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this transaction?')) return;
        try {
            await api.delete(`/transactions/${id}`);
            toast.success('Transaction deleted');
            fetchTransactions();
        } catch (error) {
            console.error(error);
            toast.error('Failed to delete transaction');
        }
    };

    const openEditModal = (transaction: Transaction) => {
        setEditingTransaction(transaction);
        setIsModalOpen(true);
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
                    <p className="text-gray-600">Manage financial records and drafts</p>
                </div>
                <button
                    onClick={() => {
                        setEditingTransaction(null);
                        setIsModalOpen(true);
                    }}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                    <Plus className="w-4 h-4 mr-2" /> New Transaction
                </button>
            </div>

            <div className="mb-6 flex gap-4 flex-wrap">
                <div className="relative">
                    <Filter className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
                    <select
                        className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                    >
                        <option value="">All Statuses</option>
                        <option value="UNPAID">Unpaid</option>
                        <option value="PARTIAL">Partial</option>
                        <option value="PAID">Paid</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>
                </div>
                <div className="relative">
                    <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Filter by Payment ID"
                        className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={filterPaymentId}
                        onChange={(e) => setFilterPaymentId(e.target.value)}
                    />
                </div>
                <div className="relative">
                    <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Filter by Transaction ID"
                        className="pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={filterTransactionId}
                        onChange={(e) => setFilterTransactionId(e.target.value)}
                    />
                </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tenant</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type / Method</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ref IDs</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={7} className="px-6 py-4 text-center">Loading...</td></tr>
                        ) : transactions.length === 0 ? (
                            <tr><td colSpan={7} className="px-6 py-4 text-center text-gray-500">No transactions found</td></tr>
                        ) : (
                            transactions.map((tx) => (
                                <tr key={tx.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {new Date(tx.transactionDate).toLocaleDateString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {tx.client?.name || 'Unknown'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <div className="font-medium">{tx.type}</div>
                                        <div className="text-xs">{tx.method}</div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {tx.paymentId && <div className="text-xs"><span className="font-semibold">Pay ID:</span> {tx.paymentId}</div>}
                                        {tx.providerTransactionId && <div className="text-xs"><span className="font-semibold">Txn ID:</span> {tx.providerTransactionId}</div>}
                                        {!tx.paymentId && !tx.providerTransactionId && <span className="text-xs text-gray-400">-</span>}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={tx.description}>
                                        {tx.description || '-'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-medium">
                                        {['PAYMENT', 'DISCOUNT', 'ADJ_CREDIT'].includes(tx.type) ? (
                                            <span className="text-green-600">+₹{Number(tx.amount).toFixed(2)}</span>
                                        ) : (
                                            <span className="text-red-600">-₹{Number(tx.amount).toFixed(2)}</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-center">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                            ${tx.status === 'PAID' ? 'bg-green-100 text-green-800' :
                                                tx.status === 'PARTIAL' ? 'bg-blue-100 text-blue-800' :
                                                    tx.status === 'UNPAID' ? 'bg-yellow-100 text-yellow-800' :
                                                        'bg-gray-100 text-gray-800'}`}>
                                            {tx.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        {(tx.status === 'UNPAID' || tx.status === 'PARTIAL') && (
                                            <div className="flex justify-end space-x-2">
                                                {tx.status === 'UNPAID' && (
                                                    <button
                                                        onClick={() => openEditModal(tx)}
                                                        className="text-blue-600 hover:text-blue-900"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="w-5 h-5" />
                                                    </button>
                                                )}
                                                {tx.status === 'UNPAID' && (
                                                    <button
                                                        onClick={() => handleDelete(tx.id)}
                                                        className="text-gray-600 hover:text-gray-900"
                                                        title="Delete"
                                                    >
                                                        <Trash className="w-5 h-5" />
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => {
                                                        setPaymentTransaction(tx);
                                                        setIsPaymentModalOpen(true);
                                                    }}
                                                    className="text-green-600 hover:text-green-900"
                                                    title="Record Payment"
                                                >
                                                    <Banknote className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleStatusUpdate(tx.id, 'CANCELLED')}
                                                    className="text-red-600 hover:text-red-900"
                                                    title="Cancel"
                                                >
                                                    <XCircle className="w-5 h-5" />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {isModalOpen && (
                <TransactionModal
                    onClose={() => setIsModalOpen(false)}
                    onSuccess={() => {
                        setIsModalOpen(false);
                        fetchTransactions();
                    }}
                    initialData={editingTransaction}
                />
            )}

            {isPaymentModalOpen && paymentTransaction && (
                <PaymentModal
                    onClose={() => setIsPaymentModalOpen(false)}
                    onSuccess={() => {
                        setIsPaymentModalOpen(false);
                        fetchTransactions();
                    }}
                    transaction={paymentTransaction}
                />
            )}
        </div>
    );
}
