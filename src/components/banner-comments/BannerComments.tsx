import { useEffect, useRef } from 'react'
import {
  Alert,
  Button,
  ConfigProvider,
  Popconfirm,
  Rate,
  Spin,
  theme,
} from 'antd'
import type { TextAreaRef } from 'antd/es/input/TextArea'
import { useTranslation } from 'react-i18next'
import { Agent } from '../agent/Agent'
import LoginButton from '../login/login-button'
import { handlePromise } from '../../features/utils/async'
import {
  commentRatingFields,
  type RoundTheClockRating,
} from '../../features/comments/types'
import type { BannerCommentsState } from '../../features/comments/useBannerComments'
import { MarkdownEditor, MarkdownText } from '../markdown'
import './BannerComments.scss'

const roundTheClockRatings: RoundTheClockRating[] = [
  'unrestricted',
  'restricted',
]

// The app theme is compact (12px). Use the text size of the other banner views,
// including the popups that antd renders outside of this component.
const commentsTheme = {
  algorithm: theme.darkAlgorithm,
  token: { fontSize: 16, controlHeight: 40 },
  components: {
    Rate: {
      starBg: 'var(--color-gray)',
      starColor: 'var(--color-todo)',
      starSize: 26,
    },
  },
}

export function BannerComments(props: BannerCommentsProps) {
  return (
    <ConfigProvider theme={commentsTheme}>
      <BannerCommentsContent {...props} />
    </ConfigProvider>
  )
}

interface BannerCommentsProps {
  state: BannerCommentsState
  authenticated: boolean
  canPost: boolean
  canModerate: boolean
  active: boolean
  targetId?: string
}

function RoundTheClockSwitch({
  value,
  disabled,
  onChange,
}: {
  value: RoundTheClockRating | undefined
  disabled: boolean
  onChange: (value: RoundTheClockRating | undefined) => void
}) {
  const { t } = useTranslation()

  return (
    <div>
      <span id="comment-ratingRoundTheClock" className="banner-comment-label">
        {t('comments.ratingRoundTheClock')}
      </span>
      <div
        className="banner-comment-switch"
        role="group"
        aria-labelledby="comment-ratingRoundTheClock"
      >
        {roundTheClockRatings.map((rating) => (
          <button
            key={rating}
            type="button"
            className={`order-button${value === rating ? ' selected' : ''}`}
            aria-pressed={value === rating}
            disabled={disabled}
            onClick={() => onChange(value === rating ? undefined : rating)}
          >
            <div className="order-button-inner">{t(`comments.${rating}`)}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

function BannerCommentsContent({
  state,
  authenticated,
  canPost,
  canModerate,
  active,
  targetId,
}: BannerCommentsProps) {
  const { t, i18n } = useTranslation()
  const textarea = useRef<TextAreaRef>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const { items, draft, loading, busy, editingId, loadError, postingDenied } =
    state
  const targetFound = items.some((item) => item.uuid === targetId)
  const canWrite = canPost && !postingDenied

  useEffect(() => {
    if (!active || loading || !targetId || !targetFound) return
    const element = document.getElementById(`comment-${targetId}`)
    element?.scrollIntoView?.({ block: 'nearest' })
    element?.focus({ preventScroll: true })
  }, [active, loading, targetFound, targetId])

  useEffect(() => {
    if (active && editingId) textarea.current?.focus()
  }, [active, editingId])

  return (
    <section className="banner-comments" aria-label={t('comments.title')}>
      <div ref={feedback} tabIndex={-1} role="status" aria-live="polite">
        {state.notice && t(`comments.notice.${state.notice}`)}
      </div>
      {state.actionError && (
        <Alert
          type="error"
          showIcon
          title={t(
            state.actionError === 429
              ? 'comments.rateLimit'
              : state.actionError === 403
                ? 'comments.forbidden'
                : 'comments.actionError'
          )}
        />
      )}
      {!authenticated ? (
        <div className="banner-comments-composer">
          <p>{t('comments.signInRequired')}</p>
          <LoginButton className="positive-action-button">
            {t('comments.signIn')}
          </LoginButton>
        </div>
      ) : (
        <>
          {loading && (
            <div role="status" className="banner-comments-loading">
              <Spin /> {t('comments.loading')}
            </div>
          )}
          {loadError && (
            <Alert
              type="error"
              title={t('comments.loadError')}
              action={
                <Button
                  className="button-default"
                  disabled={busy || loading}
                  onClick={state.refresh}
                >
                  {t('comments.retry')}
                </Button>
              }
            />
          )}
          {!canWrite && <p>{t('comments.disabled')}</p>}
          {(canWrite || state.hasDraft) && (
            <form
              className="banner-comments-composer"
              onSubmit={(event) => {
                event.preventDefault()
                handlePromise(
                  state.submit().then((success) => {
                    if (success) feedback.current?.focus()
                  })
                )
              }}
            >
              {canWrite && <p>{t('comments.postmoderation')}</p>}
              <label htmlFor="comment-draft">
                {t(editingId ? 'comments.edit' : 'comments.write')}
              </label>
              <MarkdownEditor
                id="comment-draft"
                ref={textarea}
                value={draft.comment}
                disabled={busy}
                onChange={(comment) => state.setDraft({ ...draft, comment })}
              />
              <div className="banner-comment-ratings">
                <RoundTheClockSwitch
                  value={draft.ratingRoundTheClock}
                  disabled={busy}
                  onChange={(ratingRoundTheClock) =>
                    state.setDraft({ ...draft, ratingRoundTheClock })
                  }
                />
                {commentRatingFields.map((field) => (
                  <div key={field}>
                    <span
                      id={`comment-${field}`}
                      className="banner-comment-label"
                    >
                      {t(`comments.${field}`)}
                    </span>
                    <Rate
                      aria-labelledby={`comment-${field}`}
                      value={draft[field] ?? 0}
                      disabled={busy}
                      onChange={(value) =>
                        state.setDraft({
                          ...draft,
                          [field]: value === 0 ? undefined : value,
                        })
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="banner-comment-actions">
                <Button
                  className="positive-action-button"
                  htmlType="submit"
                  loading={busy}
                  disabled={
                    !canWrite || !state.hasContent || loading || loadError
                  }
                >
                  {t(editingId ? 'comments.save' : 'comments.submit')}
                </Button>
                {editingId && (
                  <Button
                    className="button-default"
                    disabled={busy}
                    onClick={state.resetDraft}
                  >
                    {t('comments.cancel')}
                  </Button>
                )}
              </div>
            </form>
          )}
          {targetId && !targetFound && !loading && !loadError && (
            <p role="status">{t('comments.unavailable')}</p>
          )}
          <div aria-busy={loading}>
            {!loading && !loadError && items.length === 0 && (
              <p>{t('comments.empty')}</p>
            )}
            {items.map((item) => (
              <article
                className="banner-comment"
                id={`comment-${item.uuid}`}
                key={item.uuid}
                tabIndex={-1}
              >
                <div className="banner-comment-heading">
                  {item.author?.faction ? (
                    <Agent
                      agent={{
                        name: item.author.name,
                        faction: item.author.faction,
                      }}
                      linkToAgentProfile={false}
                    />
                  ) : (
                    <span>
                      {item.author?.name ?? t('comments.anonymousAuthor')}
                    </span>
                  )}
                  <a href={`#comment-${encodeURIComponent(item.uuid)}`}>
                    <time dateTime={item.created}>
                      {new Date(item.created).toLocaleString(i18n.language)}
                    </time>
                  </a>
                </div>
                {item.comment && <MarkdownText>{item.comment}</MarkdownText>}
                {item.ratingRoundTheClock && (
                  <p className="banner-comment-rating">
                    <span>{t('comments.ratingRoundTheClock')}</span>
                    <span>{t(`comments.${item.ratingRoundTheClock}`)}</span>
                  </p>
                )}
                {commentRatingFields.map((field) => {
                  const value = item[field]
                  return value === undefined ? null : (
                    <div key={field} className="banner-comment-rating">
                      <span>{t(`comments.${field}`)}</span>
                      <span
                        role="img"
                        aria-label={t('comments.stars', { value })}
                      >
                        <Rate disabled value={value} />
                      </span>
                    </div>
                  )
                })}
                {canWrite && state.editableIds.includes(item.uuid) && (
                  <Button
                    className="button-default"
                    disabled={busy || loading || state.hasDraft}
                    onClick={() => state.edit(item)}
                  >
                    {t('comments.edit')}
                  </Button>
                )}
                {canModerate && (
                  <Popconfirm
                    title={t('comments.deleteConfirm')}
                    okText={t('comments.delete')}
                    cancelText={t('comments.cancel')}
                    onConfirm={() =>
                      handlePromise(
                        state
                          .remove(item.uuid)
                          .then(() => feedback.current?.focus())
                      )
                    }
                  >
                    <Button
                      className="negative-action-button"
                      disabled={busy || loading}
                    >
                      {t('comments.delete')}
                    </Button>
                  </Popconfirm>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
