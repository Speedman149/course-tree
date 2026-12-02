import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCourseIndex,buildDependents,buildGraph} from '../src/lib/graph';
import {explorationReducer,initialExploration,collapsibleFrontier,type ExplorationState} from '../src/lib/exploration';
import {mandatoryCourses} from '../src/lib/mandatory-courses';
import {defaultProgress,validateProgress,encodeProgress,decodeProgress} from '../src/lib/progress';
import type {Course,DegreeCatalog} from '../src/types';
const course=(id:string,parents:string[]=[]):Course=>({id,name:id,faculty:'test',credits:3,requirements:parents.length?{type:'and',items:parents.map(courseId=>({type:'course',courseId,relation:'strong'}))}:null,requirementsStatus:'known',source:{url:''}});
const data=[course('A'),course('B',['A']),course('C',['B']),course('D',['C']),course('X',['A']),course('Y',['X']),course('Z',['C','Y']),course('U')],index=buildCourseIndex(data),dependents=buildDependents(data);
const graph=(s:ExplorationState,visible=(_:string)=>true)=>buildGraph(s.addedCourseIds,index,dependents,s.expandedForward,s.expandedBackward,visible,s.hiddenForwardConnections,s.automaticConnections,s.revealedForwardConnections,new Set(s.addedCourseIds),s.autoExpandedCourseIds);
const expand=(s:ExplorationState,visible=(_:string)=>true)=>explorationReducer(s,{type:'expandVisible',courseIds:graph(s,visible).nodes.map(n=>n.id)});
const reduce=(s:ExplorationState,visible=(_:string)=>true)=>explorationReducer(s,{type:'reduceVisible',courseIds:collapsibleFrontier(s,graph(s,visible))});
const context=(s:ExplorationState)=>({courses:index,dependents,visibleCourseIds:new Set(graph(s).nodes.map(n=>n.id)),isVisible:(_:string)=>true});
test('one and multiple global layers undo exactly, including automatic expansion provenance',()=>{
 const start=initialExploration('A'),one=expand(start),two=expand(one);
 assert.deepEqual(graph(reduce(one)),graph(start));assert.deepEqual(reduce(one),start);
 assert.deepEqual(reduce(two),one);assert.deepEqual(reduce(reduce(two)),start);
});
test('manual ownership, added deep courses, shared nodes, multiple roots and filters survive reduction',()=>{
 let start=initialExploration('A');start.addedCourseIds.push('X');let state=expand(start);
 state=explorationReducer(state,{type:'toggleForward',courseId:'B',active:false,children:dependents.get('B')??[]});
 state=explorationReducer(state,{type:'addCourse',courseId:'C',context:context(state)});
 const next=reduce(state);assert.ok(next.expandedForward.has('B'));assert.ok(graph(next).nodes.some(n=>n.id==='C'));assert.ok(next.addedCourseIds.includes('X'));assert.equal(new Set(graph(next).nodes.map(n=>n.id)).size,graph(next).nodes.length);
 const visible=(id:string)=>id!=='X';const filtered=expand(start,visible);assert.deepEqual(graph(reduce(filtered,visible),visible),graph(start,visible));
});
test('fallback contracts outer structural frontier and retains all explicit anchors',()=>{
 const state=initialExploration('A');state.autoExpandedCourseIds.clear();state.expandedForward=new Set(['A','B','C']);state.addedCourseIds.push('D');
 assert.deepEqual(collapsibleFrontier(state,graph(state)),['C']);const next=reduce(state);assert.ok(next.expandedForward.has('B'));assert.ok(graph(next).nodes.some(n=>n.id==='D'));
 const empty=initialExploration('');assert.deepEqual(reduce(empty),empty);
});
test('layer history validates and survives persistence, rejects invented IDs and restores reduction',()=>{
 const start=initialExploration('A'),state=expand(expand(start)),db={courses:index,facultyIds:new Set(['test']),programs:[],years:[],defaultYear:'',defaultRoot:'A'};
 const saved={...defaultProgress(db),...state,expandedForward:[...state.expandedForward],autoExpandedCourseIds:[...state.autoExpandedCourseIds],revealedForwardConnections:[...state.revealedForwardConnections],hiddenForwardConnections:[...state.hiddenForwardConnections],expandedBackward:[] as [string,string[]][]};
 const validated=validateProgress(decodeProgress(encodeProgress(saved)),db);let restored=explorationReducer(initialExploration(''),{type:'restore',saved:validated});restored=reduce(restored);assert.deepEqual(graph(restored),graph(expand(start)));
 assert.deepEqual(validateProgress({...saved,globalLayers:[[{courseId:'invented'},{courseId:'A',wasExpanded:'yes'}]]},db).globalLayers,[[{courseId:'A',wasExpanded:false,wasAutomatic:false}]]);
});
const catalog=(patch:Partial<DegreeCatalog>={}):DegreeCatalog=>({id:'test',programId:'test',officialName:'Synthetic track',track:'selected',catalogYear:'2025-2026',facultyIds:['test'],degreeType:'BSc',mandatoryCourseIds:['A','B'],electiveGroups:[],additionalEligibleCourseIds:[],sourceRefs:[],coverage:{status:'partial',notes:[]},...patch});
test('mandatory extraction excludes electives, choice-N, substitutions and unselected conditional tracks',()=>{
 const program=catalog({mandatoryCourseIds:['A','B','C','X','Y'],electiveGroups:[{id:'elective',name:'List A',role:'elective',courseIds:['U'],conditions:[],rules:[],sourceRefs:[]},{id:'choice',name:'one of',role:'mandatory-choice',courseIds:['B','C'],conditions:[],rules:[],sourceRefs:[]}],requirementRules:[{type:'any',items:[{type:'course',courseId:'B'},{type:'course',courseId:'C'}]},{type:'choose',minimumCourses:1,items:[{type:'course',courseId:'X'},{type:'course',courseId:'Y'}]},{type:'condition',text:'unselected track',requirement:{type:'course',courseId:'D'}},{type:'all',items:[{type:'course',courseId:'Z'}]}]});
 assert.deepEqual(new Set(mandatoryCourses(program,index).ids),new Set(['A','Z']));assert.equal(mandatoryCourses(program,index).partial,true);
 assert.equal(mandatoryCourses(catalog({coverage:{status:'inventory-only',notes:[]}}),index).ids.length,0);
});
test('bulk mandatory addition is idempotent, single update, preserves state, connects included courses only',()=>{
 let start=initialExploration('');start.expandedBackward.set('U',new Set(['A']));start.hiddenForwardConnections.add('A->X:strong');const next=explorationReducer(start,{type:'addCourses',compact:true,courseIds:['A','B','D','A'],context:context(start)});
 assert.deepEqual(next.addedCourseIds,['A','B','D']);assert.equal(next.expandedForward.size,0);assert.deepEqual(new Set(graph(next).nodes.map(n=>n.id)),new Set(['A','B','D']));assert.ok(graph(next).edges.some(e=>e.source==='A'&&e.target==='B'));assert.ok(!graph(next).nodes.some(n=>n.id==='C'));assert.deepEqual(next.expandedBackward,start.expandedBackward);assert.deepEqual(next.hiddenForwardConnections,start.hiddenForwardConnections);
 assert.equal(explorationReducer(next,{type:'addCourses',compact:true,courseIds:['A','B','D'],context:context(next)}),next);
});
test('large curriculum bulk addition stays linear and does not expand external dependencies',()=>{
 const records=Array.from({length:180},(_,n)=>course(String(n),n?[String(n-1)]:[])),courses=buildCourseIndex(records),children=buildDependents(records),start=initialExploration('');const before=performance.now();
 const next=explorationReducer(start,{type:'addCourses',compact:true,courseIds:records.slice(0,150).map(c=>c.id),context:{courses,dependents:children,isVisible:()=>true,visibleCourseIds:new Set()}});assert.equal(next.addedCourseIds.length,150);assert.equal(next.expandedForward.size,0);assert.ok(performance.now()-before<1000);
});
test('manual deeper forward/backward exploration keeps the current route through a global layer',async()=>{
 const {manualPathSources}=await import('../src/lib/exploration');
 const start=initialExploration('A'),expanded=expand(start),path=manualPathSources(graph(expanded),expanded.addedCourseIds,'C');assert.ok(path.includes('B'));
 const manual=explorationReducer(expanded,{type:'toggleForward',courseId:'C',active:false,children:dependents.get('C')??[],preserveGlobalSources:path});
 const next=reduce(manual);assert.ok(next.expandedForward.has('B'));assert.ok(next.expandedForward.has('C'));assert.ok(graph(next).nodes.some(n=>n.id==='D'));
});
test('alternative rules exclude aliases even when a flattened mandatory group contains them',()=>{
 const aliased=new Map(index);aliased.set('B',{...index.get('B')!,aliases:['000002']});
 const group={id:'required',name:'required',role:'mandatory' as const,courseIds:['A','B'],conditions:[],rules:[],sourceRefs:[]};
 const program=catalog({mandatoryCourseIds:['A','B'],electiveGroups:[group],requirementRules:[{type:'any',items:[{type:'course',courseId:'000002'},{type:'course',courseId:'C'}]}]});
 assert.deepEqual(mandatoryCourses(program,aliased).ids,['A']);
});
