import {loadState,STATE_KEY} from './study-state.mjs';
import {buildConceptGraph,conceptDiagnostics,recommendNext,recordQuizAttempt} from './adaptive-learning.mjs';

const picker = document.getElementById('lesson');
const courseHome=document.createElement('section');
courseHome.id='home';
courseHome.className='panel show course-home';
document.querySelector('main').prepend(courseHome);
const home = document.createElement('section');
home.className = 'card adaptive-card';
home.setAttribute('aria-labelledby','adaptiveTitle');
home.innerHTML = '<div class="over">OFFLINE STUDY GUIDE · 本机规则</div><h2 id="adaptiveTitle">今天建议学什么</h2><p id="adaptiveReason" role="status"></p><button id="adaptiveGo" class="primary" type="button">开始建议练习 →</button><p class="sub">只根据本机答题与闪卡记录排序；学习状态不代表语言熟练度。</p>';
courseHome.append(home);
const directory=document.createElement('section');
directory.id='courseDirectory';
directory.className='card course-directory';
directory.innerHTML='<h2 tabindex="-1">全部 15 课</h2><p class="sub">点击课程即可进入该课导图；应用会记住上次选择。</p><div class="course-grid" id="courseGrid"></div>';
courseHome.prepend(directory);
const catalogButton=document.createElement('button');
catalogButton.type='button';catalogButton.className='soft';catalogButton.textContent='浏览全部 15 课';
catalogButton.onclick=()=>{window.openLearningTab?.('home');directory.scrollIntoView({block:'start',behavior:'smooth'});directory.querySelector('h2').focus({preventScroll:true})};
document.querySelector('.hero-actions').append(catalogButton);
const focusedPractice=document.createElement('section');
focusedPractice.id='adaptivePractice';
focusedPractice.className='sample-practice';
focusedPractice.hidden=true;
home.append(focusedPractice);
const report = document.createElement('section');
report.className = 'card adaptive-card';
report.innerHTML = '<h3>语法学习诊断</h3><p class="sub">“待学”表示没有逐题或闪卡记录；“练习中”表示已有记录；“待复习”表示已练闪卡到期。旧版整轮成绩无法准确归到单个语法点。</p><div id="conceptReport"></div>';
document.getElementById('review').append(report);
let catalog, next;
function renderDirectory(){
  if(!catalog)return;
  const grid=document.getElementById('courseGrid');
  if(grid.children.length!==catalog.lessons.length){
    grid.replaceChildren();
    for(const [index,lesson] of catalog.lessons.entries()){
      const button=document.createElement('button');button.type='button';button.className='course-choice';
      button.dataset.lessonIndex=String(index);
      button.textContent=`第 ${index+1} 课 · ${lesson.title}`;
      button.onclick=()=>{picker.value=String(index);picker.dispatchEvent(new Event('change',{bubbles:true}));window.openLearningTab?.('map')};
      grid.append(button);
    }
  }
  for(const button of grid.children){
    const selected=button.dataset.lessonIndex===picker.value;
    button.classList.toggle('selected',selected);
    if(selected)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
  }
}
function showFocusedQuiz(chosen){
  const lesson=catalog.lessons.find(x=>x.lessonId===chosen.lessonId);
  const question=lesson?.quiz.find(x=>x.id===chosen.quizId);
  if(!question)return false;
  focusedPractice.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='针对「'+chosen.conceptId+'」再练一题';heading.tabIndex=-1;focusedPractice.append(heading);
  const prompt=document.createElement('p');prompt.textContent=question.question;focusedPractice.append(prompt);
  const feedback=document.createElement('p');feedback.className='sub';feedback.setAttribute('role','status');
  const buttons=question.options.map((option,index)=>{
    const button=document.createElement('button');button.type='button';button.className='draft-option';button.textContent=option;
    button.onclick=()=>{
      buttons.forEach(item=>item.disabled=true);
      const correct=index===question.correctIndex;
      feedback.textContent=(correct?'正确。':'你选择了「'+option+'」。示例答案是「'+question.options[question.correctIndex]+'」。')+
        question.explanation+(correct||!question.distractorFeedback?.[index]?'':' 误答原因：'+question.distractorFeedback[index]);
      try{const state=loadState(localStorage);recordQuizAttempt(state,question.id,correct);localStorage.setItem(STATE_KEY,JSON.stringify(state));document.dispatchEvent(new Event('study-state-updated'))}
      catch{feedback.textContent+=' 本机存储不可用，本次结果未记录。'}
    };
    focusedPractice.append(button);return button;
  });
  focusedPractice.append(feedback);
  focusedPractice.hidden=false;
  heading.focus({preventScroll:true});
  focusedPractice.scrollIntoView({block:'start',behavior:'smooth'});
  return true;
}
function render() {
  if (!catalog) return;
  renderDirectory();
  let state;
  try { state = loadState(localStorage); }
  catch { document.getElementById('adaptiveReason').textContent='学习记录暂不可读，请先检查本机备份。'; return; }
  const diagnostics = conceptDiagnostics(buildConceptGraph(catalog),state);
  next = recommendNext(diagnostics);
  document.getElementById('adaptiveReason').textContent=next.reason;
  const currentId=catalog.lessons[Number(picker.value)]?.lessonId;
  const rows=diagnostics.filter(x => x.lessonId===currentId);
  const area=document.getElementById('conceptReport');
  area.replaceChildren();
  for(const row of rows) {
    const lesson=catalog.lessons.find(x=>x.lessonId===row.lessonId);
    const detail=document.createElement('details');
    detail.id='concept-'+row.id;
    const summary=document.createElement('summary');
    summary.textContent=`${row.label} · ${row.status}${row.weak?' · 有遗忘或误答':''}`;
    detail.append(summary);
    const facts=document.createElement('p');
    facts.className='sub';
    facts.textContent=`例句 ${row.exampleIds.length} · 闪卡 ${row.cardIds.length} · 测验 ${row.quizIds.length} · 本课情境 ${row.scenarioIds.length}（其中示例填空直接关联 ${row.sampleScenarioIds.length} 项） · 逐题答对 ${row.quizCorrect}/${row.quizCount} · 遗忘 ${row.lapses} 次`;
    detail.append(facts);
    const prereq=document.createElement('p');
    prereq.className='sub';
    prereq.textContent='先修关系：'+(row.prerequisites.map(id=>diagnostics.find(x=>x.id===id)?.label||id).join('、')||'未标注');
    detail.append(prereq);
    const choices=document.createElement('p');
    choices.className='sub';
    choices.textContent='易混选项（源于本课测验，非错误率统计）：'+(row.confusingChoices.join('／')||'暂无');
    detail.append(choices);
    const linked=document.createElement('div');
    linked.className='concept-links-list';
    for(const id of row.exampleIds){
      const example=lesson.examples.find(x=>x.id===id);
      if(!example)continue;
      const line=document.createElement('p');
      const jp=document.createElement('span');jp.lang='ja';jp.textContent=example.jp;
      line.append(jp,document.createTextNode(' — '+example.zh));
      linked.append(line);
    }
    const cardNames=row.cardIds.map(id=>lesson.cards.find(x=>x.id===id)?.front).filter(Boolean);
    const cardLine=document.createElement('p');cardLine.textContent='关联闪卡：'+(cardNames.join('／')||'本课暂无直接对应闪卡');linked.append(cardLine);
    const quizNames=row.quizIds.filter(id=>!id.includes('-local-')).map(id=>lesson.quiz.find(x=>x.id===id)?.question).filter(Boolean);
    const quizLine=document.createElement('p');quizLine.textContent='关联测验：'+quizNames.join('／');linked.append(quizLine);
    const sceneLine=document.createElement('p');
    sceneLine.textContent='直接关联的情境示例：'+(row.sampleScenarioIds.map(id=>lesson.roleplay.scenarios.find(x=>x.id===id)?.prompt).filter(Boolean).join('／')||'暂无；可练本课其他情境');
    linked.append(sceneLine);
    for(const [label,tab] of [['练本课闪卡','flash'],['做本课测验','quiz']]){
      const button=document.createElement('button');button.type='button';button.textContent=label;
      button.onclick=()=>window.openLearningTab?.(tab);
      linked.append(button);
    }
    detail.append(linked);
    area.append(detail);
  }
}
document.getElementById('adaptiveGo').onclick=()=>{
  if(!next?.lessonId)return;
  const chosen=next;
  const index=catalog.lessons.findIndex(x=>x.lessonId===chosen.lessonId);
  if(index>=0 && picker.value!==String(index)){picker.value=String(index);picker.dispatchEvent(new Event('change',{bubbles:true}));}
  if(chosen.kind==='due' && window.openRecommendedCard?.(chosen.cardId,true))return;
  if(chosen.kind==='weak' && chosen.quizId && showFocusedQuiz(chosen))return;
  if(chosen.kind==='weak' && chosen.cardId && window.openRecommendedCard?.(chosen.cardId,false))return;
  window.openLearningTab?.(chosen.tab);
};
document.addEventListener('catalog-ready',()=>{catalog=window.lessonCatalog;render()});
document.addEventListener('study-state-updated',render);
picker.addEventListener('change',render);
if(window.lessonCatalog){catalog=window.lessonCatalog;render()}
