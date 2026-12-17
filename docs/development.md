# Desenvolvimento

## Ambiente

Usa Node.js 22 LTS a partir da versão 22.13, npm e Git. Depois de clonar o repositório, corre `npm ci` na raiz. A app inclui o URL e a Publishable Key do MoveUpConnect em `src/services/supabase/config.ts`, disponíveis em todas as cópias do repositório e nas compilações. As contas são criadas e aprovadas pelo administrador do projeto; o registo público está desativado.

Para usar outro projeto autorizado, copia `.env.example` para `.env`, descomenta e preenche `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. A variável anterior `EXPO_PUBLIC_SUPABASE_KEY` continua a ser aceite quando a nova está ausente. Uma substituição exige os dois valores para evitar misturar projetos. O `.env` está excluído do Git. Depois de alterar os valores, recarrega completamente a app. Se o Metro já estava aberto quando criaste o `.env`, reinicia-o com `npm start -- --clear`. As compilações incluem os valores disponíveis no momento de gerar o bundle e precisam de uma nova compilação ou atualização para receber alterações.

| Comando | Utilização |
| --- | --- |
| `npm start` | Abrir o Expo Go através do túnel oficial do Expo. |
| `npm run start:expo` | Executar o mesmo comando que `npm start`. |
| `npm run start:lan` | Usar o Expo Go quando o computador e o telemóvel partilham a mesma rede. |
| `npm run start:ngrok` | Usar o túnel ngrok quando o túnel oficial estiver indisponível. |
| `npm run android` | Abrir num emulador Android configurado pelo Android Studio. |
| `npm run ios` | Abrir no simulador iOS em macOS com Xcode. |
| `npm run typecheck` | Validar TypeScript em modo estrito. |
| `npm run lint` | Executar ESLint. |
| `npx expo-doctor` | Diagnosticar a configuração e as dependências. |

Na primeira utilização em cada computador, corre `npx expo login` e inicia sessão numa conta Expo. O Expo CLI e o ngrok são instalados por `npm ci` na raiz do projeto.

Instala uma versão do Expo Go compatível com o SDK 58 no telemóvel. Corre `npm start` e lê o QR com o Expo Go no Android ou com a Câmara no iPhone. No iPhone, inicia sessão no Expo Go com a mesma conta do Expo CLI. Mantém o Metro em execução durante o teste e usa o QR da sessão atual. O túnel requer acesso à Internet nos dois dispositivos. Se a rede bloquear o túnel, usa outra rede ou liga ambos os dispositivos à mesma rede e corre `npm run start:lan`. Consulta a [referência do SDK 58](https://docs.expo.dev/versions/v58.0.0/) e o [guia de ligação do Expo](https://docs.expo.dev/troubleshooting/development-server-connection/).

Para testar uma alteração que dependa de módulos nativos ausentes do Expo Go, usa uma compilação de desenvolvimento.

As migrations e a configuração local ficam em `supabase/`. `npx supabase config validate` confirma o TOML sem contactar o projeto remoto. Para testar o stack completo, instala Docker e consulta o [procedimento Supabase](supabase.md). `npm test` executa também PostgreSQL em memória (PGlite), sem Docker.

## Compilação Android e iOS prevista

1. Validar com a equipa o projeto e a conta Expo, os identificadores de Android e iOS e a titularidade das assinaturas. Integrar os ícones e demais recursos oficiais após autorização.
2. Autenticar com `npx eas-cli@latest login` e configurar o projeto com `npx eas-cli@latest build:configure`. Definir perfis de distribuição interna e produção em `eas.json`.
3. Compilar para testes internos com `npx eas-cli@latest build --platform android --profile preview` e `npx eas-cli@latest build --platform ios --profile preview` após configurar os perfis. A instalação em iOS requer o provisionamento adequado.
4. Validar em dispositivos reais. Após aprovação e configuração das contas das lojas, criar as compilações de produção e tratar a submissão numa entrega própria.

Os projetos `android/` e `ios/` são gerados pelo Expo a partir da configuração e dos plugins. A app só suporta Android e iOS; não há alvo Expo Web nem interface para PC. Consulta o [guia de EAS Build](https://docs.expo.dev/build/setup/).
