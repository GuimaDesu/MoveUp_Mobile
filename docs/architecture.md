# Arquitetura

## Base implementada

O Expo Router configura as rotas em `src/app/_layout.tsx`. A rota `/` permite entrar com Supabase Auth. Cada sócio passa por `/bem-vindo` até concluir o tutorial e por `/configuracao-inicial` até guardar ou adiar a configuração do treino. A rota `/inicio` contém o painel personalizável, os separadores Acompanhamento, Aulas e Perfil e o menu radial que abre `/treino`. O Perfil disponibiliza a edição dos dados e das preferências. A segurança da conta fica em `/conta`.

`AuthProvider` verifica a conta. `AppPreferencesProvider` guarda o perfil de treino e as preferências no Supabase e a foto no dispositivo, por utilizador. Os contextos de aulas, treino e acompanhamento carregam dados do Supabase para a conta autenticada. Os exemplos fictícios identificados como `TESTE` só são lidos por contas registadas como contas de teste; a opção local de simular outro sócio foi removida. A aplicação só tem alvos Android e iOS.

Os treinos e o registo manual usam `workout_sessions`, `workout_exercises` e `workout_sets` com RLS. A sincronização offline ainda requer implementação.

## Organização

| Localização | Responsabilidade |
| --- | --- |
| `src/app/` | Rotas, layouts e composição dos ecrãs. |
| `src/features/` | Autenticação, painel, treinos, exercícios, evolução, perfil e notificações. Cada módulo reúne a sua lógica, componentes e tipos específicos. |
| `src/components/` | Componentes de interface e layout partilhados entre funcionalidades. |
| `src/services/supabase/` | Configuração pública, cliente tipado e persistência da sessão Supabase. |
| `supabase/migrations/` | Esquema PostgreSQL, RLS, privilégios, RPCs e políticas de Storage versionados. |
| `src/database/` | Esquema SQLite, migrações e acesso aos dados locais. |
| `src/config/`, `src/theme/` | Configuração validada e tokens visuais quando houver reutilização. |
| `assets/`, `tests/` | Recursos visuais autorizados e cenários automatizados à medida que forem necessários. |

As rotas delegam nas funcionalidades. A lógica de treino trabalha com os seus modelos e acede aos dados através dos adaptadores que a funcionalidade efetivamente precisar. Os módulos partilhados, contextos, hooks e utilitários surgem quando existir reutilização concreta. Os dados fictícios ficam em fixtures separadas da lógica, reutilizáveis em desenvolvimento e testes.

## Dados e sincronização previstos

O Supabase Auth identifica a conta. A Data API disponibilizará os dados autorizados por RLS e o Supabase Storage alojará os media. A aplicação móvel e o futuro painel administrativo comunicarão diretamente com serviços autorizados do Supabase. O painel precisa de um backend de confiança para operações administrativas; a Secret Key nunca entra no React do navegador. O website institucional mantém Firebase Hosting e não intervém na autenticação móvel.

O SQLite deverá disponibilizar os planos já descarregados e guardar cada registo de treino e a respetiva operação pendente na mesma transação. Esta fase ainda não foi integrada na interface real.

Após recuperar a ligação e confirmar a sessão, a sincronização tenta enviar operações pendentes com identificadores estáveis. A operação só fica concluída após confirmação do servidor. Repetições devem produzir o mesmo estado remoto. Conflitos devem seguir regras explícitas por tipo de dado, mantendo registos pendentes até à resolução. A cache e a fila ficam isoladas por conta. A troca de conta deve impedir o acesso aos dados da sessão anterior.

O [desenho Supabase](supabase.md) documenta as migrations, permissões e lacunas de validação. As fases e os critérios de conclusão estão no [roadmap](roadmap.md).
