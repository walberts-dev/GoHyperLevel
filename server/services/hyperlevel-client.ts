export interface HyperLevelResponse {
  status: number;
  ok: boolean;
  json(): Promise<unknown>;
}

export type HyperLevelFetch = (input: string, init?: {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  redirect?: 'error';
}) => Promise<HyperLevelResponse>;

export interface HyperLevelClientOptions {
  baseUrl: string;
  token: string;
  writesEnabled?: boolean;
  fetchImpl?: HyperLevelFetch;
}

export class HyperLevelApiError extends Error {
  constructor(public status: number, message: string, public path: string) {
    super(`${message} (${path})`);
  }
}

export class HyperLevelClient {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly writesEnabled: boolean;
  private readonly fetchImpl: HyperLevelFetch;

  constructor(options: HyperLevelClientOptions) {
    const base = new URL(options.baseUrl);
    if (base.protocol !== 'https:') throw new Error('HyperLevel API requires HTTPS');
    if (base.username || base.password || base.search || base.hash) throw new Error('HyperLevel API URL must not contain credentials or query data');
    if (!options.token.trim()) throw new Error('HyperLevel API token is required');
    this.baseUrl = base.toString().replace(/\/$/, '');
    this.token = options.token.trim();
    this.writesEnabled = options.writesEnabled === true;
    this.fetchImpl = options.fetchImpl ?? (fetch as unknown as HyperLevelFetch);
  }

  private async request(path: string, method: 'GET' | 'POST' | 'PATCH', body?: Record<string, unknown>): Promise<unknown> {
    if (!path.startsWith('/')) throw new Error('HyperLevel API paths must be absolute');
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers: {
        authorization: `Bearer ${this.token}`,
        accept: 'application/json',
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      redirect: 'error',
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof payload === 'object' && payload && 'error' in payload ? String((payload as { error?: unknown }).error) : `HTTP ${response.status}`;
      throw new HyperLevelApiError(response.status, message, path);
    }
    return payload;
  }

  private assertWritesEnabled(): void {
    if (!this.writesEnabled) throw new Error('HyperLevel writes are disabled');
  }

  getPipelines(): Promise<unknown> {
    return this.request('/pipelines', 'GET');
  }

  findContacts(email: string): Promise<unknown> {
    return this.request(`/contacts?q=${encodeURIComponent(email)}&limit=10`, 'GET');
  }

  findCompanies(domain: string): Promise<unknown> {
    return this.request(`/companies?q=${encodeURIComponent(domain)}&limit=10`, 'GET');
  }

  findOpportunities(contactId: string): Promise<unknown> {
    return this.request(`/opportunities?contact_id=${encodeURIComponent(contactId)}&status=all&limit=200`, 'GET');
  }

  createContact(input: Record<string, unknown>): Promise<unknown> {
    this.assertWritesEnabled();
    return this.request('/contacts', 'POST', input);
  }

  createCompany(input: Record<string, unknown>): Promise<unknown> {
    this.assertWritesEnabled();
    return this.request('/companies', 'POST', input);
  }

  createOpportunity(input: Record<string, unknown>): Promise<unknown> {
    this.assertWritesEnabled();
    return this.request('/opportunities', 'POST', input);
  }
}
