"use client";

import React, { useState, useEffect } from 'react';
import api from '../../../../../lib/api';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function EditInstancePage() {
    const params = useParams();
    const id = params?.id as string;

    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        name: '',
        ipAddress: '',
        status: '',
        clientId: ''
    });
    const [clients, setClients] = useState<any[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch instances to find the current one
                const instanceRes = await api.get('/instances');
                const instance = instanceRes.data.find((i: any) => i.id === id);

                // Fetch clients for dropdown
                const clientsRes = await api.get('/clients');
                setClients(clientsRes.data);

                if (instance) {
                    setFormData({
                        name: instance.name,
                        ipAddress: instance.ipAddress || '',
                        status: instance.status,
                        clientId: instance.clientId || ''
                    });
                } else {
                    toast.error('Instance not found');
                    router.push('/dashboard/instances');
                }
            } catch (error: any) {
                console.error('Failed to load data', error);
                if (error.response?.status !== 401 && error.response?.status !== 403) {
                    toast.error('Failed to load available data');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.put(`/instances/${id}`, {
                ...formData,
                clientId: formData.clientId || null // Send null if empty string to unassign
            });
            toast.success('Instance updated successfully');
            router.push('/dashboard/instances');
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Failed to update instance';
            toast.error(msg);
        }
    };

    if (loading) return <div>Loading...</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/dashboard/instances" className="text-gray-600 hover:text-gray-700">
                    <ArrowLeft className="w-5 h-5" />
                </Link>
                <h2 className="text-2xl font-bold text-gray-800">Edit Instance</h2>
            </div>

            <div className="bg-white rounded-lg shadow p-6 max-w-2xl">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Instance Name</label>
                        <input
                            type="text"
                            required
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">IP Address</label>
                        <input
                            type="text"
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                            value={formData.ipAddress}
                            onChange={(e) => setFormData({ ...formData, ipAddress: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Tenant</label>
                        <select
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                            value={formData.clientId}
                            onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                        >
                            <option value="">-- No Tenant --</option>
                            {clients.map(client => (
                                <option key={client.id} value={client.id}>{client.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Status</label>
                        <select
                            className="mt-1 block w-full rounded-md border border-gray-300 py-2 px-3 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                        >
                            <option value="PROVISIONING">Provisioning</option>
                            <option value="RUNNING">Running</option>
                            <option value="STOPPED">Stopped</option>
                            <option value="TERMINATED">Terminated</option>
                        </select>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <Link href="/dashboard/instances" className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            className="flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            <Save className="w-4 h-4 mr-2" />
                            Save Changes
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
