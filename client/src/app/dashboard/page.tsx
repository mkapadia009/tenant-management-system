"use client";

import React, { useEffect, useState } from 'react';
import api from '../../lib/api';
import { Users, Server, DollarSign, Activity, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';

export default function Dashboard() {
    const [stats, setStats] = useState({
        totalClients: 0,
        activeInstances: 0,
        totalRevenue: 0,
        pendingSubscriptions: 0
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Mock API call or real one if endpoints exist
                // For now, let's just use dummy data logic or assume api.get('/dashboard/stats') exists
                // If not, we can fetch clients and calculate locally for MVP
                const clientsRes = await api.get('/clients');
                const clients = Array.isArray(clientsRes.data) ? clientsRes.data : [];
                const totalClients = clients.length;
                const activeInstances = clients.reduce((acc: number, c: any) => acc + (c._count?.instances || 0), 0);

                // quick revenue calc (mock)
                setStats({
                    totalClients,
                    activeInstances,
                    totalRevenue: 125000,
                    pendingSubscriptions: 3
                });
            } catch (error) {
                console.error("Failed to load stats", error);
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Tenants</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalClients}</div>
                        <p className="text-xs text-muted-foreground">+2 from last month</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active Instances</CardTitle>
                        <Server className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.activeInstances}</div>
                        <p className="text-xs text-muted-foreground">+5 new deployments</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground">+12% from last month</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending Renewals</CardTitle>
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.pendingSubscriptions}</div>
                        <p className="text-xs text-muted-foreground">Requires attention</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Placeholders for charts or recent activity */}
                <Card className="col-span-1">
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="flex items-center">
                                <Activity className="w-4 h-4 mr-2 text-indigo-500" />
                                <span className="text-sm">Tenant X updated subscription</span>
                                <span className="ml-auto text-xs text-gray-500">2m ago</span>
                            </div>
                            <div className="flex items-center">
                                <Activity className="w-4 h-4 mr-2 text-green-500" />
                                <span className="text-sm">New Instance Provisioned</span>
                                <span className="ml-auto text-xs text-gray-500">1h ago</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
