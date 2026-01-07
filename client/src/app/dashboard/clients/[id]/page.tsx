"use client";

import React, { useState, useEffect, useCallback } from 'react';
import api from '../../../../lib/api';
import { useParams } from 'next/navigation';
import { ArrowLeft, User, Mail, Phone, MapPin, CreditCard, Database, FileText, Key, Lock, RefreshCw, Copy, Eye, EyeOff, Trash2, Edit, Pencil } from 'lucide-react';
import Link from 'next/link';
import { Input } from '../../../../components/ui/input';

import CommissionForm from '../../../../components/CommissionForm';
import AssignPlanModal from '../../../../components/AssignPlanModal';
import AssignAddonModal from '../../../../components/AssignAddonModal';
import LedgerPaymentModal from '../../../../components/LedgerPaymentModal';
import AuditLogViewer from '../../../../components/AuditLogViewer';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { Badge } from '../../../../components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../../components/ui/table';

export default function ClientDetailsPage() {
    const { id } = useParams();
    const [client, setClient] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [editingSubscription, setEditingSubscription] = useState<any>(null);
    const [editingAddon, setEditingAddon] = useState<any>(null);
    const [showApiKey, setShowApiKey] = useState(false);
    const [showWebhookSecret, setShowWebhookSecret] = useState(false);
    const [regenerating, setRegenerating] = useState(false);
    const [newExternalKey, setNewExternalKey] = useState('');
    const [savingKey, setSavingKey] = useState(false);

    const handleRegenerateKeys = async () => {
        if (!confirm('Are you sure? This will invalidate existing keys immediately.')) return;
        setRegenerating(true);
        try {
            const response = await api.post(`/clients/${id}/regenerate-keys`);
            // Update client with new keys
            setClient((prev: any) => ({
                ...prev,
                webhookSecret: response.data.webhookSecret
            }));
            setShowWebhookSecret(true);
        } catch (error) {
            console.error('Failed to regenerate secret', error);
            alert('Failed to regenerate Webhook Secret');
        } finally {
            setRegenerating(false);
        }
    };

    const handleSaveKey = async () => {
        setSavingKey(true);
        try {
            const response = await api.put(`/clients/${id}`, {
                externalApiKey: newExternalKey
            });
            setClient((prev: any) => ({ ...prev, externalApiKey: newExternalKey }));
            // toast.success('External API Key updated');
        } catch (error) {
            console.error('Failed to save key', error);
            alert('Failed to save API Key');
        } finally {
            setSavingKey(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        // Could show toast here
    };

    const handleDeleteSubscription = async (subId: string) => {
        if (!confirm('Are you sure you want to remove this subscription?')) return;
        try {
            await api.delete(`/clients/${id}/subscriptions/${subId}`);
            fetchClient();
        } catch (error) {
            console.error('Failed to remove subscription', error);
            alert('Failed to remove subscription');
        }
    };

    const handleDeleteAddon = async (addonId: string) => {
        if (!confirm('Are you sure you want to remove this addon?')) return;
        try {
            await api.delete(`/clients/${id}/addons/${addonId}`);
            fetchClient();
        } catch (error) {
            console.error('Failed to remove addon', error);
            alert('Failed to remove addon');
        }
    };

    const fetchClient = useCallback(async () => {
        try {
            const response = await api.get(`/clients/${id}`);
            setClient(response.data);
            setNewExternalKey(response.data.externalApiKey || '');
        } catch (error) {
            console.error('Failed to fetch client details', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) fetchClient();
    }, [id, fetchClient]);

    if (loading) return <div className="p-8 text-center text-gray-500">Loading details...</div>;
    if (!client) return <div className="p-8 text-center text-red-500">Tenant not found</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link href="/dashboard/clients">
                    <Button variant="ghost" size="icon">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                </Link>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900">{client.name}</h2>
            </div>

            <Tabs defaultValue="overview" className="space-y-6">
                <TabsList>
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="finance">Finance</TabsTrigger>
                    <TabsTrigger value="commission">Commission</TabsTrigger>
                    <TabsTrigger value="audit">Audit Logs</TabsTrigger>
                </TabsList>

                <TabsContent value="overview">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Client Info */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <User className="w-5 h-5 text-slate-700" /> Tenant Details
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-3 text-slate-600">
                                    <Mail className="w-4 h-4" /> {client.email}
                                </div>
                                <div className="flex items-center gap-3 text-slate-600">
                                    <Phone className="w-4 h-4" /> {client.phone || 'N/A'}
                                </div>
                                <div className="flex items-center gap-3 text-slate-600">
                                    <MapPin className="w-4 h-4" /> {client.address || 'N/A'}
                                </div>
                                <div className="text-sm text-slate-700 pt-4 border-t">
                                    Created: {new Date(client.createdAt).toLocaleDateString()}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Balance Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-slate-700" /> Pending Balance
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex flex-col items-center justify-center py-6">
                                    <div className={`text-4xl font-bold ${client.pendingBalance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        ₹{Number(client.pendingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </div>
                                    <p className="text-slate-500 mt-2">Total Outstanding</p>
                                    {client.pendingBalance > 0 && (
                                        <Button className="mt-4 bg-indigo-600" onClick={() => {
                                            // Switch to finance tab
                                            const financeTab = document.querySelector('[data-state="inactive"][value="finance"]') as HTMLElement;
                                            if (financeTab) financeTab.click();
                                            // And/Or open payment modal
                                            setIsPaymentModalOpen(true);
                                        }}>
                                            Pay Now
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        <div className="space-y-6">
                            {/* Subscriptions */}
                            <Card>
                                <CardHeader className="justify-between flex-row items-center">
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <CreditCard className="w-5 h-5 text-slate-700" /> Subscriptions
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {client.subscriptions && client.subscriptions.length > 0 ? (
                                        client.subscriptions.map((sub: any) => (
                                            <div key={sub.id} className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex justify-between items-start">
                                                <div className="flex-1">
                                                    <div className="font-semibold text-indigo-700">{sub.plan.name}</div>
                                                    <div className="flex justify-between items-center mt-2">
                                                        <Badge variant={
                                                            (sub.endDate && new Date(sub.endDate) < new Date()) || sub.status === 'EXPIRED'
                                                                ? 'destructive'
                                                                : sub.status === 'ACTIVE' ? 'success' : 'secondary'
                                                        }>
                                                            {(sub.endDate && new Date(sub.endDate) < new Date()) ? 'EXPIRED' : sub.status}
                                                        </Badge>
                                                        <span className="text-xs text-slate-700 mr-2">
                                                            {sub.endDate ? `Ends: ${new Date(sub.endDate).toLocaleDateString()}` : 'Auto-renew'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex space-x-2">
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-blue-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => { setEditingSubscription(sub); setIsAssignModalOpen(true); }}>
                                                        <Pencil className="w-4 h-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50" onClick={() => handleDeleteSubscription(sub.id)}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-slate-700 italic text-sm">No active subscriptions</div>
                                    )}
                                    <Button variant="outline" className="w-full" onClick={() => setIsAssignModalOpen(true)}>
                                        + Assign Plan
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Addons */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        <Database className="w-5 h-5 text-slate-700" /> Addons
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {client.addons && client.addons.length > 0 ? (
                                        client.addons.map((clientAddon: any) => (
                                            <div key={clientAddon.id} className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex justify-between items-start">
                                                <div className="flex-1">
                                                    <div className="font-semibold text-indigo-700">{clientAddon.addon.name}</div>
                                                    <div className="flex justify-between items-center mt-2">
                                                        <Badge variant={
                                                            (clientAddon.endDate && new Date(clientAddon.endDate) < new Date()) || clientAddon.status === 'EXPIRED'
                                                                ? 'destructive'
                                                                : clientAddon.status === 'ACTIVE' ? 'success' : 'secondary'
                                                        }>
                                                            {(clientAddon.endDate && new Date(clientAddon.endDate) < new Date()) ? 'EXPIRED' : clientAddon.status}
                                                        </Badge>
                                                        <span className="text-xs text-slate-700 mr-2">
                                                            {clientAddon.endDate ? `Ends: ${new Date(clientAddon.endDate).toLocaleDateString()}` : 'Never'}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex space-x-2">
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-blue-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => { setEditingAddon(clientAddon); setIsAddonModalOpen(true); }}>
                                                        <Pencil className="w-4 h-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-600 hover:bg-red-50" onClick={() => handleDeleteAddon(clientAddon.id)}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-slate-700 italic text-sm">No active addons</div>
                                    )}
                                    <Button variant="outline" className="w-full" onClick={() => setIsAddonModalOpen(true)}>
                                        + Assign Addon
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Instances */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Database className="w-5 h-5 text-slate-700" /> Instances
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {client.instances && client.instances.length > 0 ? (
                                    client.instances.map((instance: any) => (
                                        <div key={instance.id} className="flex justify-between items-center p-3 bg-slate-50 rounded border border-slate-100">
                                            <div>
                                                <div className="font-medium text-slate-900">{instance.name}</div>
                                                <div className="text-xs text-slate-700">{instance.ipAddress || 'No IP'}</div>
                                            </div>
                                            <Badge variant={instance.status === 'RUNNING' ? 'success' : 'warning'}>
                                                {instance.status}
                                            </Badge>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-slate-700 italic text-sm">No instances assigned</div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Credentials Card */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Key className="w-5 h-5 text-slate-700" /> Integration Credentials
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* API Key */}
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-700 uppercase">External API Key (Outbound) - Manual Entry</label>
                                    <div className="flex items-center gap-2">
                                        <div className="relative flex-1">
                                            <Input
                                                type={showApiKey ? "text" : "password"}
                                                value={newExternalKey}
                                                onChange={(e) => setNewExternalKey(e.target.value)}
                                                className="pr-10 font-mono"
                                                placeholder="Enter offline shared key..."
                                            />
                                            <button
                                                className="absolute right-3 top-2.5 text-slate-600 hover:text-slate-600"
                                                onClick={() => setShowApiKey(!showApiKey)}
                                            >
                                                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                        <Button
                                            onClick={handleSaveKey}
                                            disabled={savingKey || newExternalKey === client.externalApiKey}
                                        >
                                            {savingKey ? 'Saving...' : 'Save'}
                                        </Button>
                                    </div>
                                    <p className="text-xs text-slate-600">
                                        Enter the key provided by the external platform here.
                                    </p>
                                </div>

                                {/* Webhook Secret */}
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-700 uppercase">Webhook Secret (Inbound)</label>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 p-2 bg-slate-100 rounded text-sm font-mono break-all">
                                            {client.webhookSecret ? (
                                                showWebhookSecret ? client.webhookSecret : '••••••••••••••••••••••••'
                                            ) : (
                                                <span className="text-slate-600 italic">Not generated</span>
                                            )}
                                        </div>
                                        {client.webhookSecret && (
                                            <>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowWebhookSecret(!showWebhookSecret)}>
                                                    {showWebhookSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyToClipboard(client.webhookSecret)}>
                                                    <Copy className="w-4 h-4" />
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-4 mt-2 border-t">
                                    <Button
                                        variant="outline"
                                        className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                                        onClick={handleRegenerateKeys}
                                        disabled={regenerating}
                                    >
                                        {regenerating ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                                        Regenerate Webhook Secret
                                    </Button>
                                    <p className="text-xs text-slate-700 mt-2 text-center">
                                        Warning: The old secret will stop working immediately.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="finance">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Transaction Ledger</CardTitle>
                            <Button className="bg-green-600 hover:bg-green-700" onClick={() => setIsPaymentModalOpen(true)}>
                                + Record Payment (FIFO)
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {client.ledger && client.ledger.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {client.ledger.map((tx: any) => (
                                            <TableRow key={tx.id}>
                                                <TableCell>{new Date(tx.transactionDate).toLocaleDateString()}</TableCell>
                                                <TableCell>{tx.description}</TableCell>
                                                <TableCell>
                                                    <Badge variant={tx.type === 'CREDIT' ? 'success' : 'destructive'}>
                                                        {tx.type}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right font-mono">₹{Number(tx.amount).toFixed(2)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="text-slate-700 italic py-4 text-center">No transactions recorded</div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="mt-6">
                        <CardHeader>
                            <CardTitle>Recent Transactions & Drafts</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {client.transactions && client.transactions.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Ref IDs</TableHead>
                                            <TableHead>Description</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Amount</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {client.transactions.map((tx: any) => (
                                            <TableRow key={tx.id}>
                                                <TableCell>{new Date(tx.transactionDate).toLocaleDateString()}</TableCell>
                                                <TableCell>{tx.type}</TableCell>
                                                <TableCell className="text-sm text-gray-500">
                                                    {tx.paymentId && <div className="text-xs"><span className="font-semibold">Pay ID:</span> {tx.paymentId}</div>}
                                                    {tx.providerTransactionId && <div className="text-xs"><span className="font-semibold">Txn ID:</span> {tx.providerTransactionId}</div>}
                                                    {!tx.paymentId && !tx.providerTransactionId && <span className="text-xs text-gray-400">-</span>}
                                                </TableCell>
                                                <TableCell>{tx.description}</TableCell>
                                                <TableCell>
                                                    <Badge variant={tx.status === 'CONFIRMED' ? 'success' : tx.status === 'DRAFT' ? 'warning' : 'secondary'}>
                                                        {tx.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right font-mono">₹{Number(tx.amount).toFixed(2)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="text-slate-700 italic py-4 text-center">No recent transactions</div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="commission">
                    <CommissionForm clientId={id as string} />
                </TabsContent>

                <TabsContent value="audit">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <FileText className="w-5 h-5 text-slate-700" /> Audit Logs
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <AuditLogViewer logs={client.auditLogs || []} />
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {isAssignModalOpen && (
                <AssignPlanModal
                    clientId={id as string}
                    onClose={() => { setIsAssignModalOpen(false); setEditingSubscription(null); }}
                    onSuccess={() => {
                        setIsAssignModalOpen(false);
                        setEditingSubscription(null);
                        fetchClient();
                    }}
                    editingSubscription={editingSubscription}
                />
            )}

            {isAddonModalOpen && (
                <AssignAddonModal
                    clientId={id as string}
                    onClose={() => { setIsAddonModalOpen(false); setEditingAddon(null); }}
                    onSuccess={() => {
                        setIsAddonModalOpen(false);
                        setEditingAddon(null);
                        fetchClient();
                    }}
                    editingAddon={editingAddon}
                />
            )}

            {isPaymentModalOpen && (
                <LedgerPaymentModal
                    isOpen={isPaymentModalOpen}
                    onClose={() => setIsPaymentModalOpen(false)}
                    clientId={id as string}
                    onSuccess={fetchClient}
                />
            )}
        </div>
    );
}
