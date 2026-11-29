# Nexo — serviço de consulta de voos

Este Worker mantém a chave Aviationstack fora do HTML público do GitHub Pages.

## Criar no painel Cloudflare
1. Acesse https://dash.cloudflare.com/ e abra **Workers & Pages**.
2. Crie um Worker chamado `nexo-flight-api`.
3. Abra **Edit code** e substitua o código inicial pelo conteúdo de `worker.js` deste repositório.
4. Salve e faça Deploy.
5. Abra Settings → Variables and Secrets → Add → **Secret**.
6. Nome: `AVIATIONSTACK_API_KEY`. Valor: sua chave NOVA da Aviationstack. Salve e faça Deploy novamente.
7. Copie a URL pública do Worker (termina em `.workers.dev`).

**Não coloque a chave no GitHub, no HTML ou em mensagens.** A chave que foi compartilhada anteriormente deve ser regenerada no painel Aviationstack antes de usar.

## Testar
Abra:
`https://SEU-WORKER.workers.dev/flight?number=LA3456&date=2026-11-29`

O endpoint devolve apenas os campos de status, horários, terminal e portão que a Aviationstack fornecer. Ausência de terminal/portão é exibida como indisponível; o Nexo não inventa esses dados.

## Observações
- O Worker faz cache de 60 segundos para reduzir consultas.
- A origem CORS está limitada ao GitHub Pages do Nexo.
- O plano gratuito da Aviationstack é indicado como não comercial. Confirme que seu uso se enquadra na licença do plano antes de usar dados em atividades da empresa.
- A disponibilidade de status, terminal e portão depende da cobertura do provedor e do plano.
