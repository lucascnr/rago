# RAGO · Plano de crescimento orgânico em Portugal

**Proposta para revisão de Lucas · 28 de dezembro de 2026 · [Issue #25](https://github.com/lucascnr/rago/issues/25)**

A prioridade é conseguir pedidos de empresas com um processo concreto para avaliar na primeira reunião de diagnóstico gratuita, de 30–45 minutos e sem compromisso. **Começar pela automatização de processos.** A RAGO já explica como escolhe ferramentas. Falta mostrar a um decisor, antes do contacto, como perceber se vale a pena automatizar uma tarefa que a equipa faz todas as semanas.

A primeira experiência proposta junta uma página de serviço, um exemplo com custos e uma ligação direta ao formulário existente. Deixar a consultoria geral na página inicial. Reservar a integração para uma segunda decisão, conforme as dúvidas recebidas. Nenhuma destas alterações está publicada ou autorizada por este documento.

- [19 consultas, matriz de nove referências e inspeção de 18 páginas](evidencias.md)
- [Arquitetura, intenções, textos PT/EN e ligações propostas](paginas.md)
- [Plano editorial de dez semanas, especificação da skill e aprovação](editorial.md)

## O que já funciona

Comparei os corpos descomprimidos das respostas GET de produção com a [main em 4687d1a](https://github.com/lucascnr/rago/tree/4687d1adb94029dc7934de251db3a7ce0b1f80c9). Os seis HTML abaixo, [robots.txt](https://www.rago.pt/robots.txt) e [sitemap.xml](https://www.rago.pt/sitemap.xml) coincidiram byte a byte. A comparação cobre estes oito ficheiros. Exclui o estado de PRs em aberto, incluindo o [#14](https://github.com/lucascnr/rago/pull/14).

**Alteração posterior à auditoria.** O [PR #31](https://github.com/lucascnr/rago/pull/31) entrou na main em 28/12/2026 e, às 23:56 UTC desse dia, ainda não estava em produção. Nas duas páginas iniciais, «Consultoria em IA e automação» passou de H2 para a linha curta acima do título. O H2 é agora «Há milhares de ferramentas de IA. Quais fazem sentido para o seu negócio?» e a ligação dessa cena diz «Vamos descobrir». O bloco de ferramentas ficou com «Uma escolha fundamentada.». Títulos, descrições, H1 e número de cabeçalhos mantêm-se. As propostas em [paginas.md](paginas.md) já partem desta versão.

| Entrada testada | Caminho observado |
| --- | --- |
| [HTTP sem www](http://rago.pt/) | 301 → https://www.rago.pt/ → 200 |
| [HTTPS sem www](https://rago.pt/) | 301 → https://www.rago.pt/ → 200 |
| [HTTP com www](http://www.rago.pt/) | 301 → https://www.rago.pt/ → 200 |
| [HTTPS com www](https://www.rago.pt/) | 200 direto |
| [Caminho e parâmetro](https://rago.pt/en/?origem=seo) | 301 → https://www.rago.pt/en/?origem=seo → 200 |
| Caminho de ensaio inexistente `/seo-verificacao-url-inexistente-25/` | 404 real com `noindex` |

As seis páginas devolveram 200 sem `noindex` no HTML ou em `X-Robots-Tag`. Há um canonical próprio por URL, um H1 por página e alternativos recíprocos `pt-PT`, `en` e `x-default` para PT no HTML e no XML. O ficheiro robots permite o rastreio geral e aponta para o mapa, ambos com 200. Isto confirma a possibilidade técnica de rastreio. **Quantas destas páginas estão indexadas continua por apurar.**

| URL | Title atual | H1 | O que comunica a descrição |
| --- | --- | --- | --- |
| [PT](https://www.rago.pt/) | RAGO \| Consultoria em IA e automação em Portugal | A IA certa para o seu negócio. | Custos, processos, produtividade e primeira reunião gratuita |
| [EN](https://www.rago.pt/en/) | RAGO \| AI and automation consulting in Portugal | The right AI for your business. | Benefícios e gratuitidade equivalentes |
| [Especialista](https://www.rago.pt/especialista/) | Lucas Carneiro, consultor de IA e automação \| RAGO | Lucas Carneiro | Experiência e avaliação do investimento |
| [Specialist](https://www.rago.pt/en/specialist/) | Lucas Carneiro, AI and automation consultant \| RAGO | Lucas Carneiro | Experiência e decisão de investimento |
| [Privacidade](https://www.rago.pt/privacidade/) | Política de privacidade \| RAGO | Política de privacidade | Tratamento de dados pessoais |
| [Privacy](https://www.rago.pt/en/privacy/) | Privacy policy \| RAGO | Privacy policy | Tratamento de dados pessoais |

As duas páginas iniciais têm quatro H2 e oito H3. A oferta está no HTML, incluindo estratégia, integrações, desenvolvimento e validação. Os blocos de ferramentas, equipa e contacto explicam custos, responsabilidades e condições da reunião. O seletor permite descobrir o outro idioma. Os links para o perfil e a política funcionam como caminhos autónomos. Os serviços partilham a âncora `#servicos`. O contacto usa `#contacto` também em inglês. Cada página inicial liga um `WebSite`, uma `Organization` e um `Service` em JSON-LD. Os perfis usam `ProfilePage`. Preservar estas relações, sem repetir entidades ou acrescentar avaliações e FAQ artificiais.

**Ensaio local em Chromium, altura de 844 px e movimento reduzido.** Testei os seis caminhos com 320, 390 e 1440 px de largura. Não detetei deslocamento horizontal. O botão do cabeçalho levou ao início do formulário PT/EN, visível a cerca de 82–83 px do topo em ecrãs estreitos. A 390 px, sem JavaScript, o mesmo botão levou à secção com e-mail visível. Há ligação para saltar o conteúdo introdutório, etiquetas nos campos, alternativa textual ao vídeo e atributos `alt` nas imagens inspecionadas. O vídeo tem `preload="none"` e não houve pedidos MP4 no carregamento inicial. Bloqueei recursos externos no ensaio local e não enviei pedidos. Estes resultados não certificam acessibilidade, entrega de correio nem desempenho em rede móvel. Faltam dados reais de LCP, INP e CLS.

## Decisões por ordem de execução

Estimativas de trabalho para planeamento, incluindo revisão PT/EN e testes quando aplicável. O impacto é uma hipótese sobre pedidos qualificados. Cada mudança futura precisa de autorização, PR próprio e validação.

| Ordem e impacto provável | Trabalho e esforço | Evidência e benefício | Dependência, risco e critério para avançar |
| --- | --- | --- | --- |
| P0 · alto para medição | Confirmar indexação e guardar referência inicial, 1–2 h ([#32](https://github.com/lucascnr/rago/issues/32)) | Q13–Q15 e Q17–Q19 inconclusivas para a marca. Evita alterar títulos às cegas. | Só com dados autorizados. Se o canonical escolhido divergir ou houver exclusão, investigar a causa antes de expandir. |
| P0 · médio para confiança | Confirmar identidade do [LinkedIn](https://www.linkedin.com/company/mimo-media/), 15–30 min ([#33](https://github.com/lucascnr/rago/issues/33)) | Rodapé, contacto e `sameAs` usam `mimo-media`. A consulta pública devolveu 999. | Confirmar titular e destino com Lucas. Pode ser um identificador antigo válido. Só corrigir se houver divergência comprovada. |
| P1 · alto | Serviço de automatização PT/EN e ligação contextual a partir da página inicial, 2–3 dias | Q04, Q05, Q08 e Q09 convergem em tarefas repetitivas. O visitante pode avaliar o seu processo. | Aprovar exemplo e limites. Evitar competir com a consultoria geral. Validar o percurso até ao formulário em ambos os idiomas. |
| P1 · médio/alto | Lançar recursos com um guia de custos, 1–2 dias para a listagem, 1–2 dias para um modelo de página reutilizável e 4–8 h para o guia | Q12 e Q16 incluem guias. A RAGO já fala em custo total, mas falta um cálculo reproduzível. | Política editorial, revisor e modelo de página disponíveis. Só abrir a listagem com conteúdo publicado. Validar pressupostos e ligações. |
| P2 · médio | Testar uma explicação breve junto do pedido, 2–4 h | A duração já está visível. Uma sugestão do que trazer pode facilitar contactos concretos. | Comparar qualidade antes/depois. Evitar repetir texto, criar campos obrigatórios ou pedir dados confidenciais. |
| P2 · condicionado | Decidir sobre integração de IA, 1–2 dias se avançar | Q07 mistura notícias e oferta, evidência comercial mais fraca. | Abrir só com consultas ou pedidos sobre sistemas, permissões e falhas que justifiquem conteúdo autónomo. Caso contrário manter secção no serviço. |
| P3 · gradual | Divulgação editorial, 2–4 h por mês | A marca tem homónimos. Um guia útil dá contexto a uma referência externa. | Confirmar elegibilidade e autorização para cada contacto. Acompanhar referências relevantes e pedidos, sem metas de quantidade de links. |

Para divulgação, começar pelos perfis oficiais de empresa e especialista, com nome e domínio coerentes. Avaliar diretórios de associados apenas quando existir vínculo real e perfis locais quando a atividade for elegível. Propor a uma associação empresarial um artigo assinado sobre o custo de copiar dados, com a folha de cálculo demonstrativa descrita no guia e ligação contextual à fonte. Exigir liberdade editorial, sem compra ou troca obrigatória de ligações. Não foi criado qualquer perfil nem enviado qualquer contacto.

## Medição e revisão

**Referência em 28/12/2026.** Seis URLs canónicas no mapa, seis acessíveis, três pares linguísticos, uma página comercial por idioma e zero páginas de serviço autónomas ou artigos no mapa. Não houve acesso a dados autorizados da Search Console, Trends, Keyword Planner, analítica ou pedidos comerciais. Impressões, cliques, CTR, posição média, volumes, páginas indexadas e pedidos qualificados ficam **indisponíveis**, sem lhes atribuir zero. A pesquisa complementar não permite afirmar que a RAGO está ausente do Google ou Bing.

1. Antes da primeira mudança, com acesso autorizado, registar os últimos 28 dias completos disponíveis e os 28 anteriores. Anotar o intervalo exato, eventuais dias em falta, data de lançamento e alterações concorrentes. Na Search Console, usar Pesquisa Web, país Portugal e dimensão página. Separar PT/EN pelo caminho e segmentar por dispositivo quando houver amostra suficiente. Na inspeção das seis URLs, guardar estado, última leitura, canonical declarado e escolhido, motivo de exclusão e estado do sitemap.
2. Separar consultas de marca com a expressão `(?i)\brago(\.pt)?\b` e de não marca pelo filtro inverso. Rever manualmente homónimos e manter Raggio, Arago e pesquisas `site:` fora dos grupos comerciais. Agrupar as restantes por consultoria, tarefas, integração, custos e diagnóstico. Preservar totais globais em separado, dado que consultas anonimizadas podem ficar fora da tabela.
3. Por grupo e página, guardar impressões, cliques, CTR (cliques / impressões × 100) e posição média reportada pelo motor. Se o denominador for zero, marcar «n/a». Não fazer a média simples de CTR ou posições de páginas. Auditar mensalmente quantos artigos publicados ligam ao serviço respetivo e quantos recebem links internos. Registar cliques artigo → serviço → contacto apenas se houver medição autorizada.
4. Contar pedidos únicos recebidos, pedidos qualificados e reuniões realizadas, separados por canal: formulário, WhatsApp, e-mail e redes sociais. Contar uma só vez quem usar mais do que um canal. Só o formulário daria um total abaixo do real, porque a página oferece os quatro caminhos. Para a triagem habitual, propor a Lucas que considere qualificado um pedido quando for possível identificar a empresa, reconhecer um problema concreto abrangido pela oferta e confirmar o interesse em conversar. Manter os campos opcionais. Registar apenas totais agregados fora do repositório, distinguindo origem orgânica conhecida e desconhecida. Um clique ou a abertura do formulário não é um pedido. Calcular qualificados / pedidos com origem comparável. Sem atribuição fiável, apresentar apenas totais e evitar atribuir variações ao SEO.

| Revisão após publicação | O que comparar nos últimos 28 dias completos | Decisão |
| --- | --- | --- |
| 30 dias | Indexação, URLs escolhidas, descoberta por ligações e primeiras impressões não ligadas à marca | Resolver exclusões inesperadas e páginas órfãs. Sem dados suficientes, prolongar a observação. |
| 60 dias | Consultas por destino, cliques e CTR para posições e dispositivos semelhantes, passagens ao serviço se medidas | Com impressões relevantes e poucos cliques, rever título e descrição. Se duas URLs alternarem para a mesma necessidade, diferenciar ou consolidar. |
| 90 dias | Pedidos qualificados, reuniões, origem conhecida e esforço por tema face ao período inicial | Aprofundar os temas que originam conversas úteis. Se houver visitas sem pedidos, rever o exemplo e a transição para o contacto antes de aumentar produção. |

### Fontes de método

Consultadas em 28/12/2026. O [guia de SEO](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), as [versões localizadas](https://developers.google.com/search/docs/specialty/international/localized-versions) e a [documentação de sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview) orientam a arquitetura. Usar os relatórios de [desempenho](https://support.google.com/webmasters/answer/7576553) e [inspeção de URL](https://support.google.com/webmasters/answer/9012289) para validar resultados e os [Core Web Vitals](https://web.dev/articles/vitals) para a experiência real. O plano não garante indexação, prazo ou posição.
