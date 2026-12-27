import type Database from 'better-sqlite3';

export type AuditSeverity = 'info' | 'warning' | 'blocked';

export function logInfo(scope: string, message: string, meta?: Record<string, unknown>): void {
  const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
  console.log(`[${new Date().toISOString()}] [${scope}] ${message}${suffix}`);
}

export function logError(scope: string, message: string, error?: unknown): void {
  const detail = error instanceof Error ? error.message : String(error ?? '');
  console.error(`[${new Date().toISOString()}] [${scope}] ERROR: ${message}${detail ? ` — ${detail}` : ''}`);
}

export function recordAudit(
  db: Database.Database,
  params: {
    userId?: string | null;
    eventType: string;
    toolName?: string | null;
    severity?: AuditSeverity;
    message: string;
    metadata?: Record<string, unknown>;
  }
): void {
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, event_type, tool_name, severity, message, metadata_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      params.userId ?? null,
      params.eventType,
      params.toolName ?? null,
      params.severity ?? 'info',
      params.message,
      JSON.stringify(params.metadata ?? {})
    );
  } catch (err) {
    logError('audit', 'Failed to write audit log', err);
  }
}
