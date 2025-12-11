"use client";

import React, { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { Plus, Check, Star } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function SubscriptionsPage() {
    const [plans, setPlans] = useState<any[]>([]);
    const [addons, setAddons] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [showCreatePlan, setShowCreatePlan] = useState(false);
    const [editingPlan, setEditingPlan] = useState<any>(null);
    const [planForm, setPlanForm] = useState({ name: '', systemName: '', description: '', price: '', interval: 'MONTHLY', features: '' });

    const [showCreateAddon, setShowCreateAddon] = useState(false);
    const [editingAddon, setEditingAddon] = useState<any>(null);
    const [addonForm, setAddonForm] = useState({ name: '', systemName: '', description: '', price: '', features: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [plansRes, addonsRes] = await Promise.all([
                api.get('/subscriptions/plans'),
                api.get('/subscriptions/addons')
            ]);
            setPlans(plansRes.data);
            setAddons(addonsRes.data);
        } catch (error) {
            console.error('Failed to fetch subscription data', error);
            toast.error('Failed to fetch data');
        } finally {
            setLoading(false);
        }
    };

    const isValidJson = (str: string) => {
        if (!str) return true; // Empty is valid (null)
        try {
            JSON.parse(str);
            return true;
        } catch (e) {
            return false;
        }
    };

    // --- PLANS ---

    const handleCreatePlan = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!isValidJson(planForm.features)) {
                toast.error('Invalid JSON in Features Config');
                return;
            }
            const payload = {
                ...planForm,
                features: planForm.features ? JSON.parse(planForm.features) : null
            };
            await api.post('/subscriptions/plans', payload);
            toast.success('Plan created successfully');
            setShowCreatePlan(false);
            setPlanForm({ name: '', systemName: '', description: '', price: '', interval: 'MONTHLY', features: '' });
            fetchData();
        } catch (error) {
            toast.error('Failed to create plan');
        }
    };

    const handleUpdatePlan = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingPlan) return;
        try {
            if (!isValidJson(planForm.features)) {
                toast.error('Invalid JSON in Features Config');
                return;
            }
            const payload = {
                ...planForm,
                features: planForm.features ? JSON.parse(planForm.features) : null
            };
            await api.put(`/subscriptions/plans/${editingPlan.id}`, payload);
            toast.success('Plan updated successfully');
            setEditingPlan(null);
            setPlanForm({ name: '', systemName: '', description: '', price: '', interval: 'MONTHLY', features: '' });
            fetchData();
        } catch (error) {
            toast.error('Failed to update plan');
        }
    };

    const startEditPlan = (plan: any) => {
        setEditingPlan(plan);
        setPlanForm({
            name: plan.name,
            systemName: plan.systemName || '',
            description: plan.description || '',
            price: plan.price,
            interval: plan.interval,
            features: plan.features ? JSON.stringify(plan.features, null, 2) : ''
        });
        setShowCreatePlan(true); // Re-use the form container
    };

    const handleDeletePlan = async (id: string) => {
        if (!confirm('Are you sure you want to delete this plan?')) return;
        try {
            await api.delete(`/subscriptions/plans/${id}`);
            toast.success('Plan deleted successfully');
            fetchData();
        } catch (error) {
            toast.error('Failed to delete plan');
        }
    };

    // --- ADDONS ---

    const handleCreateAddon = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (!isValidJson(addonForm.features)) {
                toast.error('Invalid JSON in Features Config');
                return;
            }
            const payload = {
                ...addonForm,
                features: addonForm.features ? JSON.parse(addonForm.features) : null
            };
            await api.post('/subscriptions/addons', payload);
            toast.success('Addon created successfully');
            setShowCreateAddon(false);
            setAddonForm({ name: '', systemName: '', description: '', price: '', features: '' });
            fetchData();
        } catch (error) {
            toast.error('Failed to create addon');
        }
    };

    const handleUpdateAddon = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingAddon) return;
        try {
            if (!isValidJson(addonForm.features)) {
                toast.error('Invalid JSON in Features Config');
                return;
            }
            const payload = {
                ...addonForm,
                features: addonForm.features ? JSON.parse(addonForm.features) : null
            };
            await api.put(`/subscriptions/addons/${editingAddon.id}`, payload);
            toast.success('Addon updated successfully');
            setEditingAddon(null);
            setAddonForm({ name: '', systemName: '', description: '', price: '', features: '' });
            fetchData();
        } catch (error) {
            toast.error('Failed to update addon');
        }
    };

    const startEditAddon = (addon: any) => {
        setEditingAddon(addon);
        setAddonForm({
            name: addon.name,
            systemName: addon.systemName || '',
            description: addon.description || '',
            price: addon.price,
            features: addon.features ? JSON.stringify(addon.features, null, 2) : ''
        });
        setShowCreateAddon(true);
    };

    const handleDeleteAddon = async (id: string) => {
        if (!confirm('Are you sure you want to deactivate this addon?')) return;
        try {
            await api.delete(`/subscriptions/addons/${id}`);
            toast.success('Addon deactivated successfully');
            fetchData();
        } catch (error) {
            toast.error('Failed to deactivate addon');
        }
    };

    if (loading) return <div>Loading subscriptions...</div>;

    return (
        <div className="space-y-8">
            {/* Plans Section */}
            <div>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-800">Subscription Plans</h2>
                    <button
                        onClick={() => {
                            setShowCreatePlan(!showCreatePlan);
                            setEditingPlan(null);
                            setPlanForm({ name: '', systemName: '', description: '', price: '', interval: 'MONTHLY', features: '' });
                        }}
                        className="flex items-center px-3 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                    >
                        <Plus className="w-4 h-4 mr-2" /> {showCreatePlan ? 'Close Form' : 'New Plan'}
                    </button>
                </div>

                {showCreatePlan && (
                    <div className="bg-white p-4 rounded shadow mb-4 border-l-4 border-indigo-500">
                        <h3 className="font-semibold mb-2">{editingPlan ? 'Edit Plan' : 'Create New Plan'}</h3>
                        <form onSubmit={editingPlan ? handleUpdatePlan : handleCreatePlan} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                            <div className="space-y-4">
                                <div>
                                    <label htmlFor="plan-name" className="block text-xs font-medium text-gray-700">Name</label>
                                    <input id="plan-name" type="text" required className="mt-1 block w-full border border-gray-300 rounded p-1" value={planForm.name} onChange={e => setPlanForm({ ...planForm, name: e.target.value })} />
                                </div>
                                <div>
                                    <label htmlFor="plan-sysname" className="block text-xs font-medium text-gray-700">System Name (ID)</label>
                                    <input id="plan-sysname" type="text" className="mt-1 block w-full border border-gray-300 rounded p-1 bg-gray-50" value={planForm.systemName} onChange={e => setPlanForm({ ...planForm, systemName: e.target.value })} placeholder="e.g. plan_starter_v1" />
                                </div>
                                <div>
                                    <label htmlFor="plan-desc" className="block text-xs font-medium text-gray-700">Description</label>
                                    <input id="plan-desc" type="text" className="mt-1 block w-full border border-gray-300 rounded p-1" value={planForm.description} onChange={e => setPlanForm({ ...planForm, description: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="plan-price" className="block text-xs font-medium text-gray-700">Price</label>
                                        <input id="plan-price" type="number" step="0.01" required className="mt-1 block w-full border border-gray-300 rounded p-1" value={planForm.price} onChange={e => setPlanForm({ ...planForm, price: e.target.value })} />
                                    </div>
                                    <div>
                                        <label htmlFor="plan-interval" className="block text-xs font-medium text-gray-700">Interval</label>
                                        <select id="plan-interval" className="mt-1 block w-full border border-gray-300 rounded p-1" value={planForm.interval} onChange={e => setPlanForm({ ...planForm, interval: e.target.value })}>
                                            <option value="MONTHLY">Monthly</option>
                                            <option value="YEARLY">Yearly</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="h-full">
                                    <label htmlFor="plan-features" className="block text-xs font-medium text-gray-700">Features Config (JSON)</label>
                                    <textarea
                                        id="plan-features"
                                        className="mt-1 block w-full border border-gray-300 rounded p-1 font-mono text-xs h-40"
                                        value={planForm.features}
                                        onChange={e => setPlanForm({ ...planForm, features: e.target.value })}
                                        placeholder='{"limit": 10, "enabled": true}'
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Enter valid JSON configuration for external sync.</p>
                                </div>
                                <div className="flex gap-2 justify-end mt-4">
                                    <button type="button" onClick={() => { setShowCreatePlan(false); setEditingPlan(null); }} className="px-3 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">Cancel</button>
                                    <button type="submit" className="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save Plan</button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}


                {/* ... Plans Grid ... */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {plans.map((plan) => (
                        <div key={plan.id} className="bg-white rounded-lg shadow-md p-6 border-t-4 border-indigo-500 relative group">
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                <button onClick={() => startEditPlan(plan)} className="text-blue-600 hover:text-blue-800 text-xs px-2 py-1 bg-blue-50 rounded">Edit</button>
                                <button onClick={() => handleDeletePlan(plan.id)} className="text-red-600 hover:text-red-800 text-xs px-2 py-1 bg-red-50 rounded">Delete</button>
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                            <p className="text-xs text-gray-500 mb-2 font-mono">{plan.systemName}</p>
                            <p className="text-gray-700 text-sm mt-1">{plan.description}</p>
                            <div className="mt-4 flex items-baseline">
                                <span className="text-3xl font-extrabold text-gray-900">₹{plan.price}</span>
                                <span className="ml-1 text-gray-700">/{plan.interval.toLowerCase()}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Addons Section */}
            <div>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-gray-800">Add-ons Service</h2>
                    <button
                        onClick={() => {
                            setShowCreateAddon(!showCreateAddon);
                            setEditingAddon(null);
                            setAddonForm({ name: '', systemName: '', description: '', price: '', features: '' });
                        }}
                        className="flex items-center px-3 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                    >
                        <Plus className="w-4 h-4 mr-2" /> {showCreateAddon ? 'Close Form' : 'New Addon'}
                    </button>
                </div>

                {showCreateAddon && (
                    <div className="bg-white p-4 rounded shadow mb-4 border-l-4 border-indigo-500">
                        <h3 className="font-semibold mb-2">{editingAddon ? 'Edit Addon' : 'Create New Addon'}</h3>
                        <form onSubmit={editingAddon ? handleUpdateAddon : handleCreateAddon} className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">Name</label>
                                    <input type="text" required className="mt-1 block w-full border border-gray-300 rounded p-1" value={addonForm.name} onChange={e => setAddonForm({ ...addonForm, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">System Name (ID)</label>
                                    <input type="text" className="mt-1 block w-full border border-gray-300 rounded p-1 bg-gray-50" value={addonForm.systemName} onChange={e => setAddonForm({ ...addonForm, systemName: e.target.value })} placeholder="e.g. addon_ai_deck" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">Description</label>
                                    <input type="text" className="mt-1 block w-full border border-gray-300 rounded p-1" value={addonForm.description} onChange={e => setAddonForm({ ...addonForm, description: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">Price</label>
                                    <input type="number" step="0.01" required className="mt-1 block w-full border border-gray-300 rounded p-1" value={addonForm.price} onChange={e => setAddonForm({ ...addonForm, price: e.target.value })} />
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="h-full">
                                    <label className="block text-xs font-medium text-gray-700">Features Config (JSON)</label>
                                    <textarea
                                        className="mt-1 block w-full border border-gray-300 rounded p-1 font-mono text-xs h-40"
                                        value={addonForm.features}
                                        onChange={e => setAddonForm({ ...addonForm, features: e.target.value })}
                                        placeholder='{"limit": 5}'
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Enter valid JSON configuration.</p>
                                </div>
                                <div className="flex gap-2 justify-end mt-4">
                                    <button type="button" onClick={() => { setShowCreateAddon(false); setEditingAddon(null); }} className="px-3 py-2 bg-gray-500 text-white rounded hover:bg-gray-600">Cancel</button>
                                    <button type="submit" className="px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700">Save Addon</button>
                                </div>
                            </div>
                        </form>
                    </div>
                )}

                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">Name</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">Description</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase">Price</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {addons.map((addon) => (
                                <tr key={addon.id} className="group hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        <div className="flex items-center">
                                            <Star className="w-4 h-4 text-yellow-400 mr-2" />
                                            {addon.name}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{addon.description || '-'}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-semibold">₹{addon.price}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                                        <div className="invisible group-hover:visible flex justify-end gap-2">
                                            <button onClick={() => startEditAddon(addon)} className="text-blue-600 hover:text-blue-800 font-medium">Edit</button>
                                            <button onClick={() => handleDeleteAddon(addon.id)} className="text-red-600 hover:text-red-800 font-medium">Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
