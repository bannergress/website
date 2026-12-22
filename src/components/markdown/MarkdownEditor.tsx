import { useRef, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import { Button, Input } from 'antd'
import type { TextAreaRef } from 'antd/es/input/TextArea'
import {
  BoldOutlined,
  EyeInvisibleOutlined,
  ItalicOutlined,
  LinkOutlined,
  OrderedListOutlined,
  StrikethroughOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { useTranslation } from 'react-i18next'
import { applyMarkdown, type MarkdownFormat } from './applyMarkdown'
import './Markdown.scss'

const formats: [MarkdownFormat, ReactNode][] = [
  ['bold', <BoldOutlined key="icon" />],
  ['italic', <ItalicOutlined key="icon" />],
  ['strikethrough', <StrikethroughOutlined key="icon" />],
  ['spoiler', <EyeInvisibleOutlined key="icon" />],
  ['bulletList', <UnorderedListOutlined key="icon" />],
  ['numberedList', <OrderedListOutlined key="icon" />],
  ['link', <LinkOutlined key="icon" />],
]

export function MarkdownEditor({
  id,
  ref,
  value,
  disabled,
  onChange,
}: {
  id: string
  ref?: Ref<TextAreaRef>
  value: string
  disabled?: boolean
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  const container = useRef<HTMLDivElement>(null)

  const format = (type: MarkdownFormat) => {
    const textarea = container.current?.querySelector('textarea')
    if (!textarea) return
    const { selectionStart, selectionEnd } = textarea
    const { text, start, end } = applyMarkdown(
      { text: value, start: selectionStart, end: selectionEnd },
      type
    )
    // The new text must be in the field before the selection can be restored
    flushSync(() => onChange(text))
    textarea.focus()
    textarea.setSelectionRange(start, end)
  }

  return (
    <div className="markdown-editor" ref={container}>
      <div
        className="markdown-toolbar"
        role="group"
        aria-label={t('markdown.title')}
      >
        {formats.map(([type, icon]) => (
          <Button
            key={type}
            type="text"
            icon={icon}
            title={t(`markdown.${type}`)}
            aria-label={t(`markdown.${type}`)}
            aria-controls={id}
            disabled={disabled}
            onClick={() => format(type)}
          />
        ))}
      </div>
      <Input.TextArea
        variant="borderless"
        id={id}
        ref={ref}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        autoSize={{ minRows: 4, maxRows: 10 }}
      />
    </div>
  )
}
