"use client";

import React, { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { Database, Plus, X, Edit } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Link from 'next/link';

export default function InstancesPage() {
    const [instances, setInstances] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [newInstance, setNewInstance] = useState({ name: '', ipAddress: '', clientId: '' });
    const [clients, setClients] = useState<any[]>([]);

    // Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStatus, setFilterStatus] = useState('ALL');

    useEffect(() => {
        fetchInstances();
        fetchClients();
    }, []);

    const fetchClients = async () => {
        try {
            const response = await api.get('/clients');
            setClients(response.data);
        } catch (error) {
            console.error('Failed to fetch tenants', error);
        }
    };

    const fetchInstances = async () => {
        try {
            const response = await api.get('/instances');
            setInstances(response.data);
        } catch (error: any) {
            console.error('Failed to fetch instances', error);
            if (error.response?.status !== 401 && error.response?.status !== 403) {
                toast.error('Failed to load instances');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/instances', {
                ...newInstance,
                status: 'PROVISIONING',
                clientId: newInstance.clientId || undefined // Handle empty string
            });
            setShowModal(false);
            setNewInstance({ name: '', ipAddress: '', clientId: '' });
            toast.success('Instance provisioned successfully');
            fetchInstances();
        } catch (error) {
            console.error('Failed to create instance', error);
            toast.error('Failed to provision instance');
        }
    };

    const filteredInstances = instances.filter(instance => {
        const matchesSearch = instance.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (instance.ipAddress && instance.ipAddress.includes(searchQuery));
        const matchesStatus = filterStatus === 'ALL' || instance.status === filterStatus;
        return matchesSearch && matchesStatus;
    });

    if (loading) return <div>Loading instances...</div>;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                    <Database className="w-6 h-6 mr-2 text-indigo-600" />
                    Instances
                </h2>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                >
                    <Plus className="w-4 h-4 mr-2" /> Provision New Instance
                </button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 bg-white p-4 rounded-lg shadow">
                <input
                    type="text"
                    placeholder="Search by Name or IP..."
                    className="flex-1 border border-gray-300 rounded px-3 py-2"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select
                    className="border border-gray-300 rounded px-3 py-2"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                >
                    <option value="ALL">All Status</option>
                    <option value="RUNNING">Running</option>
                    <option value="STOPPED">Stopped</option>
                    <option value="PROVISIONING">Provisioning</option>
                </select>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold text-gray-900">Provision Instance</h3>
                            <button onClick={() => setShowModal(false)} className="text-gray-900 hover:text-gray-900">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">Instance Name</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={newInstance.name}
                                    onChange={e => setNewInstance({ ...newInstance, name: e.target.value })}
                                    placeholder="e.g. Server-01"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">IP Address (Optional)</label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={newInstance.ipAddress}
                                    onChange={e => setNewInstance({ ...newInstance, ipAddress: e.target.value })}
                                    placeholder="e.g. 192.168.1.100"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-900 mb-1">Assign Tenant (Optional)</label>
                                <select
                                    className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={newInstance.clientId}
                                    onChange={e => setNewInstance({ ...newInstance, clientId: e.target.value })}
                                >
                                    <option value="">-- No Tenant --</option>
                                    {clients.map(client => (
                                        <option key={client.id} value={client.id}>{client.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-gray-900 hover:bg-gray-100 rounded border border-gray-300"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                                >
                                    Provision
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-white shadow overflow-hidden rounded-lg">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">IP Address</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">Tenant</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-700 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredInstances.map((instance) => (
                            <tr key={instance.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{instance.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{instance.ipAddress || 'Pending'}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${instance.status === 'RUNNING' ? 'bg-green-100 text-green-800' :
                                        instance.status === 'STOPPED' ? 'bg-red-100 text-red-800' :
                                            'bg-yellow-100 text-yellow-800'
                                        }`}>
                                        {instance.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                    {instance.client ? instance.client.name : <span className="text-gray-500 italic">Unassigned</span>}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <Link href={`/dashboard/instances/${instance.id}/edit`} className="text-gray-600 hover:text-gray-900">
                                        <Edit className="w-5 h-5" />
                                    </Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
