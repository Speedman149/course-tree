import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseTranscriptPages,classifyGrade,transcriptChoices,applyTranscriptSelection,type TranscriptRecord} from '../src/lib/transcript';
import {buildCourseIndex} from '../src/lib/graph';
import {transcriptPage,item,syntheticPDF,pdfPage} from './fixtures/transcript';
import type {Course} from '../src/types';
const course=(id:string):Course=>({id,name:'Synthetic',credits:3.5,faculty:'test',requirements:null,requirementsStatus:'none',source:{url:''}});
const index=buildCourseIndex(['00000001','00000002','00000003','00000004','03940803'].map(course));
const empty=()=>({ids:new Set<string>(),quantities:{}});
test('bilingual columns, shuffled items, leading zeros, decimal credits and threshold 55',()=>{
 const en=transcriptPage(),he=transcriptPage(1,true);en.items.reverse();he.items.reverse();
 const a=parseTranscriptPages([en]),b=parseTranscriptPages([he]);
 assert.equal(a.records.length,4);assert.deepEqual(a.records.map(({sourceId,credits,numericGrade,semester,completion})=>({sourceId,credits,numericGrade,semester,completion})),b.records.map(({sourceId,credits,numericGrade,semester,completion})=>({sourceId,credits,numericGrade,semester,completion})));
 assert.deepEqual(a.records.map(r=>r.completion),['passed','failed','exemption','zero-exemption']);assert.equal(a.records[0].credits,3.5);
});
test('numeric, graded exemption, binary pass and uncertain statuses',()=>{
 for(const [grade,credits,status] of [['55',3,'passed'],['54',3,'failed'],['94 פטור',4,'exemption'],['Exemption 94',4,'exemption'],['פטור עם ניקוד',3,'exemption'],['P+',2,'exemption'],['P-',0,'zero-exemption'],['Pass',2,'passed'],['Pending',3,'review'],['Withdrawn',3,'review'],['Incomplete',3,'review'],['101',3,'review'],['Exemption without points',3,'review'],['Exemption',3,'exemption']] as const)assert.equal(classifyGrade(grade,credits).completion,status,grade);
 assert.equal(classifyGrade('59',3,60).completion,'failed');
});
for(const count of [1,2,3,7,25])test(`synthetic ${count}-page continuation with unrepeated headers`,()=>{
 const pages=Array.from({length:count},(_,n)=>transcriptPage(n+1,n%2===0?false:false,n===0,n*10));
 const result=parseTranscriptPages(pages);assert.equal(result.records.length,count*4);assert.equal(result.warnings.length,0);
});
test('multiline names, repeated headers/artifacts, signatures and page errors',()=>{
 const page=transcriptPage();page.items.push(item('continuation of name',85,642,100));page.items.push(...page.items.map(i=>({...i})));
 // Duplicate extraction items must not turn grade/credit fields into double values.
 const clean=transcriptPage();clean.items.push(item('continuation of name',85,642,100));
 const result=parseTranscriptPages([clean,{number:2,width:600,items:[item('Signature only',40,400)]},{number:3,width:600,items:[],unreadable:true},transcriptPage(4)]);
 assert.equal(result.records.length,4);assert.match(result.records[0].name,/continuation/);assert.match(result.warnings.join(),/3/);
 assert.equal(parseTranscriptPages([page]).records.length,4);assert.equal(parseTranscriptPages([page]).records[0].completion,'passed');
});
test('missing grade cannot borrow adjacent row grade; corrupt cells require review',()=>{
 const page=transcriptPage();page.items=page.items.filter(i=>!(i.y===650&&i.str==='55'));
 const result=parseTranscriptPages([page]);assert.equal(result.records[0].completion,'review');assert.equal(result.records[1].numericGrade,38);assert.ok(result.warnings.length);
});
test('conflicting document passing thresholds require review',()=>{
 const a=transcriptPage(),b=transcriptPage(2,false,true,10);b.items.at(-1)!.str='Minimum passing grade is 60';const result=parseTranscriptPages([a,b]);assert.ok(result.records.every(r=>r.completion==='review'));assert.ok(result.warnings.length);
});
test('unknown courses and zero exemptions disabled; ordinary duplicates and failed attempts reconcile',()=>{
 const result=parseTranscriptPages([transcriptPage()]);result.records.push({...result.records[0],numericGrade:30,grade:'30',completion:'failed'},{...result.records[0],sourceId:'09999999'});
 const choices=transcriptChoices(result,index,empty());assert.equal(choices.filter(c=>c.defaultSelected).length,2);assert.equal(choices.find(c=>c.key==='00000001')!.records.length,2);assert.equal(choices.filter(c=>c.disabled).length,2);
 const selected=new Set(choices.filter(c=>c.defaultSelected).map(c=>c.key)),existing={ids:new Set(['00000002']),quantities:{}};
 const one=applyTranscriptSelection(existing,choices,selected,index),two=applyTranscriptSelection(one.state,choices,selected,index);
 assert.equal(one.added,2);assert.equal(two.added,0);assert.deepEqual(two.state,one.state);assert.ok(one.state.ids.has('00000002'));
});
test('repeatable documented semesters use max(existing, occurrences), bounded and idempotent',()=>{
 const record:TranscriptRecord={sourceId:'03940803',name:'Synthetic sport',credits:1,grade:'85',numericGrade:85,semester:'2025-2026 winter',completion:'passed',page:1};
 const result={records:[record,{...record,semester:'2025-2026 spring'}],warnings:[],pages:1,passingGrade:55};
 const choices=transcriptChoices(result,index,empty()),selected=new Set(['03940803']);assert.equal(choices[0].quantity,2);
 const one=applyTranscriptSelection(empty(),choices,selected,index),two=applyTranscriptSelection(one.state,choices,selected,index);assert.equal(one.state.quantities['03940803'],2);assert.deepEqual(two.state,one.state);
 const larger=applyTranscriptSelection({ids:new Set(['03940803']),quantities:{'03940803':4}},choices,selected,index);assert.equal(larger.state.quantities['03940803'],4);
 const conflict=transcriptChoices({...result,records:[record,{...record,grade:'90',numericGrade:90}]},index,empty());assert.equal(conflict[0].defaultSelected,false);assert.equal(conflict[0].conflict,true);
});
test('real PDF extraction of synthetic multipage fixtures with signature page',async()=>{
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 for(const count of [1,2,3,7]){
  const task=getDocument({data:new Uint8Array(syntheticPDF([...Array.from({length:count},(_,n)=>pdfPage(n+1,n===0,String(2340114+n).padStart(8,'0'))),['BT /F1 12 Tf 40 400 Td (Signature only) Tj ET']])),verbosity:0});
  try{const pdf=await task.promise,pages=[];for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n),text=await p.getTextContent();pages.push({number:n,width:600,items:text.items.flatMap(i=>'str' in i?[{str:i.str,x:i.transform[4],y:i.transform[5],width:i.width,height:i.height}]:[])});}assert.equal(parseTranscriptPages(pages).records.length,count);}finally{await task.destroy();}
 }
});
test('split course row completes across page boundary only with an unambiguous aligned continuation',()=>{
 const a=transcriptPage();a.items=a.items.filter(i=>i.y!==530||i.str==='00000004'||i.str==='No credits');
 const b=transcriptPage(2,false,true,10);b.items.push(item('0',290,680,15),item('Exemption without points',345,680,95),item('2025-2026 Winter',490,680,80));
 const result=parseTranscriptPages([a,b]);const split=result.records.find(r=>r.sourceId==='00000004')!;assert.equal(split.completion,'zero-exemption');assert.ok(result.warnings.some(w=>w.includes('הושלמה')));
});
