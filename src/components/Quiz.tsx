import { useEffect, useMemo, useState } from 'react'
import { duration, shuffle, type Category, type QuizMode, type Word } from '../lib/quiz'
import { playChime, speakEnglishWord } from '../lib/sound'
type Props = { words: Word[]; category: Category; caseSensitive: boolean; mode: QuizMode; onFinish: (correct: number, total: number, seconds: number) => void }
export default function Quiz({ words, category, caseSensitive, mode, onFinish }: Props) {
  const questions = useMemo(() => shuffle(words), [words])
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number[]>([])
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [speaking, setSpeaking] = useState(false)
  const question = questions[index]
  const letters = useMemo(() => shuffle(question.word.split('').map((letter, id) => ({ letter, id }))), [question])
  const choices = useMemo(() => {
    const otherWords = shuffle(words.filter((word) => word.id !== question.id)).slice(0, 3)
    return shuffle([question, ...otherWords])
  }, [question, words])
  const answer = picked.map((id) => letters.find((item) => item.id === id)?.letter || '').join('')
  const normalize = (value: string) => caseSensitive ? value : value.toLocaleLowerCase()
  const isPuzzleCorrect = normalize(answer) === normalize(question.word)
  const isChoiceCorrect = selectedChoice === question.id
  const isCorrect = mode === 'puzzle' ? isPuzzleCorrect : isChoiceCorrect
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => { playChime() }, [])
  const speak = () => {
    const started = speakEnglishWord(question.word, setSpeaking)
    if (!started) setSpeaking(false)
  }
  const check = () => {
    if (mode === 'puzzle' && picked.length !== letters.length) return
    if (mode === 'choice' && selectedChoice === null) return
    setChecked(true)
    speak()
    if (isCorrect) setCorrect((value) => value + 1)
  }
  const next = () => {
    if (index === questions.length - 1) onFinish(correct, questions.length, seconds)
    else {
      playChime()
      setIndex((value) => value + 1)
      setPicked([])
      setSelectedChoice(null)
      setChecked(false)
    }
  }
  useEffect(() => {
    if (!checked) return
    const delay = window.setTimeout(next, index === questions.length - 1 ? 1800 : 1400)
    return () => window.clearTimeout(delay)
  }, [checked, index])
  const readyToCheck = mode === 'puzzle' ? picked.length === letters.length : selectedChoice !== null
  const title = mode === 'puzzle' ? '글자를 눌러 단어를 완성해요!' : '뜻을 보고 알맞은 영어 단어를 골라요!'
  const label = mode === 'puzzle' ? 'ALPHABET PUZZLE' : 'WORD CHOICE'
  return <main className={`screen quiz-screen ${checked && isCorrect ? 'celebrate' : ''}`}>
    <div className="quiz-top"><button className="back-chip" onClick={() => onFinish(correct, Math.max(index, 1), seconds)}>그만하기</button><div><span>{category.name}</span><b>{index + 1} / {questions.length}</b></div><span className="timer">⏱ {duration(seconds)}</span></div>
    <section className="quiz-card"><p className="mini-label">{label}</p><h1>{title}</h1><p className="meaning">힌트: <b>{question.meaning}</b></p><button type="button" className={`speaker ${speaking ? 'speaking' : ''}`} onClick={speak} aria-label="영어 발음 듣기"><span className="speaker-icon" aria-hidden="true">🔊</span><span className="speaker-label"><b>{speaking ? '영어 발음 재생 중…' : '발음듣기'}</b><small>{speaking ? '재생이 끝날 때까지 잠시 기다려 주세요' : '문제의 영어 발음을 들어 보세요'}</small></span><i /></button><p className="speaker-guide">🔊 발음이 궁금하면 위 버튼을 눌러 보세요.</p>
      {mode === 'puzzle' ? <><div className="answer-zone" aria-label="내가 만든 답">{picked.length ? picked.map((id, position) => <button key={`${id}-${position}`} onClick={() => !checked && setPicked((all) => all.filter((value) => value !== id))}>{letters.find((item) => item.id === id)?.letter}</button>) : <span>아래 타일을 순서대로 눌러 보세요</span>}</div><div className="tile-grid">{letters.map(({ letter, id }) => <button key={id} className={picked.includes(id) ? 'used' : ''} disabled={picked.includes(id) || checked} onClick={() => setPicked((all) => [...all, id])}>{letter}</button>)}</div></> : <div className="choice-grid" aria-label="영어 단어 선택지">{choices.map((choice) => <button key={choice.id} type="button" className={`${selectedChoice === choice.id ? 'selected' : ''} ${checked && choice.id === question.id ? 'correct' : ''} ${checked && selectedChoice === choice.id && choice.id !== question.id ? 'incorrect' : ''}`} disabled={checked} onClick={() => setSelectedChoice(choice.id)}>{choice.word}</button>)}</div>}
      {checked && <div className={`answer-result ${isCorrect ? 'right' : 'wrong'}`}>{isCorrect ? <><strong>🎉 정답이에요!</strong><span>정답은 {question.word}예요.</span></> : <><strong>앗, 다시 확인해 볼까요?</strong><span>정답은 <b>{question.word}</b>예요.</span></>}</div>}
      <div className="quiz-actions">{!checked ? <>{mode === 'puzzle' && <button className="soft-button" onClick={() => setPicked([])} disabled={!picked.length}>다시 고르기</button>}<button className="primary-button" onClick={check} disabled={!readyToCheck}>정답 확인</button></> : <button className="primary-button wide" onClick={next}>{index === questions.length - 1 ? '결과 보기 ✨' : '다음 문제 →'}</button>}</div>
    </section>
  </main>
}
