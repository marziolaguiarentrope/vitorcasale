import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const site = JSON.parse(readFileSync(join(ROOT, 'content/site.json'), 'utf8'));
const articleDirectory = join(ROOT, 'content/articles');
const newArticles = readdirSync(articleDirectory).filter(name => name.endsWith('.json')).sort().map(name => JSON.parse(readFileSync(join(articleDirectory, name), 'utf8')));
const articles = [...newArticles, ...JSON.parse(readFileSync(join(ROOT, 'content/articles.json'), 'utf8'))];
if (new Set(articles.map(article => article.slug)).size !== articles.length) throw new Error('Article slugs must be unique.');
const posts = JSON.parse(readFileSync(join(ROOT, 'content/instagram.json'), 'utf8'));
const whatsapp = `https://wa.me/${site.whatsapp}?${new URLSearchParams({ text: site.whatsapp_message })}`;
const documents = new Map();
const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[character]);
const template = name => readFileSync(join(ROOT, 'templates', name), 'utf8').replace(/\r\n/g, '\n');
const replace = (text, values) => {
  for (const [key, value] of Object.entries(values)) text = text.replaceAll(`@@${key}@@`, String(value));
  return text;
};
const readTime = article => Math.max(2, Math.ceil(article.sections.flatMap(section => section.paragraphs).reduce((sum, paragraph) => sum + paragraph.trim().split(/\s+/u).length, 0) / 180));

function instagramCard(post) {
  const url = escape(post.url);
  const shortcode = post.url.replace(/\/+$/, '').split('/').at(-1);
  const title = escape(post.title);
  return `<article class="instagram-post" aria-label="${title}">
      <blockquote class="instagram-media" data-instgrm-permalink="https://www.instagram.com/p/${shortcode}/" data-instgrm-version="14" style="background:#fff;border:1px solid #dbdbdb;border-radius:6px;margin:0;max-width:540px;min-width:0;width:100%;">
        <div class="instagram-placeholder">
          <a class="instagram-post-author" href="${url}" target="_blank" rel="noopener noreferrer"><img src="assets/vitor-casale.webp" alt="" width="32" height="32" loading="lazy"><span>psi.vitorcasale</span><svg class="icon brand-icon" aria-hidden="true"><use href="#i-instagram"></use></svg></a>
          <a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="Ver publicação: ${title}"><img class="instagram-post-image" src="assets/${escape(post.image)}" alt="${escape(post.alt)}" width="512" height="640" loading="lazy"></a>
          <a class="instagram-post-link" href="${url}" target="_blank" rel="noopener noreferrer">Ver esta publicação no Instagram <span aria-hidden="true"><svg class="arrow-icon" aria-hidden="true" focusable="false"><use href="#i-arrow-up-right"></use></svg></span></a>
        </div>
      </blockquote>
    </article>`;
}

function card(article, root, searchable = false) {
  const title = escape(article.title);
  const url = `${root}blog/${article.slug}/index.html`;
  const data = searchable ? ` data-article data-category="${escape(article.category)}" data-search="${escape([article.title, article.description, article.category].join(' '))}"` : '';
  return `<article class="article-card"${data}>
      <a class="article-card-photo" href="${url}" tabindex="-1" aria-hidden="true"><img src="${root}assets/${escape(article.image)}" alt="" width="${article.image_width ?? 1600}" height="${article.image_height ?? 1067}" style="object-position:${escape(article.image_position ?? '50% 42%')}" loading="lazy"></a>
      <div class="article-meta"><span class="category">${escape(article.category)}</span><span class="meta-dot" aria-hidden="true"></span><span>${readTime(article)} min de leitura</span></div>
      <h3><a href="${url}">${title}</a></h3><p>${escape(article.description)}</p><a class="text-link" href="${url}" aria-label="Ler artigo: ${title}">Ler artigo <span class="arrow" aria-hidden="true"><svg class="arrow-icon" aria-hidden="true" focusable="false"><use href="#i-arrow-up-right"></use></svg></span></a>
    </article>`;
}

function page(content, title, description, { root = '', home = false, blog = false, ogType = 'website' } = {}) {
  let html = replace(template('base.html'), { CONTENT: content, TITLE: escape(title), DESCRIPTION: escape(description), HEAD: '', OG_TYPE: ogType });
  html = replace(html, { CONTACT: template('contact.html'), SYMBOLS: template('icons.svg') });
  html = replace(html, { ROOT: root, HOME: home ? '' : `${root}index.html`, WHATSAPP: escape(whatsapp), INSTAGRAM: escape(site.instagram), BLOG_CURRENT: blog ? 'aria-current="page"' : '', YEAR: new Date().getFullYear(), SESSION_MINUTES: site.session_duration_minutes, PAGE_CLASS: home ? 'homepage' : 'inner-page' });
  const unresolved = html.match(/@@[A-Z_]+@@/g);
  if (unresolved) throw new Error(`Unresolved placeholders: ${unresolved.join(', ')}`);
  return html;
}

const home = replace(template('home.html'), { FEATURED_CARDS: articles.slice(0, 3).map(article => card(article, '')).join(''), INSTAGRAM_CARDS: posts.map(instagramCard).join('') });
documents.set('index.html', page(home, 'Vitor Casale · Psicólogo em São Carlos e online | TCC', 'Psicoterapia individual com Vitor Casale, CRP 06/218150. Terapia Cognitivo-Comportamental, online e presencial em São Carlos, SP.', { home: true }));
documents.set('duvidas.html', page(template('faq.html'), 'Dúvidas frequentes | Vitor Casale · Psicologia', 'Respostas sobre psicoterapia, atendimento online, valores, frequência e sigilo profissional.'));
const categories = ['Todos', ...new Set(articles.map(article => article.category))];
const filters = categories.map(category => `<button class="filter" data-filter="${escape(category)}" aria-pressed="${category === 'Todos'}">${escape(category)}</button>`).join('');
const blog = replace(template('blog.html'), { FILTERS: filters, COUNT: articles.length, ALL_CARDS: articles.map(article => card(article, '../', true)).join('') });
documents.set('blog/index.html', page(blog, 'Blog · Psicologia no cotidiano | Vitor Casale', 'Leituras sobre ansiedade, autocobrança, relações e terapia. Um convite para compreender suas emoções e refletir sobre o cotidiano.', { root: '../', blog: true }));

for (const article of articles) {
  const toc = article.sections.map(section => `<a href="#${escape(section.id)}">${escape(section.title)}</a>`).join('') + '<a href="#fontes">Fontes e referências</a>';
  const body = article.sections.map((section, index) => `<h2 id="${escape(section.id)}">${escape(section.title)}</h2>` + section.paragraphs.map(paragraph => `<p>${escape(paragraph)}</p>`).join('') + (index === 0 ? `<blockquote>${escape(article.quote)}</blockquote>` : '')).join('');
  const sources = article.sources.map(source => `<a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.title)} <svg class="arrow-icon" aria-hidden="true" focusable="false"><use href="#i-arrow-up-right"></use></svg></a><br>`).join('');
  const related = articles.filter(candidate => candidate.slug !== article.slug).sort((a, b) => Number(a.category !== article.category) - Number(b.category !== article.category));
  const content = replace(template('article.html'), { CATEGORY: escape(article.category), ARTICLE_TITLE: escape(article.title), LEDE: escape(article.lede), READ_TIME: readTime(article), IMAGE: article.image, IMAGE_WIDTH: article.image_width ?? 1600, IMAGE_HEIGHT: article.image_height ?? 1067, IMAGE_POSITION: escape(article.image_position ?? '50% 42%'), IMAGE_ALT: escape(article.image_alt), TOC: toc, BODY: body, SOURCES: sources, RELATED: related.slice(0, 2).map(candidate => card(candidate, '../../')).join('') });
  documents.set(`blog/${article.slug}/index.html`, page(content, `${article.title} | Blog Vitor Casale`, article.description, { root: '../../', blog: true, ogType: 'article' }));
}
documents.set('privacidade.html', page(template('privacy.html'), 'Privacidade | Vitor Casale · Psicologia', 'Informações sobre a navegação, os serviços externos e os canais de contato deste site.'));
documents.set('404.html', page(template('404.html'), 'Página não encontrada | Vitor Casale', 'Encontre o caminho de volta ao site de Vitor Casale.', { root: '/' }));
if (site.site_url) {
  const origin = site.site_url.replace(/\/+$/, '');
  const paths = ['', 'blog/', 'duvidas.html', 'privacidade.html', ...articles.map(article => `blog/${article.slug}/`)];
  const urls = paths.map(path => `<url><loc>${escape(`${origin}/${path}`)}</loc></url>`).join('');
  documents.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
}

// Keep the existing root preview and produce an isolated public directory for hosting.
if (dirname(resolve(DIST)) !== ROOT) throw new Error('Build output must stay inside the project.');
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });
for (const [name, html] of documents) {
  for (const base of [ROOT, DIST]) {
    const target = join(base, name);
    mkdirSync(dirname(target), { recursive: true });
    const output = base === ROOT && process.platform === 'win32' ? html.replace(/\n/g, '\r\n') : html;
    writeFileSync(target, output, 'utf8');
  }
}
const assets = new Set();
function collectAsset(value, base) {
  if (/^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(value)) return;
  const pathname = decodeURIComponent(value.split(/[?#]/)[0]);
  const asset = pathname.startsWith('/') ? resolve(ROOT, `.${pathname}`) : resolve(base, pathname);
  if (!asset.startsWith(join(ROOT, 'assets') + sep)) return;
  if (!existsSync(asset)) throw new Error(`Missing asset: ${relative(ROOT, asset)}`);
  assets.add(asset);
}
for (const [name, html] of documents) {
  for (const match of html.matchAll(/\b(?:src|href|srcset)="([^"]+)"/g)) {
    for (const candidate of match[1].split(',')) collectAsset(candidate.trim().split(/\s+/)[0], dirname(join(ROOT, name)));
  }
}
for (const asset of assets) {
  if (asset.endsWith('.css')) {
    for (const match of readFileSync(asset, 'utf8').matchAll(/url\(["']?([^\s)"']+)/g)) collectAsset(match[1], dirname(asset));
  }
}
for (const asset of assets) {
  const target = join(DIST, relative(ROOT, asset));
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(asset, target);
}
console.log(`Built ${[...documents.keys()].filter(name => name.endsWith('.html')).length} pages and ${assets.size} assets in dist/. No Python required.`);
