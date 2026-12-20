import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Category, QuizMode, Word } from '../lib/quiz'

type SortOption = 'number' | 'alphabet' | 'korean'

type Props = {
  categories: Category[]
  selectedId: number | null
  sort: SortOption
  onSelect: (id: number) => void
  onSortChange: (sort: SortOption) => void
  onChanged: () => void
  onStart: (
    words: Word[],
    category: Category,
    caseSensitive: boolean,
    mode: QuizMode
  ) => void
}

const MAX_CATEGORY_COUNT = 100

export default function Home({
  categories,
  selectedId,
  sort,
  onSelect,
  onSortChange,
  onChanged,
  onStart,
}: Props) {
  const canAddCategory = categories.length < MAX_CATEGORY_COUNT

  const [newCategory, setNewCategory] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [word, setWord] = useState('')
  const [meaning, setMeaning] = useState('')
  const [words, setWords] = useState<Word[]>([])
  const [caseSensitive, setCaseSensitive] = useState(true)
  const [quizMode, setQuizMode] = useState<QuizMode>('puzzle')
  const [message, setMessage] = useState('')
  const [loadingWords, setLoadingWords] = useState(false)

  const selected = categories.find((category) => category.id === selectedId)

  // 선택된 카테고리의 단어 불러오기
  const loadWords = async (id: number) => {
    setLoadingWords(true)
    try {
      const response = await api(`categories/${id}/words`)
      setWords(response.ok ? await response.json() : [])
    } catch {
      setWords([])
    } finally {
      setLoadingWords(false)
    }
  }

  useEffect(() => {
    if (selectedId) loadWords(selectedId)
    else setWords([])
  }, [selectedId])

  // 공통 요청 함수
  const request = async (path: string, init: RequestInit) => {
    const response = await api(path, init)
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.detail || '잠시 후 다시 시도해 주세요.')
    return data
  }

  // 카테고리 추가
  const addCategory = async (event: React.FormEvent) => {
    event.preventDefault()
    setMessage('')

    if (!newCategory.trim()) {
      return setMessage('카테고리 이름을 입력해 주세요.')
    }
    if (!canAddCategory) {
      return setMessage(
        `카테고리는 최대 ${MAX_CATEGORY_COUNT}개까지 만들 수 있어요.`
      )
    }

    try {
      const category = await request('categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategory }),
      })
      setNewCategory('')
      await onChanged()
      onSelect(category.id)
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '저장하지 못했어요.'
      )
    }
  }

  // 카테고리 이름 수정
  const saveCategory = async (id: number) => {
    setMessage('')

    if (!editingName.trim()) {
      return setMessage('카테고리 이름을 입력해 주세요.')
    }

    try {
      await request(`categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingName }),
      })
      setEditingId(null)
      await onChanged()
      setMessage('카테고리 이름을 바꿨어요.')
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '수정하지 못했어요.'
      )
    }
  }

  // 카테고리 삭제
  const removeCategory = async (category: Category) => {
    if (
      !window.confirm(
        `'${category.name}' 카테고리와 안의 단어를 모두 삭제할까요?`
      )
    )
      return

    setMessage('')

    try {
      await request(`categories/${category.id}`, {
        method: 'DELETE',
      })

      if (selectedId === category.id) {
        onSelect(categories.find((item) => item.id !== category.id)?.id || 0)
      }

      await onChanged()
      setMessage('카테고리를 삭제했어요.')
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '삭제하지 못했어요.'
      )
    }
  }

  // 단어 추가
  const addWord = async (event: React.FormEvent) => {
    event.preventDefault()
    setMessage('')

    if (!selectedId) {
      return setMessage('먼저 카테고리를 골라 주세요.')
    }
    if (!word.trim() || !meaning.trim()) {
      return setMessage('영어 단어와 뜻을 모두 입력해 주세요.')
    }

    try {
      await request(`categories/${selectedId}/words`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, meaning }),
      })

      setWord('')
      setMeaning('')

      await loadWords(selectedId)
      await onChanged()
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '저장하지 못했어요.'
      )
    }
  }

  // 단어 삭제
  const removeWord = async (wordId: number) => {
    try {
      await request(`words/${wordId}`, { method: 'DELETE' })
      if (selectedId) await loadWords(selectedId)
      await onChanged()
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : '삭제하지 못했어요.'
      )
    }
  }

  // 단어 CSV 내보내기 (엑셀용) — 유지
  const exportWords = () => {
    if (!selected || words.length === 0) return

    const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`

    const csv =
      '\ufeff' +
      [
        ['카테고리', '영어 단어', '뜻'],
        ...words.map((item) => [selected.name, item.word, item.meaning]),
      ]
        .map((row) => row.map(escapeCsv).join(','))
        .join('\r\n')

    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    )
    link.download = `${selected.name}-단어장.csv`

    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(link.href)
  }

  return (
    <main className="screen home-screen">
      {/* 상단 히어로 영역 */}
      <section className="hero">
        <span className="hero-bubble bubble-one">A</span>
        <span className="hero-bubble bubble-two">★</span>
        <p className="eyebrow">WORD PUZZLE CLUB</p>
        <h1>
          영어 퀴즈 <span>놀이터</span> 🎈
        </h1>
        <p>내가 모은 단어로 즐기는 알파벳 퍼즐 시간!</p>
      </section>

      {/* 메인 2단 그리드 */}
      <section className="home-grid">
        {/* 왼쪽: 카테고리 관리 패널 */}
        <article className="panel category-panel">
          <div className="panel-title">
            <div>
              <p className="mini-label">STEP 1</p>
              <h2>카테고리 관리 🗂️</h2>
            </div>
            <label className="sort-control">
              정렬
              <select
                value={sort}
                onChange={(event) =>
                  onSortChange(event.target.value as SortOption)
                }
                aria-label="카테고리 정렬 기준"
              >
                <option value="number">번호순</option>
                <option value="alphabet">알파벳순</option>
                <option value="korean">한글순</option>
              </select>
            </label>
          </div>

          {/* 새 카테고리 추가 폼 */}
          <form className="inline-form" onSubmit={addCategory}>
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              placeholder="예: 여행 단어"
              aria-label="새 카테고리"
              disabled={!canAddCategory}
            />
            <button
              className="icon-button"
              aria-label="카테고리 추가"
              disabled={!canAddCategory}
            >
              ＋
            </button>
          </form>

          <p className="category-guide">
            카테고리는 최대 {MAX_CATEGORY_COUNT}개까지 추가할 수 있어요.
          </p>

          {/* 카테고리 리스트: 높이 제한 + 내부 스크롤 */}
          <div
            className="category-list-scroll"
            style={{ maxHeight: '360px', overflowY: 'auto' }}
          >
            <div className="category-list">
              {categories.length === 0 ? (
                <p className="empty">첫 카테고리를 만들어 볼까요?</p>
              ) : (
                categories.map((category) => (
                  <div
                    className={`category-card ${
                      selectedId === category.id ? 'selected' : ''
                    }`}
                    key={category.id}
                  >
                    {editingId === category.id ? (
                      <div className="category-edit">
                        <input
                          autoFocus
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          aria-label="카테고리 이름 수정"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveCategory(category.id)
                            if (e.key === 'Escape') setEditingId(null)
                          }}
                        />
                        <div>
                          <button
                            className="mini-action save"
                            type="button"
                            onClick={() => saveCategory(category.id)}
                          >
                            저장
                          </button>
                          <button
                            className="mini-action"
                            type="button"
                            onClick={() => setEditingId(null)}
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          className="category-select"
                          type="button"
                          onClick={() => onSelect(category.id)}
                        >
                          <span className="folder">📁</span>
                          <span>
                            <b>{category.name}</b>
                            <small>단어 {category.word_count}개</small>
                          </span>
                          <span className="choice">
                            {selectedId === category.id ? '선택됨' : '선택'}
                          </span>
                        </button>
                        <div className="category-actions">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(category.id)
                              setEditingName(category.name)
                            }}
                            aria-label={`${category.name} 수정`}
                          >
                            ✏️
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCategory(category)}
                            aria-label={`${category.name} 삭제`}
                          >
                            🗑️
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </article>

        {/* 오른쪽: 단어장 + 퀴즈 설정/시작 패널 */}
        <article className="panel words-panel">
          <div>
            <p className="mini-label">STEP 2</p>
            <h2>
              {selected ? `${selected.name} 단어장 ✍️` : '단어장 ✍️'}
            </h2>
          </div>

          {/* 단어 추가 폼 */}
          <form className="word-form" onSubmit={addWord}>
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="영어 단어"
              disabled={!selected}
            />
            <input
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              placeholder="뜻"
              disabled={!selected}
            />
            <button disabled={!selected}>단어 담기</button>
          </form>

          {/* 퀴즈 유형 선택 */}
          <div
            className="quiz-mode-picker"
            role="group"
            aria-label="퀴즈 유형 선택"
          >
            <p className="mini-label">QUIZ TYPE</p>
            <div>
              <button
                type="button"
                className={quizMode === 'puzzle' ? 'active' : ''}
                onClick={() => setQuizMode('puzzle')}
              >
                <span>🧩</span>
                <b>단어퍼즐</b>
                <small>글자를 순서대로 완성해요</small>
              </button>
              <button
                type="button"
                className={quizMode === 'choice' ? 'active' : ''}
                onClick={() => setQuizMode('choice')}
              >
                <span>💡</span>
                <b>뜻 보고 고르기</b>
                <small>알맞은 영어 단어를 골라요</small>
              </button>
            </div>
          </div>

          {/* 퀴즈 설정 + 시작 버튼 */}
          <div className="quiz-settings quiz-launch">
            <label className="case-setting">
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
                aria-label="대소문자를 구분해서 풀기"
              />
              <span className="case-check" aria-hidden="true">
                {caseSensitive ? '✓' : ''}
              </span>
              <span>
                <b>대소문자를 구분해서 풀기</b>
                <small>기본으로 선택되어 있어요</small>
              </span>
            </label>
            <button
              className="start-button"
              disabled={!selected || words.length === 0 || loadingWords}
              onClick={() =>
                selected && onStart(words, selected, caseSensitive, quizMode)
              }
            >
              {loadingWords ? '단어 준비 중…' : '퀴즈 시작! 🚀'}
            </button>
          </div>

          {/* 퀴즈 준비 안내 문구 */}
          {!loadingWords && selected && words.length > 0 && (
            <p className="quiz-ready">
              🎈 {words.length}개 단어로{' '}
              {quizMode === 'puzzle' ? '알파벳 퍼즐' : '뜻 보고 고르기'}
              를 시작할 수 있어요.
            </p>
          )}

          {/* 단어 목록 */}
          <div className="word-list">
            {loadingWords ? (
              <p className="empty">단어를 불러오는 중이에요…</p>
            ) : !selected ? (
              <p className="empty">왼쪽에서 카테고리를 선택해 주세요.</p>
            ) : words.length === 0 ? (
              <p className="empty">새 단어를 추가하면 여기에 보여요.</p>
            ) : (
              words.map((item) => (
                <div className="word-row" key={item.id}>
                  <b>{item.word}</b>
                  <span>{item.meaning}</span>
                  <button
                    onClick={() => removeWord(item.id)}
                    aria-label={`${item.word} 삭제`}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          {/* 엑셀용 내보내기 버튼 (유지) */}
          <div className="export-row">
            <span>
              카테고리·영단어·뜻을 엑셀에서 열 수 있는 파일로 저장해요.
            </span>
            <button
              className="export-button"
              type="button"
              disabled={!selected || words.length === 0}
              onClick={exportWords}
            >
              📥 엑셀용 내보내기
            </button>
          </div>

          {/* 안내/오류 메시지 */}
          {message && (
            <p className="form-message" role="alert">
              {message}
            </p>
          )}
        </article>
      </section>
    </main>
  )
}