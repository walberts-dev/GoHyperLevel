#!/usr/bin/env node
import { readFileSync, readdirSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_BASE_URL = 'https://aios.neoworx.ai';
const API_PREFIX = '/api/v1';
const SAFE_TEMPLATE_ROOT = resolve(process.cwd(), 'integrations', 'n8n');

const BLOCKED_NODE_TYPES = new Set([
  'n8n-nodes-base.code',
  'n8n-nodes-base.executeCommand',
  'n8n-nodes-base.readWriteFile',
  'n8n-nodes-base.ssh',
  'n8n-nodes-base.git',
  'n8n-nodes-base.function',
  'n8n-nodes-base.functionItem',
]);

const NETWORK_NODE_TYPES = new Set([
  'n8n-nodes-base.httpRequest',
  'n8n-nodes-base.webhook',
  'n8n-nodes-base.respondToWebhook',
]);

const SECRET_PATTERNS = [
  /bearer\s+[a-z0-9._~+/=-]{20,}/i,
  /(?:sk|pk|rk|xox[baprs])-[-_a-z0-9]{16,}/i,
  /AIza[0-9a-z_-]{20,}/i,
  /eyJ[a-z0-9_-]{20,}\.[a-z0-9_-]{10,}\.[a-z0-9_-]{10,}/i,
  /(?:api[_-]?key|client[_-]?secret|password|token)\s*[:=]\s*["']?[^\s"']{12,}/i,
];

const privateHost = (hostname) => {
  const host = hostname.toLowerCase();
  return host === 'localhost' || host === 'ip6-localhost' || host === '0.0.0.0' || host === '::1' ||
    host.endsWith('.localhost') || host.endsWith('.local') ||
    /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) || host.includes(':');
};

const walkStrings = (value, path = '$', out = []) => {
  if (typeof value === 'string') out.push({ path, value });
  else if (Array.isArray(value)) value.forEach((entry, index) => walkStrings(entry, `${path}[${index}]`, out));
  else if (value && typeof value === 'object') Object.entries(value).forEach(([key, entry]) => walkStrings(entry, `${path}.${key}`, out));
  return out;
};

export function auditWorkflow(workflow, options = {}) {
  const issues = [];
  const nodes = Array.isArray(workflow?.nodes) ? workflow.nodes : [];
  const allowedHosts = new Set((options.allowedHosts ?? []).map((host) => String(host).toLowerCase()));

  if (!workflow || typeof workflow !== 'object') issues.push({ severity: 'block', code: 'invalid_workflow', message: 'Workflow must be an object.' });
  if (!workflow?.name || typeof workflow.name !== 'string') issues.push({ severity: 'block', code: 'missing_name', message: 'Workflow name is required.' });
  if (!nodes.length) issues.push({ severity: 'block', code: 'no_nodes', message: 'Workflow contains no nodes.' });

  for (const [index, node] of nodes.entries()) {
    const location = `nodes[${index}]${node?.name ? `:${node.name}` : ''}`;
    const type = typeof node?.type === 'string' ? node.type : '';
    if (!type) issues.push({ severity: 'block', code: 'missing_node_type', location, message: 'Node type is required.' });
    if (type && !type.startsWith('n8n-nodes-base.')) {
      issues.push({ severity: 'block', code: 'untrusted_node', location, message: `Non-core or community node is not allowed: ${type}` });
    }
    if (BLOCKED_NODE_TYPES.has(type)) issues.push({ severity: 'block', code: 'unsafe_node', location, message: `High-risk node is not allowed by the import policy: ${type}` });
    if (NETWORK_NODE_TYPES.has(type)) {
      const urlValues = walkStrings(node?.parameters ?? {}).filter(({ path, value }) => /url|uri|endpoint|host/i.test(path) || /^https?:\/\//i.test(value));
      for (const { path, value } of urlValues) {
        if (/^https?:\/\//i.test(value)) {
          try {
            const url = new URL(value);
            if (url.protocol !== 'https:') issues.push({ severity: 'block', code: 'insecure_request', location: `${location}.${path}`, message: 'External requests must use HTTPS.' });
            else if (privateHost(url.hostname)) issues.push({ severity: 'block', code: 'private_request', location: `${location}.${path}`, message: 'Requests to local or private hosts are not allowed.' });
            else if (!url.hostname.includes('deine-domain') && allowedHosts.size && !allowedHosts.has(url.hostname.toLowerCase())) issues.push({ severity: 'review', code: 'unapproved_host', location: `${location}.${path}`, message: `External host requires approval: ${url.hostname}` });
            else if (!url.hostname.includes('deine-domain') && !allowedHosts.size) issues.push({ severity: 'review', code: 'external_host', location: `${location}.${path}`, message: `External host requires approval: ${url.hostname}` });
          } catch {
            issues.push({ severity: 'block', code: 'invalid_url', location: `${location}.${path}`, message: 'URL is invalid.' });
          }
        } else if (value.includes('{{') || value.startsWith('=')) {
          issues.push({ severity: 'review', code: 'dynamic_request', location: `${location}.${path}`, message: 'Dynamic request target requires human review.' });
        }
      }
    }
  }

  for (const { path, value } of walkStrings(workflow)) {
    if (SECRET_PATTERNS.some((pattern) => pattern.test(value))) issues.push({ severity: 'block', code: 'embedded_secret', location: path, message: 'Credential-like material is embedded in the workflow.' });
  }

  for (const [index, credential] of Object.entries(workflow.credentials ?? {})) {
    if (credential && typeof credential === 'object' && ('data' in credential || 'value' in credential || 'secret' in credential)) {
      issues.push({ severity: 'block', code: 'credential_data', location: `credentials.${index}`, message: 'Credential data must be provisioned in n8n, never imported.' });
    }
  }

  return {
    ok: issues.every((issue) => issue.severity !== 'block'),
    requiresReview: issues.some((issue) => issue.severity === 'review'),
    issues,
    summary: {
      nodeCount: nodes.length,
      coreNodeCount: nodes.filter((node) => String(node?.type ?? '').startsWith('n8n-nodes-base.')).length,
      networkNodeCount: nodes.filter((node) => NETWORK_NODE_TYPES.has(node?.type)).length,
    },
  };
}

export function inactiveWorkflow(workflow) {
  const copy = structuredClone(workflow);
  copy.active = false;
  delete copy.id;
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy;
}

export function loadTemplate(file, root = SAFE_TEMPLATE_ROOT) {
  const path = resolve(file);
  const relativePath = relative(resolve(root), path);
  if (!relativePath || relativePath.startsWith('..') || isAbsolute(relativePath)) throw new Error('Template must be inside integrations/n8n.');
  return JSON.parse(readFileSync(path, 'utf8'));
}

export function listTemplates(root = SAFE_TEMPLATE_ROOT) {
  return readdirSync(resolve(root)).filter((file) => file.endsWith('.json')).sort();
}

export class N8nApi {
  constructor({ baseUrl = process.env.N8N_BASE_URL || DEFAULT_BASE_URL, apiKey, fetchImpl = fetch } = {}) {
    if (!apiKey) throw new Error('Missing n8n API key. Use a root-only N8N_API_KEY_FILE; never commit or paste the key.');
    this.baseUrl = new URL(baseUrl).origin;
    this.apiKey = apiKey;
    this.fetch = fetchImpl;
  }

  async request(method, path, body, { idempotencyKey } = {}) {
    const headers = { accept: 'application/json', 'X-N8N-API-KEY': this.apiKey };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    const response = await this.fetch(`${this.baseUrl}${API_PREFIX}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    let data;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text.slice(0, 500) }; }
    if (!response.ok) throw new Error(`n8n API ${method} ${path} failed with HTTP ${response.status}: ${String(data?.message ?? data?.error ?? 'request failed').slice(0, 300)}`);
    return data;
  }

  listWorkflows(query = {}) { return this.request('GET', `/workflows?${new URLSearchParams(query)}`); }
  getWorkflow(id) { return this.request('GET', `/workflows/${encodeURIComponent(id)}`); }
  createWorkflow(workflow, options = {}) {
    const audit = auditWorkflow(workflow, options);
    if (!audit.ok || audit.requiresReview && !options.approveReview) throw new Error(`Workflow import blocked by audit: ${audit.issues.map((issue) => issue.code).join(', ')}`);
    return this.request('POST', '/workflows', inactiveWorkflow(workflow), { idempotencyKey: options.idempotencyKey });
  }
  updateWorkflow(id, workflow, options = {}) {
    const audit = auditWorkflow(workflow, options);
    if (!audit.ok || audit.requiresReview && !options.approveReview) throw new Error(`Workflow update blocked by audit: ${audit.issues.map((issue) => issue.code).join(', ')}`);
    return this.request('PUT', `/workflows/${encodeURIComponent(id)}`, { ...inactiveWorkflow(workflow), id }, { idempotencyKey: options.idempotencyKey });
  }
  validateWorkflow(workflow, options = {}) { return auditWorkflow(workflow, options); }
  executeWorkflow(id, input = {}, options = {}) {
    if (!options.confirmTest) throw new Error('Test execution requires explicit human approval (--confirm-test).');
    return this.request('POST', `/workflows/${encodeURIComponent(id)}/run`, input, { idempotencyKey: options.idempotencyKey });
  }
  activateWorkflow(id, options = {}) {
    if (!options.confirmActivation) throw new Error('Activation requires explicit human approval (--confirm-activation).');
    return this.request('POST', `/workflows/${encodeURIComponent(id)}/activate`, undefined, { idempotencyKey: options.idempotencyKey });
  }
  deactivateWorkflow(id) { return this.request('POST', `/workflows/${encodeURIComponent(id)}/deactivate`); }
}

export function readApiKey(file = process.env.N8N_API_KEY_FILE) {
  if (!file) throw new Error('Set N8N_API_KEY_FILE to a root-only or user-only file; inline API keys are disabled.');
  return readFileSync(file, 'utf8').trim();
}

function usage() {
  console.error('Usage: n8n-control.mjs templates | audit <template.json> | list | get <id> | import <template.json> | update <id> <template.json> | test <id> --confirm-test | activate <id> --confirm-activation');
}

async function main(argv = process.argv.slice(2)) {
  const [command, ...args] = argv;
  if (!command) return usage();
  if (command === 'templates') return console.log(JSON.stringify(listTemplates(), null, 2));
  if (command === 'audit') {
    const result = auditWorkflow(loadTemplate(args[0]));
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    if (!result.ok) process.exitCode = 2;
    return;
  }
  const api = new N8nApi({ apiKey: readApiKey() });
  if (command === 'list') return console.log(JSON.stringify(await api.listWorkflows(), null, 2));
  if (command === 'get') return console.log(JSON.stringify(await api.getWorkflow(args[0]), null, 2));
  if (command === 'import') return console.log(JSON.stringify(await api.createWorkflow(loadTemplate(args[0]), { approveReview: args.includes('--approve-review') }), null, 2));
  if (command === 'update') return console.log(JSON.stringify(await api.updateWorkflow(args[0], loadTemplate(args[1]), { approveReview: args.includes('--approve-review') }), null, 2));
  if (command === 'test') return console.log(JSON.stringify(await api.executeWorkflow(args[0], {}, { confirmTest: args.includes('--confirm-test') }), null, 2));
  if (command === 'activate') return console.log(JSON.stringify(await api.activateWorkflow(args[0], { confirmActivation: args.includes('--confirm-activation') }), null, 2));
  usage();
  process.exitCode = 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
