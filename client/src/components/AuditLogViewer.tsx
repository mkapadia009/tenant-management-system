
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface AuditLog {
    id: string;
    action: string;
    entity: string;
    entityId: string;
    details: any;
    ipAddress?: string;
    timestamp: string;
}

interface AuditLogViewerProps {
    logs: AuditLog[];
}

export default function AuditLogViewer({ logs }: AuditLogViewerProps) {
    if (!logs || logs.length === 0) {
        return <div className="text-center text-gray-500 py-8">No audit logs found.</div>;
    }

    return (
        <div className="rounded-md border bg-white">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[180px]">Timestamp</TableHead>
                        <TableHead className="w-[150px]">Action</TableHead>
                        <TableHead>Details</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {logs.map((log) => (
                        <TableRow key={log.id} className="align-top">
                            <TableCell className="whitespace-nowrap text-xs text-gray-500">
                                {new Date(log.timestamp).toLocaleString()}
                            </TableCell>
                            <TableCell>
                                <Badge variant={log.action.includes('FAILED') ? 'destructive' : 'secondary'}>
                                    {log.action}
                                </Badge>
                                <div className="text-[10px] text-gray-400 mt-1">{log.entity}: {log.entityId.substring(0, 8)}...</div>
                            </TableCell>
                            <TableCell>
                                <details className="group">
                                    <summary className="text-sm text-indigo-600 cursor-pointer hover:underline font-medium mb-2">View Data</summary>

                                    <div className="mt-2 text-xs bg-slate-50 p-3 rounded border border-slate-100">
                                        <Tabs defaultValue="summary" className="w-full">
                                            <TabsList className="h-8 mb-2">
                                                <TabsTrigger value="summary" className="text-[10px] px-2 h-6">Summary</TabsTrigger>
                                                {log.details?.requestPayload && <TabsTrigger value="request" className="text-[10px] px-2 h-6">Request</TabsTrigger>}
                                                {log.details?.responseBody && <TabsTrigger value="response" className="text-[10px] px-2 h-6">Response</TabsTrigger>}
                                                <TabsTrigger value="full" className="text-[10px] px-2 h-6">Full Raw</TabsTrigger>
                                            </TabsList>

                                            <TabsContent value="summary" className="space-y-2">
                                                {log.details?.message && (
                                                    <div><span className="font-semibold">Message:</span> {log.details.message}</div>
                                                )}
                                                {log.details?.targetUrl && (
                                                    <div className="break-all"><span className="font-semibold">URL:</span> {log.details.targetUrl}</div>
                                                )}
                                                {log.details?.error && (
                                                    <div className="text-red-600"><span className="font-semibold">Error:</span> {log.details.error}</div>
                                                )}
                                            </TabsContent>

                                            {log.details?.requestPayload && (
                                                <TabsContent value="request">
                                                    <div className="font-semibold mb-1">Payload Sent:</div>
                                                    <pre className="bg-slate-900 text-green-400 p-2 rounded overflow-auto max-h-60 text-[10px] leading-tight font-mono">
                                                        {JSON.stringify(log.details.requestPayload, null, 2)}
                                                    </pre>
                                                </TabsContent>
                                            )}

                                            {log.details?.responseBody && (
                                                <TabsContent value="response">
                                                    <div className="font-semibold mb-1">Response Received:</div>
                                                    <pre className="bg-slate-900 text-blue-400 p-2 rounded overflow-auto max-h-60 text-[10px] leading-tight font-mono">
                                                        {JSON.stringify(log.details.responseBody, null, 2)}
                                                    </pre>
                                                </TabsContent>
                                            )}

                                            <TabsContent value="full">
                                                <pre className="bg-gray-100 p-2 rounded overflow-auto max-h-60 text-[10px] font-mono text-gray-700">
                                                    {JSON.stringify(log.details, null, 2)}
                                                </pre>
                                            </TabsContent>
                                        </Tabs>
                                    </div>
                                </details>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
