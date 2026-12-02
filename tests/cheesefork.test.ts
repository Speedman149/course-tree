import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CheeseforkError, parseSharingLink, scheduleRequestURL, parseScheduleDocument, retrieveSchedule, matchScheduleCourses, semesterLabel} from '../src/lib/cheesefork';
import {buildCourseIndex, buildDependents, buildGraph, graphRoots, forwardConnectionId} from '../src/lib/graph';
import {initialExploration, explorationReducer, type ExplorationState} from '../src/lib/exploration';
import {emptyMarkedCourses, setCourseMarked, setMarkedQuantity} from '../src/lib/marked-courses';
import {summarizeMarkedCredits} from '../src/lib/marked-credits';
import {defaultProgress, encodeProgress, decodeProgress} from '../src/lib/progress';
import type {Course} from '../src/types';
// Synthetic public-share identifier, never a real user's link or schedule.
const link = (semester = '202601') => `https://cheesefork.cf/?semester=${semester}&uid=synthetic-test-user`;
const doc = (ids: string[], semester = '202601') => ({fields: {[`${semester}_courses`]: {arrayValue: {values: ids.map(stringValue => ({stringValue}))}}}});
const failure = (code: string) => (error: unknown) => error instanceof CheeseforkError && error.code === code && !error.message.includes('synthetic-test-user');
const c = (id: string, previous?: string, credits?: number): Course => ({id, name: id, faculty: 'cs', credits, aliases: id === '02340114' ? ['234114'] : [], requirements: previous ? {type: 'course', courseId: previous, relation: 'strong'} : null, requirementsStatus: previous ? 'known' : 'none', source: {url: 'https://example.test'}});
const A = '02340114', B = '02340218', C = '02340247', U = '01040031', SPORT = '03940902';
const records = [c(A, undefined, 3), c(B, A, 4.5), c(C, B, 2.5), c(U), c(SPORT, undefined, 1.5)];
const index = buildCourseIndex(records), dependents = buildDependents(records);
const visible = (s: ExplorationState, filter = (_: string) => true) => buildGraph(graphRoots(s.addedCourseIds), index, dependents, s.expandedForward, s.expandedBackward, filter, s.hiddenForwardConnections, s.automaticConnections, s.revealedForwardConnections, new Set(s.addedCourseIds), s.autoExpandedCourseIds);
const add = (s: ExplorationState, courseIds: string[], filter = (_: string) => true) => explorationReducer(s, {type: 'addCourses', courseIds, context: {courses: index, dependents, visibleCourseIds: new Set(visible(s, filter).nodes.map(n => n.id)), isVisible: filter}});

test('sharing link validation accepts only the fixed public host and exactly two valid parameters', () => {
 assert.deepEqual(parseSharingLink(' '+link()+' '), {uid: 'synthetic-test-user', semester: '202601'});
 for (const value of ['', 'not a url', link().replace('https:', 'http:'), link().replace('cheesefork.cf', 'cheesefork.cf.evil.test'), link().replace('cheesefork.cf', 'example.test'), link().replace('https://', 'https://user:pass@'), link().replace('/?', '/redirect?'), link()+'#x', link()+'&url=https://example.test', link()+'&uid=other', link().replace('&uid=synthetic-test-user', ''), link().replace('semester=202601&', ''), link().replace('202601', '201601'), link().replace('202601', '202604'), link().replace('synthetic-test-user', '..%2Fsecret'), link().replace('synthetic-test-user', 'x'.repeat(129)), 'x'.repeat(513)]) assert.throws(() => parseSharingLink(value), failure('link'), value);
});
test('REST target and digit-prefixed field mask are fixed; verified legacy semesters use their parent document', () => {
 for (const semester of ['202601', '202502', '202403', '201801', '201701', '201702', '201703']) {
  const url = scheduleRequestURL(link(semester));
  assert.equal(url.origin, 'https://firestore.googleapis.com');
  assert.equal(url.searchParams.get('mask.fieldPaths'), `\`${semester}_courses\``);
  assert.equal(url.pathname, '/v1/projects/cheesefork-de9af/databases/(default)/documents/users/synthetic-test-user'+(['201701', '201702', '201703', '201801'].includes(semester) ? '' : '/semesters/'+semester));
  assert.equal([...url.searchParams].length, 1);
 }
 assert.equal(semesterLabel('202601'), 'חורף 2026–2027'); assert.equal(semesterLabel('202602'), 'אביב 2027'); assert.equal(semesterLabel('202603'), 'קיץ 2027');
});
test('document parser reads only requested IDs, deduplicates, handles empty documents and rejects unrelated/oversized fields', () => {
 assert.deepEqual(parseScheduleDocument({...doc([A, A, '234114']), name: 'discarded', createTime: 'discarded'}, '202601'), {semester:'202601',courseIds:[A,'234114']});
 for (const value of [{}, {fields:{}}, {fields:{'202601_courses':{arrayValue:{}}}}]) assert.deepEqual(parseScheduleDocument(value, '202601').courseIds, []);
 for (const value of [null, [], {fields:{displayName:{stringValue:'unexpected'}}}, {fields:{'202601_courses':{stringValue:A}}}, doc(['<script>']), doc(['1234']), doc(Array(201).fill(A)), {fields:{'202601_courses':{arrayValue:{values:[{doubleValue:234114}]}}}}]) assert.throws(() => parseScheduleDocument(value, '202601'), failure('format'));
 assert.deepEqual(parseScheduleDocument({fields:{'202601_courses':{arrayValue:{values:[{integerValue:'234114'}]}}}}, '202601').courseIds,['234114']);
});
test('one-time fetch omits cookies, authorization, referrer, caching and redirects and requests no lessons', async () => {
 let calls = 0;
 const fetcher: typeof fetch = async (input, init) => {
  calls++; const url = new URL(String(input)); assert.equal(url.searchParams.get('mask.fieldPaths'), '`202601_courses`');
  assert.equal(init?.credentials, 'omit'); assert.equal(init?.cache, 'no-store'); assert.equal(init?.redirect, 'error'); assert.equal(init?.referrerPolicy, 'no-referrer');
  assert.deepEqual(init?.headers, {Accept:'application/json'}); return new Response(JSON.stringify(doc([A])));
 };
 assert.deepEqual(await retrieveSchedule(link(),undefined,fetcher),{semester:'202601',courseIds:[A]}); assert.equal(calls,1);
 await assert.rejects(retrieveSchedule('https://example.test',undefined,fetcher),failure('link')); assert.equal(calls,1);
});
test('HTTP failures, malformed JSON and body limits produce sanitized errors without upstream details', async () => {
 for(const [status,code] of [[403,'unavailable'],[404,'unavailable'],[429,'limited'],[500,'network']] as const) await assert.rejects(retrieveSchedule(link(),undefined,async()=>new Response('private upstream details',{status})),failure(code));
 for(const response of [new Response('not-json'),new Response(' '.repeat(32769)),new Response('{}',{headers:{'content-length':'999999'}})]) await assert.rejects(retrieveSchedule(link(),undefined,async()=>response),failure('format'));
 await assert.rejects(retrieveSchedule(link(),undefined,async()=>{throw new TypeError('request URL synthetic-test-user');}),failure('network'));
});
test('requests time out and cancellation aborts the actual fetch', async context => {
 context.mock.timers.enable({apis:['setTimeout']});
 const fetcher: typeof fetch = async (_, init) => new Promise((_,reject)=>{init?.signal?.addEventListener('abort',()=>reject(new DOMException('aborted','AbortError')));});
 const timeout = retrieveSchedule(link(),undefined,fetcher); context.mock.timers.tick(10000); await assert.rejects(timeout,failure('timeout'));
 const controller = new AbortController(), cancelled = retrieveSchedule(link(),controller.signal,fetcher); controller.abort(); await assert.rejects(cancelled,{name:'AbortError'});
});
test('old/new IDs use existing explicit aliases, canonical deduplication and existing DB credits only', () => {
 const result = matchScheduleCourses(['234114',A,B,'09999999'],index);
 assert.deepEqual(result.matched.map(x=>x.course.id),[A,B]); assert.deepEqual(result.matched[0].sourceIds,['234114',A]); assert.deepEqual(result.unknown,['09999999']);
 assert.deepEqual(summarizeMarkedCredits(index,result.matched.map(x=>x.course.id)),{knownCredits:7.5,missingCreditCount:0});
 assert.deepEqual(summarizeMarkedCredits(index,[A,U]),{knownCredits:3,missingCreditCount:1});
 assert.equal(matchScheduleCourses(['234114'],buildCourseIndex([c('00000111'),{...c('00000222'),aliases:['234114']},{...c('00000333'),aliases:['234114']}])).matched.length,0);
});
test('bulk graph additions reuse manual path logic, recompute visibility, preserve existing branches and never duplicate nodes', () => {
 const state=initialExploration(A);state.expandedBackward.set(U,new Set([A]));
 const next=add(state,[C,B,U,C,'09999999']);
 let expected=state;
 for(const id of [C,B,U])expected=explorationReducer(expected,{type:'addCourse',courseId:id,context:{courses:index,dependents,visibleCourseIds:new Set(visible(expected).nodes.map(n=>n.id)),isVisible:()=>true}});
 assert.deepEqual(next,expected);assert.deepEqual(next.addedCourseIds,[A,C,B,U]);assert.deepEqual(state.addedCourseIds,[A]);assert.deepEqual(next.expandedBackward,state.expandedBackward);
 const graph=visible(next);assert.equal(new Set(graph.nodes.map(n=>n.id)).size,graph.nodes.length);assert.equal(add(next,[A,B,C,U]),next);
});
test('bulk additions preserve hidden edges and active filtering rather than silently opening excluded paths', () => {
 const state=initialExploration(A);const hidden=forwardConnectionId(B,C,'strong');state.hiddenForwardConnections.add(hidden);
 const next=add(state,[C,U],id=>id!==B);assert.deepEqual([...next.hiddenForwardConnections],[hidden]);assert.ok(next.addedCourseIds.includes(C));assert.ok(!visible(next,id=>id!==B).edges.some(e=>e.id===hidden));assert.ok(!visible(next,id=>id!==B).nodes.some(n=>n.id===B));
});
test('import marking is idempotent, preserves legitimate repeats and round-trips in the existing progress envelope', () => {
 const database={courses:index,facultyIds:new Set(['cs']),programs:[],years:[],defaultYear:'2025-2026',defaultRoot:A};
 let marks=setCourseMarked(emptyMarkedCourses(),SPORT,true);marks=setMarkedQuantity(marks,index.get(SPORT),3);marks=setCourseMarked(marks,A,true);
 const before=marks;marks=[SPORT,A,B,B].reduce((state,id)=>setCourseMarked(state,id,true),marks);assert.equal(marks.quantities[SPORT],3);assert.deepEqual([...before.ids],[SPORT,A]);
 const again=[SPORT,A,B].reduce((state,id)=>setCourseMarked(state,id,true),marks);assert.equal(again,marks);assert.deepEqual(summarizeMarkedCredits(index,marks.ids,marks.quantities),{knownCredits:12,missingCreditCount:0});
 const state=add(initialExploration(A),[B]);const progress={...defaultProgress(database),addedCourseIds:state.addedCourseIds,expandedForward:[...state.expandedForward],automaticConnections:state.automaticConnections,markedCourseIds:[...marks.ids],markedCourseQuantities:marks.quantities};
 const restored=decodeProgress(encodeProgress(progress),database);assert.deepEqual(restored?.markedCourseIds,[SPORT,A,B]);assert.deepEqual(restored?.markedCourseQuantities,{[SPORT]:3});assert.deepEqual(restored?.addedCourseIds,[A,B]);
 assert.equal(setMarkedQuantity(marks,index.get(A),3).quantities[A],undefined);
});
test('CSP permits only this Firestore project user path, keeping other providers/projects restricted', () => {
 const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));const csp=config.headers[0].headers.find((h:{key:string})=>h.key==='Content-Security-Policy').value;
 const connect=csp.split(';').find((v:string)=>v.trim().startsWith('connect-src'));
 assert.equal(connect.trim(), "connect-src 'self' https://firestore.googleapis.com/v1/projects/cheesefork-de9af/databases/(default)/documents/users/");
});
