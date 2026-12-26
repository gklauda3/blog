# Sätt upp en blogg, steg för steg

Från ingenting till en fungerande blogg med egen administration. English version: [setup.md](setup.md).

När du är klar har du:

- ett **repo** på GitHub med dina texter, bilder och inställningar,
- en **publik webbplats**, levererad som statiska filer,
- en **administration** på en andra adress, där du skriver och laddar upp.

Stegen använder GitHub för repot och Vercel för webbhotellet, båda i gratisnivån. Det enda som kostar pengar är en egen domän, och den är valfri. Andra webbhotell fungerar också: den publika webbplatsen består av vanliga statiska filer, administrationen behöver ett webbhotell som kör Node.

Räkna med ungefär en timme. För del 2 och del 3 behöver du vara van vid en terminal; allt därefter sker i webbläsaren.

Namnen på knappar och menyer står här så som GitHub och Vercel visar dem på engelska.

## Det här behöver du

| | Till vad |
|---|---|
| En dator med [Node.js](https://nodejs.org) 22.5 eller senare och [Git](https://git-scm.com) | skapa bloggen och prova den lokalt |
| En e-postadress | de två kontona |
| Valfritt: exporten av en WordPress-blogg | ta över en befintlig blogg (del 3) |

Kontrollera de två programmen i en terminal:

```bash
node --version
git --version
```

## Del 1: GitHub-kontot

1. Öppna <https://github.com/signup> och skapa ett konto. Kontonamnet syns i adressen till ditt repo, inte på bloggen.
2. Bekräfta e-postadressen.
3. Slå på tvåfaktorsautentisering (”Settings” → ”Password and authentication”). Den som kommer in på det här kontot kan ändra bloggen.

Om flera personer skriver för bloggen behöver var och en ett eget konto. De bjuds in i del 7.

## Del 2: Skapa bloggen på din dator

1. Hämta programvaran och installera dess paket:

   ```bash
   git clone <adressen till det här repot> blog
   cd blog
   npm install
   ```

2. Skapa din blogg. Namnet är bara mappens namn; använd små bokstäver, siffror och bindestreck:

   ```bash
   node scripts/site.mjs new myblog
   ```

   Det skapar `sites/myblog` med allt en blogg behöver, fylld med exempelinnehållet.

3. Starta den:

   ```bash
   npm run dev -- myblog
   ```

   Bloggen finns på <http://localhost:3200>, administrationen på <http://localhost:3200/admin>. Så länge inget repo är inställt visar administrationen bara innehållet och sparar inte. Stoppa servern med Ctrl+C.

4. Gör den till din, i `sites/myblog`:

   | Fil | Vad du ändrar |
   |---|---|
   | `content/settings.yml` | titel, underrubrik, meny, kanaler, sidfot. Lämna `url` tom tills du vet webbplatsens adress (del 5). |
   | `nuxt.config.ts` | `defaultLocale`: bloggens språk (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | sidhuvudsbild och ikon; deras sökvägar står i `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | ta bort de exempel du inte vill ha |

   Programvarans README beskriver varje fil och varje fält.

## Del 3 (valfritt): Ta över en WordPress-blogg

1. I WordPress: ”Verktyg” → ”Exportera” → ”Allt innehåll” → ”Ladda ned exportfil”. Du får en XML-fil.
2. Kopiera mappen `wp-content/uploads` från den gamla bloggens server till din dator (via SFTP eller genom webbhotellets filhanterare). Utan den importeras texterna, men bilderna fortsätter att peka på den gamla bloggen.
3. Ta bort exempelinläggen och exempelsidorna (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), om du inte vill behålla dem.
4. Titta först på vad som skulle hända och importera sedan:

   ```bash
   node scripts/site.mjs import myblog sökväg/till/export.xml --uploads sökväg/till/uploads --dry-run
   node scripts/site.mjs import myblog sökväg/till/export.xml --uploads sökväg/till/uploads
   ```

Det här gör importen:

- Inlägg och sidor blir Markdown-filer. Ett inlägg behåller sitt nummer; dess nya adress är `/<nummer>/<slug>/`. Länkar mellan dina inlägg, till sidor, kategorier och etiketter skrivs om till de nya adresserna.
- Utkast, privata och schemalagda poster blir utkast. Klistrade inlägg blir fästa inlägg.
- Kategorierna behåller sitt träd (`content/categories.yml`); etiketterna tas över som de är.
- Varje fil i mediabiblioteket kopieras till `public/uploads/<år>/<månad>/`. JPEG, PNG och WebP konverteras till AVIF och får smalare versioner för små skärmar, precis som vid en uppladdning i administrationen. Med `--keep-originals` behåller filerna sitt eget format och får bara de smalare versionerna.
- Miniatyrerna som WordPress har skapat (`foto-300x200.jpg`) tas inte över; hänvisningar till dem leder till originalet. Om ett original är borta träder den bredaste miniatyren in i dess ställe.
- Inget som redan finns skrivs över. Om körningen avbryts startar du den igen: den fortsätter där den slutade. Med tusentals bilder tar konverteringen en stund.

Det här gör den inte:

- Kommentarer, användare, menyer, widgetar och temainställningar importeras inte. Menyn bygger du i `content/settings.yml` och sidopanelen under `content/sidebar/`.
- Kortkoder från tillägg (formulär, bildspel och liknande) står kvar i texten som de är. `[caption]` och `[gallery]` konverteras.
- Inbäddade spelare blir en vanlig länk till videon.

Läs sedan `sites/myblog/.data/import-report.txt`: där listas saknade filer, texter med kvarvarande kortkoder och allt som hoppades över. Starta därefter bloggen (`npm run dev -- myblog`) och gå igenom den.

Om den gamla bloggen hade ett annat adresschema än `/<nummer>/<slug>/` hittar gamla länkar från andra webbplatser inte längre inläggen. Omdirigeringar för dem är en sak för webbhotellet (hos Vercel: `redirects` i `vercel.json`).

## Del 4: Lägg bloggen i ett eget repo

Din blogg och programvaran är separata repon. Programvaran ignorerar allt under `sites/` utom exemplet, så `sites/myblog` kan vara ett eget repo.

1. På GitHub: ”+” → ”New repository”. Ge det ett namn, välj **Private** eller Public och skapa det **utan** README, `.gitignore` eller licens. Ett privat repo håller utkast och dina texters historik för dig själv.
2. I en terminal:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Bloggens början"
   git remote add origin https://github.com/<konto>/<repo>.git
   git push -u origin main
   ```

   Vid den första pushen frågar Git efter din inloggning. Hos GitHub är det ett webbläsarfönster eller en personlig åtkomsttoken, inte ditt lösenord.

Ett repo på GitHub bör hålla sig under ungefär 1 GB, och en enskild fil under 100 MB. En blogg med många tusen bilder kan nå dit; `--keep-originals` gör den större.

## Del 5: Den publika webbplatsen hos Vercel

1. Öppna <https://vercel.com/signup>, välj nivån **Hobby** och ”Continue with GitHub”. Tillåt Vercel att se din bloggs repo (bara det behövs).
2. ”Add New…” → ”Project” → importera bloggens repo.
3. Ställ in följande före den första driftsättningen:

   | Inställning | Värde |
   |---|---|
   | Project Name | till exempel `myblog`; namnet blir en del av adressen |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = adressen till programvarans repo (det du klonade i del 2) |

4. ”Deploy”. Bygget hämtar programvaran, bygger din blogg med den och tar några minuter; en stor importerad blogg tar längre tid.
5. Webbplatsen finns nu på `https://<projektnamn>.vercel.app`. Ange den adressen som `url` i `content/settings.yml`, committa och pusha. Sidorna behöver den för sin kanoniska adress och för bilderna som visas när en länk delas.
6. ”Settings” → ”Git” → ”Ignored Build Step” → ”Custom”: `node ignore-build.mjs`. Därefter byggs webbplatsen inte om när ett utkast sparas eller en bild laddas upp.

Varje push till `main` publicerar nu. Så publicerar också administrationen: att spara där är en commit.

## Del 6: GitHub-appen för inloggning

Administrationen loggar in personer via GitHub och sparar med deras rättigheter. För det behöver den en GitHub App, som skapas en gång i det konto som äger bloggens repo.

Bestäm först administrationens adress: projektnamnet du ger den i del 7, till exempel `myblog-admin`, ger `https://myblog-admin.vercel.app`. Välj ett namn som inte pekar på bloggen om du inte vill att de två ska kopplas ihop.

1. På GitHub: din bild → ”Settings” → ”Developer settings” → ”GitHub Apps” → ”New GitHub App”.
2. ”GitHub App name”: vilket ledigt namn som helst. ”Homepage URL”: adressen till din blogg.
3. ”Callback URL”: `https://<administrationens adress>/auth/github`. Lägg till en andra för utveckling: `http://localhost:3200/auth/github`.
4. Låt ”Expire user authorization tokens” vara påslaget.
5. ”Webhook”: slå av ”Active”.
6. ”Permissions” → ”Repository permissions” → ”Contents”: **Read and write**. Inget annat.
7. ”Where can this GitHub App be installed?”: ”Only on this account”. Skapa appen.
8. Anteckna **Client ID** på appens sida, välj sedan ”Generate a new client secret” och kopiera hemligheten genast; den visas bara en gång.
9. ”Install App” → installera den för ditt konto, ”Only select repositories” → bloggens repo.

## Del 7: Administrationen hos Vercel

Ett andra projekt hos Vercel, från samma repo.

1. ”Add New…” → ”Project” → importera bloggens repo en gång till.
2. Ställ in:

   | Inställning | Värde |
   |---|---|
   | Project Name | namnet du valde i del 6, till exempel `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | lämna tomt |

3. Miljövariabler:

   | Variabel | Värde |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | adressen till programvarans repo |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<konto>/<repo>` för din blogg |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | GitHub-appens client ID |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | GitHub-appens client secret |
   | `NUXT_SESSION_PASSWORD` | en slumpmässig sträng på minst 32 tecken |
   | `NUXT_APP_SECRET` | en annan slumpmässig sträng på minst 32 tecken |

   En slumpmässig sträng får du med `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Kör kommandot två gånger, så att de två skiljer sig åt.

4. ”Deploy”.
5. ”Settings” → ”Git” → ”Ignored Build Step” → ”Custom”:

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   Administrationen läser och skriver texterna direkt hos GitHub och behöver inte byggas om när du sparar.

6. Öppna `https://<administrationens adress>/admin` och logga in med GitHub. Den som får skriva till bloggens repo kommer in.

**Fler skribenter:** i bloggens repo, ”Settings” → ”Collaborators” → ”Add people”. De loggar in i administrationen med sitt eget GitHub-konto. `NUXT_EDITOR_ALLOWED_USERS` (kontonamn, åtskilda med kommatecken) begränsar åtkomsten ytterligare.

## Del 8: Kontrollera att allt fungerar

| Kontroll | Förväntat |
|---|---|
| Öppna den publika webbplatsen | dina inlägg, sidhuvudsbild, meny |
| Sök efter ett ord mitt i ett inlägg | inlägget hittas |
| Logga in i administrationen | listan med inlägg |
| Skapa ett inlägg som utkast och spara | en commit i repot; den publika webbplatsen ändras inte och byggs inte om |
| Publicera det | Vercel bygger; några minuter senare finns inlägget på webbplatsen |
| Ladda upp en bild i mediabiblioteket | bilden visas där, som AVIF |
| Sök i administrationen | hittar publicerade inlägg och utkast |

## Del 9 (valfritt): En egen domän

1. Registrera en domän hos en registrar som du själv väljer.
2. I Vercel-projektet för den publika webbplatsen: ”Settings” → ”Domains” → lägg till domänen. Vercel visar de DNS-poster som ska anges hos registraren.
3. När domänen svarar ändrar du `url` i `content/settings.yml` till den, committar och pushar.
4. Ta bort `.vercel.app`-adressen under ”Domains” om du inte vill att bloggen ska kunna nås på två adresser.

Administrationen kan behålla sin `.vercel.app`-adress. Om du ändrar den, ändra också callback URL i GitHub-appen.

## Hålla den uppdaterad

- **Ny version av programvaran:** den publika webbplatsen får med den vid sitt nästa bygge. Administrationen byggs inte om av sig själv: öppna den senaste driftsättningen i dess Vercel-projekt → ”Redeploy”. Administrationen märker själv en ny version: den som är inloggad ser ett meddelande med en knapp. Knappen skriver det nya läget till `software.json` i din blogg, och den commiten bygger om administrationen; filen ska därför stå i listan för dess ”Ignored Build Step” (del 7).
- **Arbeta lokalt:** behåll klonen av programvaran, med din blogg under `sites/`. `git pull` i båda. För att logga in lokalt kopierar du `.env.example` i din blogg till `.env` och fyller i den.
- **Ett eget utseende:** kopiera `themes/default` från programvaran till din blogg som `theme/` och ange det i `nuxt.config.ts` (kommentaren där säger hur). README-avsnittet ”Creating a theme” räknar upp vad ett tema tillhandahåller.

## När något går fel

| Vad du ser | Orsak |
|---|---|
| Bygget misslyckas med ”BLOG_SOFTWARE_REPO is missing” | miljövariabeln är inte satt i det Vercel-projektet |
| Inloggningen slutar med ”redirect_uri is not associated with this application” | callback URL i GitHub-appen är inte exakt `https://<administrationens adress>/auth/github` |
| Varje sida i administrationen visar ett serverfel, i loggen står `appSecret is not set` | `NUXT_APP_SECRET` saknas |
| ”Not allowed” när inläggen laddas | `NUXT_PUBLIC_EDITOR_REPOSITORY` anger ett annat repo än det som GitHub-appen är installerad för, eller så får kontot inte skriva till det |
| Inläggen laddas inte i administrationen efter att `trailingSlash` har lagts till i `vercel.json` | ta bort det: det omdirigerar också de anrop som administrationen skickar till GitHub |
| En nyligen uppladdad bild svarar med 404 på den publika webbplatsen | den kommer ut med nästa bygge, alltså när något publicerat använder den |
| Sökningen i administrationen säger att indexet inte är tillgängligt | `url` i `settings.yml` är tom eller fel, eller så har den publika webbplatsen inte byggts sedan dess |
