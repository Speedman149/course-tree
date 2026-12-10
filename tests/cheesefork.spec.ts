import {expect, test as base, type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {PROGRESS_KEY, PROGRESS_VERSION} from '../src/lib/progress';
import {THEME_STORAGE_KEY} from '../src/lib/theme-bootstrap';
import {openCollection, settledViewport} from './helpers/mobile-tools';
import {auditDark} from './helpers/theme';
const A='02340114',B='02340218',SPORT='03940902',UNKNOWN='09999999';
const LINK='https://cheesefork.cf/?semester=202601&uid=synthetic-browser-fixture';
const records=JSON.parse(readFileSync(new URL('../public/data/courses.json',import.meta.url),'utf8')).courses;
const programs=JSON.parse(readFileSync(new URL('../public/data/catalogs.json',import.meta.url),'utf8')).programs;
const catalog=programs.find((p:any)=>p.facultyIds.includes('cs')&&p.catalogYear==='2025-2026'&&p.coverage.status!=='inventory-only')?.id??'';
const credits=(id:string)=>records.find((c:any)=>c.id===id).credits;
const documentFor=(ids=[A,'234114',B,SPORT,UNKNOWN],semester='202601')=>({fields:{[`${semester}_courses`]:{arrayValue:{values:ids.map(stringValue=>({stringValue}))}}}});
const test=base.extend<{runtimeErrors:void}>({runtimeErrors:[async({page},use)=>{const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));await use();expect(errors).toEqual([]);},{auto:true} ]});
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').progress,PROGRESS_KEY);
const dialog=(page:Page)=>page.getByRole('dialog',{name:'ייבוא מ־Cheesefork',exact:true});
async function ready(page:Page,width=1440,theme='light',filters=false){
 await page.setViewportSize({width,height:width===320?568:900});
 await page.addInitScript(({key,version,themeKey,theme,A,SPORT,catalog,filters})=>{
  if(sessionStorage.getItem('cheesefork-seeded'))return;sessionStorage.setItem('cheesefork-seeded','yes');localStorage.setItem(themeKey,theme);
  localStorage.setItem(key,JSON.stringify({version,progress:{addedCourseIds:[A],expandedForward:[A],expandedBackward:[],hiddenForwardConnections:[],markedCourseIds:[A,SPORT],markedCourseQuantities:{[SPORT]:2},facultyIds:filters?['cs']:null,catalogId:filters?catalog:'',catalogYear:'2025-2026',highlightSatisfiedPrerequisites:true,searchAll:true}}));
 },{key:PROGRESS_KEY,version:PROGRESS_VERSION,themeKey:THEME_STORAGE_KEY,theme,A,SPORT,catalog,filters});
 await page.goto('/');await expect(page.locator('.course-node').first()).toBeVisible();await settledViewport(page);
}
async function openImport(page:Page){const collection=await openCollection(page,'added');await collection.getByRole('button',{name:'ייבוא מ־Cheesefork',exact:true}).click();await expect(dialog(page)).toBeVisible();await expect(dialog(page).getByLabel('קישור למערכת משותפת')).toBeFocused();return dialog(page);}
async function retrieve(page:Page,link=LINK){await dialog(page).getByLabel('קישור למערכת משותפת').fill(link);await dialog(page).getByRole('button',{name:'שליפת קורסים',exact:true}).click();}
async function mock(page:Page,data:unknown=documentFor()){
 const requests:string[]=[];
 await page.route('https://firestore.googleapis.com/**',async route=>{
  const request=route.request();requests.push(request.url());expect(request.headers()['authorization']).toBeUndefined();expect(request.headers()['cookie']).toBeUndefined();expect(request.headers()['referer']).toBeUndefined();
  await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':new URL(page.url()).origin},body:JSON.stringify(data)});
 });return requests;
}
for(const width of [1440,320])for(const theme of ['light','dark'])test(`import previews, cancels, confirms both, persists and repeats safely at ${width}px ${theme}`,async({page},info)=>{
 test.setTimeout(65_000);const requests=await mock(page);await ready(page,width,theme,true);expect(requests).toHaveLength(0);const before=await saved(page);
 let panel=await openImport(page);expect(requests).toHaveLength(0);await retrieve(page);
 await expect(panel.getByRole('heading',{name:'סמסטר חורף 2026–2027',exact:true})).toBeVisible();await expect(panel.locator('.cheesefork-course')).toHaveCount(3);await expect(panel.locator('.cheesefork-unknown')).toContainText(UNKNOWN);await expect(panel.locator('.cheesefork-total')).toContainText(String(credits(A)+credits(B)+credits(SPORT)));
 expect(await saved(page)).toEqual(before);await panel.getByRole('button',{name:'ביטול',exact:true}).click();await expect(panel).toHaveCount(0);expect(await saved(page)).toEqual(before);
 panel=await openImport(page);await retrieve(page);await panel.getByRole('radio',{name:'הוספה לשניהם',exact:true}).check();
 if(theme==='dark'){const audit=await auditDark(page,'.cheesefork-modal');expect(audit.bright).toEqual([]);expect(audit.failures).toEqual([]);}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath(`import-preview-${width}-${theme}.png`),fullPage:true});
 await panel.getByRole('button',{name:'אישור הייבוא',exact:true}).click();await expect(panel.getByRole('heading',{name:'הייבוא הושלם',exact:true})).toBeVisible();await panel.getByRole('button',{name:'סיום',exact:true}).click();await settledViewport(page);
 await expect.poll(async()=>(await saved(page)).addedCourseIds).toEqual([A,B,SPORT]);const imported=await saved(page);expect(new Set(imported.markedCourseIds)).toEqual(new Set([A,B,SPORT]));expect(imported.markedCourseQuantities).toEqual({[SPORT]:2});
 for(const key of ['facultyIds','catalogId','catalogYear','highlightSatisfiedPrerequisites','searchAll','hiddenForwardConnections'])expect(imported[key]).toEqual(before[key]);
 for(const id of before.expandedForward)expect(imported.expandedForward).toContain(id);
 const graphIds=await page.locator('.react-flow__node').evaluateAll(ns=>ns.map(n=>n.getAttribute('data-id')));expect(new Set(graphIds).size).toBe(graphIds.length);expect(graphIds).not.toContain(UNKNOWN);
 panel=await openImport(page);await retrieve(page);await panel.getByRole('radio',{name:'הוספה לשניהם',exact:true}).check();await panel.getByRole('button',{name:'אישור הייבוא',exact:true}).evaluate((button:HTMLButtonElement)=>{button.click();button.click();});await expect(panel).toContainText('נוספו לעץ: 0 · סומנו: 0');await panel.getByRole('button',{name:'סיום',exact:true}).click();expect(await saved(page)).toEqual(imported);
 await page.reload();await expect(page.locator('.course-node').first()).toBeVisible();await settledViewport(page);const refreshed=await saved(page);for(const key of ['addedCourseIds','markedCourseIds','markedCourseQuantities','facultyIds','catalogId'])expect(refreshed[key]).toEqual(imported[key]);
 const storage=await page.evaluate(()=>JSON.stringify({...localStorage})+JSON.stringify({...sessionStorage}));expect(storage).not.toContain('synthetic-browser-fixture');expect(storage).not.toContain('cheesefork.cf');expect(requests).toHaveLength(3);
});
for(const destination of ['tree','marked'] as const)test(`selection and ${destination}-only import change only the chosen destination`,async({page})=>{
 await mock(page);await ready(page);const before=await saved(page);const panel=await openImport(page);await retrieve(page);await panel.getByRole('button',{name:'ניקוי בחירה',exact:true}).click();await expect(panel.getByRole('button',{name:'אישור הייבוא',exact:true})).toBeDisabled();await panel.getByRole('checkbox',{name:'ייבוא '+B,exact:true}).check();await expect(panel.locator('.cheesefork-total')).toContainText('1 קורסים');await expect(panel.locator('.cheesefork-total')).toContainText(String(credits(B)));
 await panel.getByRole('radio',{name:destination==='tree'?'הוספה לעץ הקורסים':'הוספה לרשימת המסומנים',exact:true}).check();await panel.getByRole('button',{name:'אישור הייבוא',exact:true}).click();await panel.getByRole('button',{name:'סיום',exact:true}).click();
 await expect.poll(async()=>(await saved(page))[destination==='tree'?'addedCourseIds':'markedCourseIds']).toContain(B);const after=await saved(page);
 expect(after[destination==='tree'?'markedCourseIds':'addedCourseIds']).toEqual(before[destination==='tree'?'markedCourseIds':'addedCourseIds']);expect(after.markedCourseQuantities).toEqual(before.markedCourseQuantities);
 if(destination==='marked')expect(after.viewport).toEqual(before.viewport);
});
test('invalid and unsupported URLs never issue a request; errors and empty/unknown schedules never change progress',async({page})=>{
 const requests=await mock(page);await ready(page);const before=await saved(page);let panel=await openImport(page);
 for(const link of ['https://example.test/?semester=202601&uid=test','https://cheesefork.cf/?semester=202601','https://cheesefork.cf/?uid=test']){await retrieve(page,link);await expect(panel.getByRole('alert')).toContainText('קישור שיתוף תקין');}expect(requests).toHaveLength(0);
 await page.unroute('https://firestore.googleapis.com/**');
 for(const status of [404,403,429,500]){await page.route('https://firestore.googleapis.com/**',route=>route.fulfill({status,body:'upstream'}));await retrieve(page);await expect(panel.getByRole('alert')).toBeVisible();expect(await saved(page)).toEqual(before);await page.unroute('https://firestore.googleapis.com/**');}
 await page.route('https://firestore.googleapis.com/**',route=>route.abort('failed'));await retrieve(page);await expect(panel.getByRole('alert')).toContainText('לא הצלחנו להתחבר');await page.unroute('https://firestore.googleapis.com/**');
 for(const ids of [[],[UNKNOWN]]){await mock(page,documentFor(ids));await retrieve(page);await expect(panel.getByRole('button',{name:'אישור הייבוא',exact:true})).toHaveCount(0);await panel.getByRole('button',{name:'קישור אחר',exact:true}).click();await page.unroute('https://firestore.googleapis.com/**');}
 await panel.getByRole('button',{name:'סגירת הייבוא',exact:true}).click();expect(await saved(page)).toEqual(before);
});
test('closing during loading cancels the request and keyboard focus returns to the import action in its parent collection',async({page})=>{
 let requestStarted=false;await page.route('https://firestore.googleapis.com/**',async route=>{requestStarted=true;await new Promise(resolve=>setTimeout(resolve,1200));await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(documentFor())}).catch(()=>{});});
 await ready(page);const before=await saved(page);const panel=await openImport(page);await retrieve(page);await expect(panel.getByRole('button',{name:/טוענים את המערכת/})).toBeDisabled();await expect.poll(()=>requestStarted).toBe(true);await page.keyboard.press('Escape');await expect(panel).toHaveCount(0);await expect(page.locator('.course-collection-popover').getByRole('button',{name:'ייבוא מ־Cheesefork',exact:true})).toBeFocused();expect(await saved(page)).toEqual(before);
});
test('mobile visual viewport resize/offset keeps URL input and close control accessible, traps focus and restores tools',async({page})=>{
 await ready(page,320,'dark');const before=await saved(page);const panel=await openImport(page);
 await page.evaluate(()=>{const view=window.visualViewport!;Object.defineProperties(view,{height:{configurable:true,value:300},offsetTop:{configurable:true,value:80}});view.dispatchEvent(new Event('resize'));});
 const box=await panel.boundingBox();expect(box!.y).toBeGreaterThanOrEqual(80);expect(box!.y+box!.height).toBeLessThanOrEqual(380);await expect(panel.getByLabel('קישור למערכת משותפת')).toBeVisible();await expect(panel.getByRole('button',{name:'סגירת הייבוא',exact:true})).toBeInViewport();
 await expect.poll(()=>panel.getByLabel('קישור למערכת משותפת').evaluate(el=>{const input=el.getBoundingClientRect(),body=el.closest('.cheesefork-body')!.getBoundingClientRect();return input.top>=body.top&&input.bottom<=body.bottom;})).toBe(true);
 for(let i=0;i<12;i++){await page.keyboard.press('Tab');expect(await panel.evaluate(el=>el.contains(document.activeElement))).toBe(true);}
 await panel.getByRole('button',{name:'סגירת הייבוא',exact:true}).click();await expect(page.locator('.mobile-tools-panel').getByRole('button',{name:'ייבוא מ־Cheesefork',exact:true})).toBeFocused();expect(await saved(page)).toEqual(before);
});
test('legacy semester and old course IDs resolve without changing catalog year',async({page})=>{
 await mock(page,documentFor(['234114','234218'],'201801'));await ready(page);const before=await saved(page),panel=await openImport(page);await retrieve(page,LINK.replace('202601','201801'));await expect(panel.getByRole('heading',{name:'סמסטר חורף 2018–2019',exact:true})).toBeVisible();await expect(panel.getByRole('checkbox',{name:'ייבוא '+B,exact:true})).toBeChecked();await expect(panel.locator('.cheesefork-course')).toHaveCount(2);expect(await saved(page)).toEqual(before);
});
test('missing course credits are clearly incomplete; selecting none disables import',async({page})=>{
 await page.route('**/data/courses.json',route=>{const data=JSON.parse(readFileSync(new URL('../public/data/courses.json',import.meta.url),'utf8'));delete data.courses.find((c:any)=>c.id===B).credits;return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});});await mock(page,documentFor([A,B]));await ready(page);const panel=await openImport(page);await retrieve(page);await expect(panel.locator('.cheesefork-total')).toContainText('נק״ז ידוע: '+credits(A));await expect(panel.locator('.cheesefork-total')).toContainText('ל־1 קורסים חסר נתון');await expect(panel.locator('.cheesefork-course-credits').filter({hasText:'לא ידוע'})).toHaveCount(1);
 await panel.getByRole('button',{name:'ניקוי בחירה',exact:true}).click();await expect(panel.getByRole('button',{name:'אישור הייבוא',exact:true})).toBeDisabled();
});
test('Vite development server also supports the same one-time preview',async({page})=>{
 const url=process.env.PLAYWRIGHT_DEV_BASE_URL??'http://127.0.0.1:5174';await mock(page);await page.goto(url);await expect(page.locator('.course-node').first()).toBeVisible();await openImport(page);await retrieve(page);await expect(dialog(page).locator('.cheesefork-course')).toHaveCount(3);
});

test('slow lazy loading is visible, cancellable and makes no Firestore request',async({page})=>{
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});const requests=await mock(page);
 await page.route('**/CheeseforkImport-*.js',async route=>{await gate;await route.continue();});await ready(page);const before=await saved(page),collection=await openCollection(page,'added');
 await collection.getByRole('button',{name:'ייבוא מ־Cheesefork',exact:true}).click();await expect(dialog(page).getByRole('status')).toHaveText('פותחים את הייבוא…');await page.keyboard.press('Escape');await expect(dialog(page)).toHaveCount(0);release();expect(requests).toHaveLength(0);expect(await saved(page)).toEqual(before);await expect(page.locator('.course-collection-popover').getByRole('button',{name:'ייבוא מ־Cheesefork',exact:true})).toBeFocused();
});

test('keyboard-scrolled form resets preview scroll so the semester remains visible',async({page})=>{
 await mock(page);await ready(page,320);const before=await saved(page),panel=await openImport(page);
 await page.evaluate(()=>{Object.defineProperties(visualViewport!,{height:{configurable:true,value:300},offsetTop:{configurable:true,value:80}});visualViewport!.dispatchEvent(new Event('resize'));});
 await expect.poll(()=>panel.getByLabel('קישור למערכת משותפת').evaluate(el=>{const a=el.getBoundingClientRect(),b=el.closest('.cheesefork-body')!.getBoundingClientRect();return a.bottom<=b.bottom&&a.top>=b.top;})).toBe(true);
 await retrieve(page);await expect(panel.locator('.cheesefork-preview-heading h3')).toBeVisible();
 await page.evaluate(()=>{Object.defineProperties(visualViewport!,{height:{configurable:true,value:568},offsetTop:{configurable:true,value:0}});visualViewport!.dispatchEvent(new Event('resize'));});
 await expect.poll(()=>panel.locator('.cheesefork-body').evaluate(el=>el.scrollTop)).toBe(0);
 await expect(panel.locator('.cheesefork-preview-heading h3')).toBeInViewport();await panel.getByRole('button',{name:'סגירת הייבוא',exact:true}).click();expect(await saved(page)).toEqual(before);
});
