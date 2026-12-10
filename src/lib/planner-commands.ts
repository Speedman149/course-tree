export type PlannerCommand='search'|'progress'|'wishlist'|'lists'|'exemptions'|'unassigned'|'completed'|'review'|'share'|'backup'|'import'|'reset'|'mandatory'|'selection';
export function plannerCommand(command:PlannerCommand){window.dispatchEvent(new CustomEvent<PlannerCommand>('branchquest:planner-command',{detail:command}));}
