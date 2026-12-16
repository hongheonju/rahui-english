import { duration } from '../lib/quiz'

type Props = { correct: number; total: number; seconds: number; onRestart: () => void; onHome: () => void; sharedMode?: boolean }

export default function Result({ correct, total, seconds, onRestart, onHome, sharedMode = false }: Props) {
  const rate = total ? Math.round((correct / total) * 100) : 0
  return <main className="screen result-screen"><section className="result-card"><div className="trophy">🏆</div><p className="mini-label">QUIZ COMPLETE</p><h1>참 잘했어요!</h1><p className="result-copy">오늘의 단어 놀이를 멋지게 마쳤어요.</p><div className="score-ring"><strong>{rate}<small>%</small></strong><span>정답률</span></div><div className="result-stats"><div><span>맞힌 문제</span><b>{correct} / {total}</b></div><div><span>걸린 시간</span><b>{duration(seconds)}</b></div></div><div className="result-buttons"><button className="soft-button" onClick={onHome}>{sharedMode ? '카테고리 고르기' : '단어장으로'}</button><button className="primary-button" onClick={onRestart}>한 번 더! 🔄</button></div></section></main>
}
