# RAGO — website institucional

Site estático bilingue, em português de Portugal e inglês. Todas as páginas partilham `style.css` e os recursos de `assets/`. `site.js` trata do vídeo, do formulário e da janela de privacidade; `inicio.js` anima a página inicial; `espiral.js` dá luz e movimento à espiral da abertura; `paginas.js` serve as páginas do especialista e de privacidade. As fontes Manrope e DM Sans são servidas localmente e as respetivas licenças estão na mesma pasta.

## Executar localmente

Na pasta que contém este ficheiro, execute um servidor HTTP estático.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra a [página inicial](http://127.0.0.1:8080/) ou o [percurso do especialista](http://127.0.0.1:8080/especialista/). Para testar também o avanço no vídeo por intervalos de bytes, use um servidor com suporte para pedidos Range, por exemplo `npx http-server . -a 127.0.0.1 -p 8080`.

## Página inicial

Uma página normal, com o scroll do browser: abertura, vídeo e um bloco por serviço. `inicio.js` só dá movimento ao que já está no HTML.

- **O contacto é a ação principal.** A barra tem apenas o logótipo, o idioma e o botão de reunião. Os links `#contacto`, também a partir das outras páginas, param no formulário.
- **Nada fixa nem conduz o scroll.** O topo do vídeo fica à espreita no fundo da abertura (`--espreita`) e mostra que a página continua.
- **Ilustrações:** SVG no HTML, que se montam uma vez ao entrar no ecrã. Fora do ecrã, nada se anima.
- **Movimento reduzido**, sem JavaScript, ou se `inicio.js` falhar (`language.js` retira a classe `js`): tudo aparece já montado.
- A política de segurança (`_headers`) não prevê estilos nem scripts no HTML; use classes.

## Consultoria de IA

As páginas de [consultoria](http://127.0.0.1:8080/consultoria-ia/) e [AI consulting](http://127.0.0.1:8080/en/ai-consulting/) usam `consultoria.css` e `faturas.js`. A animação ilustra a conferência de uma fatura em PDF, a leitura da fotografia de um recibo e um valor que não coincide com a encomenda, sempre com dados fictícios. O exemplo de ocultação não processa ficheiros reais. Sem JavaScript ou com movimento reduzido, o SVG mostra o resultado final e o exemplo «Proteger dados» permite comparar o original com a cópia.

## Idioma

Português: `/`, `/consultoria-ia/`, `/especialista/` e `/privacidade/`. Inglês: `/en/`, `/en/ai-consulting/`, `/en/specialist/` e `/en/privacy/`. Na primeira visita, cada URL mostra o respetivo idioma. Se o navegador preferir inglês ou não indicar um idioma suportado, a página portuguesa sugere a tradução sem redirecionar. Uma escolha explícita de inglês continua a ser respeitada nas visitas seguintes. Os URLs ingleses explícitos permanecem em inglês. O seletor PT/EN guarda a decisão do visitante no `localStorage` e mantém a página, a secção e os parâmetros do URL. Sem JavaScript, ambas as versões continuam acessíveis pelos links. Cada página inicial usa o filme no respetivo idioma: `assets/rago-video.mp4` (PT) ou `assets/rago-video-en.mp4` (EN), com locução, legendas incorporadas, poster e versão em texto no idioma da página.

## Privacidade no formulário

A política completa permanece disponível nos URLs `/privacidade/` e `/en/privacy/`. Nas páginas comerciais, um clique normal abre o conteúdo numa janela acessível, sem sair da página nem apagar, armazenar ou transmitir valores do formulário. Os links continuam a funcionar sem JavaScript e podem abrir um novo separador. Se o carregamento da janela falhar, é apresentada uma alternativa para abrir o texto noutro separador.

## Contacto e vídeo

**Contacto:** as páginas iniciais PT e EN incluem um formulário de diagnóstico com nome e e-mail obrigatórios e empresa e contexto opcionais. O e-mail manual (endereço clicável e copiável), Instagram e LinkedIn continuam disponíveis, mesmo sem JavaScript ou se o envio direto estiver indisponível.

O formulário envia o pedido por HTTPS no hostname oficial `www.rago.pt` para `/api/diagnostico`, tratado pelo Worker existente em modo avançado do Cloudflare Pages. A API valida os campos e o token Turnstile antes de usar a API da Resend para enviar o pedido para `contacto@rago.pt`. O remetente é um endereço verificado da RAGO; o e-mail do visitante é usado apenas no Reply-To. O visitante não precisa de abrir a sua aplicação de e-mail. O botão de cópia só aparece quando o envio direto falha ou está indisponível; o WhatsApp, o e-mail e as redes sociais estão sempre disponíveis abaixo do formulário. Não há reserva automática na agenda.

A configuração de produção está na documentação interna. Sem ela, o endpoint fica indisponível de forma segura e não envia nada. Não coloque chaves no HTML, no JavaScript do navegador ou no Git.

Os ambientes locais e os URLs alternativos não enviam pedidos com credenciais de produção; use fornecedores simulados nos testes. Os testes automatizados com API simulada correm com `node --test tests/*.test.mjs`. Um servidor HTTP estático local não executa o Worker; o formulário oferece então "Enviar por e-mail", que abre uma mensagem já preenchida.

Cada página inicial tem um só leitor. Mostra uma capa parada com um botão de play grande ao centro e nada toca até haver um clique; o filme completo começa então do início, com som, no mesmo sítio. Ao substituir um filme, gere também a capa (`assets/video-capa.jpg` e `assets/video-capa-en.jpg`) a partir de um fotograma com o centro livre, onde fica o play.

Ao partilhar o site (WhatsApp, LinkedIn), aparece `assets/partilha.jpg` ou `assets/partilha-en.jpg`, de 1200 × 630 px. As aplicações guardam a imagem antiga em cache; ao substituí-la, use um nome de ficheiro novo.

Os vídeos institucionais mantêm as legendas incorporadas. O Worker e `_routes.json` encaminham os pedidos Range dos dois MP4; se substituir algum dos ficheiros, atualize também o tamanho de fallback em `_worker.js`. A página inclui uma versão em texto. A reprodução começa por iniciativa do visitante. Sem JavaScript, o leitor conserva os controlos nativos e o endereço de email e os links de contacto nas redes sociais continuam a funcionar.

## Publicação

A raiz do site corresponde a esta pasta. `node scripts/public-files.mjs` emite a lista explícita dos ficheiros públicos; um ficheiro público novo tem de entrar nessa lista. Os URLs canónicos, os metadados de partilha, os dados estruturados e o mapa do site assumem `https://www.rago.pt/`. O processo de publicação está na documentação interna.
