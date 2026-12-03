import { afterAll, beforeAll, expect, it } from 'vitest';
import { startTestApp } from './helpers';
import { foreignSnapshot, diffSnapshots } from './security-fixtures';
import { installOutboundGuard, uninstallOutboundGuard } from '../server/services/outbound-guard';

let t: Awaited<ReturnType<typeof startTestApp>>;
beforeAll(async () => { installOutboundGuard(); t=await startTestApp(); await t.setup(); });
afterAll(async () => { try { await t?.close(); } finally { uninstallOutboundGuard(); } });

it('distinguishes a pending tenant B delivery from a tenant A write, then establishes a quiescent boundary', async () => {
  const A=t.api.location;
  const B=(await t.api.post('/api/locations',{name:'Fixture B'})).data.id;
  const contact=(await t.api.post('/api/contacts',{first_name:'LEAKMARKB'},{'x-location-id':B})).data;
  await t.app.events.flush();
  const hook=(await t.api.post('/api/hooks',{target_url:'https://example.com/hook',event:'contact.created'},{'x-location-id':B})).data;
  expect(hook.id).toBeTruthy();
  let release!:()=>void;
  let began!:()=>void;
  const barrier=new Promise<void>(resolve=>{release=resolve;});
  const started=new Promise<void>(resolve=>{began=resolve;});
  const deliveries: string[]=[];
  t.app.services.restHookFetch=async (_url: string, options: {body:string})=>{deliveries.push(options.body);began();await barrier;return new Response('ok',{status:200});};
  t.app.events.emit(B,'contact.created',{contactId:contact.id});
  await started;
  const before=foreignSnapshot(t.app,[B,contact.id]);
  const original=t.app.db.get('SELECT * FROM contacts WHERE id = ?',contact.id);
  const own=await t.api.post('/api/contacts',{first_name:'Alpha'},{'x-location-id':A});
  expect(own.status).toBe(200);
  expect(JSON.stringify(own.data)).not.toContain('LEAKMARKB');
  release();
  await t.app.events.flush();
  const after=foreignSnapshot(t.app,[B,contact.id]);
  expect(diffSnapshots(before,after).some(line=>line.startsWith('rest_hooks ')||line.startsWith('rest_hook_deliveries '))).toBe(true);
  expect(t.app.db.get('SELECT * FROM contacts WHERE id = ?',contact.id)).toEqual(original);
  expect(deliveries).toHaveLength(1);
  expect(deliveries[0]).toContain(contact.id);
  // Once prior events settle, the same A write causes no B row to change.
  const settled=foreignSnapshot(t.app,[B,contact.id]);
  await t.api.post('/api/contacts',{first_name:'Alpha again'},{'x-location-id':A});
  await t.app.events.flush();
  expect(diffSnapshots(settled,foreignSnapshot(t.app,[B,contact.id]))).toEqual([]);
});
