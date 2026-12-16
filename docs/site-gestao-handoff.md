# Transferência técnica: site de gestão MoveUp Connect

- **Destinatário:** agente de IA ou pessoa que vai implementar o painel de gestão web
- **Data do levantamento:** 16 de dezembro de 2026
- **Repositório analisado:** aplicação móvel em React Native / Expo
**Projeto Supabase consultado:** MoveUpConnect, referência qtkaqeovvhxhzglaxudi, branch identificada pela CLI como production

## Objetivo e limite

Este documento descreve o estado da aplicação móvel e da base de dados, as capacidades que o painel de gestão precisa de oferecer e as decisões de segurança e negócio a fechar antes de tratar dados reais.

O painel de gestão é um produto web separado. A aplicação móvel deste repositório está configurada apenas para Android e iOS. Mantém essa configuração e integra o painel com Supabase através de um backend de confiança.

O levantamento remoto foi read-only. Não foram lidos emails, nomes ou outros dados de conta, nem foram alterados dados ou permissões. As contagens abaixo são agregadas.

## Estado atual verificado

- As sete migrations em supabase/migrations estão aplicadas. A documentação existente refere que o dry-run remoto não tem migrations pendentes.
- O schema public tem 34 tabelas. Todas têm Row Level Security (RLS) ativa. FORCE ROW LEVEL SECURITY está desligado; o backend com chave privilegiada contorna RLS e tem de aplicar autorização própria.
- Existe o event trigger ensure_rls, associado a uma função que ativa RLS quando uma tabela nova é criada em public. Isto não cria políticas nem permissões de gestão; cada migration continua a precisar de grants e regras explícitas.
- As tabelas são destinadas ao cliente autenticado com políticas de leitura e, em algumas áreas, escritas limitadas à própria conta. Nas tabelas centrais de gestão consultadas — contas, funções, catálogo, aulas, planos, avisos e auditoria — o papel authenticated não tem grants nem políticas de escrita.
- Existem quatro RPC públicas para reservas de sócios: book_class, cancel_class, watch_class e unwatch_class. Fazem parte do fluxo móvel e não formam uma API de gestão.
- Não existe trigger remoto em auth.users para criar account_profiles ou account_roles. Também não há funções/RPC de administração de contas, catálogo, planos ou avisos.
- O papel service_role tem privilégios de escrita concedidos em várias tabelas. Deve ser usado apenas num processo de servidor e depois de verificar a sessão, a conta, a função e a permissão de cada ação.
- O schema interno contém test_accounts. As políticas restringem conteúdo marcado TESTE às contas autorizadas para testes. Um backend service_role contorna essas políticas.
- Os cinco buckets de Storage existem. exercises e equipment são públicos para transferência dos ficheiros; avatars, chat-attachments e announcements são privados. Os buckets aceitam imagens/vídeo conforme a configuração. Existem zero objetos e zero registos de media. As políticas de Storage atuais permitem leitura autorizada e não permitem uploads de cliente.
- A CLI selecionou o projeto/branch production. Existem atualmente fixtures TESTE nesse projeto; por isso, este ambiente deve ser tratado como ambiente com dados de teste até haver um projeto de staging separado e uma decisão formal de produção.

### Contagens atuais, sem conteúdo pessoal

| Dados | Contagem |
| --- | ---: |
| Perfis de conta / atribuições de acompanhamento | 1 perfil ativo / 0 atribuições |
| Programas / planos / exercícios prescritos | 1 / 3 / 7 |
| Exercícios / equipamentos | 5 / 3 |
| Sessões de aula futuras / reservas / lista de espera | 3 / 2 confirmadas / 0 |
| Sessões de treino / séries | 2 concluídas / 12 |
| Presenças / notas de nutrição / avisos | 4 / 1 / 1 |
| Media na base e ficheiros nos cinco buckets | 0 / 0 |

O seed e docs/testing.md descrevem uma reserva de teste. A leitura remota encontrou duas reservas confirmadas. Confirma a origem das duas antes de usar totais operacionais ou de fazer limpeza. Não apagues nem atualizes esses registos durante a implementação do painel.

## Aplicação móvel existente

A app usa Expo SDK 58, React Native 0.88, TypeScript, Expo Router e Supabase JS. app.json declara as plataformas android e ios. O projeto é focado em tarefas rápidas do sócio durante o treino.

Principais áreas já ligadas a dados Supabase:

- Auth, recuperação de palavra-passe, estado do perfil e funções.
- Tutorial mostrado uma vez por conta e preferências do painel.
- Perfil de treino.
- Catálogo de exercícios, instruções e leitura de QR de equipamento.
- Programas e planos atribuídos; registo e histórico de treinos/séries.
- Aulas, reservas, cancelamentos e lista de espera através das quatro RPC.
- Conversas, avisos, presenças, compromissos e notas de nutrição visíveis ao sócio.

Rotas e lógica estão em src/app e src/features. A configuração/clientes Supabase estão em src/services/supabase. O modelo e as regras da base estão em supabase/migrations. A documentação útil para a integração está em docs/supabase.md, docs/architecture.md, docs/security.md e docs/testing.md.

O SQLite e a fila offline ainda não fazem parte do fluxo real da conta. O painel deve mostrar o estado guardado no servidor e comunicar erros de gravação de forma clara. Datas são guardadas como timestamptz/UTC; mostrar datas na zona Europe/Lisbon.

## Modelo de dados existente

As tabelas públicas agrupam-se assim:

| Área | Tabelas | Utilização |
| --- | --- | --- |
| Identidade e preferências | account_profiles, account_roles, coaching_assignments, user_preferences, training_profiles | Perfil ligado a auth.users; estado da conta; funções; profissional atribuído; preferências e perfil de treino. |
| Catálogo | exercise_categories, exercises, equipment_categories, equipment, equipment_exercises, exercise_media, equipment_media | Exercícios, equipamentos, códigos QR, relações e referências a media. |
| Aulas | class_activities, class_sessions, class_reservations, class_reservation_events, class_waitlist | Tipo de aula, horários, capacidade, inscrições, histórico de alterações e fila de espera. |
| Treino | training_programs, training_plans, prescribed_exercises, personal_plan_exercises, workout_sessions, workout_exercises, workout_sets | Planos e versões, exercícios prescritos, adições do sócio e histórico de treino. |
| Comunicação e operação | conversations, messages, message_reads, nutrition_notes, announcements, announcement_recipients, notification_deliveries, attendance_visits, appointments, admin_audit_log | Mensagens, notas, comunicados, notificações, entradas no ginásio, compromissos e registo de auditoria. |

Identificadores de domínio são UUID, exceto eventos de reserva e linhas de auditoria, que usam bigint. Email pertence a auth.users; account_profiles não guarda email. O painel precisa de consultar/alterar o email através do Supabase Auth Admin API no servidor.

Funções disponíveis incluem member, instructor, personal_trainer, nutritionist e admin. A conta tem estado pending, active ou disabled. As políticas de profissionais exigem conta ativa, atribuição aplicável e, nas operações cobertas, AAL2/MFA.

## Funcionalidades que o painel deve suportar

### 1. Início e operação diária

Criar uma página inicial com indicadores simples e filtráveis: contas pendentes, contas ativas, aulas do dia, lugares disponíveis, reservas, entradas do dia e alertas de operação. Definir o cálculo de cada indicador e o intervalo temporal. Não somar fixtures TESTE aos números do ginásio.

Paginar resultados no servidor, permitir pesquisa com filtros e limitar o número de linhas por pedido. Evitar carregar todo o histórico para o browser.

### 2. Contas e equipa

Criar um diretório de sócios e profissionais com pesquisa, filtros por estado/função e ficha individual. Mostrar nome de apresentação, número de sócio, estado, funções, contactos necessários, profissional atribuído, planos, reservas e histórico permitido pela função do operador.

Criar um fluxo de convite seguro. O servidor usa Supabase Auth Admin API para convidar o utilizador e enviar uma ligação de definição de palavra-passe. Nunca pedir ou guardar a palavra-passe no painel. Depois, cria account_profiles, account_roles e user_preferences com um procedimento idempotente. Como Auth Admin API e SQL não partilham a mesma transação, prever repetição segura e compensação se a criação parcial falhar.

A conta começa pending até a equipa validar a associação. Uma ação separada aprova e ativa a conta. Desativar uma conta deve impedir o acesso da app e das funções profissionais. Não apagar histórico operacional por defeito.

Criar e terminar atribuições em coaching_assignments. Verificar que o profissional está ativo e tem a função correspondente. Guardar o intervalo de validade e mostrar atribuições expiradas.

### 3. Planos e catálogo

Permitir manter categorias, exercícios, instruções, grupos musculares, equipamentos, identificadores QR e relações equipamento-exercício. Usar active=false para retirar conteúdos do catálogo sem quebrar referências do histórico. Preservar snapshot_name e snapshot_title dos registos de treino.

Criar e editar programas e planos, ordenar prescribed_exercises e definir séries, repetições, carga sugerida e descanso. A atribuição deve registar prescribed_by e membro. Usar draft para edição e publicar o plano numa ação explícita. A app esconde planos em draft.

A base não garante que um membro tenha apenas um programa/plano ativo. Confirmar a regra com o ginásio; se houver exclusividade, implementar validação transacional e restrição apropriada numa migration. Usar versões em vez de reescrever um plano que já tem histórico.

### 4. Aulas, horários e lista de espera

Criar calendário/lista de sessões por data, atividade e instrutor; editar horários, sala/local, capacidade e janelas de inscrição/cancelamento; cancelar uma sessão; consultar lista de inscritos e fila de espera.

As invariantes estão em class_sessions: ends_at > starts_at, janela de inscrição válida e capacity > 0. confirmed_count é mantido em conjunto com class_reservations. Não alterar só um dos lados. Operações administrativas de inscrição, cancelamento ou mudança de capacidade precisam de transação/lock equivalente às RPC existentes e de inserir class_reservation_events. Preservar os registos históricos. A lista de espera atual não promove automaticamente o próximo sócio; definir prazo de aceitação e notificação antes de automatizar.

A UI deve explicar a quem será enviada uma notificação antes de confirmar cancelamentos ou alterações de horário.

### 5. Presenças e compromissos

Permitir consultar entradas e saídas por sócio/data. Uma marcação manual deve guardar source=staff_verified e o ID do funcionário em verified_by. O seed de teste preenche verified_by com a própria conta de teste; isso é apenas uma fixture, não é um exemplo de validação real.

Criar ação de entrada/saída com RPC transacional que valide operador e impeça entradas abertas duplicadas ou horários inválidos. A tabela atual não tem restrição que impeça dois registos de visita abertos para o mesmo sócio. A tabela appointments também não impede sobreposição de horários. Para marcação de compromissos, validar disponibilidade do profissional numa transação e definir as transições permitidas entre scheduled, completed, cancelled e missed.

### 6. Avisos e comunicação

Criar comunicados com público all, members, professionals ou individual, destinatários e validade. announcements não tem campo de estado/draft; published_at determina quando o aviso fica visível. Se o painel precisar de rascunhos, edição em revisão ou publicação agendada, desenhar esse ciclo explicitamente e criar uma migration compatível com a app.

Mensagens e notas de nutrição contêm dados privados. O painel só deve mostrar o conteúdo necessário à função do operador, com o mesmo limite de atribuição/AAL2 aplicável ao profissional. Não criar uma vista global de todas as conversas. Upload de anexos deve ficar indisponível até existir uma função de servidor que valide tamanho, assinatura real do ficheiro, MIME, formato, caminho e autorização.

### 7. Relatórios e auditoria

Disponibilizar relatórios de frequência, ocupação das aulas, reservas canceladas e utilização dos planos apenas com definições acordadas com o ginásio. Distinguir contagens de utilizadores, reservas, visitas e sessões de treino. Usar paginação e intervalos temporais limitados; acrescentar índices só após verificar os filtros frequentes e planos de execução.

admin_audit_log é append-only para o papel privilegiado e não tem política de leitura para authenticated. Tem actor_id, action, entity_name, entity_id, correlation_id e occurred_at. Criar uma API de auditoria protegida para os administradores autorizados. Para cada mutação, guardar uma linha na mesma transação da alteração sempre que possível. Não copiar passwords, tokens, mensagens, notas clínicas ou valores pessoais para o log. Se for preciso registar campos alterados, registar apenas nomes de campos ou diffs minimizados e com política de retenção.

## Arquitetura de segurança recomendada

1. No browser, usar Supabase Auth e apenas URL + Publishable Key. Tratar toda a variável pública como visível ao utilizador.
2. O browser envia a sessão/JWT ao backend existente do site ou a Supabase Edge Functions. Escolher uma fronteira de backend; não criar dois caminhos administrativos diferentes.
3. O servidor valida o JWT com Supabase Auth, carrega estado e funções atuais da base, exige account_profiles.status=active e autoriza a ação por uma matriz de permissões. Exigir AAL2/MFA para operações de staff e administração.
4. Só depois de autorizar o ator, executar a operação com segredo privilegiado guardado como secret de servidor. Nunca o incluir em bundles, variáveis públicas, logs ou exemplos.
5. Validar entradas no servidor, limites, transições de estado, IDs, relações e destinatários. Usar operações SQL/RPC transacionais para mudanças que atualizem várias tabelas.
6. Registar actor_id e correlation_id em cada alteração administrativa. Tornar criação de contas, atribuição de papéis, reservas e tarefas de publicação idempotentes.
7. Aplicar CORS restrito às origens do painel, rate limits e mensagens de erro que não revelem dados de contas.
8. Não autorizar operações com base num botão escondido, role enviado pelo browser ou existência de um ID. O servidor deve verificar função, estado e escopo em cada pedido.

A matriz inicial a validar com o ginásio pode separar: admin (contas, catálogo, horários, comunicados e auditoria), instructor (aulas atribuídas e presenças necessárias), personal_trainer (planos e dados de treino de membros atribuídos) e nutritionist (notas e compromissos de nutrição atribuídos). O schema atual não tem papel separado de receção/gestor de sócios. Decidir se é necessário antes de reutilizar admin para todas as tarefas.

## Interface e contrato de integração

Propor navegação por áreas: Resumo, Sócios, Equipa, Treinos, Exercícios e equipamento, Aulas, Presenças, Comunicados, Relatórios e Auditoria. Uma ficha de sócio deve mostrar separadores adequados à função do operador. Usar português de Portugal, zona horária Europe/Lisbon, estados vazios úteis, confirmação em ações irreversíveis e acessibilidade por teclado/leitor de ecrã.

Organizar a API do servidor por operações de domínio, por exemplo:

- resumo e pesquisas paginadas de sócios/equipa;
- convidar, aprovar, suspender e corrigir uma conta;
- atribuir/terminar função profissional e acompanhamento;
- criar/publicar/arquivar plano e gerir catálogo;
- criar/editar/cancelar sessão, gerir inscrição e fila de espera;
- registar entrada/saída e gerir compromisso;
- guardar/publicar/expirar comunicado;
- consultar auditoria e relatórios autorizados.

Os nomes e caminhos exatos dependem da stack já adotada no repositório do site. O browser não deve fazer writes administrativos diretos a tabelas usando a Publishable Key. Adicionar políticas/grants de escrita para authenticated de forma ampla iria expor operações administrativas ao cliente.

## Lacunas e decisões antes de utilização empresarial

### Bloqueadores de lançamento

- Separar staging e produção. As fixtures TESTE estão no projeto/branch indicado como production. RLS protege os clientes normais, mas o service_role ignora essa proteção. O site de gestão deve operar primeiro num projeto de staging, com política explícita para excluir os dados de teste.
- Definir e implementar o backend administrativo, autenticação staff, MFA, matriz de permissões, fluxo de aprovação e provisionamento de perfis/funções.
- Criar transações/RPC de gestão para contas, aulas, planos, presença, compromissos e avisos; testar as invariantes e a auditoria.
- Definir backup e restauro verificados antes de registos reais. A documentação existente indica que o backup automático depende do plano Supabase e que o restauro ainda não foi ensaiado.

### Lacunas de modelo de negócio

A base não tem entidades para produto de mensalidade, contrato, período de validade, congelamento, pagamento ou dívida. training_programs é plano de treino, não contrato de acesso ao ginásio. Antes de construir cobrança ou controlo de acesso, o ginásio deve definir produtos, estados, datas e integração de pagamentos. Não guardar dados de cartão.

Não existem ainda política de retenção/eliminação/exportação de dados, consentimentos versionados ou processo operacional de pedidos de titulares. Definir com o ginásio a finalidade, os dados estritamente necessários, prazos, acesso profissional, recuperação de conta e resposta a incidentes. Dados de treino, peso, notas de nutrição e mensagens exigem controlo de acesso e retenção específicos.

### Melhorias técnicas progressivas

- Acrescentar validações de transição de estado e RPC para presença, cancelamento administrativo, compromissos e publicação.
- Definir se uma conta pode ter vários planos ativos, como se promove a lista de espera e como se trata a falta/desmarcação.
- Definir audit trail para criação/edição de conta e permissões, sem gravar conteúdo privado.
- Otimizar pesquisa/paginação com índices alinhados com as consultas reais; medir primeiro.
- Preparar carga de media com autorização, validação do ficheiro e eventual remoção de metadados. Os buckets públicos são apenas para conteúdo não pessoal aprovado.
- Definir notificações, origem de verdade, idempotência e falhas/repetições para emails e avisos.
- Rever a divergência das reservas e a semântica de dados de teste antes de relatórios.

## Plano de trabalho sugerido

| Prioridade | Entrega | Critério de conclusão |
| --- | --- | --- |
| P0 | Projeto de staging e fronteira backend | Testes e painel apontam para staging; nenhuma chave privilegiada aparece no browser, bundle ou Git. |
| P0 | Auth de staff, MFA e permissões por ação | Utilizador anónimo, membro, profissional sem atribuição e admin têm resultados esperados; recusas são registadas sem revelar dados. |
| P0 | Convite/aprovação/suspensão e atribuições | Provisionamento repetível; conta pendente não entra na app; suspensão bloqueia app e painel. |
| P1 | Sócios/equipa e catálogo | Pesquisa paginada, edição auditada, validação de relações e arquivo sem apagar histórico. |
| P1 | Programas/planos e horários/reservas | Escritas multi-tabela transacionais; capacidade nunca diverge das reservas; o histórico permanece íntegro. |
| P1 | Presenças, compromissos e comunicados | Actor e horário corretos; conflitos e público-alvo verificados no servidor. |
| P2 | Relatórios, notificações e media | Totais definidos; publicação idempotente; uploads verificados; sem exposição de dados de outra conta. |
| P2 | Retenção, exportação, recuperação | Procedimentos acordados com o ginásio e testados num ambiente isolado. |

## Instruções para o próximo agente de IA

1. Ler este ficheiro e docs/supabase.md, docs/architecture.md, docs/security.md, docs/roadmap.md e as migrations relevantes.
2. Trabalhar no repositório do site de gestão que a equipa indicar. Manter a app móvel Android/iOS como está.
3. Antes de escolher componentes ou rotas, identificar framework, autenticação, deploy e eventual backend já existentes no site.
4. Implementar primeiro staging + sessão staff + verificação server-side de permissões. A seguir, criar operações de domínio transacionais.
5. Criar migrations versionadas e testes de autorização com pelo menos admin, membro, profissional atribuído, profissional não atribuído e sessão anónima. Confirmar falhas de escrita e acesso cruzado.
6. Usar exclusivamente dados fictícios em desenvolvimento. Não aplicar migrations ou seeds ao projeto production sem revisão e autorização explícita. Nunca executar db reset num projeto remoto.
7. Ao terminar, documentar endpoints, variáveis de ambiente sem valores secretos, migrations, matriz de permissões, testes e limitações pendentes.

## Fontes deste levantamento

- Código: src/app, src/features e src/services/supabase.
- Schema e políticas: supabase/migrations/202612160001_identity.sql a 202612160007_test_data_scope.sql.
- Fixtures: supabase/seed-test-member.sql.
- Documentação existente: docs/supabase.md, docs/architecture.md, docs/security.md, docs/testing.md e docs/roadmap.md.
- Inventário remoto read-only: metadados RLS/grants/funções/Storage e contagens agregadas, sem leitura de dados pessoais.
