import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { connect } from './ads-api.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const plan = JSON.parse(readFileSync(join(ROOT, 'plan.json'), 'utf8'));
const created = JSON.parse(readFileSync(join(ROOT, 'creation-result.json'), 'utf8'));
const responses = created.result.mutateOperationResponses;
const campaignResource = responses.find(response => response.campaignResult).campaignResult.resourceName;
const campaignId = campaignResource.split('/').at(-1);
const ads = await connect();
const queries = {
  account: 'SELECT customer.id, customer.descriptive_name FROM customer LIMIT 1',
  campaigns: `SELECT campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros, campaign.target_spend.cpc_bid_ceiling_micros, campaign.network_settings.target_google_search, campaign.network_settings.target_search_network, campaign.network_settings.target_content_network, campaign.geo_target_type_setting.positive_geo_target_type FROM campaign WHERE campaign.id IN (${campaignId}, ${plan.legacy.campaignId})`,
  groups: `SELECT ad_group.id, ad_group.name, ad_group.status FROM ad_group WHERE campaign.id = ${campaignId}`,
  criteria: `SELECT campaign_criterion.negative, campaign_criterion.type, campaign_criterion.location.geo_target_constant, campaign_criterion.keyword.text, campaign_criterion.keyword.match_type FROM campaign_criterion WHERE campaign.id = ${campaignId}`,
  keywords: `SELECT ad_group.name, ad_group_criterion.negative, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status, ad_group_criterion.approval_status FROM ad_group_criterion WHERE campaign.id = ${campaignId} AND ad_group_criterion.type = 'KEYWORD'`,
  creatives: `SELECT ad_group.name, ad_group_ad.ad.id, ad_group_ad.ad.final_urls, ad_group_ad.policy_summary.approval_status, ad_group_ad.policy_summary.review_status, ad_group_ad.ad.responsive_search_ad.headlines, ad_group_ad.ad.responsive_search_ad.descriptions FROM ad_group_ad WHERE campaign.id = ${campaignId}`,
  assets: `SELECT campaign.id, campaign_asset.field_type, campaign_asset.status, campaign_asset.asset, asset.policy_summary.review_status FROM campaign_asset WHERE campaign.id = ${campaignId} AND campaign_asset.status != 'REMOVED'`,
  goals: `SELECT campaign_conversion_goal.category, campaign_conversion_goal.origin, campaign_conversion_goal.biddable FROM campaign_conversion_goal WHERE campaign.id = ${campaignId}`,
  goalConfig: `SELECT conversion_goal_campaign_config.goal_config_level FROM conversion_goal_campaign_config WHERE campaign.id = ${campaignId}`,
  legacyLogo: `SELECT customer_asset.asset, customer_asset.field_type, customer_asset.status FROM customer_asset WHERE customer_asset.asset = 'customers/${plan.customerId}/assets/439296633624' AND customer_asset.status != 'REMOVED'`,
  conversion: "SELECT conversion_action.id, conversion_action.name, conversion_action.tag_snippets FROM conversion_action WHERE conversion_action.name = 'Vitor Casale | Clique no WhatsApp'"
};
const audit = { checkedAt: new Date().toISOString(), customerId: plan.customerId, campaignId };
for (const [key, query] of Object.entries(queries)) audit[key] = await ads.search(query);

assert.equal(audit.account[0].customer.descriptiveName, plan.accountName);
const current = audit.campaigns.find(row => row.campaign.id === campaignId);
assert.equal(current.campaign.status, 'PAUSED');
assert.equal(current.campaignBudget.amountMicros, '30000000');
assert.equal(current.campaign.targetSpend.cpcBidCeilingMicros, '8000000');
assert.equal(current.campaign.networkSettings.targetGoogleSearch, true);
assert.equal(current.campaign.networkSettings.targetSearchNetwork ?? false, false);
assert.equal(current.campaign.networkSettings.targetContentNetwork ?? false, false);
assert.equal(current.campaign.geoTargetTypeSetting.positiveGeoTargetType, 'PRESENCE');
assert.equal(audit.campaigns.find(row => row.campaign.id === plan.legacy.campaignId).campaign.status, 'PAUSED');
assert.equal(audit.groups.length, 3);
assert.deepEqual(audit.groups.map(row => row.adGroup.name).sort(), plan.adGroups.map(group => group.name).sort());
const locations = audit.criteria.filter(row => row.campaignCriterion.type === 'LOCATION' && !row.campaignCriterion.negative);
assert.equal(locations.length, 1);
assert.equal(locations[0].campaignCriterion.location.geoTargetConstant, plan.location.resourceName);
const positive = audit.keywords.filter(row => !row.adGroupCriterion.negative);
assert.equal(positive.length, 38);
assert.ok(positive.every(row => ['EXACT', 'PHRASE'].includes(row.adGroupCriterion.keyword.matchType)));
assert.equal(audit.keywords.length - positive.length, 10);
assert.equal(audit.criteria.filter(row => row.campaignCriterion.negative && row.campaignCriterion.type === 'KEYWORD').length, 58);
assert.equal(audit.creatives.length, 3);
for (const row of audit.creatives) {
  const rsa = row.adGroupAd.ad.responsiveSearchAd;
  assert.equal(rsa.headlines.length, 15);
  assert.equal(rsa.descriptions.length, 4);
  assert.ok(rsa.descriptions.some(description => description.text.includes('CRP 06/218150') && description.pinnedField === 'DESCRIPTION_1'));
  assert.ok(rsa.headlines.some(headline => /online/i.test(headline.text) && headline.pinnedField === 'HEADLINE_1'));
}
assert.equal(audit.assets.length, 17);
assert.equal(audit.assets.filter(row => row.campaignAsset.fieldType === 'SITELINK').length, 6);
assert.equal(audit.assets.filter(row => row.campaignAsset.fieldType === 'CALLOUT').length, 8);
assert.equal(audit.legacyLogo.length, 0);
const biddable = audit.goals.filter(row => row.campaignConversionGoal.biddable);
assert.equal(biddable.length, 1);
assert.equal(biddable[0].campaignConversionGoal.category, 'CONTACT');
assert.equal(biddable[0].campaignConversionGoal.origin, 'WEBSITE');
assert.equal(audit.goalConfig[0].conversionGoalCampaignConfig.goalConfigLevel, 'CAMPAIGN');
assert.equal(audit.conversion.length, 1);

const localSite = join(ROOT, '../vitorcasale/dist');
audit.landingPages = [...new Set([...plan.adGroups.map(group => group.finalUrl), ...plan.sitelinks.map(link => link.url)])].map(value => {
  const url = new URL(value);
  const path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  const file = join(localSite, path);
  const fileExists = existsSync(file);
  const anchorExists = !url.hash || (fileExists && readFileSync(file, 'utf8').includes(`id="${url.hash.slice(1)}"`));
  assert.ok(fileExists && anchorExists, `Missing local landing page or anchor: ${value}`);
  return { url: value, localContentExists: true };
});
try {
  const response = await fetch(plan.website, { signal: AbortSignal.timeout(15000) });
  audit.publicWebsite = { http: response.status, httpsValid: true };
} catch (error) {
  audit.publicWebsite = { httpsValid: false, error: error.cause?.code ?? error.name };
}

const snippets = audit.conversion[0].conversionAction.tagSnippets ?? [];
writeFileSync(join(ROOT, 'conversion-tag-snippets.json'), JSON.stringify(snippets, null, 2) + '\n');
const htmlSnippet = snippets.find(snippet => snippet.pageFormat === 'HTML' && /send_to/.test(snippet.eventSnippet ?? ''));
const sendTo = htmlSnippet?.eventSnippet?.match(/["']send_to["']\s*:\s*["']([^"']+)/)?.[1];
if (sendTo) {
  const code = `/* Prepared conversion listener. Not installed on the public site.\n   Load Google tag only after marketing consent; connect this flag to the consent manager. */\n(() => {\n  document.addEventListener('click', event => {\n    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;\n    if (!link || window.vitorCasaleMarketingConsent !== true || typeof window.gtag !== 'function') return;\n    let url; try { url = new URL(link.href); } catch { return; }\n    if (!['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname)) return;\n    window.gtag('event', 'conversion', { send_to: ${JSON.stringify(sendTo)}, value: 0, currency: 'BRL' });\n  });\n})();\n`;
  writeFileSync(join(ROOT, 'whatsapp-conversion-prepared.js'), code);
}

const csv = [['Campanha', 'Grupo', 'Palavra-chave', 'Correspondência', 'Negativa', 'Status', 'Revisão Google']];
for (const row of audit.keywords) {
  const criterion = row.adGroupCriterion;
  csv.push([plan.campaignName, row.adGroup.name, criterion.keyword.text, criterion.keyword.matchType, criterion.negative ? 'Sim' : 'Não', criterion.status, criterion.approvalStatus ?? '']);
}
for (const row of audit.criteria.filter(row => row.campaignCriterion.negative && row.campaignCriterion.type === 'KEYWORD')) csv.push([plan.campaignName, '', row.campaignCriterion.keyword.text, row.campaignCriterion.keyword.matchType, 'Sim', 'ENABLED', '']);
const csvText = csv.map(row => row.map(value => '"' + String(value ?? '').replaceAll('"', '""') + '"').join(';')).join('\r\n');
writeFileSync(join(ROOT, 'palavras-chave-revisao.csv'), '\uFEFF' + csvText);

let md = `# Vitor Casale — campanha de pesquisa\n\nConta **${plan.customerId}**, nome de exibição **${plan.accountName}**. MCC Edwin (${plan.managerId}).\n\nCampanha **${plan.campaignName}**, ID **${campaignId}**. Criada e verificada em ${audit.checkedAt}.\n\n## Configuração\n\n- Status: **PAUSADA**; nenhum comando de ativação foi executado.\n- Orçamento médio diário: **R$ 30,00**.\n- Região: **Ribeirão Preto, SP**, com segmentação por presença.\n- Oferta: **psicoterapia online**. O site informa consultório presencial em São Carlos; os anúncios não apresentam um consultório em Ribeirão.\n- Rede: somente Pesquisa Google; parceiros de pesquisa e Display desativados.\n- Idioma configurado: português.\n- Lances: maximizar cliques, com limite de CPC de **R$ 8,00** para o início da campanha.\n- 3 grupos; 3 anúncios responsivos; 45 títulos; 12 descrições; 38 palavras-chave; 58 negativas de campanha e 10 negativas entre grupos.\n- 6 sitelinks; 8 destaques; 1 snippet de serviços; 1 recurso de telefone; 1 nome comercial.\n\n## Situação da publicação\n\nA estrutura foi salva no Google Ads e conferida por novas consultas à API. A campanha permanece pausada. Anúncios, palavras-chave e recursos estão sujeitos à análise do Google. Dez critérios de palavra-chave (cinco expressões, em correspondência exata e de frase) foram cadastrados pelo fluxo oficial de revisão da política de saúde; isso não representa aprovação.\n\nO domínio **${plan.website}** apresentou erro de certificado HTTPS (${audit.publicWebsite.error ?? 'não detectado nesta checagem'}). As páginas e âncoras existem no build local; a disponibilidade pública precisa ser corrigida antes da ativação.\n\nA ação **${plan.conversion.name}** foi criada, ID ${audit.conversion[0].conversionAction.id}. Mede intenção de contato por clique no WhatsApp, e não sessão agendada ou paciente atendido. A instalação da tag e o teste de disparo no site público estão pendentes. Os snippets originais estão em conversion-tag-snippets.json. O listener preparado só dispara após o sinal explícito de consentimento para marketing e pressupõe que a tag Google já tenha sido carregada conforme esse consentimento. Ele não foi incorporado ao site.\n\nA campanha usa somente a meta CONTACT/WEBSITE. A conversão antiga de formulário ISO e a meta de ligação ficaram fora dos objetivos desta campanha. A campanha antiga de Conforma continua pausada; seu histórico foi preservado. A associação do logotipo Conforma à conta foi removida.\n\n## Anúncios e palavras-chave\n\nCada grupo tem um anúncio responsivo com 15 títulos e quatro descrições. O primeiro título, fixado na posição 1, explicita o atendimento online. A primeira descrição, também fixada, contém nome, profissão e CRP. Demais combinações ficam a cargo do Google, dentro desses limites.\n`;
for (const group of plan.adGroups) {
  md += `\n### ${group.name}\n\nDestino: ${group.finalUrl}\n\nCaminho exibido: /${group.path1}/${group.path2}\n\n**Títulos**\n\n`;
  group.headlines.forEach((text, index) => { md += `${index + 1}. ${text}${index === 0 ? ' — fixado na posição 1' : ''}\n`; });
  md += '\n**Descrições**\n\n';
  group.descriptions.forEach((text, index) => { md += `${index + 1}. ${text}${index === 0 ? ' — fixada na posição 1' : ''}\n`; });
  md += '\n**Palavras-chave exatas e de frase**\n\n';
  group.keywords.forEach(text => { md += `- [${text}] e "${text}"\n`; });
  group.brandExact.forEach(text => { md += `- [${text}] — somente exata\n`; });
  if (group.negativePhrases.length) md += '\nNegativas para direcionar pesquisas aos grupos correspondentes: ' + group.negativePhrases.map(text => `"${text}"`).join(', ') + '.\n';
}
md += '\n## Recursos\n\n### Sitelinks\n\n';
for (const link of plan.sitelinks) md += `- **${link.text}** — ${link.description1}. ${link.description2}. [Destino](${link.url}).\n`;
md += '\n### Destaques\n\n' + plan.callouts.map(text => `- ${text}`).join('\n');
md += `\n\n### Snippet e telefone\n\n${plan.structuredSnippet.header}: ${plan.structuredSnippet.values.join('; ')}.\n\nTelefone: +55 16 99725-5969. O recurso de ligação não foi configurado para contabilizar automaticamente cliques como consultas.\n\n## Negativas da campanha\n\n**Amplas:** ${plan.campaignNegativeBroad.join(', ')}.\n\n**De frase:** ${plan.campaignNegativePhrase.map(text => `"${text}"`).join(', ')}.\n\n**Exata:** [tcc], para evitar a busca isolada que também pode significar trabalho de conclusão de curso. Termos como [psicólogo tcc] continuam cadastrados.\n\n## Documentação consultada\n\n- [Google — Criação de campanhas Search](https://developers.google.com/google-ads/api/docs/campaigns/search-campaigns/getting-started).\n- [Google — Política de saúde em publicidade personalizada](https://support.google.com/adspolicy/answer/16701855). Não foram configuradas listas de pacientes, remarketing ou audiências baseadas em condições de saúde.\n- [Google — Fluxo oficial de revisão de palavras-chave](https://developers.google.com/google-ads/api/docs/policy-exemption/keywords).\n- [Google — Metas específicas por campanha](https://developers.google.com/google-ads/api/docs/conversions/goals/campaign-goals).\n- [CFP/CRP — Publicidade profissional](https://transparencia.cfp.org.br/crp10/pergunta-frequente/publicidade-profissional/). Os anúncios identificam profissional e CRP, sem preços promocionais, promessa de resultado ou títulos não informados no site.\n\nOs arquivos não armazenam credenciais: o utilitário lê os segredos do Railway em memória, sem imprimi-los. Os resultados das consultas e alterações registram os IDs dos recursos para conferência.\n`;
writeFileSync(join(ROOT, 'CAMPANHA.md'), md);
writeFileSync(join(ROOT, 'verification-final.json'), JSON.stringify(audit, null, 2) + '\n');
console.log(JSON.stringify({ verification: 'PASS', accountName: audit.account[0].customer.descriptiveName, campaignId, status: current.campaign.status, budgetBrlPerDay: Number(current.campaignBudget.amountMicros) / 1e6, location: plan.location.name, adGroups: audit.groups.length, responsiveSearchAds: audit.creatives.length, positiveKeywords: positive.length, assets: audit.assets.length, publicWebsite: audit.publicWebsite, conversionListenerPrepared: Boolean(sendTo), report: join(ROOT, 'CAMPANHA.md') }, null, 2));
