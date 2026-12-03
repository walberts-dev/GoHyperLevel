import { createHash } from 'node:crypto';
import type { Db } from '../server/core/db.js';

/** Never attach triggers to FTS shadow tables: doing so crashes node:sqlite during FTS writes.
 * Normal tables retain event tracking; virtual/shadow tables retain before/after content checks. */
export function trackSqliteChanges(db: Db) {
  const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;
  const tables = db.all<{ schema: string; name: string; type: string }>('PRAGMA table_list')
    .filter(row => row.schema === 'main' && row.type !== 'view' && !row.name.startsWith('sqlite_'));
  const indirect = tables.filter(row => row.type === 'shadow' || row.type === 'virtual');
  const digest = (name: string) => {
    const hash = createHash('sha256');
    for (const row of db.prepare(`SELECT * FROM ${quoted(name)}`).iterate()) hash.update(JSON.stringify(row)).update('\n');
    return hash.digest('hex');
  };
  let before = new Map<string, string>();
  db.raw.exec('CREATE TEMP TABLE IF NOT EXISTS _sweep_changes (tbl TEXT)');
  for (const { name, type } of tables) {
    if (type !== 'table') continue;
    for (const event of ['INSERT', 'UPDATE', 'DELETE']) {
      db.raw.exec(`CREATE TEMP TRIGGER IF NOT EXISTS ${quoted(`_sweep_${name}_${event}`)} AFTER ${event} ON main.${quoted(name)} BEGIN INSERT INTO _sweep_changes VALUES ('${name.replaceAll("'", "''")}'); END`);
    }
  }
  return {
    reset() {
      db.raw.exec('DELETE FROM _sweep_changes');
      before = new Map(indirect.map(({ name }) => [name, digest(name)]));
    },
    tables() {
      const changed = new Set(db.all<{ tbl: string }>('SELECT DISTINCT tbl FROM _sweep_changes').map(row => row.tbl));
      for (const { name } of indirect) if (before.get(name) !== digest(name)) changed.add(name);
      return [...changed];
    },
  };
}
