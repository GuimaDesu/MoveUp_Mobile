# Arquitetura

## Base implementada

O Expo Router configura as rotas protegidas em `src/app/_layout.tsx`. A rota `/` apresenta a entrada de demonstração. Em `/inicio`, o Início, o Acompanhamento, as Aulas e o Perfil partilham um paginador que preserva o estado de cada separador. O botão central abre o menu semicircular. A seleção abre a rota protegida `/treino`, cujo parâmetro `action` identifica a funcionalidade. O retrocesso devolve o membro ao ecrã anterior, incluindo o separador de origem.

O contexto de demonstração partilha um único registo de treino em memória. O redutor em `src/features/training/workout-log.ts` mantém o plano em execução, as séries e o histórico. Concluir um treino arquiva as séries e a duração numa única operação. O registo manual acrescenta uma atividade independente. Terminar a sessão ou reiniciar a aplicação elimina estes dados de demonstração.

## Organização prevista

| Localização | Responsabilidade |
| --- | --- |
| `src/app/` | Rotas, layouts e composição dos ecrãs. |
| `src/features/` | Autenticação, painel, treinos, exercícios, evolução, perfil e notificações. Cada módulo reúne a sua lógica, componentes e tipos específicos. |
| `src/components/` | Componentes de interface e layout partilhados entre funcionalidades. |
| `src/services/` | Adaptadores Firebase, armazenamento de ficheiros e sincronização. |
| `src/database/` | Esquema SQLite, migrações e acesso aos dados locais. |
| `src/config/`, `src/theme/` | Configuração validada e tokens visuais quando houver reutilização. |
| `assets/`, `tests/` | Recursos visuais autorizados e cenários automatizados à medida que forem necessários. |

As rotas delegam nas funcionalidades. A lógica de treino trabalha com os seus modelos e acede aos dados através dos adaptadores que a funcionalidade efetivamente precisar. Os módulos partilhados, contextos, hooks e utilitários surgem quando existir reutilização concreta. Os dados fictícios ficam em fixtures separadas da lógica, reutilizáveis em desenvolvimento e testes.

## Dados e sincronização previstos

O Firebase Authentication identifica o cliente, o Firestore disponibiliza planos e registos autorizados e o Firebase Storage aloja as demonstrações. O SQLite disponibiliza os planos já descarregados e guarda cada registo de treino e a respetiva operação pendente na mesma transação.

Após recuperar a ligação e confirmar a sessão, a sincronização tenta enviar operações pendentes com identificadores estáveis. A operação só fica concluída após confirmação do servidor. Repetições devem produzir o mesmo estado remoto. Conflitos devem seguir regras explícitas por tipo de dado, mantendo registos pendentes até à resolução. A cache e a fila ficam isoladas por conta. A troca de conta deve impedir o acesso aos dados da sessão anterior.

As integrações, o esquema e os contratos devem ser introduzidos com os primeiros fluxos que os utilizem. As fases e os critérios de conclusão estão no [roadmap](roadmap.md).
