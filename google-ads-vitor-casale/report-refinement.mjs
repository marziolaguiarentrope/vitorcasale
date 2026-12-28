import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = dirname(fileURLToPath(import.meta.url));
const read = file => JSON.parse(readFileSync(join(ROOT, file), 'utf8'));
const plan = read('refinement-plan.json');
const audit = read('refinement-final-audit.json');
const current = audit.campaign[0];
const active = audit.keywords.filter(row => !row.adGroupCriterion.negative && row.adGroupCriterion.status === 'ENABLED');
const activeAds = audit.ads.filter(row => row.adGroupAd.status === 'ENABLED');
const negatives = audit.criteria.filter(row => row.campaignCriterion.negative && row.campaignCriterion.type === 'KEYWORD');
const routes = audit.keywords.filter(row => row.adGroupCriterion.negative && row.adGroupCriterion.status === 'ENABLED');
const assets = [...audit.campaignAssets, ...audit.groupAssets];
const uniqueAssets = [...new Map(assets.map(row => [row.asset.id, row])).values()];
const reserve = read('keyword-reserve-result.json').reserve;
const count = (rows, value) => rows.reduce((totals, row) => { const label = value(row) ?? 'UNSPECIFIED'; totals[label] = (totals[label] ?? 0) + 1; return totals; }, {});
const matchCounts = count(active, row => row.adGroupCriterion.keyword.matchType);
const approvalCounts = count(active, row => row.adGroupCriterion.approvalStatus);
const strengthCounts = count(activeAds, row => row.adGroupAd.adStrength);
assert.equal(current.campaign.status, 'PAUSED');
assert.equal(current.campaignBudget.amountMicros, '30000000');
assert.equal(current.campaign.name, plan.campaignName);
assert.equal(current.campaign.geoTargetTypeSetting.positiveGeoTargetType, 'PRESENCE');
assert.equal(current.campaign.networkSettings.targetGoogleSearch, true);
assert.equal(current.campaign.networkSettings.targetSearchNetwork ?? false, false);
assert.equal(current.campaign.networkSettings.targetContentNetwork ?? false, false);
assert.equal(audit.groups.length, 3);
assert.equal(activeAds.length, 6);
assert.equal(active.length, 23);
assert.deepEqual(matchCounts, { EXACT: 12, PHRASE: 11 });
assert.ok(active.every(row => row.adGroupCriterion.systemServingStatus === 'ELIGIBLE'));
assert.equal(reserve.length, 15);
assert.equal(negatives.length, 69);
assert.equal(routes.length, 12);
assert.ok(!negatives.some(row => row.campaignCriterion.keyword.text === 'presencial'));
const locations = audit.criteria.filter(row => row.campaignCriterion.type === 'LOCATION' && !row.campaignCriterion.negative);
assert.equal(locations.length, 1);
assert.equal(locations[0].campaignCriterion.location.geoTargetConstant, plan.geoTarget);
assert.equal(uniqueAssets.filter(row => (row.campaignAsset ?? row.adGroupAsset).fieldType === 'SITELINK').length, 8);
assert.equal(uniqueAssets.filter(row => (row.campaignAsset ?? row.adGroupAsset).fieldType === 'CALLOUT').length, 9);
assert.ok(!audit.campaignAssets.some(row => ['Atendimento Online', 'Por Videochamada'].includes(row.asset.calloutAsset?.calloutText)));
for (const group of plan.adGroups) {
  const groupAds = activeAds.filter(row => row.adGroup.id === group.id);
  assert.equal(groupAds.length, 2);
  for (const row of groupAds) {
    const rsa = row.adGroupAd.ad.responsiveSearchAd;
    assert.equal(rsa.headlines.length, 15); assert.equal(rsa.descriptions.length, 4);
    assert.equal(new Set(rsa.headlines.map(item => item.text.toLowerCase())).size, 15);
    assert.ok(rsa.headlines.every(item => !item.pinnedField));
    const pinned = rsa.descriptions.filter(item => item.pinnedField === 'DESCRIPTION_1');
    assert.equal(pinned.length, 2);
    assert.ok(pinned.every(item => item.text.includes('Vitor Casale') && item.text.includes('CRP 06/218150') && /psicólogo/i.test(item.text)));
    assert.ok(rsa.headlines.every(item => [...item.text].length <= 30));
    assert.ok(rsa.descriptions.every(item => [...item.text].length <= 90));
  }
}
for (const row of uniqueAssets.filter(row => (row.campaignAsset ?? row.adGroupAsset).fieldType === 'SITELINK')) {
  const sitelink = row.asset.sitelinkAsset;
  assert.ok([...sitelink.linkText].length <= 25);
  assert.ok([...sitelink.description1].length <= 35 && [...sitelink.description2].length <= 35);
  const url = new URL(row.asset.finalUrls[0]);
  assert.equal(url.hostname, 'psivitorcasale.com.br');
  const file = join(ROOT, '../vitorcasale/dist', url.pathname === '/' ? 'index.html' : url.pathname.slice(1));
  assert.ok(existsSync(file));
  assert.ok(!url.hash || readFileSync(file, 'utf8').includes(`id="${url.hash.slice(1)}"`));
}
const goals = audit.goals.filter(row => row.campaignConversionGoal.biddable);
assert.equal(goals.length, 1); assert.equal(goals[0].campaignConversionGoal.category, 'CONTACT');

const summary = { checkedAt: audit.checkedAt, campaignId: plan.campaignId, campaignName: plan.campaignName, status: 'PAUSED', budgetBrlPerDay: 30, geography: plan.geoName, groups: plan.adGroups.map(group => ({ name: group.name, id: group.id, ads: activeAds.filter(row => row.adGroup.id === group.id).length, activeKeywords: active.filter(row => row.adGroup.id === group.id).length })), responsiveSearchAds: 6, activeKeywords: 23, matchCounts, approvalCounts, strengthCounts, pausedLowVolumeReserve: 15, campaignNegatives: negatives.length, routingNegatives: routes.length, uniqueAssetCount: uniqueAssets.length, sitelinks: 8, callouts: 9, metrics: audit.metrics[0].metrics, httpsStatus: 'ERR_TLS_CERT_ALTNAME_INVALID observed during this audit; fix before activation', conversionTagStatus: 'Prepared, not installed on the public site by this work' };
writeFileSync(join(ROOT, 'AUDITORIA-RESUMO.json'), JSON.stringify(summary, null, 2) + '\n');

const original = read('plan.json');
if (!existsSync(join(ROOT, 'plan-initial.json'))) writeFileSync(join(ROOT, 'plan-initial.json'), JSON.stringify(original, null, 2) + '\n');
const initial = read('plan-initial.json');
const currentPlan = { ...initial, schemaVersion: 2, currentCampaignId: plan.campaignId, campaignName: plan.campaignName, campaignStatus: 'PAUSED', location: { name: plan.geoName, resourceName: plan.geoTarget, presenceOnly: true }, professionalIdentification: 'Vitor Casale, psicólogo. CRP 06/218150.', activePositiveKeywordCount: 23, positiveKeywordMatchTypes: matchCounts, pausedLowVolumeKeywordCount: 15, adGroups: plan.adGroups.map(group => { const groupWords = active.filter(row => row.adGroup.id === group.id).map(row => row.adGroupCriterion.keyword); return { ...group, keywords: groupWords.filter(word => word.matchType === 'PHRASE').map(word => word.text), brandExact: groupWords.filter(word => word.matchType === 'EXACT' && !groupWords.some(other => other.matchType === 'PHRASE' && other.text === word.text)).map(word => word.text), finalUrl: group.creatives[0].url, path1: group.creatives[0].path1, path2: group.creatives[0].path2, headlines: group.creatives[0].headlines, descriptions: group.creatives[0].descriptions, reservedLowVolume: reserve.filter(row => row.adGroup.id === group.id).map(row => row.adGroupCriterion.keyword) }; }), campaignNegativeBroad: negatives.filter(row => row.campaignCriterion.keyword.matchType === 'BROAD').map(row => row.campaignCriterion.keyword.text), campaignNegativePhrase: negatives.filter(row => row.campaignCriterion.keyword.matchType === 'PHRASE').map(row => row.campaignCriterion.keyword.text), campaignNegativeExact: negatives.filter(row => row.campaignCriterion.keyword.matchType === 'EXACT').map(row => row.campaignCriterion.keyword.text), sitelinks: plan.sitelinks, specificSitelinks: plan.specificSitelinks, callouts: audit.campaignAssets.filter(row => row.campaignAsset.fieldType === 'CALLOUT').map(row => row.asset.calloutAsset.calloutText), channelSpecificCallouts: audit.groupAssets.filter(row => row.adGroupAsset.fieldType === 'CALLOUT').map(row => ({ group: row.adGroup.name, text: row.asset.calloutAsset.calloutText })), keywordReserveFile: 'keyword-reserve-result.json', currentAuditFile: 'refinement-final-audit.json', currentReport: 'CAMPANHA.md' };
writeFileSync(join(ROOT, 'plan.json'), JSON.stringify(currentPlan, null, 2) + '\n');
if (!existsSync(join(ROOT, 'CAMPANHA-INICIAL.md'))) writeFileSync(join(ROOT, 'CAMPANHA-INICIAL.md'), readFileSync(join(ROOT, 'CAMPANHA.md'), 'utf8'));

let md = `# Vitor Casale — campanha Search revisada\n\nConta **852-584-6956**, nome **Vitor Casale | Psicologia**. Campanha **${plan.campaignId}**, **${plan.campaignName}**. Verificação por consultas após as alterações: ${audit.checkedAt}.\n\n## Configuração atual\n\n- **Pausada**, com orçamento médio diário de **R$ 30** e limite de CPC de **R$ 8** na estratégia maximizar cliques. Nenhum comando de ativação foi executado.\n- Segmentação geográfica: **estado de São Paulo**, opção **Presença**. Não há correspondência ampla entre as palavras positivas nem listas de audiência baseadas em saúde.\n- Somente Pesquisa Google, com Display e parceiros de pesquisa desativados.\n- Uma campanha e um orçamento compartilhado pelos três grupos. As buscas locais são diferenciadas pelas palavras com nome da cidade; não há um orçamento reservado por grupo.\n- 6 anúncios habilitados no cadastro, dois por grupo; 90 títulos e 24 descrições. A campanha pausada impede a veiculação. Os três anúncios anteriores permanecem pausados no histórico.\n- 23 palavras positivas selecionadas: **12 exatas e 11 de frase**. Há 15 combinações adicionais de baixo volume como reserva pausada, além dos termos anteriores substituídos que foram preservados no histórico.\n- 69 negativas na campanha e 12 negativas de direcionamento entre grupos. A negativa global ‘presencial’ foi removida para permitir o atendimento de São Carlos.\n- 8 sitelinks distintos, 9 destaques distintos, telefone, snippet de serviços e nome comercial; distribuídos entre campanha e grupos conforme a modalidade.\n\n## O que a auditoria de qualidade permite afirmar\n\n**Força dos anúncios:** ${Object.entries(strengthCounts).map(([status, total]) => `${total} com status ${status}`).join('; ')}. ‘Excelente’ ainda não foi atribuído pelo Google. Preencher todos os campos, diferenciar os textos e melhorar a relevância não autoriza prometer essa nota. A avaliação da plataforma pode ser consultada quando o processamento terminar.\n\n**Políticas das palavras selecionadas:** ${Object.entries(approvalCounts).map(([status, total]) => `${total} ${status}`).join('; ')}. Os pedidos necessários de revisão de política foram feitos exclusivamente pelo fluxo oficial do Google, para termos que a própria API classificou como passíveis de revisão. Revisão não equivale a aprovação.\n\n**Índice de qualidade das palavras:** ainda não foi informado. A campanha tem zero impressões, zero cliques e custo zero no momento da consulta. A intenção real e a qualidade das consultas precisam ser acompanhadas no relatório de termos de pesquisa quando houver tráfego. Correspondência exata e de frase também podem incluir variantes próximas e buscas com significado ou intenção equivalentes.\n\n**Escala:** ampliar São Paulo faz sentido como teste para o atendimento online. Com R$ 30/dia, não se deve confundir alcance maior com garantia de mais agendamentos. O grupo online pode concentrar parte relevante do orçamento comum. Se o presencial precisar de verba garantida no futuro, separar os orçamentos exigirá campanhas separadas.\n\n**Pesquisa de palavras:** a consulta do Planejador para SP retornou cerca de 8.100 buscas mensais para ‘terapia cognitivo comportamental’, termo genérico que pode incluir estudo, e cerca de 90 para ‘terapia cognitivo comportamental online’. São estimativas do Planejador, não previsões de resultado desta campanha. A expressão genérica foi pausada; a versão com intenção de atendimento online foi mantida. Os dados brutos estão em keyword-research-sp.json.\n\n## Três ofertas sem conflito de endereço\n\n| Grupo | Oferta | Palavras selecionadas | Anúncios |\n| --- | --- | ---: | ---: |\n`;
for (const group of plan.adGroups) md += `| ${group.name.replaceAll(' | ', ' — ')} | ${group.id === '208617203968' ? 'Presencial em São Carlos' : group.id === '206033897194' ? 'Online para Ribeirão Preto' : 'Online no estado de São Paulo, com TCC'} | ${active.filter(row => row.adGroup.id === group.id).length} | 2 |\n`;
md += '\nO endereço do site continua em São Carlos. Os anúncios de Ribeirão não apresentam um consultório presencial naquela cidade. A negativa ‘presencial’ está aplicada somente aos grupos online. O grupo online geral exclui buscas que mencionam Ribeirão para priorizar o grupo dedicado.\n';
for (const group of plan.adGroups) {
  md += `\n## ${group.name}\n\n${group.intent}\n\n**Palavras selecionadas no cadastro**\n\n`;
  for (const row of active.filter(row => row.adGroup.id === group.id)) { const word = row.adGroupCriterion.keyword; md += `- ${word.matchType === 'EXACT' ? `[${word.text}]` : `"${word.text}"`} — ${row.adGroupCriterion.approvalStatus}.\n`; }
  const reserved = reserve.filter(row => row.adGroup.id === group.id);
  if (reserved.length) md += '\nReserva de baixo volume, pausada: ' + reserved.map(row => row.adGroupCriterion.keyword.matchType === 'EXACT' ? `[${row.adGroupCriterion.keyword.text}]` : `"${row.adGroupCriterion.keyword.text}"`).join(', ') + '.\n';
  md += '\nNegativas de direcionamento: ' + group.negativePhrases.map(text => `"${text}"`).join(', ') + '.\n';
  for (const creative of group.creatives) {
    md += `\n### Anúncio ${creative.label}\n\nDestino: ${creative.url}\n\n**Títulos**\n\n`;
    creative.headlines.forEach((text, index) => { md += `${index + 1}. ${text}\n`; });
    md += '\n**Descrições**\n\n';
    creative.descriptions.forEach((text, index) => { md += `${index + 1}. ${text}${index < 2 ? ' — alternativa fixada na posição 1' : ''}\n`; });
  }
}
md += '\n## Auditoria dos recursos\n\nOs seis sitelinks de campanha cobrem agendamento, identificação do psicólogo, dúvidas e informações necessárias à escolha do atendimento. Eles combinam ação direta e apoio à decisão; não são apresentados como seis chamadas de compra idênticas. Os dois sitelinks específicos separam consultório e videochamada.\n\n| Recurso | Finalidade | Destino |\n| --- | --- | --- |\n';
for (const link of [...plan.sitelinks, ...plan.specificSitelinks]) md += `| ${link.text} | ${link.description1}. ${link.description2}. | [Abrir](${link.url}) |\n`;
md += '\nTodos os títulos e descrições dos sitelinks foram conferidos dentro dos limites de caracteres. Os destinos têm o mesmo domínio dos anúncios e as páginas e âncoras existem no build local. A disponibilidade pública depende da correção do HTTPS.\n\nOs destaques gerais permanecem compatíveis com as duas modalidades. ‘Atendimento Online’ e ‘Por Videochamada’ foram vinculados apenas aos grupos online. ‘Presencial em São Carlos’ foi acrescentado ao grupo presencial. O snippet de serviços tem limitação de publicidade personalizada de saúde; isso não é tratado como nota de qualidade nem removido para ocultar a natureza do serviço.\n\n## Pendências antes de ativar\n\n1. Corrigir o certificado HTTPS de https://psivitorcasale.com.br. Nesta auditoria ele retornou ERR_TLS_CERT_ALTNAME_INVALID; essa é uma pendência de destino, anterior a qualquer otimização de texto.\n2. Instalar e testar a conversão de clique no WhatsApp, respeitando o consentimento correspondente. A ação já está cadastrada no Google Ads, mas o listener preparado não foi incorporado ao site público por este trabalho. Clique no WhatsApp mede intenção de contato, não sessão agendada.\n3. Conferir a conclusão da análise dos anúncios, recursos e palavras pelo Google. Não se deve interpretar PENDING como Excelente.\n\nA meta desta campanha continua CONTACT/WEBSITE. A conversão antiga de consultoria ISO e a meta de ligação não foram incluídas como objetivos dela.\n\n## Referências\n\n- [Google — Força dos anúncios responsivos](https://support.google.com/google-ads/answer/9921843).\n- [Google — Correspondências de palavras-chave](https://support.google.com/google-ads/answer/7478529).\n- [Google — Segmentação por presença](https://support.google.com/google-ads/answer/9376662).\n- [Google — Requisitos de sitelinks](https://support.google.com/adspolicy/answer/1054210).\n- [Google — Política de saúde em publicidade personalizada](https://support.google.com/adspolicy/answer/16701855).\n\nOs arquivos de auditoria registram consultas e IDs, sem credenciais. plan.json representa a configuração atual; plan-initial.json e CAMPANHA-INICIAL.md preservam a proposta anterior. Os scripts de criação inicial são históricos e não devem ser usados para recriar a campanha existente.\n';
writeFileSync(join(ROOT, 'CAMPANHA.md'), md);
const csv = [['Grupo', 'Palavra-chave', 'Correspondência', 'Situação', 'Política Google', 'Exibição Google']];
for (const row of active) csv.push([row.adGroup.name, row.adGroupCriterion.keyword.text, row.adGroupCriterion.keyword.matchType, 'Selecionada — campanha pausada', row.adGroupCriterion.approvalStatus, row.adGroupCriterion.systemServingStatus]);
for (const row of reserve) csv.push([row.adGroup.name, row.adGroupCriterion.keyword.text, row.adGroupCriterion.keyword.matchType, 'Reserva pausada — baixo volume', row.adGroupCriterion.approvalStatus, row.adGroupCriterion.systemServingStatus]);
writeFileSync(join(ROOT, 'palavras-chave-revisao.csv'), '\uFEFF' + csv.map(row => row.map(value => '"' + String(value ?? '').replaceAll('"', '""') + '"').join(';')).join('\r\n'));
console.log(JSON.stringify({ verification: 'PASS', summary, currentReport: join(ROOT, 'CAMPANHA.md') }, null, 2));
