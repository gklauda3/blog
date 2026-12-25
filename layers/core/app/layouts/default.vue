<template>
  <div class="min-h-screen bg-page bg-pattern-page font-body text-body text-ink">
    <div class="mx-auto max-w-frame shadow-frame lg:my-8">
      <SiteHeader />
      <SiteNav />

      <div class="grid gap-5 bg-canvas bg-pattern-canvas p-2.5 md:grid-cols-[minmax(0,1fr)_16rem] md:pt-5">
        <main class="min-w-0">
          <slot />
        </main>
        <SidebarColumn />
      </div>

      <SiteFooter />
    </div>
  </div>
</template>
