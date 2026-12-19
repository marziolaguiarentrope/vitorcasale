import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const decode = value => value.replace(/&(?:amp|lt|gt|quot|apos|#x[\da-f]+|#\d+);/gi, entity => {
  if (entity.startsWith('&#')) return String.fromCodePoint(entity[2].toLowerCase() === 'x' ? parseInt(entity.slice(3), 16) : parseInt(entity.slice(2), 10));
  return { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'" }[entity.toLowerCase()];
});
function articleFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? articleFiles(join(directory, entry.name)) : entry.name.endsWith('.html') ? [join(directory, entry.name)] : []);
}
function parse(file) {
  const html = readFileSync(file, 'utf8');
  const page = { ids: new Set(), references: [], errors: [], headings: 0 };
  if (/@@[A-Z_]+@@|55119XXXXXXXX/.test(html)) page.errors.push('Unresolved placeholder');
  if (/[\u2190\u2192\u2197]\uFE0F?/u.test(html)) page.errors.push('Use SVG arrow icons to avoid mobile emoji rendering');
  for (const [, rawTag, text] of html.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)) {
    const tag = rawTag.toLowerCase();
    const attrs = {};
    for (const match of text.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) attrs[match[1].toLowerCase()] = decode(match[2] ?? match[3] ?? match[4] ?? '');
    if (attrs.id) {
      if (page.ids.has(attrs.id)) page.errors.push(`Duplicate id ${attrs.id}`);
      page.ids.add(attrs.id);
    }
    if (tag === 'h1') page.headings++;
    if (tag === 'img' && !Object.hasOwn(attrs, 'alt')) page.errors.push('Image missing alt attribute');
    if (tag === 'a' && attrs.target === '_blank' && !(attrs.rel ?? '').split(/\s+/).includes('noopener')) page.errors.push('External new-tab link missing noopener');
    if (['a', 'use', 'link'].includes(tag) && attrs.href) page.references.push(attrs.href);
    if (['img', 'script', 'source'].includes(tag) && attrs.src) page.references.push(attrs.src);
    if (attrs.srcset) page.references.push(...attrs.srcset.split(',').map(candidate => candidate.trim().split(/\s+/)[0]));
  }
  if (page.headings !== 1) page.errors.push(`Expected 1 h1, found ${page.headings}`);
  return page;
}
const errors = [];
let checked = 0;
let pageCount = 0;
for (const root of [ROOT, join(ROOT, 'dist')]) {
  if (!existsSync(join(root, 'index.html'))) { errors.push(`Missing ${relative(ROOT, root) || '.'}/index.html. Run npm run build.`); continue; }
  const files = ['index.html', 'duvidas.html', 'privacidade.html', '404.html'].map(name => join(root, name)).concat(articleFiles(join(root, 'blog')));
  const pages = new Map(files.map(file => [resolve(file), parse(file)]));
  pageCount += pages.size;
  for (const [file, page] of pages) {
    errors.push(...page.errors.map(error => `${relative(ROOT, file)}: ${error}`));
    for (const href of page.references) {
      if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(href)) continue;
      checked++;
      const url = new URL(href, 'https://site.invalid/' + relative(root, file).replaceAll('\\', '/'));
      let target = resolve(root, '.' + decodeURIComponent(url.pathname));
      if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
      if (!existsSync(target)) errors.push(`${relative(ROOT, file)}: Missing target ${href}`);
      else if (url.hash && pages.has(target) && !pages.get(target).ids.has(decodeURIComponent(url.hash.slice(1)))) errors.push(`${relative(ROOT, file)}: Missing fragment ${href}`);
    }
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`PASS: ${pageCount} source/output pages; ${checked} internal links, assets and fragments; unique IDs, one h1, image alt text and safe external links.`);
