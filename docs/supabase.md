# Infraestrutura Supabase

## Estado e aplicação

As sete migrations em `supabase/migrations/` foram aplicadas em 16/12/2026 ao projeto existente `qtkaqeovvhxhzglaxudi` com `supabase db push --remote --yes`. Antes da aplicação, a base `public` não tinha tabelas, o Auth não tinha utilizadores e os cinco buckets existentes estavam vazios. Após a aplicação, as 34 tabelas `public` existem com RLS ativa, o schema interno guarda a lista de contas de teste, as RPC de reservas têm permissões específicas e o `db push --dry-run --remote` indica nenhuma migration pendente. A migration 007 restringe as linhas `TESTE` do catálogo, equipamento e aulas às contas autorizadas para testes. Os dados por conta do seed são marcados `TESTE`; a reserva, os treinos e o histórico pertencem só à conta indicada. Os tipos TypeScript em `src/services/supabase/database.generated.types.ts` foram gerados do schema remoto. O URL e a Publishable Key permanecem apenas no `.env` local, excluído do Git. Não foi possível produzir um dump administrativo porque este computador não tem Docker ou Podman; o dashboard confirma que o plano Free não disponibiliza backup automático. O website institucional permanece em Firebase Hosting; o painel web futuro falará com Supabase por um serviço de confiança.

## Correspondência com o DER inicial

| DER original | Modelo proposto | Alteração |
| --- | --- | --- |
| treinador, cliente | `auth.users`, `account_profiles`, `account_roles` | Identidade UUID, funções separadas, estado de aprovação. |
| acompanhamento | `coaching_assignments` | Atribuição com especialidade, vigência e MFA profissional. |
| perfil_treino | `training_profiles` | Dados opcionais e semana em dias ISO 1 a 7. |
| plano_treino | `training_programs`, `training_plans` | Vários planos por programa; versões e estados. |
| plano_exercicio | `prescribed_exercises`, `personal_plan_exercises` | Prescrição separada das adições do sócio. |
| exercicio | `exercises`, `exercise_categories`, `exercise_media`, `equipment*` | Catálogo, QR físico e media separados. |
| aula, reserva | `class_activities`, `class_sessions`, `class_reservations`, `class_reservation_events`, `class_waitlist` | Aulas concretas, capacidade, histórico e aviso de vaga. |
| conversa, mensagem | `conversations`, `messages`, `message_reads` | Remetente autenticado, leitura por participante. |
| sem equivalente | `user_preferences`, `workout_sessions`, `workout_exercises`, `workout_sets`, `nutrition_notes`, `announcements`, `announcement_recipients`, `notification_deliveries`, `attendance_visits`, `appointments`, `admin_audit_log` | Funcionalidades já presentes ou previstas na aplicação e rastreio administrativo. |

```mermaid
erDiagram
  auth_users ||--|| account_profiles : owns
  account_profiles ||--o{ account_roles : has
  account_profiles ||--o{ coaching_assignments : member
  account_profiles ||--o{ training_programs : member
  training_programs ||--o{ training_plans : contains
  training_plans ||--o{ prescribed_exercises : prescribes
  training_plans ||--o{ personal_plan_exercises : supplements
  exercises ||--o{ prescribed_exercises : used_by
  exercises }o--o{ equipment : supports
  account_profiles ||--o{ workout_sessions : records
  workout_sessions ||--o{ workout_exercises : snapshots
  workout_exercises ||--o{ workout_sets : contains
  class_activities ||--o{ class_sessions : schedules
  class_sessions ||--o{ class_reservations : receives
  class_sessions ||--o{ class_waitlist : watched_by
  conversations ||--o{ messages : contains
  messages ||--o{ message_reads : read_by
  account_profiles ||--o{ notification_deliveries : receives
  account_profiles ||--o{ attendance_visits : attends
```

## Dicionário de dados e regras

Todas as chaves de entidades são UUID salvo os eventos de reserva, cuja chave é `bigint`. Os identificadores de treino são gerados no cliente antes do registo offline e mantidos no envio; não dependem de timestamps. Momentos absolutos são `timestamptz` e guardados em UTC. A interface converte para `Europe/Lisbon`; os prazos das RPC usam `now()` do PostgreSQL.

| Grupo | Tabelas e campos essenciais | Regras |
| --- | --- | --- |
| Identidade | `account_profiles(user_id,status,member_number,avatar_path)`, `account_roles(user_id,role)`, `coaching_assignments(member_id,professional_id,role,starts_at,ends_at)` | Contas começam pendentes. Só operação administrativa de confiança concede função/aprova conta. |
| Preferências | `user_preferences(theme,notify_*,home_sections)`, `training_profiles(age_years,weight_kg,height_cm,goals,training_days,rest_days,setup_complete)` | Dados de treino são isolados por utilizador. Os nove widgets mantêm os IDs atuais. |
| Catálogo | `exercises(slug,active)`, `equipment(identifier,qr_code,active)`, `equipment_exercises`, `exercise_media`, `equipment_media` | QR `moveup:<id>` identifica, não autoriza. Media públicos são apenas conteúdo aprovado. |
| Aulas | `class_sessions(starts_at,registration_*,capacity,confirmed_count)`, `class_reservations(status)`, `class_reservation_events`, `class_waitlist` | Uma linha por sócio/aula, capacidade sob lock da aula, aviso de vaga sem inscrição automática. |
| Treino | `training_programs`, `training_plans(version,status)`, `prescribed_exercises(position,target_*)`, `personal_plan_exercises`, `workout_sessions`, `workout_exercises`, `workout_sets` | Prescrições apenas por backend de confiança. Histórico guarda título/nome do exercício como snapshot. Séries só entram em sessão aberta. |
| Comunicação | `conversations`, `messages(sender_id,body,attachment_path)`, `message_reads`, `nutrition_notes` | Remetente é `auth.uid()`; profissional requer atribuição ativa e AAL2. |
| Avisos | `announcements(audience,image_path)`, `announcement_recipients`, `notification_deliveries(read_at,hidden_at,source_key)` | Conteúdo global separado do estado individual. `source_key` evita duplicados. |
| Presença | `attendance_visits(source,verified_by,entered_at,exited_at)`, `appointments(status)` | Apenas fonte verificada produz visita oficial; falta decorre de compromisso. |
| Auditoria | `admin_audit_log(actor_id,action,entity_name,entity_id,correlation_id,occurred_at)` | Escrita reservada ao backend de confiança, na mesma operação que a alteração administrativa. |

## Matriz de permissões implementada nas migrations

| Recurso | Sócio ativo | Profissional atribuído com AAL2 | Backend de confiança |
| --- | --- | --- | --- |
| Conta/funções/atribuições | Ler a própria conta/funções/atribuições | Ler as próprias atribuições | Criar, aprovar, desativar, atribuir |
| Preferências e perfil de treino | Ler e escrever os próprios | PT lê perfil do sócio atribuído | Administrar sob auditoria |
| Catálogo, equipamento, aulas | Ler | Ler | Publicar/alterar |
| Reserva/lista de interesse | Ler as próprias; RPC `book_class`, `cancel_class`, `watch_class`, `unwatch_class` | Sem escrita direta | Gerir aulas e eventos |
| Prescrição | Ler a sua; adicionar exercício pessoal | Ler os planos dos sócios atribuídos | Publicar/versão de prescrição |
| Histórico e séries | Criar/ler os seus; corrigir antes de fechar | PT lê histórico atribuído | Apoio autorizado |
| Conversa/mensagem | Ler conversa própria; enviar mensagem com remetente autenticado | Ler/enviar apenas na conversa atribuída | Provisionar conversa |
| Nutrição | Ler notas visíveis | Nutricionista atribuído lê/cria | Apoio autorizado |
| Aviso/notificação | Ler público-alvo; marcar/ocultar notificação própria | Igual, com MFA para avisos profissionais | Publicar e entregar |
| Presença/marcação | Ler as próprias | Ler marcação em que participa | Verificar presença e gerir marcação |
| Storage | Ler catálogo público; avatar próprio; anexo/aviso autorizado | Igual conforme atribuição | Upload após validar conteúdo |

As tabelas expostas têm RLS ativa, `GRANT` explícito e `anon` sem privilégios de aplicação. Funções auxiliares no schema `internal` não são expostas pela Data API. `SECURITY DEFINER` é usado nas verificações RLS e nas RPC de reserva com `search_path` vazio, objetos qualificados, validação de `auth.uid()` e `EXECUTE` apenas para `authenticated`. Operações do painel exigem autenticação e autorização próprias no backend, nunca uma Secret Key no navegador.

## Auth e configuração

O cliente usa por omiss?o a configura??o p?blica do MoveUpConnect em `src/services/supabase/config.ts`. Para substituir o projeto, define `EXPO_PUBLIC_SUPABASE_URL` sem `/rest/v1/` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com a Publishable Key. O nome anterior `EXPO_PUBLIC_SUPABASE_KEY` mant?m compatibilidade. O SDK persiste a sessão nativa em segmentos no Expo SecureStore, recupera a conta com `getUser()` e renova tokens apenas com a aplicação ativa. O fluxo autenticado apresenta dados reais do Supabase. O perfil de treino lê e grava `training_profiles`; tema, avisos, organização dos widgets e conclusão do tutorial usam `user_preferences`. O tutorial de boas-vindas é apresentado no primeiro acesso e a conclusão é persistida por conta em `onboarding_completed_at`. Planos, séries, catálogo, QR, aulas, conversas e histórico usam consultas e escritas reais; reservas usam RPC transacionais. O treino em curso é retomado do servidor após reabrir a aplicação com Internet. A cache offline ainda não está disponível na conta real. O fluxo de recuperação usa `resetPasswordForEmail`, ligação `moveup-connect://auth/callback` e `updateUser` sem palavra-passe antiga. A alteração normal envia `current_password` e admite um nonce de reautenticação. O TOTP é configurado e confirmado em `/conta`; as políticas profissionais testam AAL2 no servidor.

No dashboard remoto confirmar: email e confirmação ativos; registo público, sessão anónima e associação manual desativados; confirmação de alteração de email em ambos os endereços; alteração segura de palavra-passe e palavra-passe atual exigida no fluxo normal; 15 caracteres e classes de caracteres; OTP de 8 dígitos/1800 s; token de 3600 s; reutilização de refresh token 10 s; TOTP; duração AAL1. Configurar `moveup-connect://auth/callback` nas URLs de redirecionamento. CAPTCHA e SMTP próprio continuam pendentes. Testar convites e recuperação separadamente; a exigência de palavra-passe atual deve ser ignorada pelo fluxo de recuperação, como documentado pelo Supabase. O segredo TOTP mostrado durante inscrição não pode ir para logs.

## Storage, uploads e Realtime

A migration de Storage reconcilia os cinco buckets existentes com a visibilidade, MIME types e limites indicados. Os buckets `exercises` e `equipment` são públicos: a URL pública ignora RLS, logo nenhum ficheiro pessoal pode entrar neles. `avatars`, `chat-attachments` e `announcements` são privados, com leitura por proprietário, participante ou público-alvo via RLS. URLs assinados devem ser pedidos após autorização e renovados quando expirarem; não devem ser persistidos como fonte de verdade.

**Uploads estão bloqueados nas políticas atuais.** Uma função de backend ainda precisa de validar bytes reais (assinatura e descodificação), MIME, tamanho, caminho, autorização e eventual remoção de metadados. Só depois de testes cruzados e auditoria se deve abrir esse fluxo. Não existe publicação Realtime nesta fase; futuras subscrições devem filtrar conversa e utilizador e ser testadas com dois JWTs distintos.

## Offline e conflitos

A persistência SQLite e a fila de operações ainda não foram ligadas à conta real. O contrato previsto é: cache por UUID de `auth.users`; operação UUID estável; gravação de sessão/série e item de fila na mesma transação; envio na ordem sessão → exercício → série → conclusão; repetição com backoff; confirmação remota antes de remover item; limpeza de cache no logout/troca de conta. SQLite não é automaticamente encriptado, pelo que dados de saúde e mensagens exigem avaliação de proteção local antes de serem guardados. Reservas são sempre confirmadas pelo servidor, nunca pela fila offline.

## Instalação e testes

1. Correr `npm ci`, `npm run lint`, `npm run typecheck`, `npm test --if-present` e `npx expo-doctor`. O ficheiro `config.toml` descreve apenas o ambiente local.
2. Para testes locais do stack completo, instalar Docker e correr `npx supabase start` e `npx supabase db reset` num ambiente descartável. Nunca usar `db reset` no remoto.
3. Confirmar RLS e grants com duas contas de teste e profissionais distintos, incluindo leituras negadas, AAL1/AAL2, concorrência na última vaga, prazos, remetente forjado, notificações e Storage.
4. Após toda a alteração de schema, gerar tipos com `npx supabase gen types typescript --schema public --remote`, atualizar `database.generated.types.ts` e rever o diff.
5. Antes do próximo deployment, confirmar a referência do projeto, preparar backup e restauro, fazer `supabase db push --dry-run --remote`, rever as migrations e obter autorização para a aplicação remota.

As migrations e várias políticas passaram nos testes PostgreSQL em memória (PGlite), incluindo acesso cruzado, MFA, reserva, mensagens e histórico. No remoto foram confirmadas 34 tabelas com RLS e as permissões de leitura/escrita principais. Estes testes não substituem o stack Supabase completo, testes de concorrência em ligações separadas, Storage HTTP nem ensaios de Auth com dois utilizadores reais. Os testes Node, TypeScript, lint e Expo Doctor estão descritos em [testing.md](testing.md). Backup e restauro continuam por ensaiar. A política de retenção, exportação, eliminação, anonimização e resposta a incidentes requer decisão com o ginásio; não se declara conformidade legal absoluta.

## Backup, recuperação e privacidade

Antes de cada alteração remota, obter uma cópia cifrada do schema e dos dados através de um procedimento administrativo autorizado, guardar fora do repositório com acesso restrito e verificar a possibilidade de restauro num ambiente isolado. Registar versão das migrations, instante da cópia e responsável. Não assumir que o plano Free oferece recuperação pontual. Depois de aplicar, verificar contagem de linhas, políticas e funções críticas. Se houver erro, parar escritas, avaliar impacto e restaurar segundo o plano ensaiado; não usar `db reset` no remoto.

Com o ginásio, definir finalidades e prazos por categoria: identidade, treino/medidas, mensagens/nutrição, reservas, presenças e auditoria. Definir exportação, retificação, eliminação/anonimização quando permitida, retenção de backups e resposta a incidentes. Mensagens, medidas e notas de nutrição requerem atenção particular. O `admin_audit_log` guarda referências e ações, sem copiar o conteúdo sensível alterado.
