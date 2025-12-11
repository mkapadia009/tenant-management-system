
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';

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
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Entity</TableHead>
                        <TableHead>Details</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {logs.map((log) => (
                        <TableRow key={log.id}>
                            <TableCell className="whitespace-nowrap text-xs text-gray-500">
                                {new Date(log.timestamp).toLocaleString()}
                            </TableCell>
                            <TableCell>
                                <Badge variant={log.action.includes('FAILED') ? 'destructive' : 'secondary'}>
                                    {log.action}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-sm">
                                {log.entity} <span className="text-xs text-gray-400">({log.entityId.substring(0, 8)}...)</span>
                            </TableCell>
                            <TableCell className="font-mono text-xs max-w-md overflow-x-auto">
                                <details className="cursor-pointer">
                                    <summary className="text-indigo-600 hover:underline">View Details</summary>
                                    <pre className="mt-2 p-2 bg-gray-50 rounded border text-[10px] leading-tight overflow-auto max-h-48">
                                        {JSON.stringify(log.details, null, 2)}
                                    </pre>
                                </details>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
