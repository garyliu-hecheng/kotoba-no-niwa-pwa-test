import {ALL_CARD_IDS,ALL_QUIZ_IDS} from './content/card-ids.mjs';
export const CARD_IDS = ['l01-introduce','l01-afternoon','l01-mairimashita','l01-reason','l01-can-speak','l01-became-able','l01-like-study','l01-study-fun'];
export const STATE_KEY = 'kotoba-study:v1';
const MAX_BACKUP = 100000;
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const cardIdSet = new Set(ALL_CARD_IDS);
const quizIdSet = new Set([...ALL_QUIZ_IDS,...Array.from({length:6},(_,i)=>`l01-local-q${i+1}`)]);
const validCardId = id => cardIdSet.has(id);
const validQuiz = q => isRecord(q) && Number.isInteger(q.correct) && Number.isInteger(q.total) && q.correct >= 0 && q.correct <= q.total && q.total <= 100 && typeof q.date === 'string';
const validRouteId = id => ['map','comic','flash','quiz'].includes(id) || /^l(?:0[2-9]|1[0-5]):(?:map|comic|flash|quiz)$/.test(id);
const validImportDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value.slice(0,10)).toISOString().slice(0,10) === value.slice(0,10);
const validSrs = x => isRecord(x) && Number.isInteger(x.step) && x.step >= 0 && x.step <= 5 && Number.isFinite(x.due) && x.due >= 0 && Number.isFinite(x.last) && x.last >= 0 && (x.lapses === undefined || Number.isInteger(x.lapses) && x.lapses >= 0 && x.lapses <= 100000);
export function validateState(x) {
  if (!isRecord(x) || x.schemaVersion !== 1 || !isRecord(x.srs) || !Array.isArray(x.known) || !isRecord(x.route) || !Array.isArray(x.quizHistory)) throw Error('学习记录格式无效');
  if (Object.keys(x.srs).some(id => !validCardId(id) || !validSrs(x.srs[id]))) throw Error('复习记录无效');
  if (x.known.some(id => !validCardId(id))) throw Error('闪卡记录无效');
  if (Object.keys(x.route).some(id => !validRouteId(id) || typeof x.route[id] !== 'boolean')) throw Error('学习路线无效');
  if (x.quizHistory.some(q => !isRecord(q) || !Number.isInteger(q.correct) || !Number.isInteger(q.total) || q.correct < 0 || q.correct > q.total || q.total > 100 || typeof q.date !== 'string')) throw Error('测验记录无效');
  if (x.quizAttempts !== undefined && (!Array.isArray(x.quizAttempts) || x.quizAttempts.length > 2000 || x.quizAttempts.some(a => !isRecord(a) || !quizIdSet.has(a.quizId) || typeof a.correct !== 'boolean' || !Number.isFinite(a.at) || a.at < 0))) throw Error('逐题记录无效');
  if (x.activeLessonId !== undefined && !/^l(?:0[1-9]|1[0-5])$/.test(x.activeLessonId)) throw Error('当前课程记录无效');
  return x;
}
function parse(s, fallback) { try { return JSON.parse(s ?? '') } catch { return fallback } }
export function migrateLegacy(storage) {
  const known = parse(storage.getItem('deki_known'), []);
  const oldSrs = parse(storage.getItem('deki_srs_v02'), {});
  const oldRoute = parse(storage.getItem('deki_route_v04'), {});
  const oldQuiz = parse(storage.getItem('deki_quiz_last'), null);
  const srs = {};
  if (isRecord(oldSrs)) for (let i=0;i<CARD_IDS.length;i++) if (validSrs(oldSrs[i])) srs[CARD_IDS[i]] = oldSrs[i];
  const route = {};
  if (isRecord(oldRoute)) for (const k of ['map','comic','flash','quiz']) if (oldRoute[k] === true) route[k] = true;
  const quizHistory = validQuiz(oldQuiz) ? [oldQuiz] : [];
  return validateState({schemaVersion:1,contentVersion:'lesson-1-v04',known:Array.isArray(known) ? [...new Set(known.filter(i => Number.isInteger(i) && i >= 0 && i < CARD_IDS.length).map(i => CARD_IDS[i]))] : [],srs,quizHistory,route});
}
export function loadState(storage) {
  const saved = storage.getItem(STATE_KEY);
  if (saved !== null) return validateState(parse(saved, null));
  const state = migrateLegacy(storage);
  storage.setItem(STATE_KEY, JSON.stringify(state));
  return state;
}
export function backup(state) { validateState(state); return JSON.stringify({app:'kotoba-study',...state,exportedAt:new Date().toISOString()}); }
export function inspectBackup(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_BACKUP) throw Error('备份过大');
  const data = parse(raw, null);
  if (data?.app === 'dekiru-study' && data?.version === 2) {
    if (!Array.isArray(data.known) || data.known.some(i => !Number.isInteger(i) || i < 0 || i >= CARD_IDS.length) || !isRecord(data.srs) || Object.entries(data.srs).some(([id,entry]) => !/^[0-7]$/.test(id) || !validSrs(entry)) || (data.quiz != null && (typeof data.quiz !== 'string' || data.quiz.length > 5000 || !validQuiz(parse(data.quiz,null))))) throw Error('旧版备份格式无效');
    const m = new Map(Object.entries({deki_known:JSON.stringify(data.known),deki_srs_v02:JSON.stringify(data.srs),deki_quiz_last:data.quiz}));
    return migrateLegacy({getItem:k=>m.get(k) ?? null});
  }
  if (data?.app !== 'kotoba-study') throw Error('备份来源无效');
  const state = validateState(data);
  if ((Object.hasOwn(data,'contentVersion') && (typeof data.contentVersion !== 'string' || !data.contentVersion.trim() || data.contentVersion.length > 200)) || (Object.hasOwn(data,'exportedAt') && (!validImportDate(data.exportedAt) || !data.exportedAt.includes('T')))) throw Error('备份元数据无效');
  if (state.quizHistory.some(q => !validImportDate(q.date) || (Object.hasOwn(q,'lessonId') && (typeof q.lessonId !== 'string' || !/^l(?:0[1-9]|1[0-5])$/.test(q.lessonId))))) throw Error('测验记录无效');
  return state;
}
export function gradeCard(previous, success, now=Date.now()) {
  const step=success ? Math.min((previous?.step ?? 0)+1,5) : 0;
  return {step,due:now+(success?[0,1,3,7,14,30][step]*86400000:120000),last:now,lapses:(previous?.lapses ?? 0)+(success?0:1)};
}
