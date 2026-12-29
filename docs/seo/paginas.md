# O que cada página deve resolver

[Auditoria técnica](README.md) · Os códigos Q01–Q19 (consultas) e S01–S10 (artigos) remetem para a documentação interna da RAGO.

Os caminhos em código são destinos propostos, salvo indicação de que já existem. A redação serve para revisão. Preservar os textos e as credenciais aprovados até haver decisão explícita.

## Mapa de intenções

| Necessidade e termos a testar | Intenção | Destino PT e EN | Justificação |
| --- | --- | --- | --- |
| RAGO, rago.pt, consultoria em inteligência artificial Portugal, consultoria IA empresas, consultoria IA Lisboa | Marca e comercial | **H** · `/` e `/en/` existentes | Q01–Q03, Q13, Q17–Q19. A entrada já apresenta a oferta nacional. Sem duplicar a página por cidade ou abrir uma segunda página generalista de consultoria. |
| Lucas Carneiro, experiência do consultor de IA | Confiança antes do contacto | **E** · `/especialista/` e `/en/specialist/` existentes | Hipótese de marca. Manter a biografia como fonte única de credenciais. |
| Pedido de diagnóstico de IA, reunião gratuita | Transacional | **D** · `/#contacto` e `/en/#contacto` existentes | Q10. A pessoa deve entender o que esperar e fazer o pedido sem criar outra página ou formulário. |
| Automação de processos empresariais, automatização de tarefas repetitivas, otimização com IA, redução de custos | Comercial | **A** · `/automacao-de-processos/` e `/en/process-automation/` | Q04, Q05, Q08, Q09. Juntar sinónimos e mostrar o trabalho antes e depois. |
| Integrar IA nos sistemas da empresa, permissões e manutenção | Comercial técnica | **I** · primeiro em A, depois `/integracao-de-ia/` e `/en/ai-integration/` se justificado | Q07. Distinguir a circulação de dados da decisão de automatizar uma tarefa. |
| IA para PME, como escolher ferramentas e processos | Informativa | **R** · `/recursos/` e `/en/resources/` | Q06 inclui apoios e soluções. Orientar por pergunta, sem anunciar financiamento ou restringir a oferta a PME. |
| Quanto custa automatizar, retorno da automação | Informativa com comparação | **S01** · `/recursos/custo-automatizar-processo/` e `/en/resources/process-automation-cost/` | Q12 e Q16. Concentrar cálculo e pressupostos num guia que encaminha para A. |
| Preciso de um agente de IA ou bastam regras? | Informativa | **S07** · artigo do calendário → A | Q11. Explicar limites sem apresentar agentes como serviço autónomo. |

Q14 serve apenas para observação técnica e Q15 para acompanhar nomes semelhantes. A política de privacidade mantém uma função informativa própria. As âncoras de H não são destinos independentes no sitemap.

## H · Consultoria e diagnóstico

Manter os títulos atuais e o H1 de marca. A descrição alternativa abaixo é uma hipótese de teste caso haja impressões relevantes com poucos cliques. Desde o [PR #31](https://github.com/lucascnr/rago/pull/31), a apresentação já faz uma pergunta em H2. Não acrescentar outra. A pergunta sobre a tarefa mais demorada passa a texto de introdução da ligação a A, junto da secção de ferramentas. «Consultoria em IA e automação» deixou de ser H2, mas continua no título da página e no texto visível. Rever essa escolha apenas com dados de pesquisa.

| Elemento | PT-PT | EN |
| --- | --- | --- |
| Title | RAGO \| Consultoria em IA e automação em Portugal | RAGO \| AI and automation consulting in Portugal |
| Description | Descubra que tarefas pode simplificar com as ferramentas que já utiliza. Peça à RAGO uma primeira reunião de diagnóstico gratuita, sem compromisso. | Find out which tasks you could simplify with tools you already use. Request a free initial meeting with RAGO, with no obligation. |
| H1 | A IA certa para o seu negócio. | The right AI for your business. |
| H2 atual, a manter | Há milhares de ferramentas de IA. Quais fazem sentido para o seu negócio? | There are thousands of AI tools. Which ones make sense for your business? |
| Introdução da ligação a A | Que tarefa ocupa mais tempo à sua equipa? | Which task takes up most of your team’s time? |
| CTA para D | Pedir reunião gratuita · Vamos descobrir, na apresentação | Request a free meeting · Let’s find out, in the story |

**Exemplo de ligação a A.** «Se a sua equipa copia os mesmos dados para vários ficheiros, comece por identificar onde se repetem os registos. Veja como avaliar a automatização desse processo.» Em inglês, usar «See how to assess a process for automation». Ligar também a E na equipa e a R quando houver guias. Manter a barra atual.

**D · Texto opcional junto ao pedido.** «Basta indicar uma tarefa que gostaria de simplificar. Não envie documentos nem dados confidenciais. A primeira reunião é gratuita, dura 30–45 minutos e não implica compromisso.» Em inglês, «You can share a task you’d like to simplify. Please leave out confidential information. The first meeting is free, lasts 30–45 minutes and carries no obligation.» A descrição do processo continua opcional. A equipa combina a data depois do pedido.

## A · Automatização de processos

| Elemento | PT-PT | EN |
| --- | --- | --- |
| Title | Automação de processos empresariais \| RAGO | Business process automation \| RAGO |
| Description | A sua equipa volta a introduzir os mesmos dados? Veja como avaliar o tempo, os custos e as exceções antes de automatizar um processo. | Does your team enter the same data twice? Assess time, costs and exceptions before automating a business process. |
| H1 | Que processos da sua empresa vale a pena automatizar? | Which business processes are worth automating? |
| H2 | Onde se repete o trabalho? · Quando bastam regras simples? · Quanto custa manter a solução? · Quem confirma as exceções? · Que aplicações precisam de trocar dados? | Where is work repeated? · When are rules enough? · What will upkeep cost? · Who checks exceptions? · Which applications need to share data? |
| CTA para D | Pedir uma reunião gratuita sobre este processo | Request a free meeting about this process |

**Demonstração fictícia.** Para preparar um relatório semanal, uma pessoa reúne dois ficheiros, confere totais e envia o resultado. Se ambos partilharem um identificador fiável, uma importação pode juntar as linhas. Os registos sem correspondência ficam para revisão. Se a origem não for consistente, começar por corrigir a recolha. O responsável valida os totais antes do envio.

**Secção de integração.** «Que aplicações precisam de trocar dados?» tem âncora própria, `#integracao` em PT e `#integration` em EN. Explicar em poucas linhas que dados cada aplicação lê ou altera, quem aprova uma alteração e o que acontece se a ligação falhar. Enquanto I não existir, é o destino de serviço de S05 e S06. Se I avançar, reduzir esta secção a um resumo com ligação, manter a âncora e atualizar os dois artigos.

Responder a «É preciso mudar de programa?» com critérios de exportação, permissões e custo da licença atual. Em «É sempre preciso IA?», distinguir regras estáveis de interpretação de texto variável. Ligar a S01 pelo cálculo, a H pela consultoria e a I só quando existir. Voltar de S01 para A com «Avaliar se este processo pode ser automatizado».

## I · Integração, condicionada a procura distinta

| Elemento | PT-PT | EN |
| --- | --- | --- |
| Title | Integração de IA nos sistemas da empresa \| RAGO | AI integration with existing systems \| RAGO |
| Description | Antes de ligar a IA às aplicações da empresa, avalie que dados podem circular, quem autoriza cada ação e como recuperar de uma falha. | Before connecting AI to business applications, decide what data can move, who approves each action and how to recover from failures. |
| H1 | Como integrar IA nas ferramentas que já utiliza? | How can AI work with the tools you already use? |
| H2 | Que dados são necessários? · Quem pode alterar um registo? · O que acontece se a ligação falhar? | What data is needed? · Who can update a record? · What happens if a connection fails? |
| CTA para D | Pedir uma reunião gratuita sobre integração | Request a free meeting about integration |

Seguir um pedido fictício recebido por e-mail até à proposta de atualização de um registo. Distinguir leitura de escrita, prever aprovação humana e explicar como evitar duplicados numa repetição. FAQ sobre acesso limitado e alternativa manual. Ligar a A, E e S05. Não prometer suporte para uma aplicação sem verificar a versão, o plano e a documentação. Se I avançar, a secção de integração de A fica com um resumo e a ligação, sem repetir o exemplo.

## R · Índice de recursos e S01 · primeiro guia

| Elemento | PT-PT | EN |
| --- | --- | --- |
| R · Title | Guias de IA e automação para empresas \| RAGO | AI and automation guides for businesses \| RAGO |
| R · Description | Compare opções antes de investir em IA. Encontre exemplos de custos, critérios de escolha e perguntas para levar à sua equipa. | Compare options before investing in AI. Explore cost examples, decision criteria and questions to ask your team. |
| R · H1 | Guias para decidir onde investir em IA | Where to invest in AI |
| R · H2 e CTA | Por onde começar? · Guias recentes · Ler o guia de custos | Where to start · Recent guides · Read the cost guide |
| S01 · Title | Quanto custa automatizar um processo? \| RAGO | How much does process automation cost? \| RAGO |
| S01 · Description | Faça as contas com um exemplo de relatório semanal. Inclua licenças, manutenção e revisão para perceber quando compensa automatizar. | Work through a weekly report example. Include licences, maintenance and review time to see when automation pays off. |
| S01 · H1 | Quanto custa automatizar um relatório semanal? | How much does it cost to automate a weekly report? |
| S01 · H2 e CTA | Quanto tempo se liberta? · Que custos ficam de fora? · E se o volume baixar? · Avaliar o meu processo | How much time is freed up? · Which costs are missing? · What if volume falls? · Assess my process |

R apresenta pergunta, resumo, data e ligação para cada guia. Com um só guia, mostrá-lo uma vez e adiar agrupamentos. Em S01, explicar «Tempo poupado equivale a dinheiro poupado?» com o exemplo de cálculo do plano editorial interno. Ligar a R, A e D. Nos restantes artigos, aplicar o mesmo modelo à pergunta e ao serviço da semana.

## Critérios para futuros PRs

- Criar o modelo de página antes do segundo artigo. O site não tem gerador e dez artigos em PT e EN são 20 ficheiros HTML com cabeçalho, rodapé e metadados repetidos. O modelo deve produzir HTML estático para rever no PR e atualizar numa só operação os pares de idioma, o manifesto e o sitemap. Se esta solução não for aprovada, contar o trabalho manual por artigo no calendário.
- Incluir links HTML descritivos de entrada e regresso no mesmo idioma. Validar o salto de qualquer página para D, incluindo no telemóvel. Sem cópias do formulário, redirecionamentos por idioma forçados ou alterações às credenciais.
- Atualizar em conjunto os pares em [language.js](../../language.js), o [manifesto de publicação](../../scripts/public-files.mjs), o [sitemap](../../sitemap.xml) e os [testes SEO](../../tests/seo.test.mjs), que hoje esperam seis URLs. Confirmar o destino do seletor com e sem JavaScript, parâmetros e âncoras.
- Por URL publicada, exigir 200, canonical próprio, título e descrição específicos, H1 único e alternativos recíprocos apenas para traduções reais. Manter `pt-PT`, `en` e `x-default` para PT. Excluir rascunhos, parâmetros e âncoras do mapa. Preservar os identificadores das entidades existentes.
- Testar com `node --test tests/*.test.mjs`, verificar ligações, teclado, foco, movimento reduzido, 320/390 px e computador, vídeo por ação do utilizador, privacidade e envio simulado com Turnstile/Resend. Proteger pré-visualizações privadas por controlo de acesso. Publicar apenas após aprovação.
