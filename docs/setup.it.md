# Mettere in piedi un blog, passo dopo passo

Da zero a un blog funzionante con una propria amministrazione. English version: [setup.md](setup.md).

Alla fine hai:

- un **repository** su GitHub che contiene i tuoi testi, le immagini e le impostazioni,
- un **sito pubblico**, servito come file statici,
- un’**amministrazione** a un secondo indirizzo, dove scrivi e carichi i file.

I passaggi usano GitHub per il repository e Vercel per l’hosting, entrambi nel piano gratuito. A costare è soltanto un dominio tuo, ed è facoltativo. Vanno bene anche altri host: il sito pubblico è fatto di semplici file statici, l’amministrazione ha bisogno di un host che esegua Node.

Metti in conto circa un’ora. Per la parte 2 e la parte 3 devi avere dimestichezza con un terminale; tutto il resto avviene nel browser.

I nomi di pulsanti e menu sono riportati qui così come GitHub e Vercel li mostrano, in inglese.

## Che cosa ti serve

| | Per che cosa |
|---|---|
| Un computer con [Node.js](https://nodejs.org) 22.5 o successivo e [Git](https://git-scm.com) | creare il blog e provarlo in locale |
| Un indirizzo e-mail | i due account |
| Facoltativo: l’esportazione di un blog WordPress | riprendere un blog esistente (parte 3) |

Controlla i due programmi in un terminale:

```bash
node --version
git --version
```

## Parte 1: L’account GitHub

1. Apri <https://github.com/signup> e crea un account. Il nome dell’account compare nell’indirizzo del tuo repository, non sul blog.
2. Conferma l’indirizzo e-mail.
3. Attiva l’autenticazione a due fattori («Settings» → «Password and authentication»). Chi entra in questo account può modificare il blog.

Se più persone scrivono per il blog, ognuna ha bisogno di un account proprio. Vengono invitate nella parte 7.

## Parte 2: Creare il blog sul tuo computer

1. Scarica il software e installa i suoi pacchetti:

   ```bash
   git clone <indirizzo di questo repository> blog
   cd blog
   npm install
   ```

2. Crea il tuo blog. Il nome è soltanto il nome della cartella; usa lettere minuscole, cifre e trattini:

   ```bash
   node scripts/site.mjs new myblog
   ```

   Questo crea `sites/myblog` con tutto ciò che serve a un blog, riempito con i contenuti di esempio.

3. Avvialo:

   ```bash
   npm run dev -- myblog
   ```

   Il blog si trova all’indirizzo <http://localhost:3200>, l’amministrazione all’indirizzo <http://localhost:3200/admin>. Finché non è configurato un repository, l’amministrazione mostra soltanto i contenuti e non salva. Ferma il server con Ctrl+C.

4. Adattalo alle tue esigenze, in `sites/myblog`:

   | File | Che cosa modificare |
   |---|---|
   | `content/settings.yml` | titolo, sottotitolo, menu, canali, piè di pagina. Lascia `url` vuoto finché non conosci l’indirizzo del sito (parte 5). |
   | `nuxt.config.ts` | `defaultLocale`: la lingua del blog (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | immagine di testata e icona; i loro percorsi sono in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | elimina gli esempi che non vuoi |

   Il README del software descrive ogni file e ogni campo.

## Parte 3 (facoltativa): Riprendere un blog WordPress

1. In WordPress: «Strumenti» → «Esporta» → «Tutti i contenuti» → «Scarica il file di esportazione». Ottieni un file XML.
2. Copia la cartella `wp-content/uploads` dal server del vecchio blog sul tuo computer (via SFTP, oppure con il file manager del tuo host). Senza di essa i testi vengono importati, ma le immagini continuano a puntare al vecchio blog.
3. Rimuovi gli articoli e le pagine di esempio (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), a meno che tu non voglia tenerli.
4. Guarda prima che cosa succederebbe, poi importa:

   ```bash
   node scripts/site.mjs import myblog percorso/di/export.xml --uploads percorso/di/uploads --dry-run
   node scripts/site.mjs import myblog percorso/di/export.xml --uploads percorso/di/uploads
   ```

Che cosa fa l’importazione:

- Articoli e pagine diventano file Markdown. Un articolo conserva il suo numero; il suo nuovo indirizzo è `/<numero>/<slug>/`. I link tra i tuoi articoli, verso pagine, categorie e tag vengono riscritti sui nuovi indirizzi.
- Le bozze, le voci private e quelle programmate diventano bozze. Gli articoli in evidenza diventano articoli fissati in alto.
- Le categorie conservano il loro albero (`content/categories.yml`); i tag vengono ripresi così come sono.
- Ogni file della libreria media viene copiato in `public/uploads/<anno>/<mese>/`. JPEG, PNG e WebP vengono convertiti in AVIF e ricevono versioni più strette per gli schermi piccoli, esattamente come avviene con un caricamento nell’amministrazione. Con `--keep-originals` i file restano nel loro formato e ricevono soltanto le versioni più strette.
- Le miniature create da WordPress (`foto-300x200.jpg`) non vengono riprese; i riferimenti a esse portano all’originale. Se un originale non c’è più, lo sostituisce la miniatura più larga.
- Nulla di ciò che esiste viene sovrascritto. Se l’esecuzione si interrompe, avviala di nuovo: riprende da dove si era fermata. Con migliaia di immagini la conversione richiede un po’ di tempo.

Che cosa non fa:

- Commenti, utenti, menu, widget e impostazioni del tema non vengono importati. Costruisci il menu in `content/settings.yml` e la barra laterale sotto `content/sidebar/`.
- Gli shortcode dei plugin (moduli, slider e simili) restano nel testo così come sono. `[caption]` e `[gallery]` vengono convertiti.
- I player incorporati diventano un semplice link al video.

Dopo, leggi `sites/myblog/.data/import-report.txt`: elenca i file mancanti, i testi con shortcode rimasti e tutto ciò che è stato saltato. Poi avvia il blog (`npm run dev -- myblog`) e scorrilo.

Se il vecchio blog aveva uno schema di indirizzi diverso da `/<numero>/<slug>/`, i vecchi link da altri siti non troveranno più gli articoli. I reindirizzamenti per questi link sono compito dell’host (su Vercel: `redirects` in `vercel.json`).

## Parte 4: Mettere il blog in un repository proprio

Il tuo blog e il software sono repository separati. Il software ignora tutto ciò che sta sotto `sites/` tranne l’esempio, quindi `sites/myblog` può essere un repository a sé.

1. Su GitHub: «+» → «New repository». Dagli un nome, scegli **Private** o Public e crealo **senza** README, `.gitignore` e licenza. Un repository privato tiene per te le bozze e la cronologia dei tuoi testi.
2. In un terminale:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Inizio del blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   Al primo push Git ti chiede di accedere. Dal lato di GitHub si tratta di una finestra del browser o di un token di accesso personale, non della tua password.

Un repository su GitHub dovrebbe restare sotto circa 1 GB, e un singolo file sotto 100 MB. Un blog con molte migliaia di immagini può arrivarci; `--keep-originals` lo rende più grande.

## Parte 5: Il sito pubblico su Vercel

1. Apri <https://vercel.com/signup>, scegli il piano **Hobby** e «Continue with GitHub». Consenti a Vercel di vedere il repository del tuo blog (serve soltanto quello).
2. «Add New…» → «Project» → importa il repository del blog.
3. Prima del primo deployment, imposta:

   | Impostazione | Valore |
   |---|---|
   | Project Name | per esempio `myblog`; diventa parte dell’indirizzo |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = l’indirizzo del repository del software (quello che hai clonato nella parte 2) |

4. «Deploy». La build scarica il software, costruisce con esso il tuo blog e richiede qualche minuto; un grande blog importato richiede più tempo.
5. Il sito ora si trova all’indirizzo `https://<nome del progetto>.vercel.app`. Inserisci questo indirizzo come `url` in `content/settings.yml`, fai un commit e un push. Le pagine ne hanno bisogno per il loro indirizzo canonico e per le immagini mostrate quando un link viene condiviso.
6. «Settings» → «Git» → «Ignored Build Step» → «Custom»: `node ignore-build.mjs`. Da quel momento salvare una bozza o caricare un’immagine non ricostruisce più il sito.

Ogni push su `main` ora pubblica. È così che pubblica anche l’amministrazione: lì salvare è un commit.

## Parte 6: La GitHub App per l’accesso

L’amministrazione fa accedere le persone tramite GitHub e salva con i loro permessi. Per questo le serve una GitHub App, creata una sola volta nell’account che possiede il repository del blog.

Decidi prima l’indirizzo dell’amministrazione: il nome del progetto che le darai nella parte 7, per esempio `myblog-admin`, dà `https://myblog-admin.vercel.app`. Scegli un nome che non rimandi al blog se non vuoi che i due vengano collegati.

1. Su GitHub: la tua immagine → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: un qualsiasi nome libero. «Homepage URL»: l’indirizzo del tuo blog.
3. «Callback URL»: `https://<indirizzo dell’amministrazione>/auth/github`. Per lo sviluppo aggiungine una seconda: `http://localhost:3200/auth/github`.
4. Lascia attivato «Expire user authorization tokens».
5. «Webhook»: disattiva «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**. Nient’altro.
7. «Where can this GitHub App be installed?»: «Only on this account». Crea l’app.
8. Nella pagina dell’app annota il **Client ID**, poi «Generate a new client secret» e copia subito il secret; viene mostrato una sola volta.
9. «Install App» → installala per il tuo account, «Only select repositories» → il repository del blog.

## Parte 7: L’amministrazione su Vercel

Un secondo progetto su Vercel, dallo stesso repository.

1. «Add New…» → «Project» → importa di nuovo il repository del blog.
2. Imposta:

   | Impostazione | Valore |
   |---|---|
   | Project Name | il nome che hai scelto nella parte 6, per esempio `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | lasciare vuoto |

3. Variabili d’ambiente:

   | Variabile | Valore |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | l’indirizzo del repository del software |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<account>/<repository>` del tuo blog |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | il Client ID della GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | il client secret della GitHub App |
   | `NUXT_SESSION_PASSWORD` | una stringa casuale di almeno 32 caratteri |
   | `NUXT_APP_SECRET` | un’altra stringa casuale di almeno 32 caratteri |

   Una stringa casuale si ottiene con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Esegui il comando due volte, in modo che le due stringhe siano diverse.

4. «Deploy».
5. «Settings» → «Git» → «Ignored Build Step» → «Custom»:

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   L’amministrazione legge e scrive i testi direttamente su GitHub e non deve essere ricostruita quando salvi.

6. Apri `https://<indirizzo dell’amministrazione>/admin` e accedi con GitHub. Entra chiunque possa scrivere nel repository del blog.

**Altri autori:** nel repository del blog, «Settings» → «Collaborators» → «Add people». Accedono all’amministrazione con il proprio account GitHub. `NUXT_EDITOR_ALLOWED_USERS` (nomi degli account, separati da virgole) restringe ulteriormente l’accesso.

## Parte 8: Verificare che tutto funzioni

| Verifica | Risultato atteso |
|---|---|
| Aprire il sito pubblico | i tuoi articoli, l’immagine di testata, il menu |
| Cercare una parola a metà di un articolo | l’articolo viene trovato |
| Accedere all’amministrazione | l’elenco degli articoli |
| Creare un articolo come bozza e salvare | un commit nel repository; il sito pubblico non cambia e non viene ricostruito |
| Pubblicarlo | Vercel costruisce; qualche minuto dopo l’articolo è sul sito |
| Caricare un’immagine nella libreria media | l’immagine compare lì, in AVIF |
| Cercare nell’amministrazione | trova articoli pubblicati e bozze |

## Parte 9 (facoltativa): Un dominio tuo

1. Registra un dominio presso un registrar a tua scelta.
2. Nel progetto Vercel del sito pubblico: «Settings» → «Domains» → aggiungi il dominio. Vercel mostra i record DNS da inserire presso il registrar.
3. Quando il dominio risponde, cambia `url` in `content/settings.yml` con il dominio, fai un commit e un push.
4. Rimuovi l’indirizzo `.vercel.app` da «Domains» se non vuoi che il blog sia raggiungibile due volte.

L’amministrazione può tenere il suo indirizzo `.vercel.app`. Se lo cambi, cambia anche la Callback URL nella GitHub App.

## Tenerlo aggiornato

- **Nuova versione del software:** il sito pubblico la riprende con la sua prossima build. L’amministrazione non si ricostruisce da sola: nel suo progetto Vercel apri l’ultimo deployment → «Redeploy». L’amministrazione si accorge da sola di una nuova versione: chi ha effettuato l’accesso vede un avviso con un pulsante. Il pulsante scrive il nuovo stato in `software.json` del tuo blog, e quel commit ricostruisce l’amministrazione; il file deve quindi comparire nell’elenco del suo «Ignored Build Step» (parte 7).
- **Lavorare in locale:** tieni il clone del software, e il tuo blog sotto `sites/`. `git pull` in entrambi. Per accedere in locale, copia `.env.example` del tuo blog in `.env` e compilalo.
- **Un aspetto tuo:** copia `themes/default` del software nel tuo blog come `theme/` e indicalo in `nuxt.config.ts` (il commento lì spiega come). La sezione «Creating a theme» del README elenca ciò che un tema fornisce.

## Quando qualcosa va storto

| Che cosa vedi | Causa |
|---|---|
| La build fallisce con «BLOG_SOFTWARE_REPO is missing» | la variabile d’ambiente non è impostata in quel progetto Vercel |
| L’accesso termina con «redirect_uri is not associated with this application» | la Callback URL nella GitHub App non è esattamente `https://<indirizzo dell’amministrazione>/auth/github` |
| Ogni pagina dell’amministrazione mostra un errore del server, il log riporta `appSecret is not set` | manca `NUXT_APP_SECRET` |
| «Not allowed» al caricamento degli articoli | `NUXT_PUBLIC_EDITOR_REPOSITORY` indica un repository diverso da quello per cui è installata la GitHub App, oppure l’account non può scrivervi |
| Gli articoli non si caricano nell’amministrazione dopo aver aggiunto `trailingSlash` a `vercel.json` | rimuovilo: reindirizza anche le richieste che l’amministrazione invia a GitHub |
| Un’immagine appena caricata risponde con 404 sul sito pubblico | va online con la prossima build, cioè quando qualcosa di pubblicato la usa |
| La ricerca dell’amministrazione dice che l’indice non è disponibile | `url` in `settings.yml` è vuoto o errato, oppure il sito pubblico non è stato costruito da allora |
