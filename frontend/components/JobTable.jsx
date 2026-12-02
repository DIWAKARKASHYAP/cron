'use client';

import { motion } from 'framer-motion';
import { AlertCircle, Clock, Loader2, Pencil, Play, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

function formatTimestamp(isoString) {
  if (!isoString) {
    return 'Never';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString();
}

function getMethodVariant(method) {
  switch (method) {
    case 'POST':
      return 'success';
    case 'PUT':
    case 'PATCH':
      return 'warning';
    case 'DELETE':
      return 'destructive';
    default:
      return 'default';
  }
}

function getStatusVariant(status) {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'destructive';
  return 'secondary';
}

export default function JobTable({
  jobs,
  loading,
  error,
  runningJobIds,
  togglingJobIds,
  deletingJobIds,
  onEdit,
  onDelete,
  onRunNow,
  onToggleEnabled,
  onRetry,
  onGoToCreate,
}) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-xl">Scheduled Jobs ({jobs.length})</CardTitle>
          <CardDescription>
            Manage daily endpoints, toggle schedules live, or trigger an immediate execution.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          {onGoToCreate && (
            <Button type="button" size="sm" onClick={onGoToCreate}>
              <Plus className="h-3.5 w-3.5" />
              New Job
            </Button>
          )}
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
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm">Loading scheduled jobs...</p>
          </div>
        ) : jobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-background/30 py-14 text-center">
            <Clock className="h-8 w-8 text-muted-foreground/70" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">No scheduled jobs yet</p>
              <p className="text-xs text-muted-foreground">
                Create your first daily API cron job to start monitoring requests.
              </p>
            </div>
            {onGoToCreate && (
              <Button type="button" size="sm" onClick={onGoToCreate}>
                <Plus className="h-4 w-4" />
                Create First Job
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Schedule</TableHead>
                    <TableHead>Enabled</TableHead>
                    <TableHead>Last Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {jobs.map((job, index) => {
                    const isRunning = runningJobIds.includes(job.id);
                    const isToggling = togglingJobIds.includes(job.id);
                    const isDeleting = deletingJobIds.includes(job.id);

                    return (
                      <motion.tr
                        key={job.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: Math.min(index * 0.035, 0.3) }}
                        className="border-b border-border/50 transition-colors hover:bg-muted/30"
                      >
                        <TableCell className="font-semibold text-foreground">{job.name}</TableCell>
                        <TableCell>
                          <div
                            className="max-w-[240px] truncate font-mono text-xs text-slate-300"
                            title={job.url}
                          >
                            {job.url}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getMethodVariant(job.method)}>{job.method}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-mono text-sm font-semibold text-foreground">
                              {job.time}
                            </span>
                            <span className="text-xs text-muted-foreground">{job.timezone}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Switch
                            aria-label={`Toggle ${job.name}`}
                            checked={Boolean(job.enabled)}
                            disabled={isToggling}
                            onCheckedChange={() => onToggleEnabled(job)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant={getStatusVariant(job.lastStatus)} className="w-fit">
                              {job.lastStatus || 'pending'}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              {formatTimestamp(job.lastRunAt)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onRunNow(job)}
                              disabled={isRunning || isDeleting}
                            >
                              {isRunning ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                              {isRunning ? 'Running' : 'Run now'}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => onEdit(job)}
                              disabled={isDeleting}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => onDelete(job)}
                              disabled={isDeleting || isRunning}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              {isDeleting ? 'Deleting' : 'Delete'}
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {jobs.map((job) => {
                const isRunning = runningJobIds.includes(job.id);
                const isToggling = togglingJobIds.includes(job.id);
                const isDeleting = deletingJobIds.includes(job.id);

                return (
                  <div
                    key={job.id}
                    className="space-y-3 rounded-xl border border-border/70 bg-background/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">{job.name}</p>
                        <p className="break-all font-mono text-xs text-muted-foreground">
                          {job.url}
                        </p>
                      </div>
                      <Badge variant={getMethodVariant(job.method)}>{job.method}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 border-y border-border/50 py-2.5 text-xs">
                      <div>
                        <span className="block text-muted-foreground">Schedule</span>
                        <span className="font-mono font-semibold text-foreground">
                          {job.time}
                        </span>{' '}
                        <span className="text-muted-foreground">({job.timezone})</span>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="mb-1 text-muted-foreground">Enabled</span>
                        <Switch
                          aria-label={`Toggle ${job.name}`}
                          checked={Boolean(job.enabled)}
                          disabled={isToggling}
                          onCheckedChange={() => onToggleEnabled(job)}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <Badge variant={getStatusVariant(job.lastStatus)}>
                        {job.lastStatus || 'pending'}
                      </Badge>
                      <span className="text-muted-foreground">
                        {formatTimestamp(job.lastRunAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        onClick={() => onRunNow(job)}
                        disabled={isRunning || isDeleting}
                      >
                        {isRunning ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        {isRunning ? 'Running' : 'Run now'}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => onEdit(job)}
                        disabled={isDeleting}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => onDelete(job)}
                        disabled={isDeleting || isRunning}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
