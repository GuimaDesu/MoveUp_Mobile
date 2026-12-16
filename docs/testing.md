# Testes e desempenho

## Validação da base

Executar `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` e `npx expo-doctor`. A integração contínua corre a instalação, a análise estática e os testes que verificam treino, preferências, navegação e migrations PostgreSQL em memória. Os testes PGlite usam contas fictícias e cobrem RLS, privilégios, reservas, mensagens, histórico e Storage; o stack Supabase completo ainda exige testes próprios.

Para o teste em dispositivo, iniciar o Metro e abrir a app no Expo Go compatível com o SDK 58. Entrar com uma conta de teste ativa, confirmar o tutorial apenas no primeiro acesso, percorrer Início, Acompanhamento, Aulas, Treino e Perfil, registar uma atividade manual e terminar sessão. Quando existirem plano e equipamento publicados, iniciar um treino, registar séries e ler um QR físico. Repetir em Android e iOS com ecrãs pequenos, texto ampliado e leitor de ecrã. Registar modelo, versão do sistema, tipo de compilação e resultado. O catálogo e as aulas podem apresentar estados vazios até serem publicados pelo ginásio; as séries offline ainda não fazem parte do fluxo real.

## Conta de teste com dados fictícios

1. Usa apenas um projeto de teste e uma conta de teste ativa com papel `member`.
2. Aplica a migration `202612160007_test_data_scope.sql`. No SQL Editor, executa `BEGIN; SET LOCAL moveup.test_member_id = '<UUID da conta>';`, o conteúdo de `supabase/seed-test-member.sql` e `COMMIT;` na mesma sessão.
3. Confirma que o primeiro acesso continua a mostrar o tutorial. Depois percorre Início, Acompanhamento, Aulas, Treino e Perfil. O seed inclui três planos, cinco exercícios, três QR de equipamento, três aulas futuras, uma reserva, duas sessões concluídas, quatro entradas, uma nota e um comunicado individual.
4. Reserva uma aula de teste, regista uma série e conclui o treino. Confirma as alterações na conta e termina sessão.
5. Os registos pessoais pertencem apenas à conta indicada. Confirma que as linhas `TESTE` não aparecem noutras contas ativas.

## Cobertura prevista

| Área | Cenários |
| --- | --- |
| Funcional | Autenticação e recuperação, autorização do plano, registo de treino, temporizador, histórico e evolução. |
| Compatibilidade | Plataforma, tamanhos de ecrã, áreas seguras, escalas de texto, TalkBack e VoiceOver. Confirmar os requisitos mínimos do SDK adotado. |
| Offline | Abrir um plano já descarregado em modo de avião, registar séries, fechar e reabrir a aplicação e confirmar persistência. Testar reconexão, erros remotos, duplicados, conflitos e mudança de conta. |
| Segurança | Isolamento por RLS PostgreSQL e Storage, privilégios SQL, RPCs, validação de escritas, cache por utilizador e ausência de dados pessoais nos logs. |
| Desempenho | Abertura a frio, mudança de exercício, fluidez, tamanho instalado, memória, bateria e tráfego de rede. |

## Metas de desempenho

Medir em compilações de distribuição e em dispositivos de referência, incluindo Android de baixo desempenho. Procurar uma abertura a frio de cerca de dois segundos até ao primeiro ecrã utilizável, fluidez próxima de 60 FPS, tamanho de instalação reduzido e transições rápidas entre exercícios. Os fluxos essenciais de treino devem funcionar offline. Estas metas dependem de medição e preservam a segurança e a estabilidade.

Privilegiar componentes nativos, listas virtualizadas quando o volume justificar, carregamento progressivo, imagens e vídeos otimizados, poucas animações e cache local. Evitar renderizações, WebViews e pedidos de rede desnecessários. Medir o tamanho e o consumo de memória, bateria e dados antes de definir limites por plataforma.
