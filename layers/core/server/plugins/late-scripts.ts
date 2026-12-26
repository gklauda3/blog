// A built page is complete without its scripts: text, images and links are
// in the HTML. The scripts only make it interactive (search window, menu,
// moving between pages without reloading). Started at once, they compete
// with the stylesheet and the first image for the connection, and the
// browser paints only after they have run: on a slow phone that is seconds.
//
// So the pages written by the static build start their scripts when the page
// has loaded and the browser is idle, or at the first touch, key or click,
// whichever comes first. Pages rendered on request (the development server,
// the administration) keep the usual order.

const ENTRY = /<script type="module" src="([^"]+)"([^>]*)><\/script>/g
const PAYLOAD_PRELOAD = /<link rel="preload" as="fetch"[^>]*>/g

function loader(sources: string[]): string {
  return `<script>(function(){var s=${JSON.stringify(sources)},d=0;function g(){if(d)return;d=1;s.forEach(function(u){var e=document.createElement("script");e.type="module";e.crossOrigin="";e.src=u;document.head.appendChild(e)})}["pointerdown","keydown","touchstart"].forEach(function(n){addEventListener(n,g,{once:true,passive:true,capture:true})});function i(){"requestIdleCallback"in window?requestIdleCallback(g,{timeout:3000}):setTimeout(g,300)}document.readyState==="complete"?i():addEventListener("load",i)})()</script>`
}

export default defineNitroPlugin((nitroApp) => {
  if (!import.meta.prerender) return

  nitroApp.hooks.hook('render:html', (html) => {
    const sources: string[] = []
    for (const part of ['head', 'bodyPrepend', 'bodyAppend'] as const) {
      html[part] = html[part].map(chunk => chunk
        .replace(ENTRY, (_match, source: string) => {
          sources.push(source)
          return ''
        })
        // The data of the page is fetched by the scripts when they start.
        .replace(PAYLOAD_PRELOAD, ''))
    }
    if (sources.length) html.bodyAppend.push(loader(sources))
  })
})
