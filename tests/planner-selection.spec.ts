import {expect,test} from '@playwright/test';
import {academic,openTools,setup} from './helpers/planner-refinement';
import {openList} from './helpers/visual-planner';

for(const width of [390,1440])for(const scope of ['semester','workspace','wishlist'] as const){
 test(`selection X clears first, then exits ${scope} selection at ${width}px`,async({page})=>{
  await setup(page,width);
  const before=await academic(page);
  await page.evaluate(()=>{(window as any).selectionWrites=0;const original=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='course-tree.academic')(window as any).selectionWrites++;return original.call(this,key,value);};});
  const start=async()=>{
   if(scope==='semester'){
    const semester=page.locator('[data-semester="s2"]');
    await semester.locator('.planner-semester-menu>summary').click();
    await semester.getByRole('button',{name:'בחירת קורסים בסמסטר',exact:true}).click();
   }else if(scope==='workspace'){
    if(width===1440)await page.locator('.planner-selection-toggle').click();
    else{const tools=await openTools(page);await tools.getByRole('button',{name:'בחירת קורסים מכמה סמסטרים',exact:true}).click();}
   }else{
    const panel=await openList(page,'רשימת רצויים');
    await panel.getByRole('button',{name:'בחירת קורסים',exact:true}).click();
   }
  };
  const bar=page.locator('.planner-bulk-bar:visible');
  const checkbox=page.locator(`[data-entry="${scope==='wishlist'?'wish':'future'}"] input[type=checkbox]`);
  await start();await expect(bar).toBeVisible();await expect(checkbox).toBeVisible();
  await bar.getByRole('button').last().click();
  await expect(bar).toHaveCount(0);await expect(checkbox).toHaveCount(0);

  await start();await checkbox.check();
  if(scope==='workspace')await page.locator('[data-entry="later"] input[type=checkbox]').check();
  await expect(bar.locator('strong')).toHaveText(`${scope==='workspace'?2:1} נבחרו`);
  await bar.getByRole('button',{name:'ניקוי בחירה',exact:true}).click();
  await expect(bar).toBeVisible();await expect(bar.locator('strong')).toHaveText('0 נבחרו');await expect(checkbox).not.toBeChecked();
  await bar.getByRole('button',{name:'סיום בחירה',exact:true}).click();
  await expect(bar).toHaveCount(0);await expect(checkbox).toHaveCount(0);

  await start();await expect(checkbox).not.toBeChecked();
  await bar.getByRole('button',{name:'סיום בחירה',exact:true}).click();
  expect(await academic(page)).toEqual(before);
  expect(await page.evaluate(()=>(window as any).selectionWrites)).toBe(0);
 });
}

for(const [width,height] of [[320,568],[390,844],[430,932],[650,360],[844,390]])for(const theme of ['light','dark']){
 test(`filter indicator has its own space at ${width}px ${theme}`,async({page},info)=>{
  await setup(page,width,theme);await page.setViewportSize({width,height});
  const filter=page.locator('.mobile-header-filters');await expect(filter).toBeVisible();await expect(filter.locator('i.is-partial')).toBeVisible();
  await expect.poll(()=>filter.evaluate(button=>{
   const dot=button.querySelector('i')!.getBoundingClientRect(),label=button.querySelector('span')!.getBoundingClientRect(),bounds=button.getBoundingClientRect();
   return dot.width>=5&&dot.height>=5&&dot.left>=bounds.left&&dot.right<=bounds.right&&dot.top>=bounds.top&&dot.bottom<=bounds.bottom&&(dot.right<=label.left-3||dot.left>=label.right+3);
  })).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width===390&&theme==='light')await page.screenshot({path:info.outputPath('filter-indicator.png')});
 });
}
