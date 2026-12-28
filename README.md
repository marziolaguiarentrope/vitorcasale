# Vitor Casale · Psicologia

Site institucional e blog em HTML, CSS e JavaScript, sem dependências de execução. Os HTMLs gerados podem ser hospedados em qualquer serviço de sites estáticos.

## Prévia local

Na pasta vitorcasale, rode npm run dev. O comando gera o site e abre o servidor local em http://127.0.0.1:4173. Se essa porta estiver em uso, encerre o servidor anterior ou defina outra variável PORT.

O build, a validação e o servidor usam Node.js 22, sem dependências externas. Python não é necessário no deploy. A hospedagem estática utiliza apenas o conteúdo de dist/. O comando antigo python scripts/build.py continua como atalho para o build em Node.

## Editar

- templates/home.html: página inicial.
- scripts/build.mjs: gerador das páginas e do diretório público dist/.
- scripts/serve.mjs: servidor de produção que atende apenas dist/.
- templates/contact.html, templates/icons.svg, templates/privacy.html e templates/404.html: fragmentos e páginas auxiliares.
- templates/base.html: navegação, logo original, rodapé e metadados.
- assets/styles.css e assets/site.js: base visual, navegação, blog e Instagram.
- assets/neko.css e assets/neko.js: composição baseada no Neko, transições de rolagem, abas e diagrama circular.
- templates/faq.html: página dedicada às dúvidas frequentes.
- content/site.json: WhatsApp e Instagram.
- content/articles.json e content/articles/: artigos, referências e créditos das capas do blog.
- content/instagram.json: seleção de publicações reais, suas capas e links diretos.

Depois de editar, rode npm run build e npm run check. Não edite diretamente os HTMLs gerados; o build os substitui. A página inicial destaca a leitura sobre a primeira sessão; as 16 leituras aparecem no blog. A busca combina título, descrição e categoria, ignora acentos e pode ser usada junto do filtro de tema.

As 16 leituras são propostas editoriais e precisam da revisão de Vitor antes da publicação. Não foram apresentadas como artigos assinados por ele. O telefone, endereço e CRP foram preservados do site anterior; o Instagram foi informado pelo responsável.

## Marca original

A logo é a imagem original teste (4).png, preservada sem modificação. assets/logo-vitor-casale.webp contém a mesma arte, com recorte exclusivo das margens transparentes e redução proporcional para a web. Não há redesenho, nova assinatura ou alteração das cores. O favicon também utiliza o símbolo que já faz parte dessa arte.

## Instagram

A seção incorpora quatro publicações reais do perfil público [@psi.vitorcasale](https://www.instagram.com/psi.vitorcasale/), selecionadas nesta revisão:

- [FOMO e desconexão](https://www.instagram.com/psi.vitorcasale/p/Dd1hJaclpc7/)
- [Sensação de ser uma fraude](https://www.instagram.com/psi.vitorcasale/p/DPT1uWRDRMv/)
- [Mindfulness e momento presente](https://www.instagram.com/psi.vitorcasale/p/DPgy0VljVH1/)
- [IA na terapia](https://www.instagram.com/psi.vitorcasale/p/DOGqUoTjYlc/)

A exibição usa o blockquote instagram-media e o script oficial https://www.instagram.com/embed.js, que renderiza o post dentro do site com a interface do Instagram. As capas locais originais são mantidas como prévia durante o carregamento e como alternativa se o serviço estiver indisponível.

É uma seleção fixa de posts, sem atualização automática do feed. O script oficial é solicitado apenas quando a seção se aproxima da área visível e não exige token no código do site. A interface e a disponibilidade do conteúdo são controladas pelo Instagram. As setas da seção permitem navegar entre as quatro caixas; as interações internas são as disponibilizadas pela incorporação oficial. Para trocar os posts, edite content/instagram.json. A política de privacidade informa a conexão com a Meta.

## Direção visual e imagens

A estrutura da página inicial acompanha a referência [Neko Health](https://www.nekohealth.com/us/en): abertura central, imagem que se retrai ao rolar, fundos em azul claro, quatro cartões fotográficos, seção fixa com abas, diagrama circular e rodapé em duas cores. O código foi implementado para este projeto. Os títulos usam Lora, conforme solicitado; a interface usa IBM Plex Sans.

A paleta foi ajustada para o azul claro #c5dbf4, extraído das áreas de fundo da referência de marca enviada pelo responsável. Essa cor substitui o amarelo nos serviços, no brilho do diagrama, no contato e no rodapé. Os degradês dos botões acompanham a família azul.

Após a comparação, foram aplicados os ajustes solicitados: fotografia de árvores na abertura, logo original sem fundo ou card, navegação centralizada no header, nova seleção fotográfica e mapa real incorporado no cartão presencial. Não há foto ou marca do Neko renderizada nas páginas.

Fotografias ilustrativas; não representam pacientes ou o consultório do Vitor:

- Abertura: [Johannes Plenio, Unsplash](https://unsplash.com/photos/brown-trees-on-forest-during-daytime-Arm745jvlhc), sob a [licença Unsplash](https://unsplash.com/license). Arquivos forest-light.webp e forest-light-mobile.webp.
- Reflexão: [Anastasiia Chaikovska, Pexels](https://www.pexels.com/photo/a-portrait-of-a-woman-in-sunlight-17490386/), arquivo photo-reflexao.webp.
- Escrita: [Kevin Malik, Pexels](https://www.pexels.com/photo/a-person-writing-on-a-journal-9032498/), arquivo photo-escrita.webp.
- Vínculos: [Mizuno K, Pexels](https://www.pexels.com/photo/two-friends-talking-on-walk-in-park-12886718/), arquivo photo-vinculos.webp.
- Escuta: [SHVETS production, Pexels](https://www.pexels.com/photo/crop-psychologist-taking-notes-during-appointment-7176026/), arquivo photo-escuta.webp.
- Online: [Matilda Wormwood, Pexels](https://www.pexels.com/photo/woman-using-laptop-doing-a-video-call-4099096/), arquivo photo-online.webp.
- Pausa: [Huỳnh Như Mavi, Pexels](https://www.pexels.com/photo/pensive-woman-reading-by-a-sunlit-window-37129606/), arquivo photo-pausa.webp.

As fotos do Pexels são disponibilizadas sob a [licença Pexels](https://www.pexels.com/license/), foram otimizadas em WebP e têm enquadramento definido para cada área. O retrato do Vitor e as capas do Instagram são os originais.

O mapa do Google usa o endereço preservado do site anterior: Rua Maestro Andrelino Vieira, 27, São Carlos, SP. Não exige chave no site; o link “Como chegar” continua disponível fora do mapa.

### Capas do blog

Cada artigo tem uma fotografia própria, diferente das imagens dos serviços na página inicial. O mesmo arquivo acompanha o artigo na listagem, nas recomendações e na página de leitura. O destaque da primeira sessão na home também usa a capa correspondente.

- Ansiedade: quando a mente não desacelera: [Timur Weber, Pexels](https://www.pexels.com/photo/stressed-man-holding-his-head-8560849/), arquivo blog-ansiedade.webp.
- Por que descansar também pode ser difícil?: [Tima Miroshnichenko, Pexels](https://www.pexels.com/photo/a-woman-lying-on-the-gray-couch-with-her-eyes-closed-4963058/), arquivo blog-descanso.webp.
- Dizer ‘não’ também faz parte de se relacionar: [SHVETS production, Pexels](https://www.pexels.com/photo/a-man-and-a-woman-sitting-on-gray-sofa-7176127/), arquivo blog-limites.webp.
- TCC: o que acontece além de ‘pensar positivo’: [SHVETS production, Pexels](https://www.pexels.com/photo/female-talking-with-psychologist-during-session-7176296/), arquivo blog-tcc.webp.
- Sua primeira sessão de terapia, sem roteiro pronto: [Alex Green, Pexels](https://www.pexels.com/photo/crop-ethnic-client-discussing-problems-with-anonymous-psychologist-5699431/), arquivo blog-primeira-sessao.webp.
- E se um pensamento não fosse a história inteira?: [Beyzanur K., Pexels](https://www.pexels.com/photo/mirror-reflection-of-face-26078332/), arquivo blog-pensamentos.webp.

As imagens são ilustrativas, sob a licença Pexels já indicada acima. Arquivos, créditos, dimensões e ponto de enquadramento ficam em content/articles.json e nos arquivos individuais de content/articles/.

## Publicação

Rode npm run build e publique somente o conteúdo de dist/. A pasta contém as 21 páginas e os recursos realmente utilizados. Os templates, conteúdo-fonte, scripts, imagens de referência, arquivos de revisão e index.original.html ficam fora do diretório público. dist/ é gerado a cada build e não deve ser enviado ao Git.

Preencha site_url em content/site.json e rode o build para gerar um sitemap com o domínio real. Não foi usado domínio fictício. Configure 404.html como página de erro no provedor. Se hospedar em subpasta, adapte os caminhos absolutos de 404.html.

Não houve implantação pública. O WhatsApp é aberto com uma mensagem sugerida; o visitante decide se deseja enviá-la.

### Vercel pelo Git

O vercel.json já define Framework Other, Build Command npm run build e Output Directory dist. A raiz do projeto é a pasta que contém package.json. Envie as alterações para o repositório e refaça o deploy. A Vercel publica dist como site estático.

### Railway e outros serviços Node

Use Build Command npm run build e Start Command npm start. O servidor escuta em 0.0.0.0 e usa a variável PORT fornecida pela plataforma. O health check é /. O diretório público é dist; arquivos de código-fonte não são servidos. Após o deploy no Railway, gere um domínio em Settings → Networking → Public Networking → Generate Domain. Veja a [documentação do Railway](https://docs.railway.com/networking/public-networking).

O package-lock.json permite instalar com npm ci. O deploy não executa Python. npm run illustrations é apenas uma ferramenta opcional de manutenção das ilustrações antigas, fora do fluxo de publicação.

## Verificações

npm run check valida as páginas da raiz e de dist/, links e âncoras internas, recursos locais, IDs, títulos principais, textos alternativos e proteção dos links externos. npm test verifica o servidor, diretórios e artigos, imagens, respostas HEAD e 404, cache HTTP, bloqueio do código-fonte e escuta em PORT/0.0.0.0. node --check assets/site.js e node --check assets/neko.js validam a sintaxe do JavaScript.

A revisão em navegador cobre menu móvel, seção de Instagram, carregamento das capas, busca combinada com filtros, estado vazio, acesso a artigos e leitura responsiva.

## Expansão editorial do blog

Foram acrescentados dez artigos educativos, com aproximadamente 1.100 palavras cada, em content/articles/. O build lê os arquivos numerados dessa pasta antes dos seis artigos anteriores de content/articles.json. Para criar outra leitura, acrescente um JSON com a mesma estrutura e uma capa própria em assets/. O slug precisa ser único.

Os novos temas são TDAH em adultos, procrastinação, autoestima e autocrítica, conversas difíceis, ruminação, sono, burnout, luto, depressão e comparação nas redes sociais. Cada artigo tem referências consultadas ao final; o texto distingue informação geral de avaliação individual e usa exemplos ilustrativos. As referências incluem OMS, Ministério da Saúde, NIMH, NHS, NHLBI, Centre for Clinical Interventions e uma revisão sistemática sobre comparação social. Não há atribuição de autoria nem de revisão clínica ao Vitor.

Novas fotografias ilustrativas, disponibilizadas sob a licença Pexels indicada acima e conferidas visualmente:

- TDAH em adultos: o que uma avaliação precisa considerar: [cottonbro studio, Pexels](https://www.pexels.com/photo/sticky-notes-on-a-planner-5185075/), arquivo blog-tdah-adultos.webp.
- Procrastinação: o que acontece entre querer fazer e conseguir começar: [Kaboompics, Pexels](https://www.pexels.com/photo/woman-working-on-computer-4977466/), arquivo blog-procrastinacao.webp.
- Autoestima: quando a autocrítica vira uma regra para viver: [Polina Zimmerman, Pexels](https://www.pexels.com/photo/reflection-of-young-woman-in-mirror-3958782/), arquivo blog-autoestima-autocritica.webp.
- Conversas difíceis: como discordar sem perder o respeito: [Gustavo Fring, Pexels](https://www.pexels.com/photo/close-up-shot-of-a-man-and-a-woman-talking-while-sitting-on-a-couch-7447237/), arquivo blog-conversas-dificeis.webp.
- Ruminação: quando pensar muito deixa de ajudar: [August de Richelieu, Pexels](https://www.pexels.com/photo/a-man-in-deep-thoughts-7428872/), arquivo blog-ruminacao.webp.
- Sono e saúde mental: o que fazer quando a cabeça não desliga: [cottonbro studio, Pexels](https://www.pexels.com/photo/a-man-lying-on-his-bed-while-thinking-6943445/), arquivo blog-sono.webp.
- Burnout: quando o trabalho ocupa até o tempo de recuperar: [MART PRODUCTION, Pexels](https://www.pexels.com/photo/a-problematic-businessman-with-his-hand-on-his-face-8872593/), arquivo blog-burnout.webp.
- Luto: não existe um calendário único para sentir a perda: [Антон Жук, Pexels](https://www.pexels.com/photo/old-photograph-in-hands-10948905/), arquivo blog-luto.webp.
- Depressão: os sinais que vão além da tristeza: [SHVETS production, Pexels](https://www.pexels.com/photo/crop-psychologist-supporting-patient-during-counseling-indoors-7176325/), arquivo blog-depressao.webp.
- Comparação nas redes sociais: quando a vida dos outros vira sua medida: [cottonbro studio, Pexels](https://www.pexels.com/photo/person-using-a-smartphone-5082579/), arquivo blog-comparacao-redes.webp.

As setas de navegação, ações e links são símbolos SVG locais, com cor herdada do componente. Não dependem de caracteres Unicode que podem ser renderizados como emoji em celulares. npm run check verifica também essa regressão.

## Retrato, duração e rolagem

O retrato da aba Psicólogo foi substituído pela fotografia IMG_3425.HEIC enviada pelo responsável. As versões assets/vitor-casale-sobre.webp (1440 × 1920) e assets/vitor-casale-sobre-720.webp (720 × 960) preservam o enquadramento e usam cores sRGB, sem metadados EXIF. O srcset escolhe a resolução conforme a tela; o carregamento é adiado até a seção se aproximar da área visível.

A duração de 45 minutos está centralizada em session_duration_minutes de content/site.json e aparece na aba Atendimento e nas perguntas frequentes. O cartão do consultório se identifica como Presencial em São Carlos.

O efeito de abertura mantém o recuo com cantos arredondados usando um recorte sobre uma imagem de dimensões fixas. As medidas das seções ficam em cache e são atualizadas quando o layout muda. No celular e em dispositivos com ponteiro de toque, o desfoque animado foi retirado. Mudanças de altura da barra do navegador móvel não recalculam os extremos da animação. Seções fora da tela deixam de receber atualizações repetidas de estilo.

Os testes em scripts/scroll-effects.test.mjs verificam a ausência de leituras de layout durante a rolagem comum, a estabilidade quando a barra do navegador muda de altura, a atualização após mudanças reais de tamanho e a preferência por movimento reduzido. São testes de funcionamento do código; a fluidez em um aparelho físico depende também do navegador e do dispositivo.
