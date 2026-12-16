// src/lib/api.ts
import wordsJson from '../../data/words.json'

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

const categoryKeys = Object.keys(wordsJson as WordsJson)

function getCategoryKeyById(id: number): string | null {
  if (id < 1 || id > categoryKeys.length) return null
  return categoryKeys[id - 1] || null
}

function handleGetCategories(): Response {
  const data = categoryKeys.map((key, index) => {
    const item = (wordsJson as WordsJson)[key]
    return {
      id: index + 1,
      name: item.category_name,
      word_count: item.words.length,
    }
  })

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

function handleGetCategoryWords(id: number): Response {
  const key = getCategoryKeyById(id)
  if (!key) {
    return new Response(
      JSON.stringify({ detail: '해당 카테고리를 찾을 수 없습니다.' }),
      {
        status: 404,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }
    )
  }

  const item = (wordsJson as WordsJson)[key]

  const words = item.words.map((w, index) => ({
    id: index + 1,
    category_id: id,
    word: w.word,
    meaning: w.meaning,
  }))

  return new Response(JSON.stringify(words), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

function handleNotImplemented(path: string, method: string): Response {
  return new Response(
    JSON.stringify({
      detail: `이 기능(${method} ${path})은 화면에서 지원하지 않습니다. data/words.xlsx 파일에서 관리해 주세요.`,
    }),
    {
      status: 400,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    }
  )
}

export async function api(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase()

  if (path === 'categories' && method === 'GET') {
    return handleGetCategories()
  }

  const matchCategoryWords = path.match(/^categories\/(\d+)\/words$/)
  if (matchCategoryWords && method === 'GET') {
    const id = Number(matchCategoryWords[1])
    return handleGetCategoryWords(id)
  }

  return handleNotImplemented(path, method)
}