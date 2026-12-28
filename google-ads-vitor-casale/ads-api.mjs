import { execFileSync } from 'node:child_process';

export async function connect() {
  const variables = JSON.parse(execFileSync('railway.exe', ['variable', 'list', '-p', '5408f292-7900-4095-94fe-174fcba7b406', '-e', '0ae04cf4-e33a-4225-b483-930c90ba13b8', '-s', 'conforma-app', '--json'], { encoding: 'utf8', timeout: 25000, stdio: ['ignore', 'pipe', 'pipe'] }));
  const manager = String(variables.GOOGLE_ADS_MANAGER_ID).replace(/-/g, '').trim();
  if (manager !== '8057581307') throw new Error('Unexpected manager account.');
  const auth = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: variables.GOOGLE_ADS_CLIENT_ID, client_secret: variables.GOOGLE_ADS_CLIENT_SECRET, refresh_token: variables.GOOGLE_ADS_REFRESH_TOKEN }),
    signal: AbortSignal.timeout(20000)
  });
  const token = await auth.json();
  if (!auth.ok || !token.access_token) throw new Error(`OAuth HTTP ${auth.status}: ${token.error ?? 'unavailable'}`);
  const secrets = [variables.GOOGLE_ADS_CLIENT_ID, variables.GOOGLE_ADS_CLIENT_SECRET, variables.GOOGLE_ADS_REFRESH_TOKEN, variables.GOOGLE_ADS_DEVELOPER_TOKEN, token.access_token].filter(Boolean);
  const scrub = value => secrets.reduce((text, secret) => text.replaceAll(secret, '[redacted]'), String(value));
  async function post(path, payload) {
    const response = await fetch(`https://googleads.googleapis.com/${variables.GOOGLE_ADS_API_VERSION}/${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.access_token}`, 'developer-token': variables.GOOGLE_ADS_DEVELOPER_TOKEN, 'login-customer-id': manager, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: AbortSignal.timeout(45000)
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.partialFailureError) {
      const error = body.error ?? body.partialFailureError;
      const allErrors = (error?.details ?? []).flatMap(detail => detail.errors ?? []);
      const rootErrors = allErrors.filter(item => item.errorCode?.mutateError !== 'RESOURCE_NOT_FOUND');
      const selected = (rootErrors.length ? rootErrors : allErrors).slice(0, 12).map(item => ({ code: item.errorCode, message: item.message, trigger: item.trigger, location: item.location, details: item.details }));
      throw new Error(scrub(JSON.stringify({ http: response.status, status: error?.status, message: error?.message, errorCount: allErrors.length, errors: selected })));
    }
    return body;
  }
  async function search(query, customer = '8525846956') {
    const rows = []; let pageToken;
    do {
      const result = await post(`customers/${customer}/googleAds:search`, { query, ...(pageToken ? { pageToken } : {}) });
      rows.push(...result.results ?? []); pageToken = result.nextPageToken;
    } while (pageToken);
    return rows;
  }
  async function mutate(operations, { validateOnly = true, customer = '8525846956' } = {}) {
    return post(`customers/${customer}/googleAds:mutate`, { mutateOperations: operations, validateOnly, partialFailure: false });
  }
  return { manager, search, post, mutate };
}
