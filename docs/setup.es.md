# Montar un blog, paso a paso

De cero a un blog en marcha con su propia administración. English version: [setup.md](setup.md).

Al final tienes:

- un **repositorio** en GitHub que guarda tus textos, imágenes y ajustes,
- un **sitio público**, servido como archivos estáticos,
- una **administración** en una segunda dirección, donde escribes y subes archivos.

Los pasos usan GitHub para el repositorio y Vercel para el alojamiento, ambos en su plan gratuito. Lo único que cuesta dinero es un dominio propio, y es opcional. Otros proveedores de alojamiento también sirven: el sitio público son simples archivos estáticos, la administración necesita un proveedor que ejecute Node.

Calcula más o menos una hora. Para la parte 2 y la parte 3 tienes que manejarte con un terminal; todo lo que viene después ocurre en el navegador.

Los nombres de botones y menús aparecen aquí tal como GitHub y Vercel los muestran en inglés.

## Qué necesitas

| | Para qué |
|---|---|
| Un ordenador con [Node.js](https://nodejs.org) 22.5 o posterior y [Git](https://git-scm.com) | crear el blog y probarlo en local |
| Una dirección de correo electrónico | las dos cuentas |
| Opcional: la exportación de un blog de WordPress | traerte un blog existente (parte 3) |

Comprueba los dos programas en un terminal:

```bash
node --version
git --version
```

## Parte 1: La cuenta de GitHub

1. Abre <https://github.com/signup> y crea una cuenta. El nombre de la cuenta aparece en la dirección de tu repositorio, no en el blog.
2. Confirma la dirección de correo electrónico.
3. Activa la autenticación en dos pasos («Settings» → «Password and authentication»). Quien entre en esta cuenta puede cambiar el blog.

Si varias personas escriben para el blog, cada una necesita una cuenta propia. Se las invita en la parte 7.

## Parte 2: Crear el blog en tu ordenador

1. Descarga el software e instala sus paquetes:

   ```bash
   git clone <dirección de este repositorio> blog
   cd blog
   npm install
   ```

2. Crea tu blog. El nombre es solo el nombre de la carpeta; usa letras minúsculas, cifras y guiones:

   ```bash
   node scripts/site.mjs new myblog
   ```

   Esto crea `sites/myblog` con todo lo que necesita un blog, relleno con el contenido de ejemplo.

3. Arráncalo:

   ```bash
   npm run dev -- myblog
   ```

   El blog está en <http://localhost:3200>, la administración en <http://localhost:3200/admin>. Mientras no haya un repositorio configurado, la administración solo muestra el contenido y no guarda. Detén el servidor con Ctrl+C.

4. Hazlo tuyo, en `sites/myblog`:

   | Archivo | Qué cambiar |
   |---|---|
   | `content/settings.yml` | título, lema, menú, canales, pie de página. Deja `url` vacío hasta que conozcas la dirección del sitio (parte 5). |
   | `nuxt.config.ts` | `defaultLocale`: el idioma del blog (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | imagen de cabecera e icono; sus rutas están en `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | borra los ejemplos que no quieras |

   El README del software describe cada archivo y cada campo.

## Parte 3 (opcional): Traerte un blog de WordPress

1. En WordPress: «Herramientas» → «Exportar» → «Todo el contenido» → «Descargar el archivo de exportación». Obtienes un archivo XML.
2. Copia la carpeta `wp-content/uploads` del servidor del blog antiguo a tu ordenador (por SFTP o con el gestor de archivos de tu proveedor). Sin ella los textos se importan, pero las imágenes siguen apuntando al blog antiguo.
3. Elimina las entradas y páginas de ejemplo (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), salvo que quieras conservarlas.
4. Mira primero qué pasaría y después importa:

   ```bash
   node scripts/site.mjs import myblog ruta/al/export.xml --uploads ruta/a/uploads --dry-run
   node scripts/site.mjs import myblog ruta/al/export.xml --uploads ruta/a/uploads
   ```

Qué hace la importación:

- Las entradas y las páginas se convierten en archivos Markdown. Una entrada conserva su número; su nueva dirección es `/<número>/<slug>/`. Los enlaces entre tus entradas, a páginas, categorías y etiquetas se reescriben con las nuevas direcciones.
- Los borradores y las entradas privadas y programadas se convierten en borradores. Las entradas fijas se convierten en entradas ancladas.
- Las categorías conservan su árbol (`content/categories.yml`); las etiquetas se toman tal cual.
- Cada archivo de la biblioteca de medios se copia a `public/uploads/<año>/<mes>/`. JPEG, PNG y WebP se convierten a AVIF y reciben versiones más estrechas para pantallas pequeñas, exactamente igual que al subir un archivo en la administración. Con `--keep-originals` los archivos se quedan en su formato y solo reciben las versiones más estrechas.
- Las miniaturas que generó WordPress (`foto-300x200.jpg`) no se importan; las referencias a ellas llevan al original. Si un original ha desaparecido, lo sustituye la miniatura más ancha.
- No se sobrescribe nada de lo que ya existe. Si la ejecución se interrumpe, vuelve a lanzarla: continúa donde se detuvo. Con miles de imágenes la conversión tarda un rato.

Qué no hace:

- Los comentarios, usuarios, menús, widgets y ajustes del tema no se importan. Construye el menú en `content/settings.yml` y la barra lateral en `content/sidebar/`.
- Los shortcodes de plugins (formularios, sliders y similares) se quedan en el texto tal cual. `[caption]` y `[gallery]` se convierten.
- Los reproductores incrustados se convierten en un simple enlace al vídeo.

Después lee `sites/myblog/.data/import-report.txt`: enumera los archivos que faltan, los textos con shortcodes sobrantes y todo lo que se ha omitido. Luego arranca el blog (`npm run dev -- myblog`) y revísalo.

Si el blog antiguo tenía un esquema de direcciones distinto de `/<número>/<slug>/`, los enlaces antiguos desde otros sitios ya no encontrarán las entradas. Las redirecciones para ellos son cosa del proveedor de alojamiento (en Vercel: `redirects` en `vercel.json`).

## Parte 4: Poner el blog en su propio repositorio

Tu blog y el software son repositorios separados. El software ignora todo lo que hay en `sites/` excepto el ejemplo, así que `sites/myblog` puede ser un repositorio propio.

1. En GitHub: «+» → «New repository». Ponle un nombre, elige **Private** o Public y créalo **sin** README, `.gitignore` ni licencia. Un repositorio privado reserva para ti los borradores y el historial de tus textos.
2. En un terminal:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Inicio del blog"
   git remote add origin https://github.com/<cuenta>/<repositorio>.git
   git push -u origin main
   ```

   En el primer push, Git te pide que inicies sesión. En GitHub eso es una ventana del navegador o un token de acceso personal, no tu contraseña.

Un repositorio en GitHub debería quedarse por debajo de 1 GB aproximadamente, y un archivo individual por debajo de 100 MB. Un blog con muchos miles de imágenes puede alcanzar ese tamaño; `--keep-originals` lo hace más grande.

## Parte 5: El sitio público en Vercel

1. Abre <https://vercel.com/signup>, elige el plan **Hobby** y «Continue with GitHub». Permite que Vercel vea el repositorio de tu blog (solo hace falta ese).
2. «Add New…» → «Project» → importa el repositorio del blog.
3. Antes del primer despliegue, ajusta:

   | Ajuste | Valor |
   |---|---|
   | Project Name | por ejemplo `myblog`; pasa a formar parte de la dirección |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = la dirección del repositorio del software (el que clonaste en la parte 2) |

4. «Deploy». La compilación descarga el software, construye tu blog con él y tarda unos minutos; un blog importado grande tarda más.
5. El sitio está ahora en `https://<nombre del proyecto>.vercel.app`. Pon esa dirección como `url` en `content/settings.yml`, haz commit y push. Las páginas la necesitan para su dirección canónica y para las imágenes que se muestran cuando se comparte un enlace.
6. «Settings» → «Git» → «Ignored Build Step» → «Custom»: `node ignore-build.mjs`. A partir de ahí, guardar un borrador o subir una imagen ya no vuelve a compilar el sitio.

Ahora cada push a `main` publica. Así publica también la administración: guardar allí es un commit.

## Parte 6: La GitHub App para iniciar sesión

La administración identifica a las personas a través de GitHub y guarda con sus permisos. Para eso necesita una GitHub App, creada una sola vez en la cuenta a la que pertenece el repositorio del blog.

Decide primero la dirección de la administración: el nombre de proyecto que le darás en la parte 7, por ejemplo `myblog-admin`, da `https://myblog-admin.vercel.app`. Elige un nombre que no apunte al blog si no quieres que se relacione a los dos.

1. En GitHub: tu imagen → «Settings» → «Developer settings» → «GitHub Apps» → «New GitHub App».
2. «GitHub App name»: cualquier nombre que esté libre. «Homepage URL»: la dirección de tu blog.
3. «Callback URL»: `https://<dirección de la administración>/auth/github`. Para el desarrollo añade una segunda: `http://localhost:3200/auth/github`.
4. Deja activado «Expire user authorization tokens».
5. «Webhook»: desactiva «Active».
6. «Permissions» → «Repository permissions» → «Contents»: **Read and write**. Nada más.
7. «Where can this GitHub App be installed?»: «Only on this account». Crea la app.
8. En la página de la app, anota el **Client ID**, luego «Generate a new client secret» y copia el secreto enseguida; solo se muestra una vez.
9. «Install App» → instálala para tu cuenta, «Only select repositories» → el repositorio del blog.

## Parte 7: La administración en Vercel

Un segundo proyecto en Vercel, a partir del mismo repositorio.

1. «Add New…» → «Project» → importa otra vez el repositorio del blog.
2. Ajusta:

   | Ajuste | Valor |
   |---|---|
   | Project Name | el nombre que elegiste en la parte 6, por ejemplo `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | déjalo vacío |

3. Variables de entorno:

   | Variable | Valor |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | la dirección del repositorio del software |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<cuenta>/<repositorio>` de tu blog |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | el Client ID de la GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | el client secret de la GitHub App |
   | `NUXT_SESSION_PASSWORD` | una cadena aleatoria de al menos 32 caracteres |
   | `NUXT_APP_SECRET` | otra cadena aleatoria de al menos 32 caracteres |

   Una cadena aleatoria se obtiene con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Ejecútalo dos veces, para que las dos sean distintas.

4. «Deploy».
5. «Settings» → «Git» → «Ignored Build Step» → «Custom»:

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   La administración lee y escribe los textos directamente en GitHub y no hace falta volver a compilarla cuando guardas.

6. Abre `https://<dirección de la administración>/admin` e inicia sesión con GitHub. Entra quien pueda escribir en el repositorio del blog.

**Más personas que escriben:** en el repositorio del blog, «Settings» → «Collaborators» → «Add people». Inician sesión en la administración con su propia cuenta de GitHub. `NUXT_EDITOR_ALLOWED_USERS` (nombres de cuenta, separados por comas) restringe aún más el acceso.

## Parte 8: Comprobar que todo funciona

| Comprobación | Resultado esperado |
|---|---|
| Abrir el sitio público | tus entradas, imagen de cabecera, menú |
| Buscar una palabra de la mitad de una entrada | la entrada aparece |
| Iniciar sesión en la administración | la lista de entradas |
| Crear una entrada como borrador y guardar | un commit en el repositorio; el sitio público no cambia y no se vuelve a compilar |
| Publicarla | Vercel compila; unos minutos después la entrada está en el sitio |
| Subir una imagen en la biblioteca de medios | la imagen aparece allí, como AVIF |
| Buscar en la administración | encuentra entradas publicadas y borradores |

## Parte 9 (opcional): Un dominio propio

1. Registra un dominio en el registrador que prefieras.
2. En el proyecto de Vercel del sitio público: «Settings» → «Domains» → añade el dominio. Vercel muestra los registros DNS que hay que introducir en el registrador.
3. Cuando el dominio responda, cambia `url` en `content/settings.yml` por él, haz commit y push.
4. Quita la dirección `.vercel.app` de «Domains» si no quieres que el blog sea accesible por dos direcciones.

La administración puede conservar su dirección `.vercel.app`. Si la cambias, cambia también la Callback URL en la GitHub App.

## Mantenerlo al día

- **Nueva versión del software:** el sitio público la recoge en su siguiente compilación. La administración no se vuelve a compilar por sí sola: en su proyecto de Vercel, abre el último despliegue → «Redeploy». La administración detecta por sí misma una versión nueva: quien haya iniciado sesión ve un aviso con un botón. El botón escribe el nuevo estado en `software.json` de tu blog, y ese commit vuelve a compilar la administración; por eso el archivo debe estar en la lista de su «Ignored Build Step» (parte 7).
- **Trabajar en local:** conserva el clon del software y tu blog dentro de `sites/`. `git pull` en ambos. Para iniciar sesión en local, copia `.env.example` de tu blog a `.env` y rellénalo.
- **Un aspecto propio:** copia `themes/default` del software a tu blog como `theme/` e indícalo en `nuxt.config.ts` (el comentario que hay allí explica cómo). La sección «Creating a theme» del README enumera lo que aporta un tema.

## Cuando algo va mal

| Qué ves | Causa |
|---|---|
| La compilación falla con «BLOG_SOFTWARE_REPO is missing» | la variable de entorno no está definida en ese proyecto de Vercel |
| El inicio de sesión termina con «redirect_uri is not associated with this application» | la Callback URL en la GitHub App no es exactamente `https://<dirección de la administración>/auth/github` |
| Todas las páginas de la administración muestran un error del servidor, el registro dice `appSecret is not set` | falta `NUXT_APP_SECRET` |
| «Not allowed» al cargar las entradas | `NUXT_PUBLIC_EDITOR_REPOSITORY` indica un repositorio distinto de aquel para el que está instalada la GitHub App, o la cuenta no puede escribir en él |
| Las entradas no cargan en la administración después de añadir `trailingSlash` a `vercel.json` | quítalo: también redirige las peticiones que la administración envía a GitHub |
| Una imagen recién subida responde con 404 en el sitio público | se pone en línea con la siguiente compilación, es decir, cuando algo publicado la usa |
| La búsqueda de la administración dice que el índice no está disponible | `url` en `settings.yml` está vacío o es incorrecto, o el sitio público no se ha compilado desde entonces |
