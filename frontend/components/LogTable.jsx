'use client';

import { motion } from 'framer-motion';
import { Activity, AlertCircle, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { LivePulseDot } from './ui/aceternity-effects';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Switch } from './ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

function formatTimestamp(isoString) {
  if (!isoString) {
    return '-';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString();
}

export default function LogTable({
  logs,
  jobs,
  loading,
  error,
  jobFilter,
  statusFilter,
  autoRefresh,
  isClearing,
  onJobFilterChange,
  onStatusFilterChange,
  onToggleAutoRefresh,
  onRefresh,
  onClearLogs,
}) {
  const jobOptionsMap = new Map();
  for (const job of jobs) {
    jobOptionsMap.set(job.id, job.name);
  }
  for (const log of logs) {
    if (log.jobId && !jobOptionsMap.has(log.jobId)) {
      jobOptionsMap.set(log.jobId, `${log.jobName || log.jobId} (deleted)`);
    }
  }
  const jobOptions = Array.from(jobOptionsMap.entries());
  const refreshSeconds = 10;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-xl">Execution & Activity Logs ({logs.length})</CardTitle>
          <CardDescription>
            Newest entries first. Auto-refreshes every {refreshSeconds} seconds.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={jobFilter || '__all__'}
            onValueChange={(value) => onJobFilterChange(value === '__all__' ? '' : value)}
          >
            <SelectTrigger aria-label="Filter logs by job" className="w-[180px]">
              <SelectValue placeholder="All Jobs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Jobs</SelectItem>
              {jobOptions.map(([id, label]) => (
                <SelectItem key={id} value={id}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter || '__all__'}
            onValueChange={(value) => onStatusFilterChange(value === '__all__' ? '' : value)}
          >
            <SelectTrigger aria-label="Filter logs by status" className="w-[145px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Statuses</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/50 px-3 py-1.5 text-xs text-muted-foreground">
            <LivePulseDot active={autoRefresh} />
            <Switch
              aria-label="Toggle log auto-refresh"
              checked={autoRefresh}
              onCheckedChange={onToggleAutoRefresh}
            />
            <span>Auto ({refreshSeconds}s)</span>
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={onClearLogs}
            disabled={isClearing}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {isClearing ? 'Clearing...' : 'Clear Logs'}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {error && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onRefresh}>
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm">Loading execution logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/30 py-14 text-center">
            <Activity className="h-8 w-8 text-muted-foreground/70" />
            <p className="text-sm font-medium text-foreground">No logs match the current filter</p>
            <p className="text-xs text-muted-foreground">
              Trigger a job manually or wait for the next scheduled run.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Timestamp</TableHead>
                    <TableHead>Event</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>HTTP</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Response / Error</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log, index) => (
                    <motion.tr
                      key={log.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, delay: Math.min(index * 0.02, 0.25) }}
                      className="border-b border-border/50 transition-colors hover:bg-muted/30"
                    >
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatTimestamp(log.timestamp)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.event}</Badge>
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {log.jobName || log.jobId}
                      </TableCell>
                      <TableCell>
                        <Badge variant={log.status === 'success' ? 'success' : 'destructive'}>
                          {log.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs">
                        {log.httpStatus ?? '-'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {typeof log.durationMs === 'number' ? `${log.durationMs} ms` : '-'}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1.5">
                          {log.error && (
                            <p className="text-xs font-semibold text-rose-300">{log.error}</p>
                          )}
                          {log.responsePreview ? (
                            <pre className="max-h-28 max-w-[340px] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border/70 bg-background/80 p-2 font-mono text-[11px] text-slate-300">
                              {log.responsePreview}
                            </pre>
                          ) : (
                            !log.error && <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="space-y-2.5 rounded-xl border border-border/70 bg-background/40 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {log.jobName || log.jobId}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline">{log.event}</Badge>
                      <Badge variant={log.status === 'success' ? 'success' : 'destructive'}>
                        {log.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{formatTimestamp(log.timestamp)}</span>
                    <span className="font-mono">
                      HTTP {log.httpStatus ?? '-'} ·{' '}
                      {typeof log.durationMs === 'number' ? `${log.durationMs} ms` : '-'}
                    </span>
                  </div>

                  {log.error && <p className="text-xs font-semibold text-rose-300">{log.error}</p>}
                  {log.responsePreview && (
                    <pre className="max-h-28 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border/70 bg-background/80 p-2 font-mono text-[11px] text-slate-300">
                      {log.responsePreview}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
