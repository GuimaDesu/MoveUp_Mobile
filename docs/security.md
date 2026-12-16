# Segurança e privacidade

## Ambiente de desenvolvimento

Usa dados fictícios e projetos Supabase de teste autorizados. Qualquer ligação à base de dados real do ginásio exige autorização prévia. Mantém ficheiros de assinatura, tokens, chaves privadas e contas de serviço fora do Git, dos logs e do código distribuído. As variáveis `EXPO_PUBLIC_*` entram no bundle e servem apenas para a configuração pública do cliente. Em caso de exposição de um segredo, revoga-o ou roda-o e comunica o incidente pelo canal privado.

## Acesso e armazenamento previstos

- Usar Supabase Auth para autenticação e recuperação de palavra-passe. Aplicar RLS e privilégios explícitos no PostgreSQL e políticas em Supabase Storage.
- Negar acessos por omissão. Autorizar leituras e escritas conforme a identidade autenticada, a propriedade do recurso e as atribuições do ginásio. Validar campos, intervalos e alterações a campos protegidos.
- Testar RLS e privilégios no Supabase local com utilizadores fictícios, incluindo pedidos anónimos, acessos cruzados, alterações de propriedade, funções privilegiadas e caminhos de media.
- Separar ambientes e limitar os privilégios de administração. Qualquer operação que use Secret Key ou service_role corre num serviço de confiança.
- Isolar a cache SQLite e as operações pendentes por conta, definir a limpeza ao terminar sessão e considerar a proteção local necessária para os dados que persistem. Evitar dados pessoais em notificações, telemetria e relatórios de erro.

Consulta o [desenho de segurança Supabase](supabase.md) e a [documentação RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Estado da integração

As sete migrations foram aplicadas ao projeto remoto em 16/12/2026. A última limita o catálogo e as aulas identificados como `TESTE` às contas registadas para testes. Os testes PGlite exercitam regras PostgreSQL com contas fictícias; um login real confirmou a leitura do perfil e da função do próprio utilizador. Storage HTTP, Realtime e uploads ainda não foram testados no stack completo. As políticas de Storage deixam a escrita bloqueada até existir validação dos bytes dos ficheiros num backend de confiança. A cache SQLite para contas reais ainda não foi ligada, pelo que dados de saúde não são guardados nela nesta fase.

## RGPD

Antes de tratar dados reais, documentar com o ginásio quem é responsável pelo tratamento, as finalidades, a base de licitude, os dados estritamente necessários, os prazos de conservação e as medidas de proteção. Definir como prestar informação aos clientes e responder a pedidos de exercício de direitos. Avaliar se algum dado recolhido revela informação sobre saúde e que requisitos adicionais se aplicam. Referência oficial no [Regulamento Geral sobre a Proteção de Dados](https://eur-lex.europa.eu/eli/reg/2016/679/oj).
