# Segurança da RAGO

Para reportar uma possível vulnerabilidade, contacte **contacto@rago.pt** em privado. Não inclua credenciais, dados de clientes nem detalhes de exploração numa issue pública.

## Controlos e operação

- A aplicação envia pedidos apenas para o destinatário definido pelo servidor, no hostname HTTPS oficial. Mantém autenticação Turnstile, confirmação de hostname e action, validação de dados, limite de 16 KB, controlo de origem e idempotência. Nunca usa a chave pública Turnstile como segredo.
- A chave de envio Resend tem acesso limitado ao subdomínio autorizado; as chaves privadas ficam exclusivamente nos Secrets da Cloudflare. Use credenciais distintas em qualquer ambiente de teste real ou simule os fornecedores localmente. Não inclua chaves ou dados individuais nos logs.
- O CI executa testes e analisa o histórico Git com Gitleaks em modo redigido. Secret Scanning e Push Protection do GitHub são uma segunda camada, não uma garantia de segurança.
- Os cabeçalhos de segurança começam com CSP em modo Report-Only (verificar a consola no navegador); HSTS é inicialmente limitado ao hostname oficial e a 24 horas. Não ativar preload nem includeSubDomains sem validar os restantes serviços.
- O envio real deve ser validado no site oficial com um pedido fictício e confirmação na caixa de correio. A alternativa manual continua disponível para falhas de configuração.
- Rate limiting adicional e alertas de consumo devem ser avaliados com o volume real. Não usar contadores em memória de um Worker como limite global; não assumir WAF de zona num domínio cujo DNS é externo.

## Rotação e incidentes

Se houver suspeita confirmada de exposição de um segredo: revogar a credencial afetada no fornecedor; gerar outra com permissões mínimas; substituir o Secret no ambiente correto; publicar e validar a entrega; rever logs de utilização e custos; preservar evidência e documentar o incidente. Apagar um segredo do Git não substitui a revogação. Não revogar chaves nem alterar DNS sem confirmar o impacto.

## Publicação

Usar uma cópia limpa da main, testar e publicar apenas os ficheiros públicos permitidos. Enviar `_worker.js`, `_routes.json` e `_headers` como ficheiros de configuração do deploy, não como assets públicos. Nunca publicar Git, testes, documentos internos, logs ou ficheiros de ambiente. Validar o 404, os cabeçalhos HTTP, o formulário, as duas línguas e a reprodução/seek dos vídeos. Reverter para a publicação anterior na Cloudflare se surgir uma regressão.
