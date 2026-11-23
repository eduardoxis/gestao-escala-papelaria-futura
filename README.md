# Gestão Escala Papelaria Futura

Aplicativo independente da Papelaria Futura, contendo apenas gestão de escalas, equipe e contratos, modelos de turno, cobertura, instrumentos coletivos, histórico, impressão e Calendário da Loja. Inclui login, recuperação de senha, consulta individual do colaborador e backup dessas áreas.

## Primeira instalação do projeto completo

1. Extraia o ZIP e abra a pasta `gestao-escala-papelaria-futura`. Não abra `index.html` diretamente.
2. Instale Node.js 24 com npm e execute **INSTALAR.cmd**. Ele instala as versões do `package-lock.json` e cria `.env.local` a partir do modelo, sem substituir um arquivo existente.
3. Preencha a credencial do Firebase em `.env.local`, conforme as instruções abaixo. A credencial não acompanha o pacote.
4. Execute **VERIFICAR.cmd** para conferir a configuração sem exibir segredos.
5. Execute **INICIAR.cmd** e acesse **http://127.0.0.1:4173**.

O pacote inclui todo o código, APIs, estilos, imagens, dados oficiais iniciais, testes e instruções de publicação. As dependências são instaladas no computador de destino; contas, senhas, chave privada e dados privados do banco não são distribuídos no ZIP. O arquivo `MANIFESTO.json` dentro do pacote registra os arquivos e seus hashes SHA-256 para conferência.

Para gerar outro pacote pelo PowerShell, na pasta do projeto execute `./tools/empacotar.ps1 -Destino C:/caminho/gestao-escala-papelaria-futura.zip`. O destino deve ser novo; o empacotador não sobrescreve um ZIP existente.

## Contas e dados existentes

O novo site utiliza inicialmente o Firebase **papelaria-futura** e as coleções de escalas já existentes. Assim, as contas, vínculos, publicações e decisões de feriados continuam disponíveis. A separação é de código, site e publicação: o banco e a cota do Firebase continuam compartilhados. Nenhuma coleção foi apagada ou migrada.

Administradores (`admin`) e gestores (`gestor_escalas`) gerenciam a equipe e as publicações. Os demais usuários veem apenas a própria escala publicada, conforme o UID vinculado no cadastro da equipe. O servidor verifica a permissão a cada operação. O perfil deve existir em `usuarios/{uid}` e estar ativo. Não há cadastro público nem elevação de permissões pelo navegador.

Os responsáveis já cadastrados continuam com os mesmos papéis. Para autorizar outro gestor, um administrador pode atribuir o papel `gestor_escalas` no cadastro de usuários existente ou no Firebase Console. Não crie uma senha administrativa fixa no código.

## Abrir no computador

Com Node.js 24 e as dependências instaladas (`npm ci`), abra `INICIAR.cmd` ou execute `npm start` nesta pasta. Acesse **http://127.0.0.1:4173**. O servidor atende o aplicativo e suas APIs reais no mesmo endereço e aceita conexões somente neste computador. Para encerrar, use Ctrl+C no terminal.

Para as consultas autenticadas, configure `FIREBASE_SERVICE_ACCOUNT_JSON` no ambiente ou em um arquivo local `.env.local`, com o JSON completo da conta de serviço em uma única linha entre aspas simples. Esse arquivo é ignorado pelo Git e não é servido pelo aplicativo. Sem essa configuração, é possível abrir a tela de entrada, mas o servidor informa que falta configurar o acesso aos dados. A instalação local não usa dados fictícios: após a configuração, as alterações afetam o Firebase existente. Não coloque a chave nos arquivos JavaScript do navegador.

O cron de feriados é executado pela Vercel após publicação. Localmente, o gestor pode usar Atualizar agora no calendário.

## Publicar separadamente

1. Crie um repositório próprio para esta pasta e importe-o como **outro projeto da Vercel**. Não substitua o repositório ou projeto de vendas. Use a raiz desta pasta como diretório do novo site, preset Other, sem comando de build. A instalação das dependências usa `package-lock.json`.
2. Configure `FIREBASE_SERVICE_ACCOUNT_JSON`, conta de serviço do Firebase papelaria-futura, somente no ambiente de servidor da Vercel. Configure `CRON_SECRET` aleatório para o agendamento diário de feriados. Nenhum segredo acompanha este projeto.
3. Cadastre o novo domínio em Firebase Authentication → Configurações → Domínios autorizados. O login é por e-mail e senha já cadastrados.
4. Preserve as regras atuais do Firebase compartilhado. As APIs usam Firebase Admin após verificar o token e a permissão; o navegador não escreve diretamente nas coleções de escalas. **Não publique regras que substituam as permissões do sistema de vendas.**
5. O índice de versões necessário está em `firebase/firestore.indexes.json`. Se já foi criado, mantenha-o. Se faltar, crie somente esse índice no console, preservando os demais índices do projeto compartilhado.
6. Faça o deploy do novo site e entre. O botão Baixar backup fica disponível ao gestor; exporta apenas as 13 coleções de escalas e calendário, com paginação e preservação dos tipos. Não inclui outras áreas nem contas/senhas do Authentication.

O site principal perdeu o menu, a página, as APIs, o cron, os estilos e o código de escalas. Seu backup completo ainda pode incluir os registros históricos no banco compartilhado; isso só ocorre quando um administrador solicita uma exportação completa.

## Verificação

Instale as dependências com Node 24 e npm: `npm ci`. Execute:

```text
node --test --test-isolation=none tests/*.test.mjs
node tests/feriados-inicializacao-check.mjs
node tests/interface-check.mjs
```

O teste de interface usa Chrome e um banco em memória: login, restauração após recarregar, arrastar/copiar, publicação, impressão, calendário 30/11/2026 das 08:00 às 13:00, cobertura de 300 minutos, telas de celular e logout. Não conecta ao Firebase de produção. O teste de inicialização simula o leitor de PDF indisponível sem derrubar as APIs.

Os detalhes do motor e das fontes oficiais estão em [Gestão de Escalas](docs/ESCALAS.md) e [Calendário da Loja](docs/FERIADOS.md). O banco de feriados registra fontes pendentes sem inventar autorizações. Compensação 2× é prevista sobre as horas líquidas; banco 2:1 exige a cláusula aplicável. Não há lançamento automático em folha ou ponto.

Este projeto foi preparado e testado localmente. Ainda é necessário criar o repositório remoto e configurar seu novo projeto da Vercel para disponibilizá-lo na internet.
