import { describe, expect, it } from 'vitest'
import { applyMarkdown, type MarkdownFormat } from './applyMarkdown'

// "¦" marks the selection borders, a single "¦" is the cursor
const apply = (input: string, format: MarkdownFormat) => {
  const [before, selected, after] = input.split('¦')
  const result = applyMarkdown(
    {
      text: before + selected + (after ?? ''),
      start: before.length,
      end: before.length + (after === undefined ? 0 : selected.length),
    },
    format
  )
  const { text, start, end } = result
  return start === end
    ? `${text.slice(0, start)}¦${text.slice(start)}`
    : `${text.slice(0, start)}¦${text.slice(start, end)}¦${text.slice(end)}`
}

describe('Markdown formatting', () => {
  it.each<[MarkdownFormat, string, string]>([
    ['bold', 'a ¦b¦ c', 'a **¦b¦** c'],
    ['bold', 'a **¦b¦** c', 'a ¦b¦ c'],
    ['bold', 'a ¦b ¦c', 'a **¦b¦** c'],
    ['bold', 'a ¦', 'a **¦**'],
    ['italic', '¦b¦', '*¦b¦*'],
    ['italic', '*¦b¦*', '¦b¦'],
    ['italic', '**¦b¦**', '***¦b¦***'],
    ['italic', '***¦b¦***', '**¦b¦**'],
    ['bold', '***¦b¦***', '*¦b¦*'],
    ['strikethrough', 'a ¦b¦', 'a ~~¦b¦~~'],
    ['spoiler', 'a ¦b¦', 'a ||¦b¦||'],
    ['spoiler', 'a ||¦b¦||', 'a ¦b¦'],
    ['bulletList', 'x\none¦', 'x\n- one¦'],
    ['bulletList', '¦a\nb¦\nc', '¦- a\n- b¦\nc'],
    ['bulletList', '¦- a\n- b¦', '¦a\nb¦'],
    ['numberedList', '¦- a\n- b¦', '¦1. a\n2. b¦'],
    ['link', 'see ¦here¦', 'see [here](¦https://¦)'],
    ['link', '¦https://example.org¦', '[¦](https://example.org)'],
    ['link', '¦', '[¦](https://)'],
  ])('%s: %j', (format, input, expected) => {
    expect(apply(input, format)).toBe(expected)
  })
})
