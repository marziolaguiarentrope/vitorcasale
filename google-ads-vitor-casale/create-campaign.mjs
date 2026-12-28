import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect } from './ads-api.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const plan = JSON.parse(readFileSync(join(ROOT, 'plan.json'), 'utf8'));
const operationText = readFileSync(join(ROOT, 'campaign-operations.json'), 'utf8');
const operations = JSON.parse(operationText);
const validation = JSON.parse(readFileSync(join(ROOT, 'validation.json'), 'utf8'));
if (existsSync(join(ROOT, 'creation-result.json'))) throw new Error('Creation result already exists. Inspect remote state before another creation.');
if (!validation.success || validation.operationCount !== operations.length) throw new Error('Validate this payload first.');
if (plan.customerId !== '8525846956' || plan.managerId !== '8057581307') throw new Error('Unexpected destination.');
const campaignCreate = operations.find(operation => operation.campaignOperation?.create)?.campaignOperation.create;
const budgetCreate = operations.find(operation => operation.campaignBudgetOperation?.create)?.campaignBudgetOperation.create;
if (campaignCreate?.status !== 'PAUSED' || budgetCreate?.amountMicros !== '30000000') throw new Error('Expected a paused campaign with the approved R$ 30/day budget.');
if (!operations.some(operation => operation.campaignCriterionOperation?.create?.location?.geoTargetConstant === 'geoTargetConstants/1001763')) throw new Error('Expected Ribeirão Preto targeting.');
if (operations.filter(operation => operation.adGroupOperation?.create).length !== 3) throw new Error('Expected exactly three ad groups.');
const ads = await connect();
const existing = await ads.search(`SELECT campaign.id, campaign.name FROM campaign WHERE campaign.name = '${plan.campaignName}' AND campaign.status != 'REMOVED'`);
if (existing.length) throw new Error('Campaign already exists. Verify it instead of duplicating it.');
const account = (await ads.search('SELECT customer.id, customer.descriptive_name FROM customer LIMIT 1'))[0]?.customer;
if (account?.id !== plan.customerId || account.descriptiveName !== 'Conforma') throw new Error('Account identity changed; inspect before applying.');
const legacy = await ads.search(`SELECT campaign.id, campaign.status FROM campaign WHERE campaign.id = ${plan.legacy.campaignId}`);
if (legacy[0]?.campaign?.status !== 'PAUSED') throw new Error('Legacy campaign status changed; inspect before applying.');
const hash = createHash('sha256').update(operationText).digest('hex');
writeFileSync(join(ROOT, 'before-change.json'), JSON.stringify({ checkedAt: new Date().toISOString(), account, legacyCampaign: legacy[0].campaign, payloadSha256: hash, approvedBudgetBrlPerDay: 30, approvedLocation: 'Ribeirão Preto', requestedStatus: 'PAUSED' }, null, 2) + '\n');
try {
  const result = await ads.mutate(operations, { validateOnly: false });
  const record = { createdAt: new Date().toISOString(), customerId: plan.customerId, payloadSha256: hash, result };
  writeFileSync(join(ROOT, 'creation-result.json'), JSON.stringify(record, null, 2) + '\n');
  const resources = (result.mutateOperationResponses ?? []).flatMap(response => Object.entries(response).map(([type, value]) => ({ type, resourceName: value.resourceName })));
  const campaign = resources.find(resource => resource.type === 'campaignResult');
  console.log(JSON.stringify({ created: true, customerId: plan.customerId, accountName: plan.accountName, campaign, adGroups: resources.filter(resource => resource.type === 'adGroupResult'), responseCount: resources.length, status: 'PAUSED' }, null, 2));
} catch (error) {
  writeFileSync(join(ROOT, 'creation-error.json'), JSON.stringify({ recordedAt: new Date().toISOString(), error: error.message, note: 'Verify remote state before retrying a mutation.' }, null, 2) + '\n');
  throw error;
}
