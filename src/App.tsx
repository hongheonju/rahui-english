import { useMemo, useState } from 'react'
import Home from './components/Home'
import Quiz from './components/Quiz'
import Result from './components/Result'
import SharedQuizHome from './components/SharedQuizHome'
import { playChime } from './lib/sound'
import type { Category, QuizMode, Word } from './lib/quiz'

// 엑셀 → JSON 변환으로 생성된 words.json
// App.tsx는 src 폴더 안에 있으므로, ../data/words.json 경로가 맞습니다.
import wordsJson from '../data/words.json'

type View = 'home' | 'quiz' | 'result'
type ResultData = { correct: number; total: number; seconds: number }

type SharedSettings = {
  sharedMode: boolean
  categoryId: number | null
  quizMode: QuizMode
  caseSensitive: boolean
  token: string | null
}

// words.json 타입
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

// URL 파라미터로부터 공유 모드/설정 읽기
const sharedLinkSettings = (): SharedSettings => {
  const query = new URLSearchParams(window.location.search)
  const shareValue = query.get('share')

  const legacyShared = shareValue === '1' || shareValue === 'true'
  const routeIsQuiz =
    window.location.pathname.replace(/\/+$/, '').endsWith('/quiz') ||
    window.location.hash === '#quiz'

  const sharedMode =
    routeIsQuiz ||
    legacyShared ||
    Boolean(shareValue && !legacyShared) ||
    query.get('view') === 'quiz' ||
    query.get('mode') === 'quiz'

  const categoryValue = query.get('categoryId') || query.get('category')
  const categoryId =
    categoryValue && /^\d+$/.test(categoryValue) ? Number(categoryValue) : null

  const modeValue = query.get('quizMode') || query.get('type')
  const quizMode: QuizMode = modeValue === 'choice' ? 'choice' : 'puzzle'

  const caseValue = query.get('caseSensitive') || query.get('case')

  return {
    sharedMode,
    categoryId,
    quizMode,
    caseSensitive:
      caseValue === '0' || caseValue === 'false' ? false : true,
    token: shareValue && !legacyShared ? shareValue : null,
  }
}

// words.json → Category[]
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
  const initialShared = useMemo(sharedLinkSettings, [])
  const [sharedSettings] = useState(initialShared)

  const [categories] = useState<Category[]>(() =>
    buildCategoriesFromJson(wordsJson as WordsJson)
  )

  const [selectedId, setSelectedId] = useState<number | null>(
    categories[0]?.id ?? null
  )

  const [view, setView] = useState<View>('home')
  const [session, setSession] = useState<{
    words: Word[]
    category: Category
    caseSensitive: boolean
    mode: QuizMode
  } | null>(null)

  const [result, setResult] = useState<ResultData>({
    correct: 0,
    total: 0,
    seconds: 0,
  })

  const [sort, setSort] = useState<'number' | 'alphabet' | 'korean'>(
    'alphabet'
  )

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

  if (loading) {
    return (
      <main className="screen loading-screen">
        🎈 단어장을 준비하고 있어요…
      </main>
    )
  }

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

  if (view === 'quiz' && session) {
    return <Quiz {...session} onFinish={finishQuiz} />
  }

  if (view === 'result') {
    return (
      <Result
        {...result}
        onHome={() => setView('home')}
        onRestart={() => session && setView('quiz')}
        sharedMode={sharedSettings.sharedMode}
      />
    )
  }

  if (sharedSettings.sharedMode) {
    return (
      <SharedQuizHome
        categories={categories}
        selectedId={selectedId}
        initialQuizMode={sharedSettings.quizMode}
        initialCaseSensitive={sharedSettings.caseSensitive}
        onSelect={(id) => setSelectedId(id || null)}
        onStart={startQuiz}
      />
    )
  }

  return (
    <Home
      categories={categories}
      selectedId={selectedId}
      sort={sort}
      onSelect={(id) => setSelectedId(id || null)}
      onSortChange={(nextSort) => {
        setSort(nextSort)
      }}
      onChanged={() => {
        // 지금은 로컬 JSON이므로 비워 둬도 됩니다.
      }}
      onStart={startQuiz}
    />
  )
}