import { describe, expect, it } from 'vitest';
import { auditWorkflow, inactiveWorkflow, listTemplates, N8nApi } from '../bridge/n8n-control.mjs';

const workflow = (nodes) => ({ name: 'fixture', active: true, nodes, connections: {}, settings: {} });
const node = (type, parameters = {}) => ({ id: '1', name: 'step', type, typeVersion: 1, position: [0, 0], parameters });

describe('n8n control bridge policy', () => {
  it('allows the existing core-only template shape but keeps review for external hosts', () => {
    const result = auditWorkflow(workflow([node('n8n-nodes-base.httpRequest', { url: 'https://DEINE-DOMAIN/api/hooks' })]));
    expect(result.ok).toBe(true);
    expect(result.requiresReview).toBe(false);
  });

  it('lists only repository n8n templates', () => {
    expect(listTemplates()).toEqual(expect.arrayContaining(['01-ereignisse-abonnieren.json', '06-verpasster-anruf-aufgabe.json']));
  });

  it('blocks code, community nodes, private targets and embedded credentials', () => {
    const result = auditWorkflow(workflow([
      node('community.example.node'),
      node('n8n-nodes-base.code', { jsCode: 'return items' }),
      node('n8n-nodes-base.httpRequest', { url: 'http://127.0.0.1:5678' }),
      node('n8n-nodes-base.set', { value: 'Bearer abcdefghijklmnopqrstuvwxyz' }),
    ]));
    expect(result.ok).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toEqual(expect.arrayContaining(['untrusted_node', 'unsafe_node', 'insecure_request', 'embedded_secret']));
  });

  it('rejects dynamic request targets for review and preserves inactive imports', () => {
    const result = auditWorkflow(workflow([node('n8n-nodes-base.httpRequest', { url: '={{ $json.target }}' })]));
    expect(result.ok).toBe(true);
    expect(result.requiresReview).toBe(true);
    const copy = inactiveWorkflow(workflow([]));
    expect(copy.active).toBe(false);
    expect(copy.id).toBeUndefined();
  });

  it('forces API-created workflows inactive and strips server metadata', async () => {
    let requestBody;
    const api = new N8nApi({
      apiKey: 'fixture-api-key',
      fetchImpl: async (_url, request) => {
        requestBody = JSON.parse(request.body);
        return new Response(JSON.stringify({ id: 'created-fixture' }), { status: 200, headers: { 'content-type': 'application/json' } });
      },
    });
    await api.createWorkflow({
      ...workflow([node('n8n-nodes-base.manualTrigger')]),
      id: 'server-id',
      createdAt: 'server-time',
      updatedAt: 'server-time',
    });
    expect(requestBody.active).toBe(false);
    expect(requestBody.id).toBeUndefined();
    expect(requestBody.createdAt).toBeUndefined();
    expect(requestBody.updatedAt).toBeUndefined();
  });
});
