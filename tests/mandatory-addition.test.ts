import test from 'node:test';import assert from 'node:assert/strict';
import {mandatoryAddition} from '../src/lib/mandatory-addition';
import {buildCourseIndex} from '../src/lib/graph';import type {DegreeCatalog} from '../src/types';
import {fixture,dataset,catalogs,A,B,C} from './helpers/planner-refinement';
const index=buildCourseIndex(dataset.courses.map(c=>({...c,...(c.id===B?{aliases:['000002']}:{})}))),catalog=catalogs.programs[0] as DegreeCatalog;
test('mandatory preview accurately distinguishes missing selection, inventory and unrecognized requirements',()=>{
 assert.match(mandatoryAddition(fixture(),null,index).reason,/בחרו תואר/);
 assert.match(mandatoryAddition(fixture(),{...catalog,coverage:{...catalog.coverage,status:'inventory-only'}},index).reason,/מתועד בלבד/);
 assert.match(mandatoryAddition(fixture(),{...catalog,mandatoryCourseIds:['99999999']},index).reason,/אין בקטלוג/);
});
test('mandatory additions exclude every existing canonical record, regardless of status, location or alternative',()=>{
 const state=fixture();state.entries=state.entries.filter(e=>e.id!=='later');state.entries.find(e=>e.courseId===B)!.courseId='000002';const result=mandatoryAddition(state,catalog,index);assert.deepEqual(result.ids,[C]);assert.equal(result.partial,true);
 for(const status of ['completed','failed','in-progress','review','planned','exempt-credit','exempt-zero'] as const){const s=structuredClone(state);s.entries.push({id:'present',courseId:C,status,quantity:1,location:status.startsWith('exempt')?'exemptions':'unassigned'});assert.deepEqual(mandatoryAddition(s,catalog,index).ids,[]);assert.match(mandatoryAddition(s,catalog,index).reason,/כבר מופיעים ברשומות/);}
});
test('only archived requirements are eligible again; preview is idempotent and does not mutate records',()=>{
 const state=fixture(),before=structuredClone(state);state.entries.find(e=>e.courseId===C)!.archived=true;assert.deepEqual(mandatoryAddition(state,catalog,index).ids,[C]);const next={...state,entries:[...state.entries,{id:'added',courseId:C,status:'planned' as const,quantity:1,location:'unassigned'}]};assert.deepEqual(mandatoryAddition(next,catalog,index).ids,[]);assert.deepEqual(before,fixture());
});
