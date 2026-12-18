"""Validate generated HTML links, fragments and accessibility basics."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
from collections import Counter
import re

ROOT = Path(__file__).resolve().parent.parent
FILES = [ROOT / 'index.html', ROOT / 'duvidas.html', ROOT / 'privacidade.html', ROOT / '404.html'] + list((ROOT / 'blog').rglob('*.html'))

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.ids, self.links, self.assets, self.errors = [], [], [], []
        self.h1 = 0
        self.feed(text)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id'):
            self.ids.append(a['id'])
        if tag == 'h1':
            self.h1 += 1
        if tag == 'a':
            self.links.append(a.get('href', ''))
            if a.get('target') == '_blank' and 'noopener' not in a.get('rel', '').split():
                self.errors.append('External new-tab link missing noopener')
        if tag in ('img', 'script') and a.get('src'):
            self.assets.append(a['src'])
        if tag == 'link' and a.get('href'):
            self.assets.append(a['href'])
        if tag == 'img' and 'alt' not in a:
            self.errors.append('Image missing alt attribute')
        if tag == 'use' and a.get('href'):
            self.links.append(a['href'])

PAGES = {f.resolve(): Page(f.read_text(encoding='utf-8')) for f in FILES}
errors = []
checked = 0
for file, page in PAGES.items():
    label = str(file.relative_to(ROOT))
    errors.extend(f'{label}: {e}' for e in page.errors)
    if page.h1 != 1:
        errors.append(f'{label}: Expected 1 h1, found {page.h1}')
    for id_, count in Counter(page.ids).items():
        if count > 1:
            errors.append(f'{label}: Duplicate id {id_}')
    if re.search(r'@@[A-Z_]+@@|55119XXXXXXXX', file.read_text(encoding='utf-8')):
        errors.append(f'{label}: Unresolved placeholder')
    for href in page.links + page.assets:
        parts = urlsplit(href)
        if parts.scheme or parts.netloc:
            continue
        target = (ROOT / unquote(parts.path).lstrip('/') if parts.path.startswith('/') else file.parent / unquote(parts.path)).resolve() if parts.path else file
        if target.is_dir():
            target /= 'index.html'
        checked += 1
        if not target.exists():
            errors.append(f'{label}: Missing target {href}')
        elif parts.fragment and target.suffix == '.html':
            target_page = PAGES.get(target)
            if target_page and unquote(parts.fragment) not in target_page.ids:
                errors.append(f'{label}: Missing fragment {href}')
if errors:
    print('\n'.join(errors))
    raise SystemExit(1)
print(f'PASS: {len(PAGES)} pages; {checked} internal links, assets and fragments; unique IDs, one h1, image alt text and safe external links.')
