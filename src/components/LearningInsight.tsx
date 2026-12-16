const comparisonRows = [
  ['단어 관리', '카테고리·단어를 직접 만들고 엑셀 내용도 붙여넣을 수 있어요.', '일반 학습 앱은 준비된 단어장을 고르는 방식이 많아요.'],
  ['퀴즈 경험', '알파벳 퍼즐, 차임벨, 축하 효과로 게임처럼 즐길 수 있어요.', '암기·객관식·반복 학습 중심 앱보다 퍼즐의 재미가 돋보여요.'],
  ['발음 학습', '문제를 풀기 전과 정답 확인 뒤 발음을 들을 수 있어요.', '반복 듣기와 속도 조절 같은 세밀한 연습 기능은 더 보완할 수 있어요.'],
  ['학습 이어가기', '정답률과 걸린 시간을 바로 확인할 수 있어요.', '오답 모으기와 누적 진도 기능을 더하면 복습 효과가 커져요.'],
]

const priorities = [
  ['1순위', '오답 노트', '틀린 단어만 모아 바로 다시 풀 수 있게 해요.'],
  ['2순위', '복습 우선 출제', '최근 오답과 오래 보지 않은 단어를 더 자주 내요.'],
  ['3순위', '다양한 문제 방식', '뜻 고르기·듣고 맞히기·시간 도전으로 학습 방향을 넓혀요.'],
]

export default function LearningInsight() {
  return <section className="learning-insight" aria-labelledby="learning-insight-title">
    <div className="insight-heading">
      <div className="insight-icon" aria-hidden="true">💡</div>
      <div><p className="mini-label">LEARNING INSIGHT</p><h2 id="learning-insight-title">더 잘 배우는 퀴즈로 만들기</h2></div>
    </div>
    <p className="insight-intro">현재 앱의 재미는 유지하면서, 일반적인 영어 학습 앱의 반복 학습 장점을 더하는 방향이에요.</p>

    <div className="comparison-list" aria-label="영어 학습 앱 비교">
      {comparisonRows.map(([label, strength, difference]) => <article className="comparison-row" key={label}>
        <b>{label}</b><div><strong>우리 앱</strong><span>{strength}</span></div><div><strong>학습 앱과 비교</strong><span>{difference}</span></div>
      </article>)}
    </div>

    <div className="insight-columns">
      <article className="insight-card strength-card"><h3>👍 지금 잘하고 있는 점</h3><ul><li>내 단어장으로 바로 퀴즈를 만들 수 있어요.</li><li>정답을 미리 보여주지 않고 발음으로 힌트를 얻을 수 있어요.</li><li>공유 화면은 퀴즈에만 집중할 수 있어요.</li></ul></article>
      <article className="insight-card improve-card"><h3>🎯 다음 개선 제안</h3><ul><li>첫 글자 보기·글자 하나 배치 같은 단계형 힌트</li><li>결과 화면의 틀린 단어 목록과 다시 풀기</li><li>단어별 ‘연습 중 / 익숙함’ 학습 상태</li></ul></article>
    </div>

    <div className="priority-area"><p className="mini-label">RECOMMENDED ORDER</p><h3>추천 개발 순서</h3><div className="priority-list">{priorities.map(([rank, title, text]) => <div className="priority-item" key={rank}><span>{rank}</span><b>{title}</b><p>{text}</p></div>)}</div></div>
  </section>
}
