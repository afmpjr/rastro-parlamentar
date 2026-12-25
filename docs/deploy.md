# Portabilidade: estado verificável e próximos adaptadores

## O que está entregue

- Dockerfile de produção: Bun compila para `NITRO_PRESET=node-server`; Node 22 executa `.output/server/index.mjs` como usuário sem privilégios.
- `compose.yaml` sobe **somente a aplicação**, usando o serviço de dados atual. Não publica porta de banco nem inclui senhas padrão.
- As consultas de emendas e fornecedores usam contratos de domínio em `src/lib/persistencia.ts`, com injeção por instância. O adaptador ativo é Lovable Cloud em `persistencia-cloud.server.ts`.
- Não existe seletor fictício para MySQL ou MongoDB. Estes motores ainda não estão implementados/homologados; a aplicação não deve fingir que a troca de URL basta.
- O middleware global de autenticação de usuário foi removido: nenhuma função usa autenticação de conta neste app. A sessão anônima e a autenticação da coleta permanecem.

## Docker/Node com o serviço de dados existente

No ambiente de destino, configure o endereço e a credencial de servidor de um serviço de dados compatível, `PREFERENCIA_SESSION_SECRET` e `LOVABLE_CRON_SECRET`. Os nomes compatíveis da conexão atual são `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.

O segredo de servidor e a senha do banco da Lovable Cloud não são fornecidos ao proprietário. Portanto este Compose não é uma promessa de que você pode recuperar essas credenciais da Lovable Cloud: ele requer credenciais de um serviço externo que você controla, ou uma futura integração de acesso aprovada. Não coloque segredos em `VITE_*`, no repositório ou no histórico do terminal.

```sh
docker compose up --build -d
```

A aplicação escuta em `127.0.0.1:3000`. Configure um proxy HTTPS na frente. Fora de localhost, a sessão anônima exige HTTPS (`Secure`). Use o servidor compilado, nunca `vite dev` ou `vite preview` como serviço público.

O alvo Node foi testado na revisão independente, em uma cópia do projeto. O Dockerfile/Compose não significa homologação de todos os provedores. Cloudflare e Vercel têm limites próprios de duração, conexão e memória. No ambiente Lovable, a plataforma força o alvo Workers; `NITRO_PRESET` externo só vale fora desse ambiente.

## Banco independente: contratos, não uma imitação de SDK

Os contratos têm operações cívicas: `RepositorioEmendas.resumir`, `RepositorioFornecedores.dossie` e `.ranking`. Recebem filtros tipados e devolvem DTOs. `criarConsultasCivicas` recebe as implementações por parâmetro, sem registry global.

Para acrescentar um motor:

1. Implementar um adaptador server-only que satisfaça esses contratos.
2. Injetá-lo no ponto de composição `consultasCivicas`; nunca selecionar o banco em parâmetro vindo do navegador.
3. Criar migrações próprias do motor e incluir também coletas, preferências, índice de projetos e publicação atômica. Estes caminhos ainda usam o cliente atual: só trocar emendas e fornecedores **não torna o app inteiro independente**.
4. Executar testes de contrato contra uma instância real, verificando totais decimais, estornos, contagens distintas, ordenação determinística, normalização de CNPJ e exclusão de coletas interrompidas.
5. Verificar transações e permissões de servidor; nenhum motor deve ampliar acesso direto do navegador.

### PostgreSQL nativo

As funções SQL atuais podem ser chamadas com parâmetros por driver nativo. As migrações históricas dependem dos papéis `anon`, `authenticated`, `service_role`, schema `extensions` e `pg_net`. Num PostgreSQL puro, não aplique esses arquivos cegamente. É necessário um instalador externo validado, sem alterar a história de migrações que já foi aplicada na Lovable Cloud. Driver TCP e pooler devem ser testados no runtime escolhido.

### MySQL/MariaDB

Não suporta as funções PostgreSQL, JSONB, RLS e sintaxe de agregação atuais. Implementar consultas parametrizadas do dialeto e privilégios próprios, com valores monetários DECIMAL e publicação transacional. Não converter somas monetárias para floats no adaptador.

### MongoDB

Implementar pipelines de agregação e índices próprios; valores monetários com Decimal128 ou centavos inteiros. Publicação atômica exige replica set com transações ou troca de ponteiro para uma versão completa. A deduplicação e a publicação precisam manter as mesmas regras do PostgreSQL.

## Coletas e eventos

O agendador chama `POST /api/public/sync` via HTTPS, com Bearer do segredo configurado, e corpo com `etapa` (`camara`, `senado`, `emendas`, `proposicoes`, `parlamentares`, `diaria`) e `ano` opcional.

- Prefira uma etapa por chamada em runtimes com prazo curto.
- As despesas e emendas são gravadas em áreas de carga isoladas; só a publicação final substitui o conjunto público e registra sucesso, na mesma transação.
- Este é um evento de domínio síncrono: publicar a coleta completa. Não há fila, broker ou promessa de trabalho depois que uma requisição termina.
- O `cache-control` do ranking é uma sugestão à hospedagem, não garantia de cache global nem invalidação instantânea. O navegador guarda o resultado por até uma hora.
- Coletas históricas interrompidas são excluídas do ranking/dossiê. Uma nova coleta completa é necessária para substituir o ano integralmente; o site mostra a data da última fonte concluída. O ranking é pré-calculado em uma visão materializada; após publicar despesas o servidor solicita sua atualização. Se a hospedagem interromper essa operação, o resumo anterior e sua data permanecem visíveis. O dossiê lê as notas publicadas diretamente.

## Segurança operacional

No proxy de destino, configurar limites de requisições para chamadas de servidor e APIs públicas, limite de corpo, TLS, política de enquadramento e observabilidade. O app adiciona `nosniff` e `Referrer-Policy`; uma CSP completa requer validar scripts, imagens, fontes e a prévia Lovable antes de bloquear origens. A prévia é embutida no editor, por isso o app não usa `X-Frame-Options: DENY` indiscriminadamente.

Uma auditoria de código não é parecer jurídico de LGPD/LAI. O ranking público só lista CNPJ; CPFs são mascarados antes de chegar ao navegador e não têm dossiê consultável. Resultados de afinidade podem revelar opinião política: só são enviados a redes sociais mediante ação do próprio visitante. O cálculo atual envia respostas ao servidor para calcular o resultado, portanto não afirmar que nunca saem do dispositivo.