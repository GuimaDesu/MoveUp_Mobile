# Levantamento antes da integração Supabase

Estado observado na branch `supabase-backend` em 16/12/2026. A aplicação usa Expo SDK 58, Router, TypeScript estrito e dados fictícios. Este levantamento precede as alterações à implementação.

| Fluxo atual | Origem e estado | Entidades necessárias | Risco a tratar |
| --- | --- | --- | --- |
| Entrada, saída e proteção de rotas | `demo-session.ts`, `demo-session-storage.ts`, `_layout.tsx`, `index.tsx`: comparação local e marcador `signed-in` | `auth.users`, conta, função | Marcador local não autentica; sessão antiga pode abrir dados de outra conta |
| Configuração inicial e perfil | `training-profile*`, `profile-preferences*`, `profile-photo.ts`, `profile-identity.tsx`, `profile-panel.tsx`: AsyncStorage da conta fictícia 0001; fotografia base64 | perfil, preferências, perfil de treino, avatar privado | Dados de saúde e fotografia acessíveis localmente; conta 0001 nunca pode migrar para uma conta real |
| Painel personalizável | `dashboard*`, `inicio.tsx`: nove widgets, avisos e evolução de demonstração | preferências de widgets, avisos, notificações por destinatário, plano, sessão, recordes | Valores inventados não podem aparecer em contas reais; código de entrada não é autorização |
| Planos, treino e histórico | `workout.ts`, `workout-log.ts`, `training.tsx`, `activity-log.tsx`, `treino.tsx`: três planos; reducer em memória | programa, plano, prescrição, adições pessoais, sessão, exercício realizado, série | Reinício perde treino; cliente não pode alterar prescrição; sincronização tem de ser idempotente |
| Catálogo, QR e media | `catalog.ts`, `exercise-media.tsx`, `exercise-catalog.tsx`, `scanner.tsx`: catálogo local e QR `moveup:<id>` | exercício, equipamento, categoria, associação, media | QR é entrada não fiável; media públicos não podem conter dados pessoais |
| Aulas e vagas | `class-schedule*`, `classes-screen.tsx`: reducer simula reservas, vaga e aviso | atividade, aula, reserva, lista de interesse | Concorrência e hora do cliente podem ultrapassar capacidade ou prazos; aviso não reserva vaga |
| Acompanhamento e mensagens | `tracking*`, `tracking-message-data.ts`: profissionais e mensagens fictícios | atribuição profissional, conversa, participantes, mensagem, anexo, estado de leitura, nutrição | Remetente forjado e consulta de conversas sem atribuição |
| Assiduidade e marcações | `tracking-attendance.ts`, `tracking.tsx`: entradas e faltas geradas | visita verificada, marcação/compromisso | Treino registado pelo cliente não prova presença; ausência sem compromisso não é falta |
| Notificações | `dashboard-notifications.tsx`, `inicio.tsx`: objetos locais e remoção local | aviso, notificação, estado por utilizador | Eliminar para um utilizador não pode apagar aviso global; evitar duplicados |
| Navegação | `main-navigation.tsx`, `training-radial-menu.tsx`, `training-actions.ts`, `main-tabs.ts`: abas e menu semicircular | nenhuma tabela própria | Guardas do Router apenas protegem navegação, não os dados da API |

Este documento regista o levantamento anterior à implementação. O estado atual encontra-se em [supabase.md](supabase.md): as migrations foram aplicadas, a simulação local de outro sócio foi removida e as amostras estão limitadas por RLS à conta autorizada para testes. O website institucional mantém o Firebase Hosting.
