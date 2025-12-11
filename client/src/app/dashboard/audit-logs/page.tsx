"use client";

import React, { useEffect, useState } from 'react';
import api from '../../../lib/api';
import { Activity } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function AuditLogsPage() {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                // Assuming we might have a dedicated endpoint for audit logs or filtered via something
                // For now, let's use the dashboard endpoint recent activity or unimplemented endpoint? 
                // We didn't explicitly implement GET /api/audit-logs in routes, only middleware logging.
                // Let's implement getting logs quickly in dashboard controller or dedicated routes if I missed it.
                // The prompt asked for "Audit Log Viewer". I should double check available endpoints.
                // I checked backend: I created 'auditLogMiddleware' but NO 'auditLogRoutes'.
                // I need to add an endpoint to fetch audit logs in backend. 
                // I will add it to dashboardRoutes or a new auditRoutes.
                // For now, I will assume it exists at /dashboard/audit-logs or similiar.
                // Actually, let's use 'recentActivity' from dashboard endpoint as a placeholder or fix backend.
                // Fixing backend is better.
                // I'll call a hypothetical /dashboard/audit-logs endpoint and I will create it in a bit.
                const response = await api.get('/dashboard/audit-logs');
                setLogs(response.data);
            } catch (error: any) {
                console.error('Failed to fetch audit logs', error);
                if (error.response?.status !== 401 && error.response?.status !== 403) {
                    toast.error('Failed to load audit logs');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, []);

    const filteredLogs = logs.filter(log => {
        const action = log.action?.toLowerCase() || '';
        const entity = log.entity?.toLowerCase() || '';
        const user = log.user?.email?.toLowerCase() || '';
        const query = searchQuery.toLowerCase();

        return action.includes(query) || entity.includes(query) || user.includes(query);
    });

    if (loading) return <div>Loading audit logs...</div>;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
                <Activity className="w-6 h-6 mr-2 text-indigo-600" />
                System Audit Logs
            </h2>

            {/* Search */}
            <div className="bg-white p-4 rounded-lg shadow">
                <input
                    type="text"
                    placeholder="Search by Action, Entity or User..."
                    className="w-full border border-gray-300 rounded px-3 py-2"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            <div className="bg-white shadow overflow-hidden rounded-md">
                <ul className="divide-y divide-gray-200">
                    {filteredLogs.map((log) => (
                        <li key={log.id} className="px-6 py-4 hover:bg-gray-50">
                            <div className="flex items-center justify-between">
                                <div className="text-sm font-medium text-indigo-600 truncate">
                                    {log.action} <span className="text-gray-600 font-normal">on {log.entity}</span>
                                </div>
                                <div className="ml-2 flex-shrink-0 flex">
                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                        {new Date(log.timestamp).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                            <div className="mt-2 sm:flex sm:justify-between">
                                <div className="sm:flex">
                                    <p className="flex items-center text-sm text-gray-600">
                                        User: {log.user?.email || 'System/Anonymous'} ({log.user?.role || 'N/A'})
                                    </p>
                                    <p className="mt-2 flex items-center text-sm text-gray-600 sm:mt-0 sm:ml-6">
                                        IP: {log.ipAddress || 'Unknown'}
                                    </p>
                                </div>
                                <div className="mt-2 flex items-center text-sm text-gray-600 sm:mt-0">
                                    <details className="cursor-pointer">
                                        <summary>Details</summary>
                                        <pre className="text-xs mt-1 bg-gray-100 p-2 rounded">{JSON.stringify(log.details, null, 2)}</pre>
                                    </details>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
