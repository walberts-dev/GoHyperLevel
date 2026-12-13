import { describe, expect, it } from 'vitest';
import { HyperLevelClient, type HyperLevelResponse } from '../server/services/hyperlevel-client.js';

function response(body: unknown, status = 200): HyperLevelResponse {
  return { status, ok: status >= 200 && status < 300, json: async () => body };
}

describe('HyperLevel client boundary', () => {
  it('requires HTTPS and rejects credential-bearing API URLs', () => {
    expect(() => new HyperLevelClient({ baseUrl: 'http://app.neoworx.ai/api', token: 'synthetic' })).toThrow('HTTPS');
    expect(() => new HyperLevelClient({ baseUrl: 'https://user:pass@app.neoworx.ai/api', token: 'synthetic' })).toThrow('credentials');
  });

  it('uses bearer authentication for read probes without logging or writing', async () => {
    const calls: Array<{ url: string; init?: { method?: string; headers?: Record<string, string>; body?: string; redirect?: 'error' } }> = [];
    const client = new HyperLevelClient({
      baseUrl: 'https://app.neoworx.ai/api',
      token: 'synthetic-token',
      fetchImpl: async (url, init) => {
        calls.push({ url, init });
        return response({ pipelines: [] });
      },
    });
    await client.getPipelines();
    expect(calls[0].url).toBe('https://app.neoworx.ai/api/pipelines');
    expect(calls[0].init?.headers?.authorization).toBe('Bearer synthetic-token');
    expect(calls[0].init?.body).toBeUndefined();
    expect(calls[0].init?.redirect).toBe('error');
  });

  it('fails closed for writes until explicitly enabled', async () => {
    const client = new HyperLevelClient({
      baseUrl: 'https://app.neoworx.ai/api',
      token: 'synthetic-token',
      fetchImpl: async () => response({ created: true }, 201),
    });
    await expect(client.createContact({ email: 'client@synthetic.invalid' })).rejects.toThrow('writes are disabled');
  });
});
