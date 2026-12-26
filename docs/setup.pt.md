# Montar um blogue, passo a passo

Do zero a um blogue a funcionar, com a sua própria administração. English version: [setup.md](setup.md).

No fim tens:

- um **repositório** no GitHub que guarda os teus textos, imagens e definições,
- um **site público**, servido como ficheiros estáticos,
- uma **administração** num segundo endereço, onde escreves e carregas ficheiros.

Os passos usam o GitHub para o repositório e a Vercel para o alojamento, ambos no plano gratuito. A única coisa que custa dinheiro é um domínio próprio, e é opcional. Outros serviços de alojamento também servem: o site público são simples ficheiros estáticos, a administração precisa de um serviço que execute Node.

Conta com cerca de uma hora. Para a parte 2 e a parte 3 tens de estar à vontade com um terminal; tudo o que vem depois acontece no navegador.

Os nomes de botões e menus aparecem aqui tal como o GitHub e a Vercel os mostram em inglês.

## O que precisas

| | Para quê |
|---|---|
| Um computador com [Node.js](https://nodejs.org) 22.5 ou posterior e [Git](https://git-scm.com) | criar o blogue e experimentá-lo localmente |
| Um endereço de e-mail | as duas contas |
| Opcional: a exportação de um blogue WordPress | trazer um blogue existente (parte 3) |

Verifica os dois programas num terminal:

```bash
node --version
git --version
```

## Parte 1: A conta do GitHub

1. Abre <https://github.com/signup> e cria uma conta. O nome da conta aparece no endereço do teu repositório, não no blogue.
2. Confirma o endereço de e-mail.
3. Ativa a autenticação de dois fatores («Settings» → «Password and authentication»). Quem entrar nesta conta pode alterar o blogue.

Se várias pessoas escreverem para o blogue, cada uma precisa de uma conta própria. São convidadas na parte 7.

## Parte 2: Criar o blogue no teu computador

1. Obtém o software e instala os seus pacotes:

   ```bash
   git clone <endereço deste repositório> blog
   cd blog
   npm install
   ```

2. Cria o teu blogue. O nome é apenas o nome da pasta; usa letras minúsculas, algarismos e hífenes:

   ```bash
   node scripts/site.mjs new myblog
   ```

   Isto cria `sites/myblog` com tudo o que um blogue precisa, preenchido com o conteúdo de exemplo.

3. Inicia-o:

   ```bash
   npm run dev -- myblog
   ```

   O blogue está em <http://localhost:3200>, a administração em <http://localhost:3200/admin>. Enquanto não houver um repositório configurado, a administração só mostra o conteúdo e não guarda. Para o servidor com Ctrl+C.

4. Torna-o teu, em `sites/myblog`:

   | Ficheiro | O que alterar |
   |---|---|
   | `content/settings.yml` | título, subtítulo, menu, canais, rodapé. Deixa `url` vazio até saberes o endereço do site (parte 5). |
   | `nuxt.config.ts` | `defaultLocale`: a língua do blogue (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | imagem de cabeçalho e ícone; os seus caminhos estão em `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | apaga os exemplos que não queres |

   O README do software descreve cada ficheiro e cada campo.

## Parte 3 (opcional): Trazer um blogue WordPress

1. No WordPress: «Ferramentas» → «Exportar» → «Todo o conteúdo» → «Descarregar ficheiro de exportação». Recebes um ficheiro XML.
2. Copia a pasta `wp-content/uploads` do servidor do blogue antigo para o teu computador (por SFTP ou através do gestor de ficheiros do teu serviço de alojamento). Sem ela os textos são importados, mas as imagens continuam a apontar para o blogue antigo.
3. Remove os artigos e as páginas de exemplo (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), a não ser que os queiras manter.
4. Vê primeiro o que aconteceria e depois importa:

   ```bash
   node scripts/site.mjs import myblog caminho/para/export.xml --uploads caminho/para/uploads --dry-run
   node scripts/site.mjs import myblog caminho/para/export.xml --uploads caminho/para/uploads
   ```

O que a importação faz:

- Os artigos e as páginas passam a ser ficheiros Markdown. Um artigo mantém o seu número; o seu novo endereço é `/<número>/<slug>/`. As ligações entre os teus artigos, para páginas, categorias e etiquetas são reescritas com os novos endereços.
- Os rascunhos e as entradas privadas e agendadas passam a ser rascunhos. Os artigos fixos passam a ser artigos afixados.
- As categorias mantêm a sua árvore (`content/categories.yml`); as etiquetas são trazidas tal como estão.
- Cada ficheiro da biblioteca multimédia é copiado para `public/uploads/<ano>/<mês>/`. JPEG, PNG e WebP são convertidos para AVIF e recebem versões mais estreitas para ecrãs pequenos, exatamente como acontece num carregamento na administração. Com `--keep-originals` os ficheiros ficam no seu formato e só recebem as versões mais estreitas.
- As miniaturas que o WordPress gerou (`foto-300x200.jpg`) não são trazidas; as referências a elas levam ao original. Se um original tiver desaparecido, a miniatura mais larga ocupa o seu lugar.
- Nada do que já existe é substituído. Se a execução for interrompida, volta a iniciá-la: continua onde parou. Com milhares de imagens a conversão demora algum tempo.

O que não faz:

- Comentários, utilizadores, menus, widgets e definições do tema não são importados. Constrói o menu em `content/settings.yml` e a barra lateral em `content/sidebar/`.
- Os shortcodes de plugins (formulários, sliders e semelhantes) ficam no texto tal como estão. `[caption]` e `[gallery]` são convertidos.
- Os leitores incorporados passam a ser uma simples ligação para o vídeo.

Depois lê `sites/myblog/.data/import-report.txt`: lista os ficheiros em falta, os textos com shortcodes que sobraram e tudo o que foi ignorado. A seguir inicia o blogue (`npm run dev -- myblog`) e percorre-o.

Se o blogue antigo tinha um esquema de endereços diferente de `/<número>/<slug>/`, as ligações antigas de outros sites deixam de encontrar os artigos. Os redirecionamentos para elas são assunto do serviço de alojamento (na Vercel: `redirects` em `vercel.json`).

## Parte 4: Pôr o blogue no seu próprio repositório

O teu blogue e o software são repositórios separados. O software ignora tudo o que está em `sites/` exceto o exemplo, por isso `sites/myblog` pode ser um repositório próprio.

1. No GitHub: «+» → «New repository». Dá-lhe um nome, escolhe **Private** ou Public e cria-o **sem** README, `.gitignore` nem licença. Um repositório privado guarda só para ti os rascunhos e o histórico dos teus textos.
2. Num terminal:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Início do blogue"
   git remote add origin https://github.com/<conta>/<repositório>.git
   git push -u origin main
   ```

   No primeiro push, o Git pede que inicies sessão. Do lado do GitHub isso é uma janela do navegador ou um token de acesso pessoal, não a tua palavra-passe.

Um repositório no GitHub deve ficar abaixo de cerca de 1 GB, e um ficheiro individual abaixo de 100 MB. Um blogue com muitos milhares de imagens pode chegar lá; `--keep-originals` torna-o maior.

## Parte 5: O site público na Vercel

1. Abre <https://vercel.com/signup>, escolhe o plano **Hobby** e «Continue with GitHub». Permite que a Vercel veja o repositório do teu blogue (só esse é necessário).
2. «Add New…» → «Project» → importa o repositório do blogue.
3. Antes da primeira implementação, define:

   | Definição | Valor |
   |---|---|
   | Project Name | por exemplo `myblog`; passa a fazer parte do endereço |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = o endereço do repositório do software (aquele que clonaste na parte 2) |

4. «Deploy». A compilação vai buscar o software, constrói o teu blogue com ele e demora alguns minutos; um blogue importado grande demora mais.
5. O site está agora em `https://<nome do projeto>.vercel.app`. Introduz esse endereço como `url` em `content/settings.yml`, faz commit e push. As páginas precisam dele para o seu endereço canónico e para as imagens mostradas quando uma ligação é partilhada.
6. «Settings» → «Git» → «Ignored Build Step» → «Custom»: `node ignore-build.mjs`. A partir daí, guardar um rascunho ou carregar uma imagem já não volta a compilar o site.

Agora cada push para `main` publica. É também assim que a administração publica: guardar lá é um commit.

## Parte 6: A GitHub App para iniciar sessão

A administração identifica as pessoas através do GitHub e guarda com as permissões delas. Para isso precisa de uma GitHub App, criada uma única vez na conta a que pertence o repositório do blogue.

Decide primeiro o endereço da administração: o nome de projeto que lhe vais dar na parte 7, por exemplo `myblog-admin`, dá `https://myblog-admin.vercel.app`. Escolhe um nome que não aponte para o blogue se não quiseres que os dois sejam associados.

1. No GitHub: a tua imagem → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: qualquer nome que esteja livre. «Homepage URL»: o endereço do teu blogue.
3. «Callback URL»: `https://<endereço da administração>/auth/github`. Para o desenvolvimento acrescenta um segundo: `http://localhost:3200/auth/github`.
4. Deixa «Expire user authorization tokens» ativado.
5. «Webhook»: desativa «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**. Mais nada.
7. «Where can this GitHub App be installed?»: «Only on this account». Cria a app.
8. Na página da app, anota o **Client ID**, depois «Generate a new client secret» e copia o segredo de imediato; só é mostrado uma vez.
9. «Install App» → instala-a para a tua conta, «Only select repositories» → o repositório do blogue.

## Parte 7: A administração na Vercel

Um segundo projeto na Vercel, a partir do mesmo repositório.

1. «Add New…» → «Project» → importa outra vez o repositório do blogue.
2. Define:

   | Definição | Valor |
   |---|---|
   | Project Name | o nome que escolheste na parte 6, por exemplo `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | deixa vazio |

3. Variáveis de ambiente:

   | Variável | Valor |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | o endereço do repositório do software |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<conta>/<repositório>` do teu blogue |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | o Client ID da GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | o client secret da GitHub App |
   | `NUXT_SESSION_PASSWORD` | uma cadeia aleatória de pelo menos 32 caracteres |
   | `NUXT_APP_SECRET` | outra cadeia aleatória de pelo menos 32 caracteres |

   Uma cadeia aleatória obtém-se com `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Executa-o duas vezes, para que as duas sejam diferentes.

4. «Deploy».
5. «Settings» → «Git» → «Ignored Build Step» → «Custom»:

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   A administração lê e escreve os textos diretamente no GitHub e não precisa de ser compilada de novo quando guardas.

6. Abre `https://<endereço da administração>/admin` e inicia sessão com o GitHub. Entra quem puder escrever no repositório do blogue.

**Mais pessoas a escrever:** no repositório do blogue, «Settings» → «Collaborators» → «Add people». Iniciam sessão na administração com a sua própria conta do GitHub. `NUXT_EDITOR_ALLOWED_USERS` (nomes de conta, separados por vírgulas) restringe ainda mais o acesso.

## Parte 8: Verificar que tudo funciona

| Verificação | Resultado esperado |
|---|---|
| Abrir o site público | os teus artigos, imagem de cabeçalho, menu |
| Procurar uma palavra do meio de um artigo | o artigo é encontrado |
| Iniciar sessão na administração | a lista de artigos |
| Criar um artigo como rascunho e guardar | um commit no repositório; o site público não muda e não é compilado de novo |
| Publicá-lo | a Vercel compila; alguns minutos depois o artigo está no site |
| Carregar uma imagem na biblioteca multimédia | a imagem aparece lá, como AVIF |
| Procurar na administração | encontra artigos publicados e rascunhos |

## Parte 9 (opcional): Um domínio próprio

1. Regista um domínio num agente de registo à tua escolha.
2. No projeto da Vercel do site público: «Settings» → «Domains» → adiciona o domínio. A Vercel mostra os registos DNS a introduzir no agente de registo.
3. Quando o domínio responder, muda `url` em `content/settings.yml` para ele, faz commit e push.
4. Remove o endereço `.vercel.app` de «Domains» se não quiseres que o blogue esteja acessível por dois endereços.

A administração pode manter o seu endereço `.vercel.app`. Se o mudares, muda também o Callback URL na GitHub App.

## Mantê-lo atualizado

- **Nova versão do software:** o site público recebe-a na sua próxima compilação. A administração não é compilada de novo por si só: no seu projeto da Vercel, abre a implementação mais recente → «Redeploy». A administração dá por uma nova versão sozinha: quem tiver sessão iniciada vê um aviso com um botão. O botão escreve o novo estado em `software.json` do teu blogue, e esse commit volta a compilar a administração; por isso o ficheiro tem de constar da lista do seu «Ignored Build Step» (parte 7).
- **Trabalhar localmente:** mantém o clone do software e o teu blogue dentro de `sites/`. `git pull` em ambos. Para iniciar sessão localmente, copia `.env.example` do teu blogue para `.env` e preenche-o.
- **Um aspeto próprio:** copia `themes/default` do software para o teu blogue como `theme/` e indica-o em `nuxt.config.ts` (o comentário que lá está explica como). A secção «Creating a theme» do README lista o que um tema fornece.

## Quando algo corre mal

| O que vês | Causa |
|---|---|
| A compilação falha com «BLOG_SOFTWARE_REPO is missing» | a variável de ambiente não está definida nesse projeto da Vercel |
| O início de sessão termina com «redirect_uri is not associated with this application» | o Callback URL na GitHub App não é exatamente `https://<endereço da administração>/auth/github` |
| Todas as páginas da administração mostram um erro do servidor, o registo diz `appSecret is not set` | falta `NUXT_APP_SECRET` |
| «Not allowed» ao carregar os artigos | `NUXT_PUBLIC_EDITOR_REPOSITORY` indica um repositório diferente daquele para o qual a GitHub App está instalada, ou a conta não pode escrever nele |
| Os artigos não carregam na administração depois de acrescentar `trailingSlash` a `vercel.json` | remove-o: também redireciona os pedidos que a administração envia ao GitHub |
| Uma imagem acabada de carregar responde com 404 no site público | fica em linha com a próxima compilação, ou seja, quando algo publicado a usar |
| A pesquisa da administração diz que o índice não está disponível | `url` em `settings.yml` está vazio ou errado, ou o site público não foi compilado desde então |
