import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
export function validateCatalog(data){
 const errors=[];
 if(data?.schemaVersion!==1||!Array.isArray(data.lessons)||data.lessons.length!==15)return ['Catalog must contain 15 lessons'];
 const lessonIds=new Set();const required=['source','edition','objectives','grammarPoints','examples','cards','quiz','story','visualNotes','roleplay'];
 for(const lesson of data.lessons){
  if(!/^l\d{2}$/.test(lesson.lessonId)||lessonIds.has(lesson.lessonId))errors.push(`Duplicate or invalid lesson ID ${lesson.lessonId}`);lessonIds.add(lesson.lessonId);
  if(!['needs_review','reviewed'].includes(lesson.reviewStatus))errors.push(`Invalid review status ${lesson.lessonId}`);
  if(lesson.published){
   if(lesson.reviewStatus!=='reviewed')errors.push(`Unreviewed published content ${lesson.lessonId}`);
   for(const key of required)if(!lesson[key]||(Array.isArray(lesson[key])&&lesson[key].length===0))errors.push(`Missing ${key} in ${lesson.lessonId}`);
   const ids=new Set();for(const group of ['grammarPoints','examples','cards','quiz','story','visualNotes'])for(const item of lesson[group]||[]){if(!item.id||ids.has(item.id))errors.push(`Duplicate item ID ${item.id}`);ids.add(item.id);if(!item.jp||!item.zh)errors.push(`Missing translation ${item.id}`);if(!item.audioText)errors.push(`Missing audio fallback ${item.id}`)}
   for(const card of lesson.cards||[])if(card.grammarId&&!ids.has(card.grammarId))errors.push(`Orphan grammar reference ${card.id}`);
  }
 }
 return errors;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){const errors=validateCatalog(JSON.parse(fs.readFileSync(new URL('./lessons.json',import.meta.url))));if(errors.length){console.error(errors.join('\n'));process.exitCode=1}else console.log('Content gate passed: 15 shells, 0 published lessons')}
