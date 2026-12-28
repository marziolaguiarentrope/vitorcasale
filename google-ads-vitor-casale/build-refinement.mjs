import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = dirname(fileURLToPath(import.meta.url));
const read = name => JSON.parse(readFileSync(join(ROOT, name), 'utf8'));
export const plan = read('refinement-plan.json');
const before = read('refinement-snapshot.json');
const policyReviews = existsSync(join(ROOT, 'refinement-policy-reviews.json')) ? read('refinement-policy-reviews.json') : [];
const reviewByText = new Map(policyReviews.map(review => [review.keyword, review.keys]));
const customer = `customers/${plan.customerId}`;
const campaign = `${customer}/campaigns/${plan.campaignId}`;
const normalize = text => String(text).normalize('NFC').toLocaleLowerCase('pt-BR');
const key = (text, type) => `${type}|${normalize(text)}`;
const checkLength = (text, max, label) => assert.ok([...text].length <= max, `${label} exceeds ${max}: ${text}`);
assert.equal(plan.budgetBrlPerDay, 30);
assert.equal(plan.status, 'PAUSED');
assert.equal(plan.adGroups.length, 3);
for (const group of plan.adGroups) for (const ad of group.creatives) {
  assert.equal(ad.headlines.length, 15);
  assert.equal(ad.descriptions.length, 4);
  assert.equal(new Set(ad.headlines.map(normalize)).size, 15);
  ad.headlines.forEach(text => checkLength(text, 30, 'Headline'));
  ad.descriptions.forEach(text => checkLength(text, 90, 'Description'));
  for (const description of ad.descriptions.slice(0, 2)) assert.ok(description.includes('Vitor Casale') && description.includes('CRP 06/218150') && /psicólogo/i.test(description));
  checkLength(ad.path1, 15, 'URL path'); checkLength(ad.path2, 15, 'URL path');
}
for (const link of [...plan.sitelinks, ...plan.specificSitelinks]) {
  checkLength(link.text, 25, 'Sitelink');
  checkLength(link.description1, 35, 'Sitelink description');
  checkLength(link.description2, 35, 'Sitelink description');
}
plan.presentialCallouts.forEach(text => checkLength(text, 25, 'Callout'));

export const operations = [
  { campaignOperation: { update: { resourceName: campaign, name: plan.campaignName, status: 'PAUSED', geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE', negativeGeoTargetType: 'PRESENCE' } }, updateMask: 'name,status,geoTargetTypeSetting.positiveGeoTargetType,geoTargetTypeSetting.negativeGeoTargetType' } }
];
const existingGeo = before.campaignCriteria.filter(row => row.campaignCriterion.type === 'LOCATION' && !row.campaignCriterion.negative);
for (const { campaignCriterion: criterion } of existingGeo) if (criterion.location.geoTargetConstant !== plan.geoTarget) operations.push({ campaignCriterionOperation: { remove: criterion.resourceName } });
if (!existingGeo.some(row => row.campaignCriterion.location.geoTargetConstant === plan.geoTarget)) operations.push({ campaignCriterionOperation: { create: { campaign, location: { geoTargetConstant: plan.geoTarget }, negative: false } } });
const campaignNegatives = before.campaignCriteria.filter(row => row.campaignCriterion.type === 'KEYWORD' && row.campaignCriterion.negative).map(row => row.campaignCriterion);
const campaignNegativeKeys = new Set(campaignNegatives.map(criterion => key(criterion.keyword.text, criterion.keyword.matchType)));
for (const criterion of campaignNegatives) if (plan.removeCampaignNegatives.map(normalize).includes(normalize(criterion.keyword.text))) operations.push({ campaignCriterionOperation: { remove: criterion.resourceName } });
for (const [type, words] of [['BROAD', plan.additionalNegativeBroad], ['PHRASE', plan.additionalNegativePhrase]]) for (const text of words) if (!campaignNegativeKeys.has(key(text, type))) operations.push({ campaignCriterionOperation: { create: { campaign, negative: true, keyword: { text, matchType: type } } } });

for (const group of plan.adGroups) {
  const adGroup = `${customer}/adGroups/${group.id}`;
  operations.push({ adGroupOperation: { update: { resourceName: adGroup, name: group.name }, updateMask: 'name' } });
  const desired = [...group.keywords.flatMap(text => ['EXACT', 'PHRASE'].map(matchType => ({ text, matchType }))), ...group.brandExact.map(text => ({ text, matchType: 'EXACT' }))];
  const desiredKeys = new Set(desired.map(keyword => key(keyword.text, keyword.matchType)));
  const present = before.keywords.filter(row => row.adGroup.id === group.id).map(row => row.adGroupCriterion);
  const positive = present.filter(criterion => !criterion.negative);
  for (const criterion of positive) if (!desiredKeys.has(key(criterion.keyword.text, criterion.keyword.matchType)) && criterion.status === 'ENABLED') operations.push({ adGroupCriterionOperation: { update: { resourceName: criterion.resourceName, status: 'PAUSED' }, updateMask: 'status' } });
  for (const keyword of desired) {
    const existing = positive.find(criterion => key(criterion.keyword.text, criterion.keyword.matchType) === key(keyword.text, keyword.matchType));
    if (existing) {
      if (existing.status !== 'ENABLED') operations.push({ adGroupCriterionOperation: { update: { resourceName: existing.resourceName, status: 'ENABLED' }, updateMask: 'status' } });
    } else operations.push({ adGroupCriterionOperation: { create: { adGroup, status: 'ENABLED', keyword }, ...(reviewByText.has(keyword.text) ? { exemptPolicyViolationKeys: reviewByText.get(keyword.text) } : {}) } });
  }
  const negative = present.filter(criterion => criterion.negative);
  for (const criterion of negative) if (!group.negativePhrases.some(text => key(text, 'PHRASE') === key(criterion.keyword.text, criterion.keyword.matchType))) operations.push({ adGroupCriterionOperation: { remove: criterion.resourceName } });
  for (const text of group.negativePhrases) if (!negative.some(criterion => key(criterion.keyword.text, criterion.keyword.matchType) === key(text, 'PHRASE'))) operations.push({ adGroupCriterionOperation: { create: { adGroup, negative: true, keyword: { text, matchType: 'PHRASE' } } } });
  for (const row of before.adStrength.filter(row => row.adGroup.id === group.id)) operations.push({ adGroupAdOperation: { update: { resourceName: row.adGroupAd.resourceName, status: 'PAUSED' }, updateMask: 'status' } });
  for (const ad of group.creatives) operations.push({ adGroupAdOperation: { create: { adGroup, status: 'ENABLED', ad: { finalUrls: [ad.url], responsiveSearchAd: { path1: ad.path1, path2: ad.path2, headlines: ad.headlines.map(text => ({ text })), descriptions: ad.descriptions.map((text, index) => ({ text, ...(index < 2 ? { pinnedField: 'DESCRIPTION_1' } : {}) })) } } } } });
}

let assetNumber = -1000;
function addAsset(value, type, groupIds) {
  const resourceName = `${customer}/assets/${assetNumber--}`;
  operations.push({ assetOperation: { create: { resourceName, ...value } } });
  if (groupIds) for (const id of groupIds) operations.push({ adGroupAssetOperation: { create: { adGroup: `${customer}/adGroups/${id}`, asset: resourceName, fieldType: type, status: 'ENABLED' } } });
  else operations.push({ campaignAssetOperation: { create: { campaign, asset: resourceName, fieldType: type, status: 'ENABLED' } } });
}
for (const row of before.assets.filter(row => row.campaignAsset.fieldType === 'SITELINK')) operations.push({ campaignAssetOperation: { remove: row.campaignAsset.resourceName } });
for (const link of [...plan.sitelinks, ...plan.specificSitelinks]) addAsset({ name: `Vitor Casale | ${link.text}`, finalUrls: [link.url], sitelinkAsset: { linkText: link.text, description1: link.description1, description2: link.description2 } }, 'SITELINK', link.adGroupIds);
for (const text of ['Atendimento Online', 'Por Videochamada']) {
  const row = before.assets.find(row => row.asset.calloutAsset?.calloutText === text);
  assert.ok(row, `Expected existing callout: ${text}`);
  operations.push({ campaignAssetOperation: { remove: row.campaignAsset.resourceName } });
  for (const group of plan.adGroups.slice(1)) operations.push({ adGroupAssetOperation: { create: { adGroup: `${customer}/adGroups/${group.id}`, asset: row.campaignAsset.asset, fieldType: 'CALLOUT', status: 'ENABLED' } } });
}
for (const text of plan.presentialCallouts) addAsset({ name: `Vitor Casale | ${text}`, calloutAsset: { calloutText: text } }, 'CALLOUT', [plan.adGroups[0].id]);

writeFileSync(join(ROOT, 'refinement-operations.json'), JSON.stringify(operations, null, 2) + '\n');
export const summary = { operations: operations.length, campaign: plan.campaignName, status: 'PAUSED', budgetBrlPerDay: 30, location: plan.geoName, adGroups: plan.adGroups.map(group => group.name), newAds: plan.adGroups.reduce((sum, group) => sum + group.creatives.length, 0), desiredEnabledPositiveKeywords: plan.adGroups.reduce((sum, group) => sum + group.keywords.length * 2 + group.brandExact.length, 0), officialPolicyReviewOperations: operations.filter(operation => operation.adGroupCriterionOperation?.exemptPolicyViolationKeys?.length).length };
console.log(JSON.stringify({ localValidation: 'PASS', ...summary }, null, 2));
