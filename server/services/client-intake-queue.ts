import type { ClientQualification, NormalizedClientEnquiry } from './client-acquisition.js';
import { clientLeadRow, type ClientLeadRow } from './client-persistence.js';

export const CLIENT_QUEUE_FORM_ID = 'npXRKB';
export const CLIENT_QUEUE_RETENTION_DAYS = 30;

export type ClientQueueStatus = 'pending' | 'processing' | 'retry' | 'committed' | 'rejected' | 'dead_letter';
export type ClientSyncStatus = 'pending' | 'synced' | 'failed';

export interface ClientIntakeQueueRecord extends ClientLeadRow {
  queue_id: string;
  schema_version: 1;
  form_id: string;
  tally_event_id: string;
  raw_body_sha256: string;
  status: ClientQueueStatus;
  attempt_count: number;
  lease_until: string | null;
  next_attempt_at: string;
  last_error_code: string | null;
  hyperlevel_contact_id: string | null;
  hyperlevel_company_id: string | null;
  hyperlevel_opportunity_id: string | null;
  hyperlevel_sync_status: ClientSyncStatus;
  sheets_sync_status: ClientSyncStatus;
  committed_at: string | null;
  retention_until: string | null;
}

export type QueueUniqueKey = 'tally_event_id' | 'submission_id' | 'enquiry_duplicate_key';

export interface ClientIntakeQueueStore {
  findByUniqueKey(key: QueueUniqueKey, value: string): Promise<ClientIntakeQueueRecord | null>;
  insert(record: ClientIntakeQueueRecord): Promise<{ created: boolean; record: ClientIntakeQueueRecord }>;
  claimNextDue(now: string, leaseUntil: string): Promise<ClientIntakeQueueRecord | null>;
  update(queueId: string, patch: Partial<ClientIntakeQueueRecord>): Promise<ClientIntakeQueueRecord>;
}

export interface ClientSyncOutcome {
  status: 'synced' | 'failed';
  errorCode?: string;
  externalIds?: {
    contactId?: string;
    companyId?: string;
    opportunityId?: string;
  };
}

export interface ClientQueueSink {
  sync(record: ClientIntakeQueueRecord): Promise<ClientSyncOutcome>;
}

export interface ClientSyncFailureEvent {
  queueId: string;
  failedSinks: Array<'hyperlevel' | 'sheets'>;
  status: 'retry' | 'dead_letter';
  attemptCount: number;
  errorCodes: string[];
}

export type ClientSyncFailureNotifier = (event: ClientSyncFailureEvent) => Promise<void>;

export type ClientEnqueueResult =
  | { status: 'created'; record: ClientIntakeQueueRecord }
  | { status: 'replay'; record: ClientIntakeQueueRecord }
  | { status: 'rejected'; reason: 'authentication_failed' | 'wrong_form' | 'invalid_body_hash' | 'invalid_identifier' };

function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

function queueId(submissionId: string, tallyEventId: string): string {
  return `client-queue:${submissionId}:${tallyEventId}`;
}

export function clientQueueRecord(
  enquiry: NormalizedClientEnquiry,
  qualification: ClientQualification,
  input: { tallyEventId: string; rawBodySha256: string; preservedFields?: Record<string, unknown>; now?: string },
): ClientIntakeQueueRecord {
  const now = input.now ?? new Date().toISOString();
  const row = clientLeadRow(enquiry, qualification, input.preservedFields);
  return {
    ...row,
    queue_id: queueId(enquiry.submissionId, input.tallyEventId),
    schema_version: 1,
    form_id: CLIENT_QUEUE_FORM_ID,
    tally_event_id: input.tallyEventId,
    raw_body_sha256: input.rawBodySha256.toLowerCase(),
    status: 'pending',
    attempt_count: 0,
    lease_until: null,
    next_attempt_at: now,
    last_error_code: null,
    hyperlevel_contact_id: null,
    hyperlevel_company_id: null,
    hyperlevel_opportunity_id: null,
    hyperlevel_sync_status: 'pending',
    sheets_sync_status: 'pending',
    committed_at: null,
    retention_until: null,
  };
}

export async function enqueueClientIntake(
  enquiry: NormalizedClientEnquiry,
  qualification: ClientQualification,
  store: ClientIntakeQueueStore,
  input: { authenticated: boolean; formId: string; tallyEventId: string; rawBodySha256: string; preservedFields?: Record<string, unknown>; now?: string },
): Promise<ClientEnqueueResult> {
  if (!input.authenticated) return { status: 'rejected', reason: 'authentication_failed' };
  if (input.formId !== CLIENT_QUEUE_FORM_ID) return { status: 'rejected', reason: 'wrong_form' };
  if (!input.tallyEventId.trim()) return { status: 'rejected', reason: 'invalid_identifier' };
  if (!/^[a-f0-9]{64}$/i.test(input.rawBodySha256)) return { status: 'rejected', reason: 'invalid_body_hash' };

  const keys: Array<[QueueUniqueKey, string]> = [
    ['tally_event_id', input.tallyEventId],
    ['submission_id', enquiry.submissionId],
    ['enquiry_duplicate_key', enquiry.enquiryDuplicateKey],
  ];
  for (const [key, value] of keys) {
    const existing = await store.findByUniqueKey(key, value);
    if (existing) return { status: 'replay', record: existing };
  }

  const record = clientQueueRecord(enquiry, qualification, input);
  const result = await store.insert(record);
  return result.created ? { status: 'created', record: result.record } : { status: 'replay', record: result.record };
}

function retryAt(now: string, attemptCount: number): string {
  const delayMinutes = Math.min(60, 2 ** Math.max(0, attemptCount - 1));
  return new Date(new Date(now).getTime() + delayMinutes * 60 * 1000).toISOString();
}

export interface ClientSyncRunResult {
  status: 'idle' | 'committed' | 'retry' | 'dead_letter';
  queueId?: string;
  failedSinks?: Array<'hyperlevel' | 'sheets'>;
}

export async function processNextClientIntake(
  store: ClientIntakeQueueStore,
  sinks: { hyperlevel: ClientQueueSink; sheets: ClientQueueSink },
  options: { now?: string; leaseMinutes?: number; maxAttempts?: number; onFailure?: ClientSyncFailureNotifier } = {},
): Promise<ClientSyncRunResult> {
  const now = options.now ?? new Date().toISOString();
  const leaseMinutes = options.leaseMinutes ?? 10;
  const maxAttempts = options.maxAttempts ?? 8;
  const leaseUntil = new Date(new Date(now).getTime() + leaseMinutes * 60 * 1000).toISOString();
  const record = await store.claimNextDue(now, leaseUntil);
  if (!record) return { status: 'idle' };

  const attemptCount = record.attempt_count + 1;
  const failedSinks: Array<'hyperlevel' | 'sheets'> = [];
  const errorCodes: string[] = [];
  const patch: Partial<ClientIntakeQueueRecord> = {
    status: 'processing',
    attempt_count: attemptCount,
    lease_until: leaseUntil,
    updated_at: now,
  };

  const runSink = async (name: 'hyperlevel' | 'sheets', sink: ClientQueueSink, alreadySynced: boolean): Promise<void> => {
    if (alreadySynced) return;
    try {
      const outcome = await sink.sync(record);
      if (outcome.status === 'synced') {
        if (name === 'hyperlevel') {
          patch.hyperlevel_sync_status = 'synced';
          patch.hyperlevel_contact_id = outcome.externalIds?.contactId ?? record.hyperlevel_contact_id;
          patch.hyperlevel_company_id = outcome.externalIds?.companyId ?? record.hyperlevel_company_id;
          patch.hyperlevel_opportunity_id = outcome.externalIds?.opportunityId ?? record.hyperlevel_opportunity_id;
        } else {
          patch.sheets_sync_status = 'synced';
        }
      } else {
        failedSinks.push(name);
        errorCodes.push(outcome.errorCode ?? `${name}_sync_failed`);
      }
    } catch {
      failedSinks.push(name);
      errorCodes.push(`${name}_sync_exception`);
    }
  };

  await runSink('hyperlevel', sinks.hyperlevel, record.hyperlevel_sync_status === 'synced');
  await runSink('sheets', sinks.sheets, record.sheets_sync_status === 'synced');

  const hyperlevelSynced = patch.hyperlevel_sync_status === 'synced' || record.hyperlevel_sync_status === 'synced';
  const sheetsSynced = patch.sheets_sync_status === 'synced' || record.sheets_sync_status === 'synced';
  if (!failedSinks.length && hyperlevelSynced && sheetsSynced) {
    patch.status = 'committed';
    patch.committed_at = now;
    patch.retention_until = addDays(now, CLIENT_QUEUE_RETENTION_DAYS);
    patch.lease_until = null;
    patch.next_attempt_at = now;
    patch.last_error_code = null;
    await store.update(record.queue_id, patch);
    return { status: 'committed', queueId: record.queue_id };
  }

  const terminal = attemptCount >= maxAttempts;
  patch.status = terminal ? 'dead_letter' : 'retry';
  patch.next_attempt_at = terminal ? now : retryAt(now, attemptCount);
  patch.lease_until = null;
  patch.last_error_code = errorCodes.join(',').slice(0, 240) || 'sync_incomplete';
  if (terminal) patch.retention_until = addDays(now, CLIENT_QUEUE_RETENTION_DAYS);
  await store.update(record.queue_id, patch);
  if (options.onFailure) {
    await options.onFailure({
      queueId: record.queue_id,
      failedSinks,
      status: terminal ? 'dead_letter' : 'retry',
      attemptCount,
      errorCodes,
    });
  }
  return { status: terminal ? 'dead_letter' : 'retry', queueId: record.queue_id, failedSinks };
}

export async function reconcileClientIntakeQueue(
  store: ClientIntakeQueueStore,
  sinks: { hyperlevel: ClientQueueSink; sheets: ClientQueueSink },
  options: { now?: string; maxRecords?: number; onFailure?: ClientSyncFailureNotifier } = {},
): Promise<{ processed: number; committed: number; failed: number }> {
  const maxRecords = options.maxRecords ?? 100;
  let processed = 0;
  let committed = 0;
  let failed = 0;
  while (processed < maxRecords) {
    const result = await processNextClientIntake(store, sinks, options);
    if (result.status === 'idle') break;
    processed += 1;
    if (result.status === 'committed') committed += 1;
    if (result.status === 'retry' || result.status === 'dead_letter') failed += 1;
  }
  return { processed, committed, failed };
}
