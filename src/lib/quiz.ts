export type Category = { id: number; name: string; word_count: number }
export type Word = { id: number; category_id: number; word: string; meaning: string }
export type QuizMode = 'puzzle' | 'choice'
export const shuffle = <T,>(values: T[]) => {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export const duration = (seconds: number) => {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}
