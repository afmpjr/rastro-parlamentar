# Roadmap — Plenário Aberto

## Estrela-guia
Cidadãos sabem o que seus parlamentares federais fazem e gastam com dinheiro público.
Métrica: pessoas que abrem o perfil de um parlamentar a cada semana.

## MVP — consolidação e publicação
### Entrega atual — experiência cívica e portabilidade
- [x] Rodar três revisões independentes: infraestrutura (Jeferson), código/banco (Felipe), segurança/compliance (Victor).
- [ ] Validar filtro de área, guia cidadão, cobrança de projetos, ranking de empresas e destaque/compartilhamento de afinidade.
- [ ] Validar publicação atômica de coletas e proteção de CPFs no navegador.
- [ ] Introduzir contratos de persistência e injeção de dependência; preservar Lovable Cloud como adaptador ativo.
- [ ] Preparar Docker/Node de produção e documentação dos limites de portabilidade.
- [ ] Homologar adaptadores MySQL/MariaDB e MongoDB com instâncias e credenciais de destino (aguarda ambientes do usuário; não usar conexão fictícia).
- [ ] Validar entrega no navegador, testes e revisão independente de código.

### Entrega integrada — fornecedores e notícias
- [x] Validar renovação visual de painel cívico: base global, início, estado, fontes e navegação em computador e celular; 78 testes passaram.
- [x] Integrar governador na página do estado; conferir MT no computador e celular, período eleitoral e links para perfil e emendas.
- [x] Validar seleção de notícias contra homônimos, nomes uninominais e contexto dos governadores; 78 testes e navegação em BA/MT, incluindo BA no celular.
- [x] Dossiê consolidado por documento, filtros, totais globais, estornos, parlamentares, categorias, evolução e notas paginadas.
- [x] Notícias oficiais contextuais em perfis, governadores, estados e emendas municipais, com falhas isoladas e adaptação ao celular.
- [x] Validar cálculos, fontes, links e navegação real no computador e celular.

### Entrega integrada — melhorias aprovadas
- [x] Resiliência: logos com marca local neutra, prazos nas fontes e cache com origem/data preservadas.
- [x] Despesas: agrupamento por CNPJ/CPF, quantidade, percentual, extrato ordenável e notas oficiais.
- [x] Emendas: siglas de estado nos links consultam os mesmos registros que o filtro por nome completo.
- [x] Emendas: atalhos para anos com registros e acumulado, sem afirmar ausência de repasses.
- [x] Celular: comparador e despesas sem tabelas largas; detalhes expansíveis.
- [x] Alinhamento: governo/oposição com orientações oficiais, denominadores e limites visíveis.
- [x] Validar regras, fluxos reais e telas em celular e computador.

- [x] Encontrar representantes: busca, lista com filtros, mapa por partido e páginas de partido e estado.
- [x] Entender atuação: perfis de deputados e senadores, despesas com gráficos, agenda, desempenho, proposições e votos.
- [x] Investigar projetos: busca na Câmara e no Senado, situação, autores, relatores, tramitação, documentos e votos nominais.
- [x] Comparar e participar: comparador lado a lado e teste de compatibilidade com votações reais.
- [x] Conferir a origem: fontes oficiais, horário de coleta e explicação dos cálculos da plataforma.
- [x] Tratar todos os erros: nunca mostrar mensagem técnica crua (em inglês) ao cidadão; corrigir a falha em Governadores.
- [x] Filtro de projetos parados: conta sobre todos os resultados (Câmara via índice diário dos arquivos oficiais; Senado sobre a busca completa), totais validados contra os arquivos oficiais.
- [ ] Revisar os fluxos principais em celular e computador, incluindo carregamento, vazio, erro e navegação por teclado.
- [x] Aplicar o mockup aos perfis de deputados e senadores: resumo, navegação por seções e layouts responsivos para computador e celular.
- [ ] Conferir pontos ainda não validados: votos por período no perfil do senador e identificação dos projetos nas perguntas do teste.
- [ ] Melhorar o filtro de situação da Câmara enquanto não houver banco: buscar dos mais antigos aos recentes ao selecionar "Arquivada".
- [x] Agenda: filtro de comparecimento/expediente baseado exclusivamente em dados oficiais, inclusive no perfil do senador.
- [x] Agenda: representar "Não compareceu" como categoria própria e visualmente distinta.
- [ ] Investigar e corrigir a busca vazia ao filtrar projetos aprovados na Câmara.
- [ ] Publicar o MVP somente quando o usuário decidir e medir a estrela-guia.

**Critério de saída:** uma pessoa encontra seu representante, entende gastos e votos, abre a fonte oficial e compartilha o endereço sem depender de explicação externa.

## Fase 1 — base de dados e atualização diária
- [x] Ativar o Lovable Cloud e criar as primeiras tabelas de parlamentares, despesas, fornecedores e coletas.
- [x] Importar parlamentares e despesas do ano atual e anterior, com URL, horário e hash de cada coleta.
- [x] Agendar sincronização diária protegida e registrar falhas sem apagar a última coleta válida.
- [ ] Migrar rankings e filtros globais para consultas no banco, mantendo os dados oficiais ao vivo como fallback quando fizer sentido.
- [x] Criar visão pública das coletas com fonte, horário, quantidade, hash e falhas.
- [ ] Criar testes das regras de atualização e acesso à base.

**Critério de saída:** despesas dos 594 parlamentares consultáveis sem baixar arquivos anuais a cada visita, com histórico e procedência preservados.

## Fase 2 — explorar o dinheiro público
- [x] Emendas: indicadores de pagamento, limites dos dados, identificação segura do autor e guia de acompanhamento com pedido LAI; verificado com Nobres em computador e celular.
- [ ] Ranking de parlamentares por gasto, com paginação e filtros por casa, partido, estado, período, categoria e faixa de valor na URL.
- [ ] Comparação entre dois períodos: total, diferença em reais e percentual, e categorias que mais mudaram.
- [x] Página por fornecedor: CNPJ/CPF, valores líquidos nas notas, parlamentares, categorias e evolução temporal com cobertura explícita.
- [ ] Paginação e filtros consistentes na lista de parlamentares e nas demais listas extensas.
- [x] Buscas e filtros: comparador (busca, mérito × procedimento, ausência, divergência por dupla), Projetos (pautas, chips, paradas), ficha (despesas e votos), Governadores (região, partido, bens, emendas do estado) e compartilhar resultado do teste.

**Critério de saída:** responder "quem gastou mais, com o quê, com quem e como isso mudou" sem esperar consultas parlamentar por parlamentar.

## Fase 3 — votos e representação
- [ ] Situação de projetos filtrável em todo o universo de resultados, inclusive arquivados da Câmara.
- [x] Alinhamento ao governo e à oposição na Câmara calculado somente com orientações oficiais, denominadores explícitos e critérios separados de classificações editoriais.
- [ ] Comparador e teste de compatibilidade sobre o histórico armazenado, com recorte por ano e legislatura.
- [ ] Explicitar cobertura e limites: votações simbólicas, ausências, abstenções e mudanças de partido ou mandato.

**Critério de saída:** comparar comportamento político com universo conhecido, critérios reproduzíveis e fonte oficial em cada conclusão.

## Depois — somente com nova priorização
- [ ] Dúvidas sobre votações com IA (adiado pelo usuário; só com respostas ancoradas nas fontes oficiais).
- [x] Governadores: mandato atual e eleitos em 2026, vice, coligação e bens declarados (TSE).
- [ ] Governadores: contas do estado (Tesouro/Siconfi) e emendas recebidas.
- [ ] Prefeitos.
- [ ] Contratos, emendas, transferências, estados e municípios.
- [ ] Alertas, favoritos e outras funcionalidades que exijam contas de usuário.
