# Desenvolvimento

## Ambiente

Usa Node.js 22 LTS a partir da versão 22.13, npm e Git. Depois de clonar o repositório, corre `npm ci` na raiz. O ecrã atual pode ser executado sem ficheiro `.env`. O ficheiro `.env.example` indica as futuras variáveis públicas do cliente Firebase.

| Comando | Utilização |
| --- | --- |
| `npm start` | Iniciar o Metro via túnel ngrok para usar o Expo Go em redes diferentes. |
| `npm run start:expo` | Usar o túnel Expo oficial; requer sessão iniciada com `npx expo login`. |
| `npm start -- --lan` | Iniciar em rede local quando computador e telemóvel partilham a mesma rede. |
| `npm run start:ngrok` | Iniciar explicitamente pelo ngrok; equivalente a `npm start`. |
| `npm run android` | Abrir num emulador Android configurado pelo Android Studio. |
| `npm run ios` | Abrir no simulador iOS em macOS com Xcode. |
| `npm run web` | Pré-visualização de desenvolvimento no navegador. |
| `npm run typecheck` | Validar TypeScript em modo estrito. |
| `npm run lint` | Executar ESLint através do Expo CLI. |
| `npx expo-doctor` | Diagnosticar a configuração e as dependências. |

Num dispositivo real, instala um Expo Go compatível com o SDK 58 e usa o QR apresentado pelo Metro. `npm start` usa o túnel ngrok, por isso o computador e o telemóvel precisam de Internet, mas não da mesma rede nem de uma conta Expo. O túnel é mais lento do que a rede local. Se o Windows indicar que `expo` não é reconhecido, corre `npm ci` na raiz do projeto e tenta novamente. Para testar uma alteração que dependa de módulos nativos ausentes do Expo Go, usa uma compilação de desenvolvimento. Consulta a [referência do SDK 58](https://docs.expo.dev/versions/v58.0.0/) e o [guia de ligação do Expo](https://docs.expo.dev/troubleshooting/development-server-connection/).

## Compilação Android e iOS prevista

1. Validar com a equipa o projeto e a conta Expo, os identificadores de Android e iOS e a titularidade das assinaturas. Integrar os ícones e demais recursos oficiais após autorização.
2. Autenticar com `npx eas-cli@latest login` e configurar o projeto com `npx eas-cli@latest build:configure`. Definir perfis de distribuição interna e produção em `eas.json`.
3. Compilar para testes internos com `npx eas-cli@latest build --platform android --profile preview` e `npx eas-cli@latest build --platform ios --profile preview` após configurar os perfis. A instalação em iOS requer o provisionamento adequado.
4. Validar em dispositivos reais. Após aprovação e configuração das contas das lojas, criar as compilações de produção e tratar a submissão numa entrega própria.

Os projetos `android/` e `ios/` são gerados pelo Expo a partir da configuração e dos plugins. O suporte web permanece disponível para verificações rápidas de desenvolvimento. Os alvos de distribuição são Android e iOS. Consulta o [guia de EAS Build](https://docs.expo.dev/build/setup/).
