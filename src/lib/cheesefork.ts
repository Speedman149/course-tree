import type {Course} from '../types';
import {resolveCourseId, type CourseIndex} from './graph';

export type ImportDestination = 'tree' | 'marked' | 'both';
export interface ImportOutcome {added: number; marked: number; unchanged: number; pending?:boolean}
export interface SharedSchedule {semester: string; courseIds: string[]}
export interface ScheduleCourse {course: Course; sourceIds: string[]}
export type ImportErrorCode = 'link' | 'unavailable' | 'network' | 'timeout' | 'limited' | 'format';
export class CheeseforkError extends Error {
  constructor(public readonly code: ImportErrorCode) {super(code); this.name = 'CheeseforkError';}
}
const FIRESTORE = 'https://firestore.googleapis.com/v1/projects/cheesefork-de9af/databases/(default)/documents/users/';
export const MAX_SCHEDULE_COURSES = 200;
const MAX_RESPONSE_BYTES = 32_768;
const LEGACY_SEMESTERS = new Set(['201701', '201702', '201703', '201801']);

/** Accept only Cheesefork's public sharing URL, never an arbitrary fetch target. */
export function parseSharingLink(input: string): {uid: string; semester: string} {
  if (typeof input !== 'string' || input.length > 512) throw new CheeseforkError('link');
  let url: URL;
  try {url = new URL(input.trim());} catch {throw new CheeseforkError('link');}
  if (url.protocol !== 'https:' || url.hostname !== 'cheesefork.cf' || url.port || url.username || url.password || url.pathname !== '/' || url.hash)
    throw new CheeseforkError('link');
  const keys = [...url.searchParams.keys()];
  const uid = url.searchParams.get('uid') ?? '', semester = url.searchParams.get('semester') ?? '';
  if (keys.length !== 2 || new Set(keys).size !== 2 || !keys.every(key => key === 'uid' || key === 'semester') ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(uid) || !/^20\d{2}0[123]$/.test(semester) || Number(semester.slice(0, 4)) < 2017)
    throw new CheeseforkError('link');
  return {uid, semester};
}

/** Fixed provider/project + field mask; no SDK, authentication, or live listener. */
export function scheduleRequestURL(input: string): URL {
  const {uid, semester} = parseSharingLink(input);
  const path = `${encodeURIComponent(uid)}${LEGACY_SEMESTERS.has(semester) ? '' : `/semesters/${semester}`}`;
  const url = new URL(FIRESTORE + path);
  url.searchParams.set('mask.fieldPaths', `\`${semester}_courses\``);
  return url;
}

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
/** Discard Firestore document metadata; never read lessons, events, or user details. */
export function parseScheduleDocument(value: unknown, semester: string): SharedSchedule {
  const invalid = () => {throw new CheeseforkError('format');};
  if (!object(value)) return invalid();
  const fields = value.fields ?? {};
  if (!object(fields) || Object.keys(fields).some(key => key !== `${semester}_courses`)) return invalid();
  const field = fields[`${semester}_courses`];
  if (field === undefined) return {semester, courseIds: []};
  if (!object(field) || Object.keys(field).length !== 1 || !object(field.arrayValue)) return invalid();
  const values = field.arrayValue.values ?? [];
  if (Object.keys(field.arrayValue).some(key => key !== 'values') || !Array.isArray(values) || values.length > MAX_SCHEDULE_COURSES) return invalid();
  const ids = new Set<string>();
  for (const item of values) {
    if (!object(item) || Object.keys(item).length !== 1) return invalid();
    const id = item.stringValue ?? item.integerValue;
    if (typeof id !== 'string' || !/^\d{5,8}$/.test(id)) return invalid();
    ids.add(id);
  }
  return {semester, courseIds: [...ids]};
}

async function boundedJSON(response: Response): Promise<unknown> {
  if (Number(response.headers.get('content-length')) > MAX_RESPONSE_BYTES || !response.body) throw new CheeseforkError('format');
  const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', {fatal: true});
  let bytes = 0, body = '';
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) throw new CheeseforkError('format');
      try {body += decoder.decode(value, {stream: true});} catch {throw new CheeseforkError('format');}
    }
    try {return JSON.parse(body + decoder.decode());} catch {throw new CheeseforkError('format');}
  } finally {await reader.cancel().catch(() => {}); reader.releaseLock();}
}

/** Link/UID live only in this request's memory. Errors deliberately contain no URL/body. */
export async function retrieveSchedule(input: string, signal?: AbortSignal, fetcher: typeof fetch = fetch): Promise<SharedSchedule> {
  const {semester} = parseSharingLink(input), url = scheduleRequestURL(input);
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, {once: true});
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(() => {timedOut = true; controller.abort();}, 10_000);
  try {
    const response = await fetcher(url, {signal: controller.signal, credentials: 'omit', mode: 'cors', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', headers: {Accept: 'application/json'}});
    if (response.status === 429) throw new CheeseforkError('limited');
    if (!response.ok) throw new CheeseforkError(response.status === 403 || response.status === 404 ? 'unavailable' : 'network');
    return parseScheduleDocument(await boundedJSON(response), semester);
  } catch (error) {
    if (timedOut) throw new CheeseforkError('timeout');
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    if (error instanceof CheeseforkError) throw error;
    throw new CheeseforkError('network');
  } finally {clearTimeout(timer); signal?.removeEventListener('abort', abort);}
}

/** Aliases resolve only through BranchQuest's existing, unambiguous mapping. */
export function matchScheduleCourses(ids: readonly string[], index: CourseIndex): {matched: ScheduleCourse[]; unknown: string[]} {
  const matched = new Map<string, ScheduleCourse>(), unknown = new Set<string>();
  for (const sourceId of ids) {
    const id = resolveCourseId(sourceId, index), course = id ? index.get(id) : undefined;
    if (!course) {unknown.add(sourceId); continue;}
    const entry = matched.get(course.id);
    if (entry) {if (!entry.sourceIds.includes(sourceId)) entry.sourceIds.push(sourceId);}
    else matched.set(course.id, {course, sourceIds: [sourceId]});
  }
  return {matched: [...matched.values()], unknown: [...unknown]};
}

export function semesterLabel(semester: string): string {
  const year = Number(semester.slice(0, 4));
  return semester.endsWith('01') ? `חורף ${year}–${year + 1}` : `${semester.endsWith('02') ? 'אביב' : 'קיץ'} ${year + 1}`;
}
