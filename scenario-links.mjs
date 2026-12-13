// Editorial links to existing example sentences; no new exercise text is generated.
const steps = {
  l01:[[1,10],[5,6]], l02:[[1,3],[11,6]], l03:[[1,3],[5,4]],
  l04:[[1,2],[4,7]], l05:[[1,3],[4,6]], l06:[[1,2],[5,6]],
  l07:[[3,7],[4,5,6]], l08:[[1,2],[3,6]], l09:[[1,2],[6,9]],
  l10:[[1,2],[3,9]], l11:[[1,2],[5]], l12:[[1,2],[4,13]],
  l13:[[2,3],[1,4]], l14:[[1,2],[5,6]], l15:[[1,2],[3,7]]
};

export function examplesForScenario(lesson, scenario) {
  const number=Number(scenario.id.slice(-1))-1;
  const indexes=steps[lesson.lessonId]?.[number] || [];
  return indexes.map(index=>lesson.examples.find(x=>x.id===`${lesson.lessonId}-e${index}`)).filter(Boolean);
}
