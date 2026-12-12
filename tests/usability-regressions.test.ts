import test from 'node:test';
import assert from 'node:assert/strict';
import {academicYearDraft,integerDraft} from '../src/lib/numeric-draft';
import {academicBadgeEntries,academicBadges,academicReducer,decodeAcademic,type AcademicEntry} from '../src/lib/academic';
import {prepareAcademicMutation,placementConflicts,resolvePlacementConflicts} from '../src/lib/academic-conflicts';
import {buildCourseIndex} from '../src/lib/graph';
import {fixture,dataset,B} from './helpers/planner-refinement';
const sport='03940803',index=buildCourseIndex([...dataset.courses,{...dataset.courses[0],id:sport,credits:1}]);
const row=(id:string,location:string,extra:Partial<AcademicEntry>={}):AcademicEntry=>({id,courseId:B,status:'planned',quantity:1,location,...extra});
const state=(entries:AcademicEntry[])=>decodeAcademic(JSON.stringify({...fixture(),entries}));

test('year and count drafts reject incomplete/out-of-range commits without coercion',()=>{
 for(const value of ['', '2','202','1949','2201','2028.5','NaN','Infinity','-2028'])assert.equal(academicYearDraft(value),null,value);
 for(const value of ['1950','2028','2200'])assert.equal(academicYearDraft(value),Number(value));
 assert.equal(academicYearDraft('02028'),2028);
 for(const value of ['','0','9','1.5'])assert.equal(integerDraft(value,1,8),null,value);
 for(const value of ['1','2','8'])assert.equal(integerDraft(value,1,8),Number(value));
});

test('equivalent unassigned plans are consolidated across add, move and restore, recoverably',()=>{
 for(const intent of ['add','move','restore'] as const){
  const before=state([row('kept','unassigned'),...(intent==='move'?[row('incoming','s2')]:[])]);
  const candidate=intent==='move'?academicReducer(before,{type:'move',id:'incoming',location:'unassigned'}):{...before,entries:[...before.entries,row('incoming','unassigned')]};
  const result=prepareAcademicMutation(before,candidate,index,false,intent);
  assert.equal(result.conflicts.length,0);
  assert.equal(result.state.entries.filter(e=>!e.archived&&e.location==='unassigned').length,1);
  assert.equal(result.state.entries.find(e=>e.id==='kept')?.archived,undefined);
  if(intent!=='add')assert.equal(result.state.entries.find(e=>e.id==='incoming')?.archived,true);
 }
});

test('holding-list metadata conflicts require review; cancellation never writes the original',()=>{
 const before=state([row('kept','unassigned',{credits:3})]),candidate={...before,entries:[...before.entries,row('incoming','unassigned',{credits:4})]},result=prepareAcademicMutation(before,candidate,index);
 assert.equal(result.conflicts.length,1);assert.equal(before.entries.length,1);assert.equal(before.entries[0].credits,3);
 const resolved=resolvePlacementConflicts(before,result.state,index,result.conflicts,new Map([[result.conflicts[0].key,'incoming']]));
 assert.equal(resolved.entries.find(e=>e.id==='incoming')?.credits,4);assert.equal(resolved.entries.find(e=>e.id==='kept')?.archived,true);
});

test('legitimate attempts, documented source periods and repeatables remain distinct in the holding list',()=>{
 const rows=[row('failed','unassigned',{status:'failed',grade:47}),row('passed','unassigned',{status:'completed',grade:87}),row('source-a','unassigned',{sourceSemester:{year:2025,season:'winter'}}),row('source-b','unassigned',{sourceSemester:{year:2026,season:'winter'}}),row('repeat-a','unassigned',{courseId:sport}),row('repeat-b','unassigned',{courseId:sport,quantity:2})];
 const before=state(rows),result=prepareAcademicMutation(before,before,index);
 assert.equal(placementConflicts(before,index).length,0);assert.deepEqual(result.state,before);assert.equal(result.redundant,0);
});

test('badge action uses the same active completion as its displayed status, with an inactive alternative',()=>{
 const before=state([row('old','s1',{status:'failed',grade:47}),row('passed','s2',{status:'completed',grade:87}),row('inactive','alt',{status:'completed',grade:99})]);
 assert.equal(academicBadges(before,index).get(B),'הושלם');assert.equal(academicBadgeEntries(before,index).get(B)?.id,'passed');
 assert.equal(academicBadgeEntries({...before,entries:[...before.entries].reverse()},index).get(B)?.id,'passed');
});
