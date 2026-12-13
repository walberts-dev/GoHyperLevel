import { describe, expect, it } from 'vitest';
import { normalizeClientEnquiry, qualifyClientEnquiry } from '../server/services/client-acquisition.js';
import {
  enqueueClientIntake,
  processNextClientIntake,
  type ClientIntakeQueueRecord,
  type ClientIntakeQueueStore,
  type ClientQueueSink,
} from '../server/services/client-intake-queue.js';

const enquiry = normalizeClientEnquiry({
  submissionId: 'queue-synthetic-001',
  fullName: 'Queue Synthetic',
  email: 'queue@synthetic.invalid',
  companyName: 'Queue Systems',
  website: 'https://queue.synthetic.invalid',
  serviceInterests: ['automation'],
  budget: 'approved project budget',
  businessChallenges: 'Synthetic queue acceptance challenge with enough evidence for qualification.',
  consentToContact: true,
});

class MemoryQueue implements ClientIntakeQueueStore {
  rows: ClientIntakeQueueRecord[] = [];
  async findByUniqueKey(key: keyof Pick<ClientIntakeQueueRecord, 'tally_event_id' | 'submission_id' | 'enquiry_duplicate_key'>, value: string) {
    return this.rows.find((row) => row[key] === value) ?? null;
  }
  async insert(record: ClientIntakeQueueRecord) {
    const existing = this.rows.find((row) => row.submission_id === record.submission_id);
    if (existing) return { created: false, record: existing };
    this.rows.push(record);
    return { created: true, record };
  }
  async claimNextDue(now: string, leaseUntil: string) {
    const record = this.rows.find((row) => (row.status === 'pending' || row.status === 'retry') && row.next_attempt_at <= now && (!row.lease_until || row.lease_until <= now));
    if (!record) return null;
    record.status = 'processing';
    record.lease_until = leaseUntil;
    return { ...record };
  }
  async update(queueId: string, patch: Partial<ClientIntakeQueueRecord>) {
    const record = this.rows.find((row) => row.queue_id === queueId);
    if (!record) throw new Error('missing queue row');
    Object.assign(record, patch);
    return { ...record };
  }
}

function sink(outcome: Awaited<ReturnType<ClientQueueSink['sync']>>): ClientQueueSink {
  return { sync: async () => outcome };
}

describe('client intake queue', () => {
  it('persists only authenticated, verified submissions and treats repeats as replay', async () => {
    const store = new MemoryQueue();
    const qualification = qualifyClientEnquiry(enquiry);
    const input = { authenticated: true, formId: 'npXRKB', tallyEventId: 'event-001', rawBodySha256: 'a'.repeat(64), now: '2026-12-13T20:00:00.000Z' };
    expect((await enqueueClientIntake(enquiry, qualification, store, { ...input, authenticated: false })).status).toBe('rejected');
    expect((await enqueueClientIntake(enquiry, qualification, store, input)).status).toBe('created');
    expect((await enqueueClientIntake(enquiry, qualification, store, input)).status).toBe('replay');
    expect(store.rows).toHaveLength(1);

    const concurrentStore = new MemoryQueue();
    const concurrentResults = await Promise.all([
      enqueueClientIntake(enquiry, qualification, concurrentStore, { ...input, tallyEventId: 'event-concurrent' }),
      enqueueClientIntake(enquiry, qualification, concurrentStore, { ...input, tallyEventId: 'event-concurrent' }),
    ]);
    expect(concurrentResults.filter((result) => result.status === 'created')).toHaveLength(1);
    expect(concurrentResults.filter((result) => result.status === 'replay')).toHaveLength(1);
    expect(concurrentStore.rows).toHaveLength(1);
  });

  it('syncs both sinks independently and commits only after both succeed', async () => {
    const store = new MemoryQueue();
    const qualification = qualifyClientEnquiry(enquiry);
    await enqueueClientIntake(enquiry, qualification, store, { authenticated: true, formId: 'npXRKB', tallyEventId: 'event-002', rawBodySha256: 'b'.repeat(64), now: '2026-12-13T20:00:00.000Z' });
    let sheetsCalls = 0;
    const first = await processNextClientIntake(store, {
      hyperlevel: sink({ status: 'synced', externalIds: { contactId: 'contact-1' } }),
      sheets: { sync: async () => { sheetsCalls += 1; return { status: 'failed', errorCode: 'sheets_unavailable' }; } },
    }, { now: '2026-12-13T20:00:00.000Z' });
    expect(first.status).toBe('retry');
    expect(store.rows[0].hyperlevel_sync_status).toBe('synced');
    expect(store.rows[0].sheets_sync_status).toBe('pending');
    store.rows[0].next_attempt_at = '2026-12-13T20:01:00.000Z';
    const second = await processNextClientIntake(store, {
      hyperlevel: sink({ status: 'synced', externalIds: { contactId: 'contact-1' } }),
      sheets: { sync: async () => { sheetsCalls += 1; return { status: 'synced' }; } },
    }, { now: '2026-12-13T20:02:00.000Z' });
    expect(second.status).toBe('committed');
    expect(sheetsCalls).toBe(2);
    expect(store.rows[0].status).toBe('committed');
  });
});
