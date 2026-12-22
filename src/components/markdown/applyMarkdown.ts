export type MarkdownFormat =
  | 'bold'
  | 'italic'
  | 'strikethrough'
  | 'spoiler'
  | 'bulletList'
  | 'numberedList'
  | 'link'

export interface TextSelection {
  text: string
  start: number
  end: number
}

const linkTarget = 'https://'
const listMarker = /^(?:- |\d+\. )/

function toggleWrap({ text, start, end }: TextSelection, marker: string) {
  // Markdown ignores markers that have whitespace on their inner side
  const selected = text.slice(start, end)
  if (selected.trim()) {
    start += selected.length - selected.trimStart().length
    end -= selected.length - selected.trimEnd().length
  }
  const before = text.slice(0, start)
  const inner = text.slice(start, end)
  const after = text.slice(end)
  const size = marker.length
  // Three asterisks are bold and italic, two are bold only
  const asterisks = Math.min(
    /\**$/.exec(before)![0].length,
    /^\**/.exec(after)![0].length
  )
  const active =
    marker === '*'
      ? asterisks === 1 || asterisks === 3
      : before.endsWith(marker) && after.startsWith(marker)

  return active
    ? {
        text: before.slice(0, -size) + inner + after.slice(size),
        start: start - size,
        end: end - size,
      }
    : {
        text: before + marker + inner + marker + after,
        start: start + size,
        end: end + size,
      }
}

function toggleList({ text, start, end }: TextSelection, numbered: boolean) {
  const from = text.lastIndexOf('\n', start - 1) + 1
  const lineEnd = text.indexOf('\n', end)
  const to = lineEnd === -1 ? text.length : lineEnd
  const lines = text.slice(from, to).split('\n')
  const active = lines.every((line) =>
    (numbered ? /^\d+\. / : /^- /).test(line)
  )
  const block = lines
    .map((line, index) => {
      const content = line.replace(listMarker, '')
      return active ? content : (numbered ? `${index + 1}. ` : '- ') + content
    })
    .join('\n')
  const cursor = from + block.length

  return {
    text: text.slice(0, from) + block + text.slice(to),
    start: lines.length === 1 ? cursor : from,
    end: cursor,
  }
}

function insertLink({ text, start, end }: TextSelection) {
  const selected = text.slice(start, end)
  const isUrl = /^https?:\/\/\S+$/.test(selected)
  const label = isUrl ? '' : selected
  const url = isUrl ? selected : linkTarget
  const urlStart = start + label.length + 3

  return {
    text: `${text.slice(0, start)}[${label}](${url})${text.slice(end)}`,
    // Continue with the part that is still missing
    start: label ? urlStart : start + 1,
    end: label ? urlStart + url.length : start + 1,
  }
}

export function applyMarkdown(
  selection: TextSelection,
  format: MarkdownFormat
): TextSelection {
  switch (format) {
    case 'bold':
      return toggleWrap(selection, '**')
    case 'italic':
      return toggleWrap(selection, '*')
    case 'strikethrough':
      return toggleWrap(selection, '~~')
    case 'spoiler':
      return toggleWrap(selection, '||')
    case 'link':
      return insertLink(selection)
    default:
      return toggleList(selection, format === 'numberedList')
  }
}
