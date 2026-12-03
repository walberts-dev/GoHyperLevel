import { expect, it } from 'vitest';
import { Db } from '../server/core/db';
import { trackSqliteChanges } from './sqlite-write-tracker';
import { tableColumns, foreignSnapshot } from './security-fixtures';
import type { App } from '../server/core/app';

it('tracks ordinary writes and FTS shadow changes without unsafe shadow-table triggers', () => {
  const db = new Db(':memory:');
  try {
    db.raw.exec('CREATE TABLE messages (id TEXT); CREATE VIRTUAL TABLE messages_fts USING fts5(body)');
    const tracker = trackSqliteChanges(db);
    tracker.reset();
    expect(tracker.tables()).toEqual([]);
    db.run('INSERT INTO messages VALUES (?)', 'one');
    db.run('INSERT INTO messages_fts VALUES (?)', 'hello');
    expect(tracker.tables()).toContain('messages');
    expect(tracker.tables()).toContain('messages_fts');
    expect(tracker.tables().some(name => name.startsWith('messages_fts_'))).toBe(true);
    expect(db.all("SELECT name FROM sqlite_temp_master WHERE type='trigger' AND tbl_name LIKE 'messages_fts%'")).toEqual([]);
    tracker.reset();
    expect(tracker.tables()).toEqual([]);
    db.run('DELETE FROM messages_fts');
    expect(tracker.tables()).toContain('messages_fts');
    tracker.reset();
    db.run('UPDATE messages SET id = id');
    expect(tracker.tables()).toEqual(['messages']);
    tracker.reset();
    // The content is identical, but the old trigger instrumentation would still detect this write.
    db.run('UPDATE messages_fts_config SET v = v');
    expect(tracker.tables()).toContain('__unattributed_sqlite_write__');
  } finally { db.close(); }
});

it('invalidates isolation schema metadata after DDL and snapshots the new table', () => {
  const db = new Db(':memory:');
  const app = { db } as App;
  try {
    const initial = tableColumns(app);
    expect(tableColumns(app)).toBe(initial);
    db.raw.exec('CREATE TABLE late_records (id TEXT, location_id TEXT)');
    db.run('INSERT INTO late_records VALUES (?, ?)', 'late-id', 'foreign-location');
    expect(tableColumns(app).get('late_records')).toEqual(['id', 'location_id']);
    expect(foreignSnapshot(app, ['foreign-location']).get('late_records')?.size).toBe(1);
    db.raw.exec('ALTER TABLE late_records ADD COLUMN body TEXT');
    expect(tableColumns(app).get('late_records')).toContain('body');
  } finally { db.close(); }
});
