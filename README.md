# RAGO — website institucional

Site estático bilingue, em português de Portugal e inglês. Todas as páginas partilham `style.css` e os recursos de `assets/`. `site.js` trata do vídeo, do formulário e da janela de privacidade; `historia.js` conduz a página inicial; `paginas.js` serve as páginas do especialista e de privacidade. As fontes Manrope e DM Sans são servidas localmente e as respetivas licenças estão na mesma pasta.

## Executar localmente

Na pasta que contém este ficheiro, execute um servidor HTTP estático.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Abra a [página inicial](http://127.0.0.1:8080/) ou o [percurso do especialista](http://127.0.0.1:8080/especialista/). Para testar também o avanço no vídeo por intervalos de bytes, use um servidor com suporte para pedidos Range, por exemplo `npx http-server . -a 127.0.0.1 -p 8080`.

## Página inicial: história em scroll

A secção `.viagem` é alta e o palco `.palco` fica fixo enquanto se desce. `historia.js` converte o scroll numa posição de 0 a 6: abertura, vídeo em grande, introdução aos serviços e um serviço por cena. Os textos estão todos no HTML; o script só move o que já existe.

- **O contacto é a ação principal.** A barra tem apenas o logótipo, o idioma e o botão de reunião. Os links `#contacto`, também a partir das outras páginas, param no formulário.
- **Ninguém fica preso:** cada cena ocupa pouco mais de meio ecrã de scroll (`--passo`), as pausas são curtas e "Saltar apresentação" leva à secção seguinte.
- **Telemóvel e tablet:** cada deslize passa uma só cena, por mais longo ou rápido que seja. Na última cena, o scroll volta a ser o normal. Nada avança sozinho.
- **Computador:** quem fica 5 segundos sem scroll vê "Continue a descer", no máximo duas vezes.
- **Movimento reduzido:** com `prefers-reduced-motion`, as cenas trocam sem animação.
- **Sem JavaScript**, ou se `historia.js` falhar, `language.js` retira a classe `js` e a página volta a ser uma sequência normal de blocos.
- A política de segurança (`_headers`) não prevê estilos nem scripts no HTML; use classes.

## Idioma

Português: `/`, `/especialista/` e `/privacidade/`. Inglês: `/en/`, `/en/specialist/` e `/en/privacy/`. Na primeira visita, cada URL mostra o respetivo idioma. Se o navegador preferir inglês ou não indicar um idioma suportado, a página portuguesa sugere a tradução sem redirecionar. Uma escolha explícita de inglês continua a ser respeitada nas visitas seguintes. Os URLs ingleses explícitos permanecem em inglês. O seletor PT/EN guarda a decisão do visitante no `localStorage` e mantém a página, a secção e os parâmetros do URL. Sem JavaScript, ambas as versões continuam acessíveis pelos links. Cada página inicial usa o filme no respetivo idioma: `assets/rago-video.mp4` (PT) ou `assets/rago-video-en.mp4` (EN), com locução, legendas incorporadas, poster e versão em texto no idioma da página.

## Privacidade no formulário

A política completa permanece disponível nos URLs `/privacidade/` e `/en/privacy/`. Nas páginas comerciais, um clique normal abre o conteúdo numa janela acessível, sem sair da página nem apagar, armazenar ou transmitir valores do formulário. Os links continuam a funcionar sem JavaScript e podem abrir um novo separador. Se o carregamento da janela falhar, é apresentada uma alternativa para abrir o texto noutro separador.

## Contacto e vídeo

**Contacto:** as páginas iniciais PT e EN incluem um formulário de diagnóstico com nome e e-mail obrigatórios e empresa e contexto opcionais. O e-mail manual (endereço clicável e copiável), Instagram e LinkedIn continuam disponíveis, mesmo sem JavaScript ou se o envio direto estiver indisponível.

O formulário envia o pedido por HTTPS no hostname oficial `www.rago.pt` para `/api/diagnostico`, tratado pelo Worker existente em modo avançado do Cloudflare Pages. A API valida os campos e o token Turnstile antes de usar a API da Resend para enviar o pedido para `contacto@rago.pt`. O remetente é um endereço verificado da RAGO; o e-mail do visitante é usado apenas no Reply-To. O visitante não precisa de abrir a sua aplicação de e-mail. O botão de cópia só aparece quando o envio direto falha ou está indisponível; o WhatsApp, o e-mail e as redes sociais estão sempre disponíveis abaixo do formulário. Não há reserva automática na agenda.

### Configurar o envio direto

1. Crie uma conta gratuita em [Resend](https://resend.com/) e adicione um subdomínio de envio, por exemplo `notificacoes.rago.pt`. Na Amen, adicione **apenas** os registos de autenticação indicados pela Resend para esse subdomínio. Não substitua os nameservers, MX ou registos de correio existentes em `rago.pt`; mantenha a caixa de correio na Amen. Não é necessário ativar receção de e-mail na Resend.
2. Depois de o domínio de envio estar verificado, crie na Resend uma chave com permissão apenas de envio, limitada a esse domínio.
3. Crie um [widget Turnstile](https://developers.cloudflare.com/turnstile/get-started/) na Cloudflare, em modo Managed, permitindo apenas `www.rago.pt` para produção. O token é validado no servidor com ação `diagnostico` e hostname oficial.
4. No projeto Pages, em Settings → Variables and Secrets, configure estas variáveis no ambiente pretendido:

| Nome | Tipo | Valor |
| --- | --- | --- |
| `RESEND_API_KEY` | Secret | Chave de envio da Resend |
| `RESEND_FROM` | Variável | `RAGO <diagnostico@notificacoes.rago.pt>` (domínio verificado) |
| `TURNSTILE_SITE_KEY` | Variável | Site key do widget |
| `TURNSTILE_SECRET_KEY` | Secret | Secret key do widget |

Faça um novo deploy para aplicar as variáveis. A rota é incluída em `_routes.json`. Sem as quatro variáveis, o endpoint fica indisponível de forma segura e não efetua qualquer envio. Não coloque chaves no HTML, JavaScript do navegador, Git ou ficheiros servidos publicamente. Não envie mensagens de teste reais sem verificar o destinatário.

Os ambientes locais e os URLs alternativos não enviam pedidos com credenciais de produção; use fornecedores simulados nos testes. Os testes automatizados com API simulada correm com `node --test tests/*.test.mjs`. Para um teste real de produção, confirme a configuração e a entrega na caixa da Amen após uma submissão fictícia no hostname oficial, após autorização de publicação. Um servidor HTTP estático local não executa o Worker; o formulário oferece então "Enviar por e-mail", que abre uma mensagem já preenchida. Antes de publicar o formulário, confirme a informação de privacidade disponibilizada aos visitantes, incluindo o tratamento de dados pelo alojamento, Turnstile e fornecedor de envio.

Cada página inicial tem um só leitor. Mostra uma capa parada com um botão de play grande ao centro e nada toca até haver um clique; o filme completo começa então do início, com som, no mesmo sítio. Ao substituir um filme, gere também a capa (`assets/video-capa.jpg` e `assets/video-capa-en.jpg`) a partir de um fotograma com o centro livre, onde fica o play.

Os vídeos institucionais mantêm as legendas incorporadas. O Worker e `_routes.json` encaminham os pedidos Range dos dois MP4; se substituir algum dos ficheiros, atualize também o tamanho de fallback em `_worker.js`. A página inclui uma versão em texto. A reprodução começa por iniciativa do visitante. Sem JavaScript, o leitor conserva os controlos nativos e o endereço de email e os links de contacto nas redes sociais continuam a funcionar.

## Publicação

A raiz do site corresponde a esta pasta. Para Direct Upload, `node scripts/public-files.mjs` emite a lista explícita de assets; envie `_worker.js`, `_routes.json` e `_headers` como ficheiros de configuração multipart separados. Inclua o `404.html` para desativar o fallback SPA em URLs inexistentes. Nunca envie testes, documentação interna ou segredos. Os URLs canónicos, os metadados de partilha, os dados estruturados e o mapa do site assumem `https://www.rago.pt/`. Se o endereço público mudar, atualize as páginas HTML, `robots.txt` e `sitemap.xml` em conjunto.

As páginas públicas estão preparadas para indexação; a página 404 não deve ser indexada. Se publicar uma pré-visualização que deva permanecer privada, limite o acesso no alojamento. Na publicação definitiva, confirme os redirecionamentos para o domínio canónico, o acesso aos recursos e a disponibilidade de `/sitemap.xml`.
