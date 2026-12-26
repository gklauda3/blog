# Mettre en place un blog, pas à pas

De zéro à un blog en service, avec sa propre administration. English version: [setup.md](setup.md).

À la fin, vous disposez :

- d’un **dépôt** sur GitHub qui contient vos textes, vos images et vos réglages,
- d’un **site public**, servi sous forme de fichiers statiques,
- d’une **administration** à une seconde adresse, où vous écrivez et téléversez.

Les étapes utilisent GitHub pour le dépôt et Vercel pour l’hébergement, tous deux dans leur offre gratuite. Seul un nom de domaine à vous coûte de l’argent, et il est facultatif. D’autres hébergeurs conviennent aussi ; le site public se compose de simples fichiers statiques, l’administration a besoin d’un hébergeur qui exécute Node.

Prévoyez environ une heure. Vous devez être à l’aise avec un terminal pour les parties 2 et 3 ; tout le reste se passe dans le navigateur.

Les noms des boutons et des menus sont donnés ici tels que GitHub et Vercel les affichent, en anglais.

## Ce qu’il vous faut

| | Pour quoi |
|---|---|
| Un ordinateur avec [Node.js](https://nodejs.org) 22.5 ou plus récent et [Git](https://git-scm.com) | créer le blog et l’essayer en local |
| Une adresse e-mail | les deux comptes |
| Facultatif : l’export d’un blog WordPress | reprendre un blog existant (partie 3) |

Vérifiez les deux programmes dans un terminal :

```bash
node --version
git --version
```

## Partie 1 : Le compte GitHub

1. Ouvrez <https://github.com/signup> et créez un compte. Le nom du compte apparaît dans l’adresse de votre dépôt, pas sur le blog.
2. Confirmez l’adresse e-mail.
3. Activez l’authentification à deux facteurs (« Settings » → « Password and authentication »). Quiconque entre dans ce compte peut modifier le blog.

Si plusieurs personnes écrivent pour le blog, chacune a besoin de son propre compte. Elles sont invitées dans la partie 7.

## Partie 2 : Créer le blog sur votre ordinateur

1. Récupérez le logiciel et installez ses paquets :

   ```bash
   git clone <adresse de ce dépôt> blog
   cd blog
   npm install
   ```

2. Créez votre blog. Le nom n’est que le nom du dossier ; utilisez des lettres minuscules, des chiffres et des traits d’union :

   ```bash
   node scripts/site.mjs new myblog
   ```

   Cela crée `sites/myblog` avec tout ce dont un blog a besoin, rempli avec le contenu d’exemple.

3. Démarrez-le :

   ```bash
   npm run dev -- myblog
   ```

   Le blog se trouve à l’adresse <http://localhost:3200>, l’administration à l’adresse <http://localhost:3200/admin>. Tant qu’aucun dépôt n’est configuré, l’administration se contente d’afficher le contenu et n’enregistre rien. Arrêtez le serveur avec Ctrl+C.

4. Adaptez-le à vos besoins, dans `sites/myblog` :

   | Fichier | Ce qu’il faut modifier |
   |---|---|
   | `content/settings.yml` | titre, sous-titre, menu, canaux, pied de page. Laissez `url` vide jusqu’à ce que vous connaissiez l’adresse du site (partie 5). |
   | `nuxt.config.ts` | `defaultLocale` : la langue du blog (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | image d’en-tête et icône ; leurs chemins figurent dans `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | supprimez les exemples dont vous ne voulez pas |

   Le README du logiciel décrit chaque fichier et chaque champ.

## Partie 3 (facultative) : Reprendre un blog WordPress

1. Dans WordPress : « Outils » → « Exporter » → « Tout le contenu » → « Télécharger le fichier d’export ». Vous obtenez un fichier XML.
2. Copiez le dossier `wp-content/uploads` du serveur de l’ancien blog sur votre ordinateur (par SFTP, ou avec le gestionnaire de fichiers de votre hébergeur). Sans lui, les textes sont importés, mais les images continuent de pointer vers l’ancien blog.
3. Supprimez les articles et les pages d’exemple (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), sauf si vous voulez les garder.
4. Regardez d’abord ce qui se passerait, puis importez :

   ```bash
   node scripts/site.mjs import myblog chemin/vers/export.xml --uploads chemin/vers/uploads --dry-run
   node scripts/site.mjs import myblog chemin/vers/export.xml --uploads chemin/vers/uploads
   ```

Ce que fait l’import :

- Les articles et les pages deviennent des fichiers Markdown. Un article garde son numéro ; sa nouvelle adresse est `/<numéro>/<slug>/`. Les liens entre vos articles, vers les pages, les catégories et les étiquettes sont réécrits vers les nouvelles adresses.
- Les brouillons, les entrées privées et les entrées planifiées deviennent des brouillons. Les articles mis en avant deviennent des articles épinglés.
- Les catégories gardent leur arborescence (`content/categories.yml`) ; les étiquettes sont reprises telles quelles.
- Chaque fichier de la médiathèque est copié dans `public/uploads/<année>/<mois>/`. Les fichiers JPEG, PNG et WebP sont convertis en AVIF et reçoivent des versions plus étroites pour les petits écrans, exactement comme lors d’un téléversement dans l’administration. Avec `--keep-originals`, les fichiers restent dans leur format et reçoivent seulement les versions plus étroites.
- Les miniatures créées par WordPress (`photo-300x200.jpg`) ne sont pas reprises ; les références à ces fichiers mènent à l’original. Si un original a disparu, la miniature la plus large le remplace.
- Rien de ce qui existe n’est écrasé. Si l’exécution est interrompue, relancez-la : elle reprend là où elle s’est arrêtée. Avec des milliers d’images, la conversion prend un certain temps.

Ce qu’il ne fait pas :

- Les commentaires, les utilisateurs, les menus, les widgets et les réglages du thème ne sont pas importés. Construisez le menu dans `content/settings.yml` et la barre latérale sous `content/sidebar/`.
- Les codes courts des extensions (formulaires, diaporamas et autres) restent tels quels dans le texte. `[caption]` et `[gallery]` sont convertis.
- Les lecteurs intégrés deviennent un simple lien vers la vidéo.

Lisez ensuite `sites/myblog/.data/import-report.txt` : ce fichier énumère les fichiers manquants, les textes où il reste des codes courts et tout ce qui a été ignoré. Démarrez ensuite le blog (`npm run dev -- myblog`) et parcourez-le.

Si l’ancien blog avait un autre schéma d’adresses que `/<numéro>/<slug>/`, les anciens liens provenant d’autres sites ne trouveront plus les articles. Les redirections correspondantes relèvent de l’hébergeur (chez Vercel : `redirects` dans `vercel.json`).

## Partie 4 : Placer le blog dans son propre dépôt

Votre blog et le logiciel sont des dépôts distincts. Le logiciel ignore tout ce qui se trouve sous `sites/`, à l’exception de l’exemple ; `sites/myblog` peut donc être un dépôt à part entière.

1. Sur GitHub : « + » → « New repository ». Donnez-lui un nom, choisissez **Private** ou Public, et créez-le **sans** README, `.gitignore` ni licence. Avec un dépôt privé, les brouillons et l’historique de vos textes restent entre vos mains.
2. Dans un terminal :

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Début du blog"
   git remote add origin https://github.com/<compte>/<dépôt>.git
   git push -u origin main
   ```

   Lors du premier push, Git vous demande de vous connecter. Du côté de GitHub, il s’agit d’une fenêtre de navigateur ou d’un jeton d’accès personnel, pas de votre mot de passe.

Un dépôt sur GitHub devrait rester en dessous d’environ 1 Go, et un fichier seul en dessous de 100 Mo. Un blog comptant plusieurs milliers d’images peut atteindre cette limite ; `--keep-originals` le rend plus volumineux.

## Partie 5 : Le site public chez Vercel

1. Ouvrez <https://vercel.com/signup>, choisissez l’offre **Hobby** puis « Continue with GitHub ». Autorisez Vercel à voir le dépôt de votre blog (seul celui-ci est nécessaire).
2. « Add New… » → « Project » → importez le dépôt du blog.
3. Avant le premier déploiement, réglez :

   | Réglage | Valeur |
   |---|---|
   | Project Name | par exemple `myblog` ; il fait partie de l’adresse |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = l’adresse du dépôt du logiciel (celui que vous avez cloné dans la partie 2) |

4. « Deploy ». La construction récupère le logiciel, construit votre blog avec lui et prend quelques minutes ; un grand blog importé prend plus de temps.
5. Le site se trouve maintenant à l’adresse `https://<nom du projet>.vercel.app`. Inscrivez cette adresse comme `url` dans `content/settings.yml`, faites un commit et poussez. Les pages en ont besoin pour leur adresse canonique et pour les images affichées quand un lien est partagé.
6. « Settings » → « Git » → « Ignored Build Step » → « Custom » : `node ignore-build.mjs`. Dès lors, l’enregistrement d’un brouillon ou le téléversement d’une image ne reconstruit plus le site.

Chaque push vers `main` publie désormais. C’est aussi ainsi que l’administration publie : y enregistrer, c’est faire un commit.

## Partie 6 : La GitHub App pour la connexion

L’administration connecte les personnes par GitHub et enregistre avec leurs droits. Elle a besoin pour cela d’une GitHub App, créée une seule fois dans le compte auquel appartient le dépôt du blog.

Décidez d’abord de l’adresse de l’administration : le nom de projet que vous lui donnerez dans la partie 7, par exemple `myblog-admin`, donne `https://myblog-admin.vercel.app`. Choisissez un nom qui ne renvoie pas au blog si vous ne voulez pas que l’on fasse le lien entre les deux.

1. Sur GitHub : votre image → « Settings » → « Developer settings » → « GitHub Apps » → « New GitHub App ».
2. « GitHub App name » : n’importe quel nom libre. « Homepage URL » : l’adresse de votre blog.
3. « Callback URL » : `https://<adresse de l’administration>/auth/github`. Pour le développement, ajoutez-en une seconde : `http://localhost:3200/auth/github`.
4. Laissez « Expire user authorization tokens » activé.
5. « Webhook » : désactivez « Active ».
6. « Permissions » → « Repository permissions » → « Contents » : **Read and write**. Rien d’autre.
7. « Where can this GitHub App be installed? » : « Only on this account ». Créez l’application.
8. Sur la page de l’application, notez le **Client ID**, puis « Generate a new client secret » et copiez aussitôt le secret ; il n’est affiché qu’une seule fois.
9. « Install App » → installez-la pour votre compte, « Only select repositories » → le dépôt du blog.

## Partie 7 : L’administration chez Vercel

Un second projet chez Vercel, à partir du même dépôt.

1. « Add New… » → « Project » → importez de nouveau le dépôt du blog.
2. Réglez :

   | Réglage | Valeur |
   |---|---|
   | Project Name | le nom que vous avez choisi dans la partie 6, par exemple `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | laisser vide |

3. Variables d’environnement :

   | Variable | Valeur |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | l’adresse du dépôt du logiciel |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<compte>/<dépôt>` de votre blog |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | le Client ID de la GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | le client secret de la GitHub App |
   | `NUXT_SESSION_PASSWORD` | une chaîne aléatoire d’au moins 32 caractères |
   | `NUXT_APP_SECRET` | une autre chaîne aléatoire d’au moins 32 caractères |

   Une chaîne aléatoire s’obtient avec `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Exécutez la commande deux fois, pour que les deux chaînes diffèrent.

4. « Deploy ».
5. « Settings » → « Git » → « Ignored Build Step » → « Custom » :

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   L’administration lit et écrit les textes directement chez GitHub et n’a pas besoin d’être reconstruite quand vous enregistrez.

6. Ouvrez `https://<adresse de l’administration>/admin` et connectez-vous avec GitHub. Quiconque peut écrire dans le dépôt du blog y a accès.

**Autres rédacteurs :** dans le dépôt du blog, « Settings » → « Collaborators » → « Add people ». Ils se connectent à l’administration avec leur propre compte GitHub. `NUXT_EDITOR_ALLOWED_USERS` (noms de compte, séparés par des virgules) restreint encore l’accès.

## Partie 8 : Vérifier que tout fonctionne

| Vérification | Résultat attendu |
|---|---|
| Ouvrir le site public | vos articles, l’image d’en-tête, le menu |
| Chercher un mot du milieu d’un article | l’article est trouvé |
| Se connecter à l’administration | la liste des articles |
| Créer un article comme brouillon et enregistrer | un commit dans le dépôt ; le site public ne change pas et n’est pas reconstruit |
| Le publier | Vercel construit ; quelques minutes plus tard, l’article est sur le site |
| Téléverser une image dans la médiathèque | l’image y apparaît, en AVIF |
| Chercher dans l’administration | trouve les articles publiés et les brouillons |

## Partie 9 (facultative) : Un nom de domaine à vous

1. Enregistrez un nom de domaine auprès d’un bureau d’enregistrement de votre choix.
2. Dans le projet Vercel du site public : « Settings » → « Domains » → ajoutez le domaine. Vercel affiche les enregistrements DNS à saisir auprès du bureau d’enregistrement.
3. Quand le domaine répond, remplacez `url` dans `content/settings.yml` par ce domaine, faites un commit et poussez.
4. Retirez l’adresse `.vercel.app` de « Domains » si vous ne voulez pas que le blog soit accessible à deux adresses.

L’administration peut garder son adresse `.vercel.app`. Si vous la changez, changez aussi la Callback URL dans la GitHub App.

## Rester à jour

- **Nouvelle version du logiciel :** le site public la reprend lors de sa prochaine construction. L’administration ne se reconstruit pas d’elle-même : dans son projet Vercel, ouvrez le dernier déploiement → « Redeploy ». L’administration remarque elle-même une nouvelle version : toute personne connectée voit un avis avec un bouton. Le bouton écrit le nouvel état dans `software.json` de votre blog, et ce commit reconstruit l’administration ; le fichier doit donc figurer dans la liste de son « Ignored Build Step » (partie 7).
- **Travailler en local :** gardez le clone du logiciel, et votre blog sous `sites/`. `git pull` dans les deux. Pour vous connecter en local, copiez le fichier `.env.example` de votre blog vers `.env` et remplissez-le.
- **Une apparence à vous :** copiez `themes/default` du logiciel dans votre blog sous le nom `theme/` et indiquez-le dans `nuxt.config.ts` (le commentaire qui s’y trouve explique comment). La section « Creating a theme » du README énumère ce qu’un thème fournit.

## Quand quelque chose ne va pas

| Ce que vous voyez | Cause |
|---|---|
| La construction échoue avec « BLOG_SOFTWARE_REPO is missing » | la variable d’environnement n’est pas définie dans ce projet Vercel |
| La connexion se termine par « redirect_uri is not associated with this application » | la Callback URL dans la GitHub App n’est pas exactement `https://<adresse de l’administration>/auth/github` |
| Chaque page de l’administration affiche une erreur de serveur, le journal indique `appSecret is not set` | `NUXT_APP_SECRET` manque |
| « Not allowed » au chargement des articles | `NUXT_PUBLIC_EDITOR_REPOSITORY` désigne un autre dépôt que celui pour lequel la GitHub App est installée, ou le compte ne peut pas y écrire |
| Les articles ne se chargent plus dans l’administration après l’ajout de `trailingSlash` dans `vercel.json` | retirez-le : il redirige aussi les requêtes que l’administration envoie à GitHub |
| Une image tout juste téléversée répond par 404 sur le site public | elle est mise en ligne avec la prochaine construction, c’est-à-dire quand un contenu publié l’utilise |
| La recherche de l’administration indique que l’index n’est pas disponible | `url` dans `settings.yml` est vide ou erroné, ou le site public n’a pas été construit depuis |
