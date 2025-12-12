"use client";

import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { toast } from 'react-hot-toast';
import { Save, Plus, Trash2 } from 'lucide-react';

interface CommissionFormProps {
    clientId: string;
}

export default function CommissionForm({ clientId }: CommissionFormProps) {
    const [loading, setLoading] = useState(true);
    const [config, setConfig] = useState<any>({
        model: 'PER_TRANSACTION',
        type: 'FLAT_PERCENTAGE',
        flatRate: '',
        triggerThreshold: 100,
        slabs: []
    });

    useEffect(() => {
        fetchConfig();
    }, [clientId]);

    const fetchConfig = async () => {
        try {
            const res = await api.get(`/clients/${clientId}/commission`);
            if (res.data) {
                setConfig({
                    ...res.data,
                    slabs: res.data.slabs || []
                });
            }
        } catch (error) {
            console.error('Failed to fetch commission config', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.put(`/clients/${clientId}/commission`, config);
            toast.success('Commission configuration saved');
        } catch (error) {
            toast.error('Failed to save configuration');
        }
    };

    const addSlab = () => {
        setConfig({
            ...config,
            slabs: [...config.slabs, { minAmount: 0, maxAmount: null, value: 0 }]
        });
    };

    const updateSlab = (index: number, field: string, value: any) => {
        const newSlabs = [...config.slabs];
        newSlabs[index] = { ...newSlabs[index], [field]: value };
        setConfig({ ...config, slabs: newSlabs });
    };

    const removeSlab = (index: number) => {
        const newSlabs = config.slabs.filter((_: any, i: number) => i !== index);
        setConfig({ ...config, slabs: newSlabs });
    };

    if (loading) return <div>Loading config...</div>;

    const isTiered = config.type.includes('TIERED');

    return (
        <form onSubmit={handleSave} className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6 space-y-4">
                <h3 className="text-lg font-semibold text-gray-800">Commission Model</h3>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-900">Model</label>
                        <select
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                            value={config.model}
                            onChange={(e) => setConfig({ ...config, model: e.target.value })}
                        >
                            <option value="PER_TRANSACTION">Per Transaction</option>
                            <option value="DEAL_CLOSURE">Deal Closure</option>
                        </select>
                    </div>

                    {config.model === 'DEAL_CLOSURE' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-900">Trigger Threshold (%)</label>
                            <input
                                type="number"
                                className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                                value={config.triggerThreshold || ''}
                                onChange={(e) => setConfig({ ...config, triggerThreshold: Number(e.target.value) })}
                                placeholder="100"
                            />
                        </div>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-900">Commission Type</label>
                    <select
                        className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                        value={config.type}
                        onChange={(e) => setConfig({ ...config, type: e.target.value })}
                    >
                        <option value="FLAT_PERCENTAGE">Flat Percentage</option>
                        <option value="FLAT_FEE">Flat Fee</option>
                        <option value="TIERED_PERCENTAGE">Tiered Percentage</option>
                        <option value="TIERED_FEE">Tiered Fee</option>
                    </select>
                </div>

                {!isTiered && (
                    <div>
                        <label className="block text-sm font-medium text-gray-900">
                            Rate ({config.type.includes('PERCENTAGE') ? '%' : '$'})
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                            value={config.flatRate || ''}
                            onChange={(e) => setConfig({ ...config, flatRate: Number(e.target.value) })}
                        />
                    </div>
                )}

                {isTiered && (
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <label className="block text-sm font-medium text-gray-900">Tier Slabs</label>
                            <button
                                type="button"
                                onClick={addSlab}
                                className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center"
                            >
                                <Plus className="w-4 h-4 mr-1" /> Add Slab
                            </button>
                        </div>
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead>
                                <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-900">Min Amount</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-900">Max Amount</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-900">Value ({config.type.includes('PERCENTAGE') ? '%' : '$'})</th>
                                    <th className="px-4 py-2"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {config.slabs.map((slab: any, index: number) => (
                                    <tr key={index}>
                                        <td className="px-4 py-2">
                                            <input
                                                type="number"
                                                className="w-full border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                                                value={slab.minAmount}
                                                onChange={(e) => updateSlab(index, 'minAmount', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="px-4 py-2">
                                            <input
                                                type="number"
                                                className="w-full border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                                                value={slab.maxAmount || ''}
                                                onChange={(e) => updateSlab(index, 'maxAmount', e.target.value ? Number(e.target.value) : null)}
                                                placeholder="∞"
                                            />
                                        </td>
                                        <td className="px-4 py-2">
                                            <input
                                                type="number"
                                                step="0.01"
                                                className="w-full border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                                                value={slab.value}
                                                onChange={(e) => updateSlab(index, 'value', Number(e.target.value))}
                                            />
                                        </td>
                                        <td className="px-4 py-2 cursor-pointer text-red-600 hover:text-red-800">
                                            <Trash2 className="w-4 h-4" onClick={() => removeSlab(index)} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="flex justify-end pt-4">
                    <button
                        type="submit"
                        className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                    >
                        <Save className="w-4 h-4 mr-2" /> Save Configuration
                    </button>
                </div>
            </div>
        </form>
    );
}
