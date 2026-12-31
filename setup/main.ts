import { defineAppSetup, scrollTo } from 'valaxy'

export default defineAppSetup(({ app, isClient }) => {
  if (!isClient) return

  // Valaxy 会拦截同页链接，但回顶后再选同一节时，锚点没变就不会滚动。
  function revisitSection(event: MouseEvent) {
    if (!event.defaultPrevented || !(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>('#yun-page-outline a.outline-link')
    if (link?.hash && link.hash === location.hash)
      scrollTo(link, link.hash, { smooth: false })
  }

  document.addEventListener('click', revisitSection)
  app.onUnmount(() => document.removeEventListener('click', revisitSection))
})
