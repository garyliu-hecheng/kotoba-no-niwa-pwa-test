import {test} from 'node:test';import assert from 'node:assert/strict';import {validateCatalog} from './validate.mjs';
const shell=i=>({lessonId:`l${String(i+1).padStart(2,'0')}`,reviewStatus:'needs_review',published:false});
test('draft 15-lesson shell passes',()=>assert.deepEqual(validateCatalog({schemaVersion:1,lessons:Array.from({length:15},(_,i)=>shell(i))}),[]));
test('unreviewed publication is rejected',()=>{const lessons=Array.from({length:15},(_,i)=>shell(i));lessons[0].published=true;assert.ok(validateCatalog({schemaVersion:1,lessons}).some(x=>x.includes('Unreviewed')))});
test('duplicate lesson ID is rejected',()=>{const lessons=Array.from({length:15},(_,i)=>shell(i));lessons[1].lessonId='l01';assert.ok(validateCatalog({schemaVersion:1,lessons}).some(x=>x.includes('Duplicate')))});
