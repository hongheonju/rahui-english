import { useState } from 'react'
import { api } from '../lib/api'
import type { Category, QuizMode } from '../lib/quiz'
type Props = { category: Category | undefined; quizMode: QuizMode; caseSensitive: boolean }
type ShareResult = { token: string }
export default function ShareQuizLink({ category, quizMode, caseSensitive }: Props) {
  const [message, setMessage] = useState('')
  const [creating, setCreating] = useState(false)
  const createLink = async () => {
    setMessage('')
    setCreating(true)
    try {
      const response = await api('share-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category_id: category?.id || null, quiz_mode: quizMode, case_sensitive: caseSensitive }),
      })
      const data: ShareResult & { detail?: string } = await response.json().catch(() => ({} as ShareResult))
      if (!response.ok || !data.token) throw new Error(data.detail || '공유 링크를 만들지 못했어요.')
      const url = new URL(window.location.href)
      url.search = ''
      url.hash = ''
      url.searchParams.set('share', data.token)
      try {
        await navigator.clipboard.writeText(url.toString())
        setMessage('퀴즈 링크를 복사했어요. 원하는 분께 전달해 보세요!')
      } catch {
        window.prompt('아래 링크를 복사해 공유해 주세요.', url.toString())
        setMessage('공유 링크를 만들었어요.')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '공유 링크를 만들지 못했어요.')
    } finally {
      setCreating(false)
    }
  }
  return <section className="share-box" aria-labelledby="share-title">
    <div><p className="mini-label">ANYTIME QUIZ LINK</p><h3 id="share-title">🔗 언제든 쓰는 퀴즈 링크</h3><p>{category ? <><b>{category.name}</b> 카테고리를 기본으로 열어요.</> : '카테고리 선택 화면부터 열려요.'} 링크를 받은 사람은 관리 화면 없이 퀴즈만 즐길 수 있어요.</p></div>
    <button type="button" className="share-button" onClick={createLink} disabled={creating}>{creating ? '링크 만드는 중…' : '공유 링크 만들기'}</button>
    {message && <p className="share-message" role="status">{message}</p>}
  </section>
}
