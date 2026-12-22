import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MarkdownText } from './MarkdownText'

const render = (text: string) =>
  renderToStaticMarkup(<MarkdownText>{text}</MarkdownText>)

describe('Markdown text', () => {
  it('renders text formatting and lists', () => {
    const html = render('**bold** *italic*\n\n- a\n- b\n\n1. c')
    expect(html).toContain('<strong>bold</strong> <em>italic</em>')
    expect(html).toMatch(/<ul>\s*<li>a<\/li>\s*<li>b<\/li>\s*<\/ul>/)
    expect(html).toMatch(/<ol>\s*<li>c<\/li>\s*<\/ol>/)
  })

  it('links Markdown links and plain URLs', () => {
    const html = render('[site](https://a.example) and https://b.example/x.')
    expect(html).toContain('href="https://a.example"')
    expect(html).toContain('href="https://b.example/x"')
    expect(html.match(/rel="nofollow ugc noopener noreferrer"/g)).toHaveLength(
      2
    )
  })

  it('strikes text between double tildes only', () => {
    expect(render('~~old~~ ~5 km~')).toContain('<del>old</del> ~5 km~')
  })

  it.each([
    ['||secret||', ['secret']],
    ['a ||**b** c|| d ||e||', ['<strong>b</strong> c', 'e']],
    ['**||b||**', ['b']],
    ['- ||item||', ['item']],
    ['||**b**||', ['<strong>b</strong>']],
    ['a || b || c', []],
    ['||open', []],
    ['||||', []],
  ])('hides spoilers: %s', (text, spoilers) => {
    const matches = render(text).matchAll(
      /class="markdown-spoiler"[^>]*><span>(.*?)<\/span>/g
    )
    expect([...matches].map((match) => match[1])).toEqual(spoilers)
  })

  it('keeps spoiler markers out of URLs', () => {
    const html = render('||see https://a.example/x||')
    expect(html).toContain('href="https://a.example/x"')
    expect(html).not.toContain('||')
  })

  it('does not render HTML, images or script links', () => {
    const html = render(
      '<b>x</b> ![i](https://a.example/i.png) [y](javascript:alert)'
    )
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('javascript:')
  })
})
