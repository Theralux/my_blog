import assert from 'node:assert/strict'
import test from 'node:test'
import { createMarkdownExit } from 'markdown-exit'
import { configureMarkdown } from '../markdown.mjs'
import { renderPreview } from './markdown.mjs'

test('工作台和文章按段落自动缩进，保留行内空格及续行缩进', () => {
  const blog = createMarkdownExit({ html: true }).use(configureMarkdown)
  const source = '  一  二\r\n   **三**\n\n　　四'
  const expected = '<p class="post-paragraph">一\u00a0 二<br>\n\u00a0\u00a0\u00a0<strong>三</strong></p>\n<p class="post-paragraph">四</p>\n'
  assert.equal(renderPreview(source).html, expected)
  assert.equal(blog.render(source, { id: '/pages/posts/note.md' }), expected)
  assert.equal(blog.render(source, { id: 'F:\\blog\\pages\\posts\\note.md' }), expected)
  assert.equal(blog.render('  介绍', { id: '/pages/about/index.md' }), '<p>\u00a0\u00a0介绍</p>\n')
  assert.match(blog.render('![图](a.jpg =300x200)'), /width="300" height="200"/)
})

test('原有段首空格不叠加，非正文内容不自动缩进', () => {
  for (const prefix of ['', ' ', '   ', '　　', '&emsp;&emsp;', '&nbsp;&nbsp;']) {
    assert.equal(renderPreview(prefix + '**正文**').html, '<p class="post-paragraph"><strong>正文</strong></p>\n')
  }
  const { html } = renderPreview([
    '# 标题', '', '> 引用', '', '- 列表', '', '- 第二项', '',
    '![图片](a.jpg)', '', '![左](a.jpg)\n![右](b.jpg)', '', '    代码块',
  ].join('\n'))
  assert.doesNotMatch(html, /post-paragraph/)
})

test('代码、列表和转义示例保留 Markdown 语义', () => {
  const { html, imageWarning } = renderPreview([
    '    代码  内容', '', '- 外层', '  - 内层', '',
    '`<img src="a.jpg">`', '', '```md', '  ! [示例](a.jpg', '![示例](a.jpg =300x200)', '```',
  ].join('\n'))
  assert.match(html, /<pre><code>代码  内容/)
  assert.match(html, /<li>外层\s*<ul>\s*<li>内层/)
  assert.match(html, /  ! \[示例\]\(a.jpg/)
  assert.doesNotMatch(html, /<img|\u00a0/)
  assert.equal(imageWarning, undefined)
})

test('图片支持 HTML 属性、CSS 尺寸、Markdown 属性和宽高简写', () => {
  for (const [source, expected] of [
    ['<img src="a.jpg" alt="图" width="300" height="200">', /width="300" height="200"/],
    ['<img src="a.jpg" style="width: 50%; height: auto; zoom: 80%;" />', /data-width="50%" data-height="auto" data-zoom="80%"/],
    ['![图](a.jpg){width=240 height=150}', /width="240" height="150"/],
    ['![图](a.jpg){style="max-width: 16rem; width: 50%;"}', /data-max-width="16rem" data-width="50%"/],
    ['![图](a.jpg =300x200)', /width="300" height="200"/],
    ['![图](a.jpg =300x)', /width="300"/],
    ['![图](a.jpg "标题")', /<figcaption>标题<\/figcaption>/],
  ]) {
    const { html, imageWarning } = renderPreview(source)
    assert.match(html, /<img src="a.jpg"/, source)
    assert.match(html, expected, source)
    assert.equal(imageWarning, undefined)
  }
})

test('预览不执行任意 HTML、事件属性和图片尺寸之外的 CSS', () => {
  const { html } = renderPreview([
    '<script>alert(1)</script>',
    '<img src="javascript:alert(1)">',
    '<img src="a.jpg" alt="&quot;test" onerror="bad()" style="position:fixed; width:50%">',
    '![图](a.jpg){style="height:url(other)" onload="bad()"}',
    '[链接](https://example.org){style="color:red"}',
  ].join('\n\n'))
  assert.doesNotMatch(html, /<script|<img src="javascript:| onerror=| onload=| style=|position:|url\(/)
  assert.match(html, /alt="&quot;test" data-width="50%"/)
  assert.match(html, /rel="noopener noreferrer"/)
})

test('图片语法提示标出正文行号，忽略合法的多行图片', () => {
  assert.equal(renderPreview('# 标题\n文字\n  ! [图](/images/a.jpg').imageWarning, 3)
  assert.equal(renderPreview('![图](/images/a.jpg').imageWarning, 1)
  assert.equal(renderPreview('![图](\n/images/a.jpg\n)').imageWarning, undefined)
})

test('任务列表、脚注、表情及表格对齐可在预览中显示', () => {
  const { html } = renderPreview('- [x] 已完成 :smile: [^1]\n\n[^1]: 说明\n\n| 左 | 右 |\n| :- | -: |\n| A | B |')
  assert.match(html, /checked="" disabled=""/)
  assert.match(html, /😄/)
  assert.match(html, /class="footnotes"/)
  assert.match(html, /<td class="align-right">B<\/td>/)
  assert.doesNotMatch(html, / style=/)
})
