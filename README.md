# CredFácil — Parte 5 | CQRS

Projeto acadêmico de Programação Web 2 com Next.js, NestJS e Prisma/PostgreSQL.

## Módulo de solicitações de empréstimo

O módulo `backend/src/modules/solicitacoes/` separa as operações por intenção:

- `commands/` recebe os contratos para criar uma solicitação, editar ou excluir um pedido pendente e registrar uma avaliação de crédito. Os handlers aplicam as regras de domínio e usam o repositório de escrita. A avaliação grava a decisão e a auditoria na mesma transação.
- `queries/` reúne as consultas de detalhe, resumo, fila de análise e auditoria. Os handlers consultam um adaptador somente de leitura. O Prisma filtra, ordena e seleciona os campos necessários no banco. `dtos/` define as projeções retornadas pela API, com valores monetários numéricos e datas em ISO 8601.
- `controllers/` valida as entradas HTTP e encaminha cada rota ao handler correspondente. O Next.js usa `lib/solicitacoes-commands.ts` para enviar alterações e `lib/solicitacoes-queries.ts` para buscar os dados das telas.

### Fluxo de avaliação e leitura da fila

```mermaid
flowchart LR
  Form["Next.js: confirmar avaliação"] --> Patch["PATCH /analise-credito/:id/avaliar"]
  Patch --> Cmd["AvaliarSolicitacaoHandler"]
  Cmd --> Dominio["Domínio: validar e registrar decisão"]
  Dominio --> Escrita["Repositório de escrita"]
  Escrita --> Pg[("PostgreSQL")]
  Escrita -->|Decisão e auditoria gravadas| Confirmacao["HTTP 200 com { id }"]
  Confirmacao --> Tela["Next.js: recarregar a fila"]
  Tela --> Get["GET /analise-credito/fila"]
  Get --> Query["ListarFilaAnaliseHandler"]
  Query --> Leitura["Prisma: selecionar solicitações pendentes"]
  Leitura -->|SELECT| Pg
  Leitura --> DTO["SolicitacaoFilaReadDto[]"]
  DTO --> Resultado["Next.js: exibir fila atualizada"]
```

| Operação | Rota | Resposta de sucesso |
| --- | --- | --- |
| Criar solicitação | `POST /solicitacoes` | `201 { id }` |
| Editar solicitação pendente | `PUT /solicitacoes/:id` | `200 { id }` |
| Excluir solicitação pendente | `DELETE /solicitacoes/:id` | `204` sem corpo |
| Registrar decisão de crédito | `PATCH /analise-credito/:id/avaliar` | `200 { id }` |
| Listar meus pedidos | `GET /solicitacoes` | `SolicitacaoResumoReadDto[]` |
| Consultar um pedido próprio | `GET /solicitacoes/:id` | `SolicitacaoDetalheReadDto` |
| Consultar a fila de análise | `GET /analise-credito/fila` | `SolicitacaoFilaReadDto[]` |
| Consultar o histórico de decisões | `GET /analise-credito/:id/auditoria` | `AuditoriaReadDto[]` |

Para verificar a entrega, instale as dependências em cada diretório com `npm ci`. No backend, execute `npm run prisma:generate`, `npm test` e `npm run test:e2e`. No frontend, execute `npm run lint` e `npm run build`.

## Resiliência e monitoramento da Parte 4

A parte 4 adicionou Error Boundaries e captura de exceções via SDK Sentry para uma instância local do GlitchTip.

## 1. GlitchTip (terminal WSL/Linux)

Na pasta deste projeto:

```bash
cd infra
[ -f .env ] || printf 'GLITCHTIP_SECRET_KEY=%s\n' "$(openssl rand -hex 32)" > .env
docker compose config --quiet
docker compose up -d postgres redis
docker compose run --rm web ./manage.py migrate
docker compose up -d
docker compose ps
```

Em reinicializações, abra o Docker Desktop, entre no WSL com `wsl`, navegue até `infra` e execute apenas `docker compose up -d` e `docker compose ps`. Preserve o `.env` e os volumes existentes.

Acesse http://localhost:8000. Cadastre a primeira conta, crie a organização CredFacil e um projeto JavaScript/Next.js. Copie a DSN do projeto nas configurações. Se a interface solicitar verificação de email, consulte `docker compose logs web worker` (email via console). Não exponha este ambiente de demonstração à internet.

O PostgreSQL e o Redis do GlitchTip não publicam portas no host. O worker usa GlitchTip 6.2.6, versão com suporte a worker separado. Para interromper, use `docker compose down` (sem `-v`, para preservar eventos).

## 2. Frontend (PowerShell ou WSL)

Na raiz do projeto, em outro terminal:

```bash
cd frontend
npm ci
```

O comando `npm ci` instala as versões do lockfile versionado. Crie `.env.local` a partir de `.env.local.example` (PowerShell: `Copy-Item .env.local.example .env.local`; Linux: `cp .env.local.example .env.local`). Preencha ambas as variáveis DSN com a DSN gerada pelo painel. Ative a variável de simulações durante a demonstração.

```dotenv
NEXT_PUBLIC_SENTRY_DSN=http://CHAVE_PUBLICA@localhost:8000/ID
SENTRY_DSN=http://CHAVE_PUBLICA@localhost:8000/ID
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_ENABLE_FAILURE_TESTS=true
```

Requer Node.js 22+ recomendado. Execute `npm run dev` e abra http://localhost:3000/testes. Os testes intencionais independem da API e do banco do CredFácil.

Para validar o tratamento global, use obrigatoriamente a execução de produção (o overlay de desenvolvimento do Next.js pode ocultar a tela):

```bash
npm run build
npm run start
```

Pare o servidor de desenvolvimento antes de iniciar o de produção. Após alterar variáveis NEXT_PUBLIC, refaça o build.

## 3. Backend original (para utilizar as funcionalidades normais)

O banco do CredFácil é distinto do banco do GlitchTip. Preserve o seu arquivo `backend/.env` original, sem publicá-lo, e configure `PORT=3001` para evitar conflito com o GlitchTip. Se necessário, use `.env.example` e preencha a URL institucional; conecte a VPN conforme orientação do professor.

```bash
cd backend
npm ci
npm run prisma:generate
npm run prisma:migrate:deploy
npm run start:dev
```

No PowerShell, se necessário, utilize `$env:PORT="3001"` antes de iniciar a API. No Linux, `PORT=3001 npm run start:dev`. CORS permite o frontend na porta 3000. A API usa os mesmos casos de uso, regras e repositório Prisma da parte 3.

## 4. Testes e evidências

Acesse `/testes` e execute cada disparador separadamente:
- **Client:** preencha um valor fictício e envie o formulário simulado. O envio altera o estado React e a renderização seguinte lança `Error`. A boundary do segmento captura a exceção e exibe a mensagem temática. Clique em **Tentar novamente** para executar `reset()`.
- **Server:** a rota `/testes/servidor` simula uma consulta assíncrona indisponível. `onRequestError` registra a exceção original no servidor (inclusive quando o erro chega sanitizado ao navegador em produção). O botão solicita nova renderização com a simulação de recuperação.
- **Global:** o botão solicita `/testes?falha=layout`. Com as simulações ativadas, `proxy.ts` sinaliza essa requisição e o próprio `RootLayout` lança a exceção no servidor. Em produção, confira a tela de `global-error.tsx` e clique em **Tentar novamente** para voltar ao laboratório. Procure o erro original no evento com `runtime=server` e a captura do fallback no evento com `runtime=browser` e `camada=global`. O Next.js sanitiza a mensagem enviada ao navegador em produção.

No GlitchTip, abra Issues, selecione o projeto e o ambiente (`development` ou `production`) e confira o stack trace, a mensagem e as tags `projeto`, `runtime`, `camada` e `feature` quando aplicáveis. O stack original do servidor pode aparecer em um evento distinto do erro sanitizado da boundary.

O build padrão mantém os source maps do navegador fora dos arquivos públicos. Para testar o upload em uma instância compatível, preencha `SENTRY_URL`, `SENTRY_ORG`, `SENTRY_PROJECT` e `SENTRY_AUTH_TOKEN` no ambiente do build. Mantenha o token fora do Git. Refaça o build e confira se um novo evento mostra o arquivo e a linha originais no painel.

Os screenshots reais estão em `docs/evidencias/` e no [relatório PDF](docs/Relatorio_Evidencias_Parte4.pdf). Para uso normal, desative `NEXT_PUBLIC_ENABLE_FAILURE_TESTS` e reinicie/recompile o frontend.

## 5. Arquivos principais

- `infra/docker-compose.yml`: PostgreSQL, Redis, web, worker.
- `frontend/instrumentation-client.ts`, `instrumentation.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`: inicialização do SDK e captura server-side.
- `frontend/app/*/error.tsx`: recuperação por segmento, com UI compartilhada em `components/FalhaSegmento.tsx`.
- `frontend/app/global-error.tsx`: fallback crítico com HTML e body próprios.
- `frontend/app/testes/`: painel de três simulações.
- `docs/evidencias/README.md`: checklist de validação.
- `docs/README-parte3.md`: documentação anterior (histórica; as instruções de execução e persistência antigas estão superadas).

O SDK não envia dados pessoais por padrão e remove usuário, request e breadcrumbs antes do envio. Use exclusivamente dados fictícios; revise as mensagens de erro antes de instrumentar operações que contenham dados financeiros reais. O objetivo aqui é captura de exceções, não monitoramento de transações.

Referências: https://glitchtip.com/documentation/install/ e https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

## 6. Evidências e verificações

O índice das evidências identifica a execução original no GlitchTip e as verificações da versão revisada. Os eventos CREDFACIL-FRONTEND-1, -3 e -6 correspondem à execução original. Confira os avisos de dependências do lockfile atual com `npm audit` em cada projeto e use `npm audit --omit=dev` para revisar a árvore de produção.

### Publicação

Mantenha os arquivos `.env` e `.env.local` na máquina de demonstração. Use somente dados fictícios, pois os cabeçalhos de identificação e papel do backend servem à demonstração acadêmica.
