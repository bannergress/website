import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import Markdown, { type Components, type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { remarkSpoiler } from './remarkSpoiler'
import './Markdown.scss'

const allowedElements = [
  'p',
  'br',
  'strong',
  'em',
  'del',
  'mark',
  'a',
  'ul',
  'ol',
  'li',
]
const remarkPlugins: Options['remarkPlugins'] = [
  // A single tilde is common in plain text, for example "~5 km"
  [remarkGfm, { singleTilde: false }],
  remarkSpoiler,
]

function Spoiler({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()
  const [hidden, setHidden] = useState(true)
  const reveal = () => setHidden(false)

  return hidden ? (
    <span
      className="markdown-spoiler"
      role="button"
      tabIndex={0}
      aria-label={t('markdown.showSpoiler')}
      title={t('markdown.showSpoiler')}
      onClick={reveal}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        reveal()
      }}
    >
      <span>{children}</span>
    </span>
  ) : (
    <span>{children}</span>
  )
}

const components: Components = {
  mark: ({ children }) => <Spoiler>{children}</Spoiler>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="nofollow ugc noopener noreferrer">
      {children}
    </a>
  ),
}

/** Renders the Markdown of a user text. Plain URLs become links. */
export function MarkdownText({ children }: { children: string }) {
  return (
    <div className="markdown-text">
      <Markdown
        allowedElements={allowedElements}
        unwrapDisallowed
        remarkPlugins={remarkPlugins}
        components={components}
      >
        {children}
      </Markdown>
    </div>
  )
}
