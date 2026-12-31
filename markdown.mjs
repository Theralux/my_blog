import { legacyImgSize } from '@mdit/plugin-img-size'

// Valaxy and the workbench both run this after their built-in plugins.
export function configureMarkdown(md) {
  md.use(legacyImgSize) // ![说明](/images/photo.jpg =300x200)
  md.set({ breaks: true })
  md.core.ruler.push('prose_spaces', (state) => {
    const lines = state.src.split('\n')
    for (const [index, token] of state.tokens.entries()) {
      if (token.type !== 'inline' || !token.children) continue

      // The block parser has already distinguished paragraphs from indented
      // code, lists and figures. Only restore indentation in ordinary prose.
      const paragraph = token.level === 1 && state.tokens[index - 1]?.type === 'paragraph_open'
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
      restoreIndent()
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
