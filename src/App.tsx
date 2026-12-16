import { useState } from 'react'
import Home from './components/Home'
import Quiz from './components/Quiz'
import Result from './components/Result'
import { playChime } from './lib/sound'
import type { Category, QuizMode, Word } from './lib/quiz'

// 엑셀 → JSON 변환으로 생성된 words.json
// (App.tsx는 src 폴더 안에 있으므로, ../data/words.json 경로가 맞습니다)
import wordsJson from '../data/words.json'

// words.json 타입 정의
type JsonWord = {
  word: string
  meaning: string
  level: number
}

type JsonCategory = {
  category_id: string
  category_name: string
  words: JsonWord[]
}

type WordsJson = Record<string, JsonCategory>

type View = 'home' | 'quiz' | 'result'
type ResultData = { correct: number; total: number; seconds: number }

// words.json → Category[] 로 변환
function buildCategoriesFromJson(jsonData: WordsJson): Category[] {
  const categories: Category[] = []
  let idCounter = 1

  Object.keys(jsonData).forEach((key) => {
    const item = jsonData[key]
    categories.push({
      id: idCounter++,
      name: item.category_name,
      word_count: item.words.length,
    })
  })

  return categories
}

export default function App() {
  // 전체 카테고리 목록
  const [categories] = useState<Category[]>(() =>
    buildCategoriesFromJson(wordsJson as WordsJson)
  )

  // 학생 화면에서는 카테고리를 너무 길게 나열하지 않도록,
  // 앞에서부터 일정 개수만 보여주도록 제한합니다.
  const SHORT_COUNT = 6 // 처음 화면에 보여줄 카테고리 개수
  const visibleCategories = categories.slice(0, SHORT_COUNT)

  // 선택된 카테고리 ID
  const [selectedId, setSelectedId] = useState<number | null>(
    categories[0]?.id ?? null
  )

  // 현재 화면 상태: 홈 / 퀴즈 / 결과
  const [view, setView] = useState<View>('home')

  // 현재 진행 중인 퀴즈 세션
  const [session, setSession] = useState<{
    words: Word[]
    category: Category
    caseSensitive: boolean
    mode: QuizMode
  } | null>(null)

  // 결과 정보
  const [result, setResult] = useState<ResultData>({
    correct: 0,
    total: 0,
    seconds: 0,
  })

  // 정렬 방식 (Home 컴포넌트가 사용하는 값이므로 최소한으로 유지)
  const [sort, setSort] = useState<'number' | 'alphabet' | 'korean'>(
    'alphabet'
  )

  // 로딩/에러는 현재 사용하지 않지만,
  // 구조를 단순하게 유지하기 위해 기본값만 둡니다.
  const loading = false
  const error = ''

  // 퀴즈 시작
  const startQuiz = (
    words: Word[],
    category: Category,
    caseSensitive: boolean,
    mode: QuizMode
  ) => {
    playChime()
    setSession({ words, category, caseSensitive, mode })
    setView('quiz')
  }

  // 퀴즈 종료
  const finishQuiz = (correct: number, total: number, seconds: number) => {
    setResult({ correct, total, seconds })
    setView('result')
  }

  // 로딩 화면 (현재는 거의 나오지 않지만, 학생에게 보이는 문구만 단순하게 유지)
  if (loading) {
    return (
      <main className="screen loading-screen">
        🎈 단어장을 준비하고 있어요…
      </main>
    )
  }

  // 에러 화면 (혹시 모를 오류 대비)
  if (error) {
    return (
      <main className="screen loading-screen">
        <p>{error}</p>
        <button
          className="primary-button"
          onClick={() => window.location.reload()}
        >
          다시 불러오기
        </button>
      </main>
    )
  }

  // 퀴즈 진행 화면
  if (view === 'quiz' && session) {
    return <Quiz {...session} onFinish={finishQuiz} />
  }

  // 결과 화면
  if (view === 'result') {
    return (
      <Result
        {...result}
        onHome={() => setView('home')}
        onRestart={() => session && setView('quiz')}
        // sharedMode는 더 이상 사용하지 않으므로 기본값(false)로 처리하거나
        // Result 컴포넌트에서 선택 인자로 다루도록 구현되어 있어야 합니다.
        // 만약 필수라면 sharedMode={false} 를 넘겨 주세요.
      />
    )
  }

  // 기본: 홈 화면
  return (
    <Home
      // 카테고리를 전부 넘기지 않고, 앞에서 몇 개만 넘겨서
      // 학생 화면에서 목록이 너무 길게 보이지 않도록 합니다.
      categories={visibleCategories}
      selectedId={selectedId}
      sort={sort}
      onSelect={(id) => setSelectedId(id || null)}
      onSortChange={(nextSort) => {
        setSort(nextSort)
      }}
      onChanged={() => {
        // 지금은 로컬 JSON을 사용하므로, 저장 관련 동작은 비워 둡니다.
      }}
      onStart={startQuiz}
    />
  )
}