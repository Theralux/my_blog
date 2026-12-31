import { legacyImgSize } from '@mdit/plugin-img-size'

// Valaxy and the workbench both run this after their built-in plugins.
export function configureMarkdown(md) {
  md.use(legacyImgSize) // ![说明](/images/photo.jpg =300x200)
  md.set({ breaks: true })
  md.core.ruler.push('prose_spaces', (state) => {
    const lines = state.src.split('\n')
    const isPost = state.env.postPreview || /(?:^|[\\/])pages[\\/]posts[\\/]/.test(state.env.id || '')
    for (const [index, token] of state.tokens.entries()) {
      if (token.type !== 'inline' || !token.children) continue

      const open = state.tokens[index - 1]
      const paragraph = token.level === 1 && open?.type === 'paragraph_open'
      const autoIndent = isPost && paragraph && token.children.some(child =>
        (child.type === 'text' && child.content.trim()) || child.type === 'code_inline' || child.type === 'emoji')
      // CSS supplies the first-line indent. Ignore old manual padding in the
      // rendered paragraph only, keeping source and continuation lines intact.
      if (autoIndent) {
        open.attrJoin('class', 'post-paragraph')
        const first = token.children[0]
        if (first.type === 'text') first.content = first.content.trimStart()
      }
      let line = paragraph && token.map ? token.map[0] : null
      const children = []
      function restoreIndent() {
        if (line === null) return
        const spaces = lines[line++]?.match(/^ +/)?.[0]
        if (!spaces) return
        const indent = new state.Token('text', '', 0)
        indent.content = '\u00a0'.repeat(spaces.length)
        children.push(indent)
      }
      if (autoIndent && line !== null) line++
      else restoreIndent()
      for (const child of token.children) {
        if (child.type === 'text') {
          // Keep a wrapping opportunity while surviving HTML/Vue whitespace folding.
          child.content = child.content.replace(/ {2,}/g, spaces => '\u00a0'.repeat(spaces.length - 1) + ' ')
        }
        children.push(child)
        if (child.type === 'softbreak' || child.type === 'hardbreak') restoreIndent()
      }
      token.children = children
    }
  })
}
