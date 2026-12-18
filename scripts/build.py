"""Build a portable static website. Python 3.10+, standard library only."""
from pathlib import Path
from datetime import date
from html import escape
from urllib.parse import urlencode
import json
import math
import re

ROOT = Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / 'content/site.json').read_text(encoding='utf-8'))
ARTICLES = json.loads((ROOT / 'content/articles.json').read_text(encoding='utf-8'))
INSTAGRAM_POSTS = json.loads((ROOT / 'content/instagram.json').read_text(encoding='utf-8'))
WA = 'https://wa.me/' + SITE['whatsapp'] + '?' + urlencode({'text': SITE['whatsapp_message']})

SYMBOLS = '''<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;overflow:hidden"><defs>
<symbol id="i-whatsapp" viewBox="0 0 24 24"><path d="M20.52 3.48A11.85 11.85 0 0 0 12.06 0C5.48 0 .12 5.36.12 11.94c0 2.1.55 4.16 1.6 5.98L0 24l6.24-1.64a11.97 11.97 0 0 0 5.81 1.48h.01C18.64 23.84 24 18.48 24 11.9a11.84 11.84 0 0 0-3.48-8.42Zm-8.46 18.35a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.7.97.99-3.61-.24-.38a9.87 9.87 0 0 1-1.51-5.28c0-5.47 4.45-9.92 9.92-9.92a9.85 9.85 0 0 1 7.02 2.91 9.86 9.86 0 0 1 2.9 7.02c0 5.47-4.45 9.88-9.98 9.88Zm5.44-7.41c-.3-.15-1.76-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48a8.97 8.97 0 0 1-1.66-2.07c-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.71.62.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></symbol>
<symbol id="i-instagram" viewBox="0 0 24 24"><path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.43.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.43.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.72 3.72 0 0 1-1.38-.9 3.72 3.72 0 0 1-.9-1.38c-.16-.43-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.43-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 5.77.13 4.9.33 4.14.63A5.88 5.88 0 0 0 2.01 2.01 5.88 5.88 0 0 0 .63 4.14c-.3.76-.5 1.63-.56 2.91C.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.28.26 2.15.56 2.91a5.88 5.88 0 0 0 1.38 2.13 5.88 5.88 0 0 0 2.13 1.38c.76.3 1.63.5 2.91.56 1.28.06 1.69.07 4.95.07s3.67-.01 4.95-.07c1.28-.06 2.15-.26 2.91-.56a5.88 5.88 0 0 0 2.13-1.38 5.88 5.88 0 0 0 1.38-2.13c.3-.76.5-1.63.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.28-.26-2.15-.56-2.91a5.88 5.88 0 0 0-1.38-2.13A5.88 5.88 0 0 0 19.86.63c-.76-.3-1.63-.5-2.91-.56C15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>
<symbol id="i-shield" viewBox="0 0 24 24"><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></symbol>
<symbol id="i-badge" viewBox="0 0 24 24"><path d="m12 2 3 2 3.5.5.5 3.5 2 3-2 3-.5 3.5-3.5.5-3 2-3-2-3.5-.5L5 14l-2-3 2-3 .5-3.5L9 4Z"/><path d="m8 11 2.5 2.5L16 8"/></symbol>
<symbol id="i-video" viewBox="0 0 24 24"><rect x="3" y="5" width="12" height="14" rx="2"/><path d="m15 9 6-3v12l-6-3Z"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></symbol>
<symbol id="i-waves" viewBox="0 0 24 24"><path d="M3 7c3-5 6 5 9 0s6 5 9 0M3 12c3-5 6 5 9 0s6 5 9 0M3 17c3-5 6 5 9 0s6 5 9 0"/></symbol>
<symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></symbol>
<symbol id="i-circles" viewBox="0 0 24 24"><circle cx="8" cy="12" r="6"/><circle cx="16" cy="12" r="6"/></symbol>
<symbol id="i-search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></symbol>
<symbol id="i-link" viewBox="0 0 24 24"><path d="m10 13 4-4M8 15l-2 2a3.5 3.5 0 0 1-5-5l5-5a3.5 3.5 0 0 1 5 0m2 2 2-2a3.5 3.5 0 0 1 5 5l-5 5a3.5 3.5 0 0 1-5 0"/></symbol>
</defs></svg>'''

CONTACT = '''<section class="contact-section" id="contato"><div class="container contact-inner"><div><h2>Agende sua sessão.</h2><p>Consulte horários, valores e modalidades de atendimento diretamente com o Vitor.</p></div><div class="contact-actions"><a class="button button-dark" href="@@WHATSAPP@@" target="_blank" rel="noopener noreferrer"><svg class="icon brand-icon" aria-hidden="true"><use href="#i-whatsapp"></use></svg>Chamar no WhatsApp<span class="arrow" aria-hidden="true">↗</span></a><a class="text-link" href="@@INSTAGRAM@@" target="_blank" rel="noopener noreferrer"><svg class="icon brand-icon" aria-hidden="true"><use href="#i-instagram"></use></svg>@psi.vitorcasale <span class="arrow" aria-hidden="true">↗</span></a><small>Canal para informações e agendamento.<br>Não realiza atendimento de emergência.</small></div></div></section>'''

def template(name):
    return (ROOT / 'templates' / name).read_text(encoding='utf-8')

def replace(text, values):
    for key, value in values.items():
        text = text.replace('@@' + key + '@@', str(value))
    return text

def read_time(article):
    words = sum(len(p.split()) for section in article['sections'] for p in section['paragraphs'])
    return max(2, math.ceil(words / 180))

def instagram_card(post):
    url = escape(post['url'], quote=True)
    shortcode = post['url'].rstrip('/').rsplit('/', 1)[-1]
    embed_url = 'https://www.instagram.com/p/' + shortcode + '/'
    title = escape(post['title'])
    return f'''<article class="instagram-post" aria-label="{title}">
      <blockquote class="instagram-media" data-instgrm-permalink="{embed_url}" data-instgrm-version="14" style="background:#fff;border:1px solid #dbdbdb;border-radius:6px;margin:0;max-width:540px;min-width:0;width:100%;">
        <div class="instagram-placeholder">
          <a class="instagram-post-author" href="{url}" target="_blank" rel="noopener noreferrer"><img src="assets/vitor-casale.webp" alt="" width="32" height="32" loading="lazy"><span>psi.vitorcasale</span><svg class="icon brand-icon" aria-hidden="true"><use href="#i-instagram"></use></svg></a>
          <a href="{url}" target="_blank" rel="noopener noreferrer" aria-label="Ver publicação: {title}"><img class="instagram-post-image" src="assets/{escape(post['image'], quote=True)}" alt="{escape(post['alt'], quote=True)}" width="512" height="640" loading="lazy"></a>
          <a class="instagram-post-link" href="{url}" target="_blank" rel="noopener noreferrer">Ver esta publicação no Instagram <span aria-hidden="true">↗</span></a>
        </div>
      </blockquote>
    </article>'''

def card(article, root, searchable=False):
    title = escape(article['title'])
    url = root + 'blog/' + article['slug'] + '/index.html'
    data = ''
    if searchable:
        search = ' '.join([article['title'], article['description'], article['category']])
        data = f' data-article data-category="{escape(article["category"], quote=True)}" data-search="{escape(search, quote=True)}"'
    return f'''<article class="article-card"{data}>
      <a class="article-card-photo" href="{url}" tabindex="-1" aria-hidden="true"><img src="{root}assets/{escape(article['image'], quote=True)}" alt="" width="{article.get('image_width',1600)}" height="{article.get('image_height',1067)}" style="object-position:{escape(article.get('image_position','50% 42%'), quote=True)}" loading="lazy"></a>
      <div class="article-meta"><span class="category">{escape(article['category'])}</span><span class="meta-dot" aria-hidden="true"></span><span>{read_time(article)} min de leitura</span></div>
      <h3><a href="{url}">{title}</a></h3><p>{escape(article['description'])}</p><a class="text-link" href="{url}" aria-label="Ler artigo: {title}">Ler artigo <span class="arrow" aria-hidden="true">↗</span></a>
    </article>'''

def page(content, title, description, root='', home=False, blog=False, head='', og_type='website'):
    base = replace(template('base.html'), {'CONTENT': content, 'TITLE': escape(title), 'DESCRIPTION': escape(description, quote=True), 'HEAD': head, 'OG_TYPE': og_type})
    # Resolve nested fragments before shared root/contact tokens.
    base = replace(base, {'CONTACT': CONTACT, 'SYMBOLS': SYMBOLS})
    base = replace(base, {'ROOT': root, 'HOME': '' if home else root + 'index.html', 'WHATSAPP': escape(WA, quote=True), 'INSTAGRAM': escape(SITE['instagram'], quote=True), 'BLOG_CURRENT': 'aria-current="page"' if blog else '', 'YEAR': date.today().year, 'PAGE_CLASS': 'homepage' if home else 'inner-page'})
    unresolved = re.findall(r'@@[A-Z_]+@@', base)
    if unresolved:
        raise ValueError(f'Unresolved placeholders: {unresolved}')
    return base

def write(path, text):
    target = ROOT / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding='utf-8')

def build_pages():
    home = replace(template('home.html'), {'FEATURED_CARDS': ''.join(card(a, '') for a in ARTICLES[:3]), 'INSTAGRAM_CARDS': ''.join(instagram_card(p) for p in INSTAGRAM_POSTS)})
    write('index.html', page(home, 'Vitor Casale · Psicólogo em São Carlos e online | TCC', 'Psicoterapia individual com Vitor Casale, CRP 06/218150. Terapia Cognitivo-Comportamental, online e presencial em São Carlos, SP.', home=True))
    write('duvidas.html', page(template('faq.html'), 'Dúvidas frequentes | Vitor Casale · Psicologia', 'Respostas sobre psicoterapia, atendimento online, valores, frequência e sigilo profissional.'))
    categories = ['Todos'] + list(dict.fromkeys(a['category'] for a in ARTICLES))
    filters = ''.join(f'<button class="filter" data-filter="{escape(c)}" aria-pressed="{str(c == "Todos").lower()}">{escape(c)}</button>' for c in categories)
    blog = replace(template('blog.html'), {'FILTERS': filters, 'COUNT': len(ARTICLES), 'ALL_CARDS': ''.join(card(a, '../', True) for a in ARTICLES)})
    write('blog/index.html', page(blog, 'Blog · Psicologia no cotidiano | Vitor Casale', 'Leituras sobre ansiedade, autocobrança, relações e terapia. Um convite para compreender suas emoções e refletir sobre o cotidiano.', root='../', blog=True))
    for article in ARTICLES:
        sections = article['sections']
        toc = ''.join(f'<a href="#{escape(s["id"])}">{escape(s["title"])}</a>' for s in sections)
        body = ''
        for i, section in enumerate(sections):
            body += f'<h2 id="{escape(section["id"])}">{escape(section["title"])}</h2>'
            body += ''.join('<p>' + escape(p) + '</p>' for p in section['paragraphs'])
            if i == 0:
                body += '<blockquote>' + escape(article['quote']) + '</blockquote>'
        sources = ''.join(f'<a href="{escape(s["url"], quote=True)}" target="_blank" rel="noopener noreferrer">{escape(s["title"])} ↗</a><br>' for s in article['sources'])
        related = [a for a in ARTICLES if a['slug'] != article['slug']]
        related.sort(key=lambda a: a['category'] != article['category'])
        content = replace(template('article.html'), {'CATEGORY': escape(article['category']), 'ARTICLE_TITLE': escape(article['title']), 'LEDE': escape(article['lede']), 'READ_TIME': read_time(article), 'IMAGE': article['image'], 'IMAGE_WIDTH': article.get('image_width', 1600), 'IMAGE_HEIGHT': article.get('image_height', 1067), 'IMAGE_POSITION': escape(article.get('image_position', '50% 42%'), quote=True), 'IMAGE_ALT': escape(article['image_alt'], quote=True), 'TOC': toc, 'BODY': body, 'SOURCES': sources, 'RELATED': ''.join(card(a, '../../') for a in related[:2])})
        write('blog/' + article['slug'] + '/index.html', page(content, article['title'] + ' | Blog Vitor Casale', article['description'], root='../../', blog=True, og_type='article'))
    privacy = '''<div class="container legal-main"><h1>Sobre sua privacidade.</h1><p>Este site apresenta informações sobre o atendimento psicológico de Vitor Casale e disponibiliza conteúdos educativos. Não há cadastro de pacientes, formulário de saúde ou área de prontuário neste site.</p><h2>Navegação no site</h2><p>A busca do blog e os filtros são executados no seu navegador. Os termos pesquisados não são enviados a um serviço de busca. O site não grava cookies nem usa armazenamento local para essas funções. A hospedagem poderá registrar informações técnicas de acesso, conforme a configuração do provedor.</p><h2>Fontes e serviços externos</h2><p>As fontes tipográficas são carregadas pelo Google Fonts. Essa conexão pode transmitir informações técnicas, como endereço IP e dados do navegador, ao Google. Você pode conhecer as práticas do provedor na <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer"><u>política de privacidade do Google</u></a>.</p><h2>Publicações do Instagram</h2><p>A seção de publicações utiliza a incorporação oficial do Instagram. Ao se aproximar dessa seção, seu navegador se conecta aos serviços da Meta para exibir os posts. Esses serviços podem receber informações técnicas da visita e utilizar cookies, conforme as configurações do navegador e as políticas da Meta. Consulte a <a href="https://privacycenter.instagram.com/policy/" target="_blank" rel="noopener noreferrer"><u>política de privacidade do Instagram</u></a>. Se a incorporação não carregar, o site mantém a capa original e o link direto para a publicação.</p><h2>Mapa do consultório</h2><p>O mapa é incorporado pelo Google Maps e carregado quando se aproxima da área visível. Essa conexão pode transmitir ao Google dados técnicos da navegação, conforme a <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer"><u>política de privacidade do Google</u></a>.</p><h2>Contato por WhatsApp e Instagram</h2><p>Ao abrir um link de WhatsApp, Instagram ou Google Maps, você acessa um serviço externo, sujeito às regras e políticas do respectivo provedor. Abrir o WhatsApp preenche uma mensagem inicial, mas cabe a você decidir se deseja enviá-la. Nenhuma conversa é enviada automaticamente por este site.</p><p>Para informações e agendamento, envie apenas o necessário. Questões pessoais podem ser conversadas no ambiente de atendimento, conforme os combinados profissionais.</p><h2>Dúvidas</h2><p>Para esclarecer dúvidas sobre o contato profissional e o tratamento de informações no atendimento, <a href="@@WHATSAPP@@" target="_blank" rel="noopener noreferrer"><u>converse diretamente com Vitor Casale</u></a>, psicólogo, CRP 06/218150.</p></div>'''
    write('privacidade.html', page(privacy, 'Privacidade | Vitor Casale · Psicologia', 'Informações sobre a navegação, os serviços externos e os canais de contato deste site.'))
    not_found = '''<div class="container legal-main"><h1>Vamos encontrar<br>outro caminho?</h1><p>O endereço pode ter mudado. Você pode voltar ao início ou explorar as leituras do blog.</p><a class="button button-dark" href="/index.html">Voltar ao início <span aria-hidden="true">↗</span></a> <a class="button button-outline" href="/blog/index.html">Explorar o blog</a></div>'''
    write('404.html', page(not_found, 'Página não encontrada | Vitor Casale', 'Encontre o caminho de volta ao site de Vitor Casale.', root='/'))
    if SITE.get('site_url'):
        from xml.sax.saxutils import escape as xml_escape
        origin = SITE['site_url'].rstrip('/')
        paths = ['', 'blog/', 'duvidas.html', 'privacidade.html'] + ['blog/' + a['slug'] + '/' for a in ARTICLES]
        urls = ''.join('<url><loc>' + xml_escape(origin + '/' + p) + '</loc></url>' for p in paths)
        write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>')
    print(f'Built home, FAQ, blog, {len(ARTICLES)} articles, privacy and 404 pages.')

if __name__ == '__main__':
    build_pages()
