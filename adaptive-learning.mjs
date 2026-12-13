// All decisions use catalog content and local study records. No network or model calls.
import {examplesForScenario} from './scenario-links.mjs';
const prerequisiteIds = {
  'l01-g5': ['l01-g3']
};
const firstLessonQuizGrammar = ['l01-g1','l01-g4','l01-g5','l01-g2','l01-g3','l01-g6'];

export function buildConceptGraph(catalog) {
  return catalog.lessons.flatMap(lesson => lesson.grammarPoints.map(point => ({
    id: point.id,
    lessonId: lesson.lessonId,
    label: point.label,
    explanation: point.explanation,
    exampleIds: lesson.examples.filter(x => x.grammarId === point.id).map(x => x.id),
    cardIds: lesson.cards.filter(x => x.grammarId === point.id).map(x => x.id),
    quizIds: [...lesson.quiz.filter(x => x.grammarId === point.id).map(x => x.id),
      ...firstLessonQuizGrammar.flatMap((id,i) => id === point.id ? [`l01-local-q${i+1}`] : [])],
    scenarioIds: lesson.roleplay.scenarios.map(x => x.id),
    sampleScenarioIds: lesson.roleplay.scenarios.filter(x => examplesForScenario(lesson,x).some(e=>e.grammarId===point.id)).map(x => x.id),
    scenarioRelation: '本课情境（非逐句语法标注）',
    prerequisites: prerequisiteIds[point.id] || [],
    // These are authored distractors, not measured population error rates.
    confusingChoices: lesson.quiz.filter(x => x.grammarId === point.id)
      .flatMap(x => x.options.filter((_, i) => i !== x.correctIndex))
  })));
}

export function conceptDiagnostics(graph, state, now = Date.now()) {
  const attempts = state?.quizAttempts || [];
  return graph.map(node => {
    const cards = node.cardIds.map(id => state?.srs?.[id]).filter(Boolean);
    const answers = attempts.filter(x => node.quizIds.includes(x.quizId));
    const latestByQuiz=new Map(answers.map(answer=>[answer.quizId,answer]));
    const weakQuizId=[...latestByQuiz.values()].filter(answer=>!answer.correct).at(-1)?.quizId;
    const dueCards = node.cardIds.filter(id => state?.srs?.[id] && state.srs[id].due <= now);
    const lapses = cards.reduce((n, c) => n + (c.lapses || 0), 0);
    const failedCardId=node.cardIds.find(id=>state?.srs?.[id]?.step===0 && (state.srs[id].lapses || 0)>0);
    const weak = Boolean(weakQuizId || failedCardId);
    const status = dueCards.length ? '待复习' : cards.length || answers.length ? '练习中' : '待学';
    return {...node, status, dueCards, lapses, weak, weakQuizId, failedCardId, quizCount: answers.length,
      quizCorrect: answers.filter(x => x.correct).length};
  });
}

export function recommendNext(diagnostics) {
  const due = diagnostics.find(x => x.dueCards.length);
  if (due) return {kind:'due', conceptId:due.id, lessonId:due.lessonId, tab:'flash',cardId:due.dueCards[0],
    reason:`「${due.label}」有 ${due.dueCards.length} 张已学习闪卡到期。`};
  const weak = diagnostics.find(x => x.weak);
  if (weak) return {kind:'weak', conceptId:weak.id, lessonId:weak.lessonId,
    tab:weak.weakQuizId ? 'quiz' : 'flash',
    quizId:weak.weakQuizId?.includes('-local-') ? weak.quizIds.find(id=>!id.includes('-local-')) : weak.weakQuizId,
    cardId:weak.failedCardId,
    reason:`「${weak.label}」有答错或遗忘记录，建议再练。`};
  const fresh = diagnostics.find(x => x.status === '待学' &&
    x.prerequisites.every(id => diagnostics.find(y => y.id === id)?.status !== '待学'));
  if (fresh) return {kind:'new', conceptId:fresh.id, lessonId:fresh.lessonId, tab:'map',
    reason:`「${fresh.label}」尚无练习记录，可以开始学习。`};
  return {kind:'review', conceptId:diagnostics[0]?.id, lessonId:diagnostics[0]?.lessonId,
    tab:'review', reason:'当前没有到期闪卡；可以自由复习已学内容。'};
}

export function recordQuizAttempt(state, quizId, correct, at = Date.now()) {
  state.quizAttempts = [...(state.quizAttempts || []), {quizId, correct, at}].slice(-2000);
  return state;
}

export function checkExampleCompletion(example, answer) {
  // Exact comparison with an existing authored example is only a sample check.
  const normalize = value => String(value).normalize('NFKC').replace(/[\s。．、，,.！？!?]/g, '');
  return normalize(answer) === normalize(example.jp);
}
