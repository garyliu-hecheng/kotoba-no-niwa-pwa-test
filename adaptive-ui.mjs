import {loadState,STATE_KEY} from './study-state.mjs';
import {buildConceptGraph,conceptDiagnostics,recommendNext,recordQuizAttempt} from './adaptive-learning.mjs';

const picker = document.getElementById('lesson');
const courseHome=document.createElement('section');
courseHome.id='home';
courseHome.className='panel show course-home';
document.querySelector('main').prepend(courseHome);
const spotlight=document.createElement('section');
spotlight.className='course-spotlight glass-surface';
spotlight.innerHTML='<div class="spotlight-top"><span>当前课程</span><span>继续学习</span></div><div class="spotlight-body"><div><h2 id="spotlightTitle">正在加载课程…</h2><p id="spotlightSubtitle"></p></div><button id="spotlightGo" type="button" aria-label="进入当前课程">↗</button></div>';
function showLessonIntro(){requestAnimationFrame(()=>{const heading=document.querySelector('.hero h1');heading.tabIndex=-1;heading.focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'})})}
spotlight.querySelector('#spotlightGo').onclick=()=>{window.openLearningTab?.('map');showLessonIntro()};
courseHome.prepend(spotlight);
const home = document.createElement('section');
home.className = 'card adaptive-card';
home.setAttribute('aria-labelledby','adaptiveTitle');
home.innerHTML = '<div class="over">OFFLINE STUDY GUIDE · 本机规则</div><h2 id="adaptiveTitle">今天建议学什么</h2><p id="adaptiveReason" role="status"></p><button id="adaptiveGo" class="primary" type="button">开始建议练习 →</button><p class="sub">只根据本机答题与闪卡记录排序；学习状态不代表语言熟练度。</p>';
courseHome.append(home);
courseHome.append(document.querySelector('.installrow'),document.getElementById('installHelp'));
const directory=document.createElement('section');
directory.id='courseDirectory';
directory.className='card course-directory';
directory.innerHTML='<div class="course-directory-head"><h2 tabindex="-1">选择课程</h2><span>共 15 课</span></div><div class="course-grid" id="courseGrid"></div><p class="course-privacy">学习记录仅保存在这台设备 · 课程进度是练习记录，不代表能力认证</p>';
spotlight.after(directory);
const catalogButton=document.createElement('button');
catalogButton.type='button';catalogButton.className='soft';catalogButton.textContent='浏览全部 15 课';
catalogButton.onclick=()=>{window.openLearningTab?.('home');directory.scrollIntoView({block:'start',behavior:'smooth'});directory.querySelector('h2').focus({preventScroll:true})};
document.querySelector('.hero-actions').append(catalogButton);
const dialogueButton=document.createElement('button');
dialogueButton.type='button';dialogueButton.className='soft';dialogueButton.textContent='打开本课情景对话';
dialogueButton.onclick=()=>window.openLessonDialogue?.();
document.querySelector('.hero-actions').append(dialogueButton);
document.getElementById('installFromMore').onclick=()=>{document.getElementById('installApp').click();window.openLearningTab?.('home');requestAnimationFrame(()=>{if(!document.getElementById('installHelp').hidden)document.getElementById('installHelp').scrollIntoView({block:'start'})})};
const focusedPractice=document.createElement('section');
focusedPractice.id='adaptivePractice';
focusedPractice.className='sample-practice';
focusedPractice.hidden=true;
home.append(focusedPractice);
const report = document.createElement('section');
report.className = 'card adaptive-card';
report.innerHTML = '<h3>语法学习诊断</h3><p class="sub">“待学”表示没有逐题或闪卡记录；“练习中”表示已有记录；“待复习”表示已练闪卡到期。旧版整轮成绩无法准确归到单个语法点。</p><div id="conceptReport"></div>';
document.getElementById('review').append(report);
const soundKey='kotoba-ui-sound:v1';
let soundEnabled=false;try{soundEnabled=localStorage.getItem(soundKey)==='on'}catch{}
const soundSettings=document.createElement('div');soundSettings.className='sound-settings';
const soundButton=document.createElement('button');soundButton.type='button';soundButton.className='soft';
const soundHelp=document.createElement('p');soundHelp.className='sub';soundHelp.textContent='轻触反馈只用于界面操作，默认关闭；日语朗读不叠加提示音。';
function updateSoundButton(){soundButton.textContent=`界面轻触音：${soundEnabled?'开启':'关闭'}`;soundButton.setAttribute('aria-pressed',String(soundEnabled))}
soundButton.onclick=()=>{soundEnabled=!soundEnabled;try{localStorage.setItem(soundKey,soundEnabled?'on':'off')}catch{}updateSoundButton()};
updateSoundButton();soundSettings.append(soundButton,soundHelp);document.querySelector('#review .card').append(soundSettings);
let audioContext;
document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!soundEnabled||!button||button===soundButton||!button.matches('.course-choice,.toolbar button,.route-step,.primary')||button.matches('#speakFlash,.speakit')||button.textContent.includes('朗读'))return;
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
 try{
  audioContext??=new AudioContextClass();if(audioContext.state==='suspended')void audioContext.resume().catch(()=>{});
  const now=audioContext.currentTime;const tone=audioContext.createOscillator();const gain=audioContext.createGain();
  tone.type='sine';tone.frequency.setValueAtTime(680,now);tone.frequency.exponentialRampToValueAtTime(880,now+.045);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.018,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+.072);
  tone.connect(gain).connect(audioContext.destination);tone.start(now);tone.stop(now+.075);
 }catch{}
},true);
let catalog, next;
const courseSubtitles=['礼貌介绍','购物与点餐','计划与目标','社区与路线','意外与求助','旅行计划','拜访与敬语','感谢与帮助','工作中的规则','旅途中的意外','社区与习惯','健康与建议','家庭与成长','节日与礼物','新闻与观点'];
function renderDirectory(){
  if(!catalog)return;
  const grid=document.getElementById('courseGrid');
  if(grid.children.length!==catalog.lessons.length){
    grid.replaceChildren();
    for(const [index,lesson] of catalog.lessons.entries()){
      const button=document.createElement('button');button.type='button';button.className='course-choice glass-surface';
      button.dataset.lessonIndex=String(index);
      button.setAttribute('aria-label',`第 ${index+1} 课：${lesson.title}`);
      const number=document.createElement('span');number.className='course-number';number.textContent=`LESSON ${String(index+1).padStart(2,'0')}`;
      const arrow=document.createElement('span');arrow.className='course-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';
      const title=document.createElement('span');title.className='course-title';title.textContent=lesson.title;
      const subtitle=document.createElement('span');subtitle.className='course-subtitle';subtitle.textContent=courseSubtitles[index];
      button.append(number,arrow,title,subtitle);
      button.onclick=()=>{picker.value=String(index);picker.dispatchEvent(new Event('change',{bubbles:true}));showLessonIntro()};
      grid.append(button);
    }
  }
  for(const button of grid.children){
    const selected=button.dataset.lessonIndex===picker.value;
    button.classList.toggle('selected',selected);
    if(selected)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
  }
  const current=catalog.lessons[Number(picker.value)]||catalog.lessons[0];
  document.getElementById('spotlightTitle').textContent=`第 ${Number(picker.value)+1} 课 · ${current.title}`;
  document.getElementById('spotlightSubtitle').textContent=courseSubtitles[Number(picker.value)];
  spotlight.querySelector('#spotlightGo').setAttribute('aria-label',`进入第 ${Number(picker.value)+1} 课：${current.title}`);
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
