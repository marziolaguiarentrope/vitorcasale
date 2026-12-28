import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
export const plan = JSON.parse(readFileSync(join(ROOT, 'plan.json'), 'utf8'));
const keywordPolicyReviews = new Map((plan.keywordPolicyReviews ?? []).map(review => [review.keyword, review.key]));
const customer = `customers/${plan.customerId}`;
const campaign = `${customer}/campaigns/-2`;
const length = text => [...text].length;
const errors = [];
const assertLength = (text, limit, label) => { if (length(text) > limit) errors.push(`${label}: ${length(text)}/${limit}: ${text}`); };
for (const group of plan.adGroups) {
  group.headlines.forEach(text => assertLength(text, 30, 'Headline'));
  group.descriptions.forEach(text => assertLength(text, 90, 'Description'));
  for (const key of ['path1', 'path2']) assertLength(group[key], 15, key);
  if (group.headlines.length !== 15 || group.descriptions.length !== 4) errors.push(`Incomplete RSA: ${group.name}`);
  if (new Set(group.headlines.map(text => text.toLowerCase())).size !== group.headlines.length) errors.push(`Duplicate headline: ${group.name}`);
}
for (const link of plan.sitelinks) {
  assertLength(link.text, 25, 'Sitelink');
  assertLength(link.description1, 35, 'Sitelink description');
  assertLength(link.description2, 35, 'Sitelink description');
}
plan.callouts.forEach(text => assertLength(text, 25, 'Callout'));
plan.structuredSnippet.values.forEach(text => assertLength(text, 25, 'Snippet value'));
if (errors.length) throw new Error(errors.join('\n'));

export const operations = [
  { customerOperation: { update: { resourceName: customer, descriptiveName: plan.accountName }, updateMask: 'descriptiveName' } },
  { customerAssetOperation: { remove: plan.legacy.logoAssociation } },
  { campaignBudgetOperation: { create: { resourceName: `${customer}/campaignBudgets/-1`, name: 'Vitor Casale | Pesquisa | R$ 30 dia', amountMicros: String(plan.budgetBrlPerDay * 1e6), deliveryMethod: 'STANDARD', explicitlyShared: false } } },
  { conversionActionOperation: { create: { resourceName: `${customer}/conversionActions/-10`, ...plan.conversion, status: 'ENABLED', clickThroughLookbackWindowDays: 30, valueSettings: { defaultValue: 0, defaultCurrencyCode: 'BRL', alwaysUseDefaultValue: true } } } },
  { campaignOperation: { create: { resourceName: campaign, name: plan.campaignName, status: 'PAUSED', advertisingChannelType: 'SEARCH', campaignBudget: `${customer}/campaignBudgets/-1`, containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING', targetSpend: { cpcBidCeilingMicros: String(plan.bidding.maxCpcBrl * 1e6) }, networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false }, geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE', negativeGeoTargetType: 'PRESENCE' }, finalUrlSuffix: plan.trackingSuffix } } },
  { campaignCriterionOperation: { create: { campaign, location: { geoTargetConstant: plan.location.resourceName }, negative: false } } },
  { campaignCriterionOperation: { create: { campaign, language: { languageConstant: 'languageConstants/1014' } } } }
];
const addNegative = (text, matchType, adGroup) => operations.push(adGroup ? { adGroupCriterionOperation: { create: { adGroup, negative: true, keyword: { text, matchType } } } } : { campaignCriterionOperation: { create: { campaign, negative: true, keyword: { text, matchType } } } });
for (const text of plan.campaignNegativeBroad) addNegative(text, 'BROAD');
for (const text of plan.campaignNegativePhrase) addNegative(text, 'PHRASE');
for (const text of plan.campaignNegativeExact) addNegative(text, 'EXACT');

plan.adGroups.forEach((group, index) => {
  const adGroup = `${customer}/adGroups/${-3 - index}`;
  operations.push({ adGroupOperation: { create: { resourceName: adGroup, campaign, name: group.name, type: 'SEARCH_STANDARD', status: 'ENABLED' } } });
  for (const text of group.keywords) for (const matchType of ['EXACT', 'PHRASE']) operations.push({ adGroupCriterionOperation: { create: { adGroup, status: 'ENABLED', keyword: { text, matchType } }, ...(keywordPolicyReviews.has(text) ? { exemptPolicyViolationKeys: [keywordPolicyReviews.get(text)] } : {}) } });
  for (const text of group.brandExact) operations.push({ adGroupCriterionOperation: { create: { adGroup, status: 'ENABLED', keyword: { text, matchType: 'EXACT' } } } });
  for (const text of group.negativePhrases) addNegative(text, 'PHRASE', adGroup);
  operations.push({ adGroupAdOperation: { create: { adGroup, status: 'ENABLED', ad: { finalUrls: [group.finalUrl], responsiveSearchAd: { path1: group.path1, path2: group.path2, headlines: group.headlines.map((text, index) => ({ text, ...(index === 0 ? { pinnedField: 'HEADLINE_1' } : {}) })), descriptions: group.descriptions.map((text, index) => ({ text, ...(index === 0 ? { pinnedField: 'DESCRIPTION_1' } : {}) })) } } } } });
});

let assetId = -100;
function addAsset(asset, fieldType) {
  const resourceName = `${customer}/assets/${assetId--}`;
  operations.push({ assetOperation: { create: { resourceName, ...asset } } });
  operations.push({ campaignAssetOperation: { create: { campaign, asset: resourceName, fieldType, status: 'ENABLED' } } });
}
for (const link of plan.sitelinks) addAsset({ name: `Vitor Casale | ${link.text}`, finalUrls: [link.url], sitelinkAsset: { linkText: link.text, description1: link.description1, description2: link.description2 } }, 'SITELINK');
for (const text of plan.callouts) addAsset({ name: `Vitor Casale | ${text}`, calloutAsset: { calloutText: text } }, 'CALLOUT');
addAsset({ name: 'Vitor Casale | Serviços', structuredSnippetAsset: plan.structuredSnippet }, 'STRUCTURED_SNIPPET');
addAsset({ name: 'Vitor Casale | Telefone', callAsset: { ...plan.phone, callConversionReportingState: 'DISABLED' } }, 'CALL');
addAsset({ name: 'Vitor Casale | Nome Comercial', textAsset: { text: 'Vitor Casale' } }, 'BUSINESS_NAME');

writeFileSync(join(ROOT, 'campaign-operations.json'), JSON.stringify(operations, null, 2) + '\n');
const totals = {
  operations: operations.length,
  adGroups: plan.adGroups.length,
  responsiveSearchAds: plan.adGroups.length,
  headlines: plan.adGroups.reduce((sum, group) => sum + group.headlines.length, 0),
  descriptions: plan.adGroups.reduce((sum, group) => sum + group.descriptions.length, 0),
  positiveKeywords: plan.adGroups.reduce((sum, group) => sum + group.keywords.length * 2 + group.brandExact.length, 0),
  campaignNegatives: plan.campaignNegativeBroad.length + plan.campaignNegativePhrase.length + plan.campaignNegativeExact.length,
  routingNegatives: plan.adGroups.reduce((sum, group) => sum + group.negativePhrases.length, 0),
  sitelinks: plan.sitelinks.length, callouts: plan.callouts.length, assetCount: -100 - assetId
};
console.log(JSON.stringify({ validation: 'PASS', totals, budgetBrlPerDay: plan.budgetBrlPerDay, location: plan.location.name, status: plan.campaignStatus }, null, 2));
