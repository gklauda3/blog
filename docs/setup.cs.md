# Založení blogu krok za krokem

Od nuly k běžícímu blogu s vlastní administrací. English version: [setup.md](setup.md).

Na konci máš:

- **repozitář** na GitHubu, ve kterém jsou tvoje texty, obrázky a nastavení,
- **veřejný web**, doručovaný jako statické soubory,
- **administraci** na druhé adrese, kde píšeš a nahráváš soubory.

Kroky používají GitHub pro repozitář a Vercel pro hosting, obojí v bezplatném tarifu. Peníze stojí jen vlastní doména, a ta je volitelná. Jiné hostingy fungují také: veřejný web jsou obyčejné statické soubory, administrace potřebuje hosting, který spouští Node.

Počítej zhruba s hodinou. V části 2 a 3 bys měl umět pracovat s terminálem; všechno další se odehrává v prohlížeči.

Názvy tlačítek a nabídek jsou tu uvedeny tak, jak je GitHub a Vercel zobrazují v angličtině.

## Co potřebuješ

| | K čemu |
|---|---|
| Počítač s [Node.js](https://nodejs.org) 22.5 nebo novějším a s [Gitem](https://git-scm.com) | vytvoření blogu a jeho vyzkoušení na vlastním počítači |
| E-mailovou adresu | dva účty |
| Volitelně: export blogu z WordPressu | převzetí existujícího blogu (část 3) |

Ověř oba programy v terminálu:

```bash
node --version
git --version
```

## Část 1: Účet na GitHubu

1. Otevři <https://github.com/signup> a vytvoř si účet. Název účtu se objeví v adrese tvého repozitáře, ne na blogu.
2. Potvrď e-mailovou adresu.
3. Zapni dvoufázové ověření („Settings“ → „Password and authentication“). Kdo se dostane do tohoto účtu, může blog měnit.

Pokud pro blog píše víc lidí, každý z nich potřebuje vlastní účet. Pozveš je v části 7.

## Část 2: Vytvoř blog na svém počítači

1. Stáhni software a nainstaluj jeho balíčky:

   ```bash
   git clone <adresa tohoto repozitáře> blog
   cd blog
   npm install
   ```

2. Vytvoř svůj blog. Název je jen název složky; použij malá písmena, číslice a spojovníky:

   ```bash
   node scripts/site.mjs new myblog
   ```

   Vznikne `sites/myblog` se vším, co blog potřebuje, naplněný ukázkovým obsahem.

3. Spusť ho:

   ```bash
   npm run dev -- myblog
   ```

   Blog je na adrese <http://localhost:3200>, administrace na <http://localhost:3200/admin>. Dokud není nastavený repozitář, administrace obsah jen zobrazuje a neukládá. Server zastavíš klávesami Ctrl+C.

4. Přizpůsob si ho, v `sites/myblog`:

   | Soubor | Co změnit |
   |---|---|
   | `content/settings.yml` | název, podtitul, nabídka, kanály, patička. Pole `url` nech prázdné, dokud neznáš adresu webu (část 5). |
   | `nuxt.config.ts` | `defaultLocale`: jazyk blogu (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | obrázek v záhlaví a ikona; jejich cesty jsou v `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | smaž ukázky, které nechceš |

   README softwaru popisuje každý soubor a každé pole.

## Část 3 (volitelně): Převezmi blog z WordPressu

1. Ve WordPressu: „Nástroje“ → „Export“ → „Veškerý obsah“ → „Stáhnout soubor s exportem“. Dostaneš jeden soubor XML.
2. Zkopíruj složku `wp-content/uploads` ze serveru starého blogu na svůj počítač (přes SFTP nebo přes správce souborů svého hostingu). Bez ní se texty naimportují, ale obrázky budou dál odkazovat na starý blog.
3. Odstraň ukázkové příspěvky a stránky (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), pokud si je nechceš nechat.
4. Nejdřív se podívej, co by se stalo, a pak importuj:

   ```bash
   node scripts/site.mjs import myblog cesta/k/export.xml --uploads cesta/k/uploads --dry-run
   node scripts/site.mjs import myblog cesta/k/export.xml --uploads cesta/k/uploads
   ```

Co import dělá:

- Z příspěvků a stránek se stanou soubory Markdown. Příspěvek si ponechá své číslo; jeho nová adresa je `/<číslo>/<slug>/`. Odkazy mezi tvými příspěvky, na stránky, rubriky a štítky se přepíšou na nové adresy.
- Koncepty, soukromé a naplánované položky se stanou koncepty. Z přilepených příspěvků se stanou připnuté příspěvky.
- Rubriky si ponechají svůj strom (`content/categories.yml`); štítky se převezmou tak, jak jsou.
- Každý soubor z knihovny médií se zkopíruje do `public/uploads/<rok>/<měsíc>/`. Soubory JPEG, PNG a WebP se převedou do AVIF a dostanou užší verze pro malé obrazovky, přesně jako při nahrání v administraci. S volbou `--keep-originals` zůstanou soubory ve svém formátu a dostanou jen užší verze.
- Náhledy, které vytvořil WordPress (`fotka-300x200.jpg`), se nepřebírají; odkazy na ně vedou na originál. Pokud originál chybí, zastoupí ho nejširší náhled.
- Nic existujícího se nepřepisuje. Pokud se běh přeruší, spusť ho znovu: pokračuje tam, kde skončil. U tisíců obrázků převod chvíli trvá.

Co nedělá:

- Komentáře, uživatelé, nabídky, widgety a nastavení šablony se neimportují. Nabídku sestav v `content/settings.yml` a postranní panel v `content/sidebar/`.
- Zkrácené zápisy pluginů (formuláře, slidery a podobně) zůstanou v textu tak, jak jsou. `[caption]` a `[gallery]` se převedou.
- Z vložených přehrávačů se stane obyčejný odkaz na video.

Potom si přečti `sites/myblog/.data/import-report.txt`: jsou tam uvedeny chybějící soubory, texty se zbylými zkrácenými zápisy a všechno, co bylo přeskočeno. Pak blog spusť (`npm run dev -- myblog`) a projdi si ho.

Pokud měl starý blog jiné schéma adres než `/<číslo>/<slug>/`, staré odkazy z cizích webů už příspěvky nenajdou. Přesměrování pro ně je věcí hostingu (na Vercelu: `redirects` ve `vercel.json`).

## Část 4: Ulož blog do vlastního repozitáře

Tvůj blog a software jsou oddělené repozitáře. Software ignoruje všechno pod `sites/` kromě ukázky, takže `sites/myblog` může být samostatný repozitář.

1. Na GitHubu: „+“ → „New repository“. Pojmenuj ho, zvol **Private** nebo Public a vytvoř ho **bez** README, `.gitignore` a licence. Soukromý repozitář si koncepty a historii tvých textů nechá pro sebe.
2. V terminálu:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Začátek blogu"
   git remote add origin https://github.com/<účet>/<repozitář>.git
   git push -u origin main
   ```

   Při prvním odeslání se Git zeptá na přihlášení. Na straně GitHubu je to okno prohlížeče nebo osobní přístupový token, ne tvoje heslo.

Repozitář na GitHubu by měl zůstat zhruba pod 1 GB a jednotlivý soubor pod 100 MB. Blog s mnoha tisíci obrázků toho může dosáhnout; `--keep-originals` ho zvětšuje.

## Část 5: Veřejný web na Vercelu

1. Otevři <https://vercel.com/signup>, zvol tarif **Hobby** a „Continue with GitHub“. Povol Vercelu vidět repozitář svého blogu (stačí jen ten).
2. „Add New…“ → „Project“ → importuj repozitář blogu.
3. Před prvním nasazením nastav:

   | Nastavení | Hodnota |
   |---|---|
   | Project Name | například `myblog`; stane se součástí adresy |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = adresa repozitáře softwaru (toho, který jsi naklonoval v části 2) |

4. „Deploy“. Sestavení stáhne software, sestaví jím tvůj blog a trvá několik minut; velký importovaný blog potřebuje víc času.
5. Web je teď na adrese `https://<název projektu>.vercel.app`. Zapiš tuto adresu jako `url` do `content/settings.yml`, vytvoř commit a odešli ho. Stránky ji potřebují pro svou kanonickou adresu a pro obrázky zobrazované při sdílení odkazu.
6. „Settings“ → „Git“ → „Ignored Build Step“ → „Custom“: `node ignore-build.mjs`. Od té chvíle se web při uložení konceptu nebo nahrání obrázku znovu nesestavuje.

Každé odeslání do `main` teď publikuje. Stejně publikuje i administrace: uložení v ní je commit.

## Část 6: Aplikace GitHub App pro přihlašování

Administrace přihlašuje lidi přes GitHub a ukládá s jejich právy. K tomu potřebuje aplikaci GitHub App, vytvořenou jednou v účtu, kterému patří repozitář blogu.

Nejdřív se rozhodni pro adresu administrace: název projektu, který jí dáš v části 7, například `myblog-admin`, dává `https://myblog-admin.vercel.app`. Zvol název, který na blog neodkazuje, pokud nechceš, aby byly spojovány.

1. Na GitHubu: tvůj obrázek → „Settings“ → „Developer settings“ → „GitHub Apps“ → „New GitHub App“.
2. „GitHub App name“: libovolný volný název. „Homepage URL“: adresa tvého blogu.
3. „Callback URL“: `https://<adresa administrace>/auth/github`. Pro vývoj přidej druhou: `http://localhost:3200/auth/github`.
4. „Expire user authorization tokens“ nech zapnuté.
5. „Webhook“: vypni „Active“.
6. „Permissions“ → „Repository permissions“ → „Contents“: **Read and write**. Nic dalšího.
7. „Where can this GitHub App be installed?“: „Only on this account“. Vytvoř aplikaci.
8. Na stránce aplikace si poznamenej **Client ID**, pak „Generate a new client secret“ a tajný klíč hned zkopíruj; zobrazí se jen jednou.
9. „Install App“ → nainstaluj ji pro svůj účet, „Only select repositories“ → repozitář blogu.

## Část 7: Administrace na Vercelu

Druhý projekt na Vercelu, ze stejného repozitáře.

1. „Add New…“ → „Project“ → importuj repozitář blogu ještě jednou.
2. Nastav:

   | Nastavení | Hodnota |
   |---|---|
   | Project Name | název, který jsi zvolil v části 6, například `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | nech prázdné |

3. Proměnné prostředí:

   | Proměnná | Hodnota |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | adresa repozitáře softwaru |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<účet>/<repozitář>` tvého blogu |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID aplikace GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | Client Secret aplikace GitHub App |
   | `NUXT_SESSION_PASSWORD` | náhodný řetězec o nejméně 32 znacích |
   | `NUXT_APP_SECRET` | jiný náhodný řetězec o nejméně 32 znacích |

   Náhodný řetězec získáš příkazem `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Spusť ho dvakrát, aby se oba řetězce lišily.

4. „Deploy“.
5. „Settings“ → „Git“ → „Ignored Build Step“ → „Custom“:

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   Administrace čte a zapisuje texty přímo na GitHubu a při ukládání se nemusí znovu sestavovat.

6. Otevři `https://<adresa administrace>/admin` a přihlas se přes GitHub. Dovnitř se dostane každý, kdo může zapisovat do repozitáře blogu.

**Další pisatelé:** v repozitáři blogu „Settings“ → „Collaborators“ → „Add people“. V administraci se přihlašují vlastním účtem GitHubu. `NUXT_EDITOR_ALLOWED_USERS` (názvy účtů oddělené čárkami) přístup dále zužuje.

## Část 8: Ověř, že všechno funguje

| Kontrola | Očekávaný výsledek |
|---|---|
| Otevři veřejný web | tvoje příspěvky, obrázek v záhlaví, nabídka |
| Vyhledej slovo z prostředku příspěvku | příspěvek se najde |
| Přihlas se do administrace | seznam příspěvků |
| Vytvoř příspěvek jako koncept a ulož ho | commit v repozitáři; veřejný web se nemění a znovu se nesestavuje |
| Publikuj ho | Vercel sestavuje; o několik minut později je příspěvek na webu |
| Nahraj obrázek do knihovny médií | obrázek se tam objeví jako AVIF |
| Hledej v administraci | najde publikované příspěvky i koncepty |

## Část 9 (volitelně): Vlastní doména

1. Zaregistruj doménu u registrátora podle svého výběru.
2. V projektu veřejného webu na Vercelu: „Settings“ → „Domains“ → přidej doménu. Vercel ukáže záznamy DNS, které je třeba zadat u registrátora.
3. Až doména odpovídá, změň na ni `url` v `content/settings.yml`, vytvoř commit a odešli ho.
4. Odeber adresu `.vercel.app` z „Domains“, pokud nechceš, aby byl blog dostupný dvakrát.

Administrace si může adresu `.vercel.app` ponechat. Pokud ji změníš, změň i Callback URL v aplikaci GitHub App.

## Udržování v aktuálním stavu

- **Nová verze softwaru:** veřejný web ji převezme při příštím sestavení. Administrace se sama znovu nesestavuje: v jejím projektu na Vercelu otevři poslední nasazení → „Redeploy“. Administrace si nové verze všimne sama: kdo je přihlášen, uvidí upozornění s tlačítkem. Tlačítko zapíše nový stav do souboru `software.json` tvého blogu a tento commit administraci znovu sestaví; soubor proto patří do seznamu jejího „Ignored Build Step“ (část 7).
- **Práce na vlastním počítači:** ponech si klon softwaru a svůj blog pod `sites/`. `git pull` v obou. Pro místní přihlašování zkopíruj `.env.example` svého blogu do `.env` a vyplň ho.
- **Vlastní vzhled:** zkopíruj `themes/default` softwaru do svého blogu jako `theme/` a uveď ho v `nuxt.config.ts` (komentář tam říká jak). Oddíl README „Creating a theme“ vyjmenovává, co šablona poskytuje.

## Když se něco pokazí

| Co vidíš | Příčina |
|---|---|
| Sestavení selže s hlášením „BLOG_SOFTWARE_REPO is missing“ | proměnná prostředí není v daném projektu na Vercelu nastavena |
| Přihlášení skončí hlášením „redirect_uri is not associated with this application“ | Callback URL v aplikaci GitHub App není přesně `https://<adresa administrace>/auth/github` |
| Každá stránka administrace ukazuje chybu serveru, v logu je `appSecret is not set` | chybí `NUXT_APP_SECRET` |
| „Not allowed“ při načítání příspěvků | `NUXT_PUBLIC_EDITOR_REPOSITORY` uvádí jiný repozitář než ten, pro který je aplikace GitHub App nainstalována, nebo do něj účet nemůže zapisovat |
| Příspěvky se v administraci nenačítají po přidání `trailingSlash` do `vercel.json` | odeber ho: přesměrovává i požadavky, které administrace posílá na GitHub |
| Čerstvě nahraný obrázek odpovídá na veřejném webu kódem 404 | dostane se online s příštím sestavením, tedy až ho použije něco publikovaného |
| Vyhledávání v administraci hlásí, že index není dostupný | `url` v `settings.yml` je prázdné nebo chybné, nebo veřejný web od té doby nebyl sestaven |
