import { readFileSync } from 'node:fs';
import { LOCK_LABELS } from '../server/services/appearance-model';
import appearance from '../web/src/i18n/en/appearance';
import handover from '../web/src/i18n/en/handover';
import agencyPlatform from '../web/src/i18n/en/agencyplatform';
import { afterEach, describe, expect, it } from 'vitest';
import { scanSource } from '../scripts/i18n-check.mjs';
import { setLocale, tr } from '../web/src/i18n';
import { invoiceMessage } from '../web/src/i18n/invoice-message';
import diagnostics from '../web/src/i18n/en/invoicediagnostics';
import tourCopy from '../web/src/i18n/en/tourcopy';
import { tourById } from '../web/src/tour/catalog';
import { tourText } from '../web/src/tour/handbook';

afterEach(() => setLocale('de', { remember: false }));

describe('localisation candidate', () => {
  it('loads the live player dictionary through the native namespace and keeps the printable copy in sync', async () => {
    await setLocale('en', { remember: false, also: ['tourcopy'] });
    for (const id of ['start-basics', 'agency-overview', 'clients-snapshots', 'ai-assistant', 'white-label', 'integrations', 'agent', 'ai-providers', 'login-settings', 'todoist', 'supabase', 'operations', 'partner-links']) {
      const tour = tourById(id);
      expect(tour, id).toBeDefined();
      for (const step of tour!.steps) {
        expect(tr('tourcopy')(step.title), id).toBe(tourText(step.title, 'en'));
        expect(tr('tourcopy')(step.text), id).toBe(tourText(step.text, 'en'));
        expect(tr('tourcopy')(step.text), id).not.toBe(step.text);
      }
    }
    for (const [de, en] of Object.entries(tourCopy)) {
      expect(en.match(/\{\w+\}/g)?.sort(), de).toEqual(de.match(/\{\w+\}/g)?.sort());
    }
    await setLocale('de', { remember: false });
    expect(tr('tourcopy')('Willkommen!')).toBe('Willkommen!');
  });

  it('translates nested invoice diagnostics while preserving rule references, values and German rendering', async () => {
    await setLocale('en', { remember: false, also: ['invoicediagnostics'] });
    const examples = [
      ['Position 7: Menge (BT-129) fehlt', 'Line 7: quantity (BT-129) is missing'],
      ['Aufschlüsselung S 19 %: Steuerbetrag 19.01 – erwartet 19.00 (steuerpflichtiger Betrag × Satz, kaufmännisch gerundet)', 'VAT breakdown S 19 %: tax amount 19.01 – expected 19.00 (taxable amount × rate, rounded half up)'],
      ['Verkäufer: elektronische Adresse (BT-34) fehlt', 'Seller: electronic address (BT-34) is missing'],
      ['Gesamtbetrag ohne USt (BT-109) fehlt', 'Total excluding VAT (BT-109) is missing'],
    ];
    for (const [de, en] of examples) {
      expect(invoiceMessage('en', de)).toBe(en);
      expect(invoiceMessage('de', de)).toBe(de);
    }
    expect(invoiceMessage('en', 'Unbekannte Meldung')).toBe('Unbekannte Meldung');
    expect(invoiceMessage('en', 'constructor')).toBe('constructor');
    for (const [de, en] of Object.entries(diagnostics)) {
      expect(en.match(/\{v\d\}/g)?.sort(), de).toEqual(de.match(/\{v\d\}/g)?.sort());
    }
  });

  it('covers dynamic appearance and handover labels and preserves their placeholders', () => {
    for (const label of Object.values(LOCK_LABELS)) expect(Object.hasOwn(appearance, label), label).toBe(true);
    const source = readFileSync(new URL('../web/src/tour/handover.tsx', import.meta.url), 'utf8');
    for (const [, label] of source.matchAll(/label: '([^']+)'/g)) expect(Object.hasOwn(handover, label), label).toBe(true);
    for (const catalog of [appearance, handover, agencyPlatform]) {
      for (const [de, translation] of Object.entries(catalog)) {
        const values = typeof translation === 'string' ? [translation] : Object.values(translation);
        for (const en of values) expect(en.match(/\{\w+\}/g)?.sort(), de).toEqual(de.match(/\{\w+\}/g)?.sort());
      }
    }
  });

  it('recognises the source frames of runtime-composed catalogue messages in the native audit', () => {
    const source = 'const message = `Position ${id}: Menge (${rule}) fehlt`;';
    const result = scanSource('server/example.ts', source, { scan: false });
    expect(result.literals.has('Position {v0}: Menge ({v1}) fehlt')).toBe(true);
  });

  it('translates built-in agency, usage, appearance and agent metadata without changing unknown customer content', async () => {
    await setLocale('en', { remember: false, also: ['appearance', 'assistant', 'agentconfig', 'integrations', 'handover'] });
    expect(tr('assistant')('Nutzung & Limit')).toBe('Usage & limit');
    expect(tr('assistant')('Snapshot-Übersetzung')).toBe('Snapshot translation');
    expect(tr('agentconfig')('Vertriebs-Assistent')).toBe('Sales Assistant');
    expect(tr('agentconfig')('Kontakte & Firmen')).toBe('Contacts & companies');
    expect(tr('integrations')('Verbindung testen')).toBe('Test connection');
    expect(tr('agentconfig')('Mein eigener Agent')).toBe('Mein eigener Agent');
    await setLocale('de', { remember: false });
    expect(tr('assistant')('Nutzung & Limit')).toBe('Nutzung & Limit');
  });
});
