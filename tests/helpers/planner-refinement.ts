import {showSemester,closeBrowsingPanel} from './visual-planner';
import {expect,type Page,type Locator} from '@playwright/test';
import type {AcademicState} from '../../src/lib/academic';
export const A='00000001',B='00000002',C='00000003',D='00000004',E='00000005';
export const record=(id:string,parent?:string,credits=3)=>({id,name:'קורס לדוגמה '+id,faculty:id===E?'הפקולטה לפיזיקה':'הפקולטה למדעי המחשב',credits,requirements:parent?{type:'course',courseId:parent,relation:'strong'}:null,requirementsStatus:parent?'known':'none',source:{url:'https://portalex.technion.ac.il/ovv/#/details/2026/200/SM/'+id}});
export const dataset={meta:{latestTerm:'2026_200'},courses:[record(A),record(B,A),record(C,B),record(D,undefined,9),record(E)]};
export const catalogs={meta:{years:['2026-2027'],defaultYear:'2026-2027',notes:[]},sources:[],referencedCourses:[],programs:[{id:'synthetic',programId:'synthetic',officialName:'תואר סינתטי',facultyIds:['cs'],degreeType:'BSc',catalogYear:'2026-2027',mandatoryCourseIds:[A,B,C],additionalEligibleCourseIds:[D],electiveGroups:[],sourceRefs:[],coverage:{status:'partial',notes:[]}}]};
export const fixture=():AcademicState=>({version:1,legacyMigrated:true,currentSemester:'s2',semesters:[{id:'s3',year:2026,season:'summer'},{id:'s1',year:2026,season:'winter'},{id:'s2',year:2026,season:'spring'},{id:'alt',year:2026,season:'winter',active:false}],entries:[{id:'done',courseId:A,status:'completed',location:'s1',quantity:1,grade:85},{id:'future',courseId:B,status:'planned',location:'s2',quantity:1},{id:'later',courseId:C,status:'planned',location:'s3',quantity:1},{id:'alternative',courseId:D,status:'planned',location:'alt',quantity:1},{id:'wish',courseId:E,status:'planned',location:'wishlist',quantity:1}]});
export const academic=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('course-tree.academic')??'null'));
export const treeState=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('course-tree.progress')??'{}').progress);
export async function setup(page:Page,width=1440,theme='light',state:AcademicState=fixture(),courseData=dataset){
 await page.setViewportSize({width,height:950});await page.route('**/data/courses.json',r=>r.fulfill({json:courseData}));await page.route('**/data/catalogs.json',r=>r.fulfill({json:catalogs}));
 await page.addInitScript(({state,theme,A})=>{if(sessionStorage.getItem('refinement-seed'))return;sessionStorage.setItem('refinement-seed','yes');localStorage.setItem('branchquest.theme',theme);localStorage.setItem('course-tree.academic',JSON.stringify(state));localStorage.setItem('course-tree.progress',JSON.stringify({version:7,progress:{addedCourseIds:[A],expandedForward:[A],autoExpandedCourseIds:[A],markedCourseIds:[A],facultyIds:['cs'],catalogId:'synthetic',catalogYear:'2026-2027',catalogFaculty:'cs',filterTab:'catalog',viewport:{x:40,y:100,zoom:.7}}}));},{state,theme,A});
 await page.goto('/planner');await expect(page.locator('.planner-workspace')).toBeVisible();
}
export async function openTools(page:Page){await page.locator('.planner-workspace').waitFor({state:'visible'});await closeBrowsingPanel(page);if(await page.locator('.mobile-app-navigation').isVisible()){await page.getByRole('button',{name:'עוד',exact:true}).click();return page.getByRole('dialog',{name:'עוד',exact:true});}const tools=page.locator('.planner-actions-menu');if(!await tools.evaluate((e:HTMLDetailsElement)=>e.open))await tools.locator(':scope>summary').click();return tools;}
export const list=(page:Page,title:string)=>page.locator('.planner-side-panel').filter({has:page.getByRole('heading',{name:title,exact:true})});
export async function searchCourse(page:Page,id:string,destination?:string){await closeBrowsingPanel(page);if(destination){await showSemester(page,destination);await page.locator(`[data-semester="${destination}"] .semester-header-plus`).click();}const compact=await page.locator('.mobile-app-navigation').isVisible();if(!destination&&compact)await page.getByRole('button',{name:'חיפוש קורסים',exact:true}).click();const input=page.locator(destination||compact?'.planner-context-search input.search-input':'.planner-search-bar input.search-input');await input.click();await input.fill(id);await page.getByRole('option').filter({hasText:id}).first().click();return page.locator('.modal-overlay:not([inert]) [role=dialog]').last();}

/** Actual OS-level browser mouse input, not synthetic drag events or academic state changes. */
export async function pointerDrag(page:Page,source:Locator,target:Locator,position?:{x:number;y:number}){
 await source.scrollIntoViewIfNeeded();await page.evaluate(()=>document.fonts.ready);
 const a=await source.boundingBox(),b=await target.boundingBox();expect(a).not.toBeNull();expect(b).not.toBeNull();
 const from={x:a!.x+a!.width/2,y:a!.y+a!.height/2},to={x:b!.x+(position?.x??b!.width/2),y:b!.y+(position?.y??b!.height/2)};
 await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x+9,from.y+2,{steps:3});await page.waitForTimeout(35);
 for(let n=1;n<=16;n++){
  // Edge scrolling can move a semester during the gesture. Follow its visible
  // portion, as a user would, instead of releasing at stale pre-drag coordinates.
  if(n>=10&&!position){const visible=await target.evaluate(el=>{const r=el.getBoundingClientRect(),rail=el.closest('[data-plan-scroll]')?.getBoundingClientRect(),left=Math.max(0,r.left,rail?.left??0),right=Math.min(innerWidth,r.right,rail?.right??innerWidth),top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom);return right>left&&bottom>top?{x:(left+right)/2,y:(top+bottom)/2}:null;});if(visible){to.x=visible.x;to.y=visible.y;}}
  await page.mouse.move(from.x+(to.x-from.x)*n/16,from.y+(to.y-from.y)*n/16);await page.waitForTimeout(16);
 }
 await page.mouse.up();
}
