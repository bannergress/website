import type { Link, PhrasingContent, Root, RootContent } from 'mdast'

type Marker = { opens: boolean; closes: boolean }
type Token = PhrasingContent | Marker

const isMarker = (token: Token): token is Marker => 'opens' in token

// The URL detection takes the closing marker for a part of the URL
function splitLink(link: Link): PhrasingContent[] {
  const [label] = link.children
  if (link.children.length !== 1 || label.type !== 'text') return [link]
  const index = label.value.indexOf('||')
  if (index < 1 || !link.url.endsWith(label.value)) return [link]
  const rest = label.value.slice(index)
  return [
    {
      ...link,
      url: link.url.slice(0, -rest.length),
      children: [{ type: 'text', value: label.value.slice(0, index) }],
    },
    { type: 'text', value: rest },
  ]
}

function tokenize(nodes: PhrasingContent[]): Token[] {
  return nodes.flatMap((node, index): Token[] => {
    if (node.type !== 'text') return [node]
    const parts = node.value.split('||')
    return parts.flatMap((value, part): Token[] => {
      const text: Token[] = value ? [{ type: 'text', value }] : []
      if (part === 0) return text
      const previous = parts[part - 1]
      // Like other Markdown markers: no whitespace on the inner side
      const opens = value
        ? !/^\s/.test(value)
        : part === parts.length - 1 && index < nodes.length - 1
      const closes = previous ? !/\s$/.test(previous) : part === 1 && index > 0
      return [{ opens, closes }, ...text]
    })
  })
}

function wrapSpoilers(nodes: PhrasingContent[]): PhrasingContent[] {
  const result: PhrasingContent[] = []
  let start: number | undefined
  for (const token of tokenize(nodes)) {
    if (!isMarker(token)) {
      result.push(token)
    } else if (start !== undefined && token.closes) {
      const children = result.splice(start).slice(1)
      result.push({ type: 'emphasis', data: { hName: 'mark' }, children })
      start = undefined
    } else {
      if (start === undefined && token.opens) start = result.length
      result.push({ type: 'text', value: '||' })
    }
  }
  return result
}

function transform(node: Root | RootContent) {
  if (!('children' in node)) return
  if (
    node.type === 'paragraph' ||
    node.type === 'strong' ||
    node.type === 'emphasis' ||
    node.type === 'delete' ||
    node.type === 'heading'
  ) {
    node.children = wrapSpoilers(
      node.children.flatMap((child) =>
        child.type === 'link' ? splitLink(child) : [child]
      )
    )
  }
  node.children.forEach(transform)
}

/** Turns `||text||` into a `mark` element, which MarkdownText renders as a spoiler. */
export const remarkSpoiler = () => (tree: Root) => transform(tree)
