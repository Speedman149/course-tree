import test from 'node:test';
import assert from 'node:assert/strict';
import {academicAverages,weightedGradeAverage} from '../src/lib/academic-average';
import {academicReducer,decodeAcademic,creditedEntries,entryCredits,type AcademicEntry,type AcademicState} from '../src/lib/academic';
import {buildCourseIndex} from '../src/lib/graph';
import {importAcademicTranscript} from '../src/lib/academic-transcript';
import {planEnvelope,sharedPlanURL,planFromHash} from '../src/lib/planner-transfer';
import {semesterSummary} from '../src/lib/planner-engine';
import {fixture,dataset,A,B,C,D} from './helpers/planner-refinement';
const index=buildCourseIndex([...dataset.courses.map(c=>({...c,...(c.id===B?{aliases:['000002']}:{})})),{...dataset.courses[0],id:'03940803',credits:1}] as any);
const row=(id:string,courseId:string,status:AcademicEntry['status'],location:string,grade?:number,credits?:number):AcademicEntry=>({id,courseId,status,location,quantity:1,...(grade===undefined?{}:{grade}),...(credits===undefined?{}:{credits})});
const state=(entries:AcademicEntry[]):AcademicState=>decodeAcademic(JSON.stringify({...fixture(),entries}));
const near=(actual:number|undefined,expected:number)=>assert.ok(actual!==undefined&&Math.abs(actual-expected)<1e-10,`${actual} != ${expected}`);

test('both averages include manually added and imported graded credit exemptions with direct course weights',()=>{
 const initial=state([row('regular',A,'completed','s1',90,3),row('manual',B,'exempt-credit','exemptions',100,2)]);
 const choices=[{key:'imported',records:[{sourceId:C,semester:'2025-2026 winter',completion:'exemption',numericGrade:80,credits:4}]}] as any;
 const imported=importAcademicTranscript(initial,choices,new Set(['imported']),index).state;
 const result=academicAverages(imported,index);near(result.cumulative.average,790/9);near(result.exemptions.average,520/6);assert.equal(result.cumulative.weight,9);assert.equal(result.exemptions.weight,6);
 assert.equal(academicAverages(importAcademicTranscript(imported,choices,new Set(['imported']),index).state,index).cumulative.weight,9);
});

test('ungraded, zero-credit and unknown-weight exemptions never supply a made-up average or degree credits',()=>{
 const s=state([row('zero',A,'exempt-zero','exemptions',100,9),row('explicit-zero',B,'exempt-credit','exemptions',95,0),row('ungraded',C,'exempt-credit','exemptions',undefined,2),row('unknown','99999999','exempt-credit','exemptions',90),row('planned',D,'planned','s2',100)]);
 const result=academicAverages(s,index);assert.equal(result.cumulative.average,undefined);assert.equal(result.exemptions.average,undefined);assert.equal(result.exemptions.weight,0);assert.equal(entryCredits(s.entries[0],index),0);assert.equal(entryCredits(s.entries[1],index),0);
});

test('awarded overrides take precedence; the established catalog default applies only to credit exemptions',()=>{
 const s=state([row('default',A,'exempt-credit','exemptions',80),row('awarded',D,'exempt-credit','exemptions',100,1),row('zero',B,'exempt-zero','exemptions',100)]);
 const result=academicAverages(s,index);near(result.exemptions.average,85);assert.equal(result.exemptions.weight,4);assert.equal(result.cumulative.average,85);
});

test('moving a graded exemption between the independent list and an active semester changes neither average',()=>{
 const s=state([row('regular',A,'completed','s1',90,3),row('ex',B,'exempt-credit','exemptions',70,2)]),before=academicAverages(s,index);
 const moved=academicReducer(s,{type:'move',id:'ex',location:'s2'});assert.deepEqual(academicAverages(moved,index),before);
 assert.deepEqual(academicAverages(academicReducer(moved,{type:'move',id:'ex',location:'exemptions'}),index),before);
 assert.equal(creditedEntries(moved,index).reduce((n,e)=>n+(entryCredits(e,index)??0),0),5);
});

test('inactive exemption and regular placements do not enter either estimate; selecting the option updates eligibility',()=>{
 const s=state([row('regular',A,'completed','s1',90,3),row('independent',B,'exempt-credit','exemptions',70,2),row('alt-regular',C,'completed','alt',100,3),row('alt-exempt',D,'exempt-credit','alt',100,9)]);
 let result=academicAverages(s,index);assert.equal(result.cumulative.average,82);assert.equal(result.exemptions.average,70);
 result=academicAverages(academicReducer(s,{type:'activate-semester',id:'alt'}),index);near(result.cumulative.average,1340/14);near(result.exemptions.average,1040/11);
});

test('canonical exemption duplicates across visible locations count once, including historical aliases',()=>{
 const s=state([row('regular',A,'completed','s1',90,3),row('ex',B,'exempt-credit','exemptions',70,2),row('copy','000002','exempt-credit','s2',70,2),row('inactive-copy',B,'exempt-credit','alt',100,3)]);
 const result=academicAverages(s,index);assert.equal(result.cumulative.average,82);assert.equal(result.cumulative.weight,5);assert.equal(result.exemptions.average,70);assert.equal(result.exemptions.weight,2);
});

test('repeatable exemption copies use source chronology and supported quantity limits, not their display semester',()=>{
 const sourceSemester={year:2025,season:'winter' as const},ex={...row('ex','03940803','exempt-credit','exemptions',60,1),quantity:7,sourceSemester};
 const s=state([ex,{...ex,id:'copy',location:'s2'}, {...row('next','03940803','exempt-credit','exemptions',100,1),quantity:7,sourceSemester:{year:2026,season:'spring'}}]);
 const result=academicAverages(s,index);assert.equal(result.exemptions.weight,8);assert.equal(result.exemptions.average,95);assert.equal(result.cumulative.average,95);
});

test('an exemption and regular completion of the same subject are not averaged twice',()=>{
 const s=state([row('regular',A,'completed','s1',90,3),row('ex',A,'exempt-credit','exemptions',90,3),row('other',B,'completed','s2',60,3)]);
 let result=academicAverages(s,index);assert.equal(result.cumulative.average,75);assert.equal(result.cumulative.weight,6);assert.equal(result.exemptions.average,90);
 s.entries[1].grade=100;result=academicAverages(s,index);assert.equal(result.cumulative.average,60);assert.equal(result.cumulative.ambiguous,1);assert.equal(result.exemptions.average,100);
});

test('edits to grade, awarded credits and exemption status immediately change the corresponding estimates',()=>{
 let s=state([row('regular',A,'completed','s1',90,3),row('ex',B,'exempt-credit','exemptions',70,2)]);
 s=academicReducer(s,{type:'put',entry:{...s.entries[1],grade:100,credits:1}});assert.equal(academicAverages(s,index).cumulative.average,92.5);assert.equal(academicAverages(s,index).exemptions.average,100);
 s=academicReducer(s,{type:'put',entry:{...s.entries[1],status:'exempt-zero',credits:0}});assert.equal(academicAverages(s,index).cumulative.average,90);assert.equal(academicAverages(s,index).exemptions.average,undefined);
 s=academicReducer(s,{type:'put',entry:{...s.entries[1],status:'exempt-credit',credits:2,grade:undefined}});assert.equal(academicAverages(s,index).cumulative.average,90);assert.equal(academicAverages(s,index).exemptions.average,undefined);
});

test('existing semester averages keep excluding exemptions while the cumulative estimate includes them',()=>{
 const s=state([row('regular',A,'completed','s1',90,3),row('ex',B,'exempt-credit','s1',70,2)]);
 assert.equal(semesterSummary(s,'s1',index).average,90);assert.equal(weightedGradeAverage(s.entries,index).average,90);assert.equal(academicAverages(s,index).cumulative.average,82);
});

test('a real zero numerical grade is eligible; absence of eligible grades stays undefined',()=>{
 const s=state([row('ex',B,'exempt-credit','exemptions',0,2)]);assert.equal(academicAverages(s,index).cumulative.average,0);assert.equal(academicAverages(s,index).exemptions.average,0);
 s.entries[0].grade=undefined;assert.equal(academicAverages(s,index).cumulative.average,undefined);assert.equal(academicAverages(s,index).exemptions.average,undefined);
});

test('both averages and exemption grades stay out of public link and file exports',()=>{
 const s=state([row('regular',A,'completed','s1',90,3),row('ex',B,'exempt-credit','s2',70,2),row('independent',C,'exempt-credit','exemptions',100,9)]),publicPlan=planEnvelope(s,'synthetic','share');
 const parsed=planFromHash(new URL(sharedPlanURL(publicPlan,'https://branchquest.app')).hash)!;
 for(const plan of [publicPlan.plan,parsed.plan]){assert.equal(plan.entries.length,2);assert.ok(plan.entries.every(e=>e.grade===undefined&&e.credits===undefined&&e.status==='planned'));assert.equal((plan as any).average,undefined);assert.equal((plan as any).exemptionAverage,undefined);}
 assert.equal(planEnvelope(s,'synthetic','backup').plan.entries[1].grade,70);
});