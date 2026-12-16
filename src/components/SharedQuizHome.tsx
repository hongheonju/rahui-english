import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Category, QuizMode, Word } from '../lib/quiz'

type Props = {
  categories: Category[]
  selectedId: number | null
  initialQuizMode: QuizMode
  initialCaseSensitive: boolean
  onSelect: (id: number) => void
  onStart: (words: Word[], category: Category, caseSensitive: boolean, mode: QuizMode) => void
}

export default function SharedQuizHome({ categories, selectedId, initialQuizMode, initialCaseSensitive, onSelect, onStart }: Props) {
  const [words, setWords] = useState<Word[]>([])
  const [caseSensitive, setCaseSensitive] = useState(initialCaseSensitive)
  const [quizMode, setQuizMode] = useState<QuizMode>(initialQuizMode)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [keyword, setKeyword] = useState('')
  const [showAll, setShowAll] = useState(false)
  const selected = categories.find((category) => category.id === selectedId)
  const filteredCategories = categories.filter((category) => category.name.toLocaleLowerCase().includes(keyword.trim().toLocaleLowerCase()))
  const visibleCategories = showAll ? filteredCategories : filteredCategories.slice(0, 8)

  useEffect(() => {
    if (!selectedId) {
      setWords([])
      return
    }
    const loadWords = async () => {
      setLoading(true)
      setMessage('')
      try {
        const response = await api(`categories/${selectedId}/words`)
        if (!response.ok) throw new Error()
        setWords(await response.json())
      } catch {
        setWords([])
        setMessage('단어를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')
      } finally {
        setLoading(false)
      }
    }
    loadWords()
  }, [selectedId])

  return <main className="screen shared-screen">
    <section className="shared-card">
      <div className="shared-mark" aria-hidden="true">🎈</div>
      <p className="eyebrow">WORD PUZZLE CLUB</p>
      <h1>영어 퀴즈 <span>놀이터</span></h1>
      <p className="shared-copy">카테고리를 고르고, 원하는 방식으로 단어 퀴즈에 도전해 보세요!</p>
      <section className="shared-section" aria-labelledby="shared-category-title">
        <div className="shared-heading"><span>🗂️</span><div><p className="mini-label">QUIZ CATEGORY</p><h2 id="shared-category-title">퀴즈 카테고리</h2></div></div>
        {categories.length === 0 ? <p className="empty">아직 준비된 퀴즈가 없어요.</p> : <>
          <div className="shared-search-area">
            <label className="shared-search-title" htmlFor="category-search">🔎 카테고리 검색</label>
            <label className="shared-search" htmlFor="category-search"><span aria-hidden="true">🔎</span><input id="category-search" value={keyword} onChange={(event) => { setKeyword(event.target.value); setShowAll(false) }} placeholder="카테고리 이름으로 찾기" aria-label="카테고리 검색" /></label>
          </div>
          <p className="category-count">전체 {categories.length}개 · 지금 {visibleCategories.length}개 표시</p>
          {visibleCategories.length === 0 ? <p className="empty">찾는 카테고리가 없어요.</p> : <div className="shared-category-scroll" tabIndex={0} aria-label="스크롤하여 카테고리 고르기"><div className="shared-category-grid">
            {visibleCategories.map((category) => <button className={`shared-category ${selectedId === category.id ? 'selected' : ''}`} type="button" key={category.id} onClick={() => onSelect(category.id)}>
              <span className="folder">📁</span><span><b>{category.name}</b><small>단어 {category.word_count}개</small></span><span className="shared-select">{selectedId === category.id ? '선택됨 ✓' : '선택'}</span>
            </button>)}
          </div></div>}
          {filteredCategories.length > 8 && <button className="show-categories-button" type="button" onClick={() => setShowAll((value) => !value)}>{showAll ? '접어 보기 ↑' : `카테고리 ${filteredCategories.length - 8}개 더 보기 ↓`}</button>}
        </>}
      </section>
      <section className="shared-start" aria-label="퀴즈 설정">
        <div><b>{selected ? `${selected.name} 퀴즈` : '카테고리를 골라 주세요'}</b><small>{loading ? '단어를 준비하고 있어요…' : selected ? `총 ${words.length}개 단어를 풀어요` : '카테고리별 단어 퀴즈를 즐길 수 있어요'}</small></div>
        <div className="quiz-mode-picker compact" role="group" aria-label="퀴즈 유형 선택"><p className="mini-label">QUIZ TYPE</p><div><button type="button" className={quizMode === 'puzzle' ? 'active' : ''} onClick={() => setQuizMode('puzzle')}><span>🧩</span><b>단어퍼즐</b><small>글자 완성</small></button><button type="button" className={quizMode === 'choice' ? 'active' : ''} onClick={() => setQuizMode('choice')}><span>💡</span><b>뜻 보고 고르기</b><small>단어 선택</small></button></div></div>
        <label className="case-setting"><input type="checkbox" checked={caseSensitive} onChange={(event) => setCaseSensitive(event.target.checked)} aria-label="대소문자를 구분해서 풀기" /><span className="case-check" aria-hidden="true">{caseSensitive ? '✓' : ''}</span><span><b>대소문자 구분</b><small>기본 선택</small></span></label>
        <button className="start-button shared-start-button" disabled={!selected || !words.length || loading} onClick={() => selected && onStart(words, selected, caseSensitive, quizMode)}>퀴즈 시작! 🚀</button>
      </section>
      {message && <p className="form-message" role="alert">{message}</p>}
    </section>
  </main>
}
