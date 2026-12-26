# Zakładanie bloga krok po kroku

Od zera do działającego bloga z własnym panelem administracyjnym. English version: [setup.md](setup.md).

Na końcu masz:

- **repozytorium** na GitHubie, w którym leżą twoje teksty, obrazy i ustawienia,
- **publiczną witrynę**, serwowaną jako pliki statyczne,
- **panel administracyjny** pod drugim adresem, w którym piszesz i przesyłasz pliki.

Kroki korzystają z GitHuba jako miejsca na repozytorium i z Vercela jako hostingu, w obu przypadkach w planie bezpłatnym. Płatna jest tylko własna domena, a ta jest opcjonalna. Inne hostingi też się nadają: publiczna witryna to zwykłe pliki statyczne, a panel administracyjny wymaga hostingu, który uruchamia Node.

Zarezerwuj około godziny. W części 2 i 3 musisz swobodnie posługiwać się terminalem; wszystko, co potem, dzieje się w przeglądarce.

Nazwy przycisków i menu podane są tutaj tak, jak GitHub i Vercel pokazują je po angielsku.

## Czego potrzebujesz

| | Do czego |
|---|---|
| Komputer z [Node.js](https://nodejs.org) w wersji 22.5 lub nowszej i z [Gitem](https://git-scm.com) | utworzenie bloga i wypróbowanie go lokalnie |
| Adres e-mail | dwa konta |
| Opcjonalnie: eksport bloga z WordPressa | przeniesienie istniejącego bloga (część 3) |

Sprawdź oba programy w terminalu:

```bash
node --version
git --version
```

## Część 1: Konto na GitHubie

1. Otwórz <https://github.com/signup> i załóż konto. Nazwa konta pojawia się w adresie twojego repozytorium, nie na blogu.
2. Potwierdź adres e-mail.
3. Włącz uwierzytelnianie dwuskładnikowe („Settings” → „Password and authentication”). Kto dostanie się na to konto, może zmieniać bloga.

Jeśli na blogu pisze kilka osób, każda z nich potrzebuje własnego konta. Zaprasza się je w części 7.

## Część 2: Utwórz bloga na swoim komputerze

1. Pobierz oprogramowanie i zainstaluj jego pakiety:

   ```bash
   git clone <adres tego repozytorium> blog
   cd blog
   npm install
   ```

2. Utwórz swojego bloga. Nazwa jest tylko nazwą folderu; używaj małych liter, cyfr i łączników:

   ```bash
   node scripts/site.mjs new myblog
   ```

   Powstaje `sites/myblog` ze wszystkim, czego blog potrzebuje, wypełniony przykładową treścią.

3. Uruchom go:

   ```bash
   npm run dev -- myblog
   ```

   Blog jest pod adresem <http://localhost:3200>, panel administracyjny pod <http://localhost:3200/admin>. Dopóki nie skonfigurujesz repozytorium, panel tylko pokazuje treść i niczego nie zapisuje. Serwer zatrzymasz kombinacją Ctrl+C.

4. Dostosuj go do siebie, w `sites/myblog`:

   | Plik | Co zmienić |
   |---|---|
   | `content/settings.yml` | tytuł, podtytuł, menu, kanały, stopka. Pole `url` zostaw puste, dopóki nie znasz adresu witryny (część 5). |
   | `nuxt.config.ts` | `defaultLocale`: język bloga (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | obraz nagłówka i ikona; ich ścieżki są w `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | usuń przykłady, których nie chcesz |

   README oprogramowania opisuje każdy plik i każde pole.

## Część 3 (opcjonalnie): Przenieś bloga z WordPressa

1. W WordPressie: „Narzędzia” → „Eksport” → „Cała zawartość” → „Pobierz plik eksportu”. Dostajesz jeden plik XML.
2. Skopiuj folder `wp-content/uploads` z serwera starego bloga na swój komputer (przez SFTP albo przez menedżer plików twojego hostingu). Bez niego teksty zostaną zaimportowane, ale obrazy dalej będą wskazywać na starego bloga.
3. Usuń przykładowe wpisy i strony (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), chyba że chcesz je zachować.
4. Najpierw zobacz, co by się stało, a potem importuj:

   ```bash
   node scripts/site.mjs import myblog ścieżka/do/export.xml --uploads ścieżka/do/uploads --dry-run
   node scripts/site.mjs import myblog ścieżka/do/export.xml --uploads ścieżka/do/uploads
   ```

Co robi import:

- Wpisy i strony stają się plikami Markdown. Wpis zachowuje swój numer; jego nowy adres to `/<numer>/<slug>/`. Odnośniki między twoimi wpisami, do stron, kategorii i tagów są przepisywane na nowe adresy.
- Szkice, wpisy prywatne i zaplanowane stają się szkicami. Wpisy przyklejone stają się wpisami przypiętymi.
- Kategorie zachowują swoje drzewo (`content/categories.yml`); tagi są przejmowane bez zmian.
- Każdy plik z biblioteki mediów jest kopiowany do `public/uploads/<rok>/<miesiąc>/`. Pliki JPEG, PNG i WebP są konwertowane do AVIF i dostają węższe wersje dla małych ekranów, dokładnie tak jak przy przesyłaniu w panelu administracyjnym. Z opcją `--keep-originals` pliki zostają w swoim formacie i dostają tylko węższe wersje.
- Miniatury utworzone przez WordPressa (`zdjecie-300x200.jpg`) nie są przejmowane; odwołania do nich prowadzą do oryginału. Jeśli oryginału już nie ma, zastępuje go najszersza miniatura.
- Nic, co już istnieje, nie jest nadpisywane. Jeśli przebieg zostanie przerwany, uruchom go ponownie: będzie kontynuowany od miejsca, w którym się zatrzymał. Przy tysiącach obrazów konwersja trochę trwa.

Czego nie robi:

- Komentarze, użytkownicy, menu, widżety i ustawienia motywu nie są importowane. Menu zbuduj w `content/settings.yml`, a panel boczny w `content/sidebar/`.
- Shortcode'y wtyczek (formularze, slidery i tym podobne) zostają w tekście bez zmian. `[caption]` i `[gallery]` są konwertowane.
- Osadzone odtwarzacze stają się zwykłym odnośnikiem do filmu.

Potem przeczytaj `sites/myblog/.data/import-report.txt`: znajdziesz tam brakujące pliki, teksty z pozostałymi shortcode'ami i wszystko, co zostało pominięte. Następnie uruchom bloga (`npm run dev -- myblog`) i przejrzyj go.

Jeśli stary blog miał inny schemat adresów niż `/<numer>/<slug>/`, stare odnośniki z innych witryn nie znajdą już wpisów. Przekierowania dla nich to sprawa hostingu (na Vercelu: `redirects` w `vercel.json`).

## Część 4: Umieść bloga we własnym repozytorium

Twój blog i oprogramowanie to osobne repozytoria. Oprogramowanie ignoruje wszystko w `sites/` poza przykładem, więc `sites/myblog` może być osobnym repozytorium.

1. Na GitHubie: „+” → „New repository”. Nadaj mu nazwę, wybierz **Private** albo Public i utwórz je **bez** README, `.gitignore` i licencji. Prywatne repozytorium zachowuje szkice i historię twoich tekstów tylko dla ciebie.
2. W terminalu:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Początek bloga"
   git remote add origin https://github.com/<konto>/<repozytorium>.git
   git push -u origin main
   ```

   Przy pierwszym wypchnięciu Git pyta o logowanie. Po stronie GitHuba jest to okno przeglądarki albo osobisty token dostępu, nie twoje hasło.

Repozytorium na GitHubie powinno mieć mniej niż około 1 GB, a pojedynczy plik mniej niż 100 MB. Blog z wieloma tysiącami obrazów może do tego dojść; `--keep-originals` go powiększa.

## Część 5: Publiczna witryna na Vercelu

1. Otwórz <https://vercel.com/signup>, wybierz plan **Hobby** i „Continue with GitHub”. Pozwól Vercelowi widzieć repozytorium twojego bloga (potrzebne jest tylko ono).
2. „Add New…” → „Project” → zaimportuj repozytorium bloga.
3. Przed pierwszym wdrożeniem ustaw:

   | Ustawienie | Wartość |
   |---|---|
   | Project Name | na przykład `myblog`; staje się częścią adresu |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = adres repozytorium oprogramowania (tego, które sklonowałeś w części 2) |

4. „Deploy”. Budowanie pobiera oprogramowanie, buduje nim twojego bloga i trwa kilka minut; duży zaimportowany blog potrzebuje więcej czasu.
5. Witryna jest teraz pod adresem `https://<nazwa projektu>.vercel.app`. Wpisz ten adres jako `url` w `content/settings.yml`, zrób commit i wypchnij zmiany. Strony potrzebują go do swojego adresu kanonicznego i do obrazów pokazywanych przy udostępnianiu odnośnika.
6. „Settings” → „Git” → „Ignored Build Step” → „Custom”: `node ignore-build.mjs`. Od tej chwili zapisanie szkicu albo przesłanie obrazu nie powoduje ponownego budowania witryny.

Każde wypchnięcie do `main` teraz publikuje. Tak samo publikuje panel administracyjny: zapisanie w nim jest commitem.

## Część 6: Aplikacja GitHub App do logowania

Panel administracyjny loguje osoby przez GitHuba i zapisuje z ich uprawnieniami. Potrzebuje do tego aplikacji GitHub App, tworzonej raz na koncie, do którego należy repozytorium bloga.

Najpierw ustal adres panelu administracyjnego: nazwa projektu, którą nadasz mu w części 7, na przykład `myblog-admin`, daje `https://myblog-admin.vercel.app`. Wybierz nazwę, która nie wskazuje na bloga, jeśli nie chcesz, żeby jedno było kojarzone z drugim.

1. Na GitHubie: twoje zdjęcie → „Settings” → „Developer settings” → „GitHub Apps” → „New GitHub App”.
2. „GitHub App name”: dowolna wolna nazwa. „Homepage URL”: adres twojego bloga.
3. „Callback URL”: `https://<adres panelu administracyjnego>/auth/github`. Na potrzeby pracy lokalnej dodaj drugi: `http://localhost:3200/auth/github`.
4. „Expire user authorization tokens” zostaw włączone.
5. „Webhook”: wyłącz „Active”.
6. „Permissions” → „Repository permissions” → „Contents”: **Read and write**. Nic więcej.
7. „Where can this GitHub App be installed?”: „Only on this account”. Utwórz aplikację.
8. Na stronie aplikacji zanotuj **Client ID**, potem „Generate a new client secret” i od razu skopiuj sekret; jest pokazywany tylko raz.
9. „Install App” → zainstaluj ją dla swojego konta, „Only select repositories” → repozytorium bloga.

## Część 7: Panel administracyjny na Vercelu

Drugi projekt na Vercelu, z tego samego repozytorium.

1. „Add New…” → „Project” → zaimportuj repozytorium bloga jeszcze raz.
2. Ustaw:

   | Ustawienie | Wartość |
   |---|---|
   | Project Name | nazwa wybrana w części 6, na przykład `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | zostaw puste |

3. Zmienne środowiskowe:

   | Zmienna | Wartość |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | adres repozytorium oprogramowania |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<konto>/<repozytorium>` twojego bloga |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID aplikacji GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | Client Secret aplikacji GitHub App |
   | `NUXT_SESSION_PASSWORD` | losowy ciąg co najmniej 32 znaków |
   | `NUXT_APP_SECRET` | inny losowy ciąg co najmniej 32 znaków |

   Losowy ciąg otrzymasz poleceniem `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Uruchom je dwa razy, żeby oba ciągi się różniły.

4. „Deploy”.
5. „Settings” → „Git” → „Ignored Build Step” → „Custom”:

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   Panel administracyjny czyta i zapisuje teksty bezpośrednio na GitHubie i nie musi być budowany ponownie, gdy zapisujesz.

6. Otwórz `https://<adres panelu administracyjnego>/admin` i zaloguj się przez GitHuba. Wejdzie każdy, kto może zapisywać w repozytorium bloga.

**Więcej piszących:** w repozytorium bloga „Settings” → „Collaborators” → „Add people”. Logują się w panelu administracyjnym własnym kontem GitHuba. `NUXT_EDITOR_ALLOWED_USERS` (nazwy kont oddzielone przecinkami) dodatkowo zawęża dostęp.

## Część 8: Sprawdź, czy wszystko działa

| Sprawdzenie | Oczekiwany wynik |
|---|---|
| Otwórz publiczną witrynę | twoje wpisy, obraz nagłówka, menu |
| Wyszukaj słowo ze środka wpisu | wpis zostaje znaleziony |
| Zaloguj się w panelu administracyjnym | lista wpisów |
| Utwórz wpis jako szkic i zapisz | commit w repozytorium; publiczna witryna się nie zmienia i nie jest budowana ponownie |
| Opublikuj go | Vercel buduje; kilka minut później wpis jest na witrynie |
| Prześlij obraz w bibliotece mediów | obraz pojawia się tam jako AVIF |
| Wyszukaj w panelu administracyjnym | znajduje opublikowane wpisy i szkice |

## Część 9 (opcjonalnie): Własna domena

1. Zarejestruj domenę u wybranego rejestratora.
2. W projekcie Vercela dla publicznej witryny: „Settings” → „Domains” → dodaj domenę. Vercel pokazuje rekordy DNS, które trzeba wpisać u rejestratora.
3. Gdy domena odpowiada, zmień na nią `url` w `content/settings.yml`, zrób commit i wypchnij zmiany.
4. Usuń adres `.vercel.app` z „Domains”, jeśli nie chcesz, żeby blog był dostępny pod dwoma adresami.

Panel administracyjny może zachować swój adres `.vercel.app`. Jeśli go zmienisz, zmień też Callback URL w aplikacji GitHub App.

## Utrzymywanie aktualności

- **Nowa wersja oprogramowania:** publiczna witryna pobiera ją przy następnym budowaniu. Panel administracyjny nie buduje się ponownie sam: w jego projekcie Vercela otwórz najnowsze wdrożenie → „Redeploy”. Panel administracyjny sam zauważa nową wersję: zalogowana osoba widzi powiadomienie z przyciskiem. Przycisk zapisuje nowy stan w pliku `software.json` twojego bloga, a ten commit buduje panel od nowa; plik musi więc znajdować się na liście jego „Ignored Build Step” (część 7).
- **Praca lokalna:** zachowaj klon oprogramowania i swojego bloga w `sites/`. `git pull` w obu. Żeby logować się lokalnie, skopiuj `.env.example` swojego bloga do `.env` i wypełnij go.
- **Własny wygląd:** skopiuj `themes/default` oprogramowania do swojego bloga jako `theme/` i wskaż go w `nuxt.config.ts` (komentarz w tym pliku mówi jak). Sekcja README „Creating a theme” wymienia, co motyw dostarcza.

## Gdy coś pójdzie nie tak

| Co widzisz | Przyczyna |
|---|---|
| Budowanie kończy się błędem „BLOG_SOFTWARE_REPO is missing” | zmienna środowiskowa nie jest ustawiona w tym projekcie Vercela |
| Logowanie kończy się komunikatem „redirect_uri is not associated with this application” | Callback URL w aplikacji GitHub App nie brzmi dokładnie `https://<adres panelu administracyjnego>/auth/github` |
| Każda strona panelu administracyjnego pokazuje błąd serwera, w logu jest `appSecret is not set` | brakuje `NUXT_APP_SECRET` |
| „Not allowed” przy wczytywaniu wpisów | `NUXT_PUBLIC_EDITOR_REPOSITORY` wskazuje inne repozytorium niż to, dla którego zainstalowano aplikację GitHub App, albo konto nie może w nim zapisywać |
| Wpisy nie wczytują się w panelu administracyjnym po dodaniu `trailingSlash` do `vercel.json` | usuń to ustawienie: przekierowuje ono także żądania, które panel administracyjny wysyła do GitHuba |
| Świeżo przesłany obraz odpowiada na publicznej witrynie kodem 404 | pojawia się online przy następnym budowaniu, czyli wtedy, gdy używa go coś opublikowanego |
| Wyszukiwarka panelu administracyjnego informuje, że indeks jest niedostępny | `url` w `settings.yml` jest puste albo błędne, albo publiczna witryna nie była od tego czasu budowana |
