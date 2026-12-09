import type {PlanEnvelope} from '../../src/lib/planner-transfer';
/** Compare public structure independently of generated local IDs and redundant metadata. */
export function publicShareView(envelope:PlanEnvelope|null){if(!envelope)return null;const {plan,catalogId}=envelope;return {catalogId,current:plan.semesters.findIndex(s=>s.id===plan.currentSemester),semesters:plan.semesters.map(s=>({year:s.year,season:s.season,name:s.name,active:s.active,alternative:s.alternative,courses:plan.entries.filter(e=>e.location===s.id).map(e=>[e.courseId,e.quantity])}))};}
