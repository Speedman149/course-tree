import {expect,test,type Page} from '@playwright/test';
import {academic,setup} from './helpers/planner-refinement';

const description='בדיקת אפשרות גלילה ושליחת דיווח על תקלה מתוך הטופס.';
async function mockSubmission(page:Page){
 const requests:unknown[]=[];
 await page.route('**/api/feedback',async route=>{requests.push(route.request().postDataJSON());await route.fulfill({json:{ok:true}});});
 return requests;
}
async function ready(page:Page){
 await expect(page.locator('#feedback-title')).toBeFocused();
 await page.evaluate(()=>document.fonts.ready);
 await page.locator('#feedback-category').selectOption('bug');
 await page.locator('#feedback-description').fill(description);
 await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();window.scrollTo(0,0);document.querySelector('.feedback-shell')!.scrollTop=0;});
}
async function reachableSubmit(page:Page){
 const button=page.getByRole('button',{name:'שליחת משוב',exact:true});
 await expect(button).toBeInViewport({ratio:1});
 expect(await button.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el;})).toBe(true);
 return button;
}
async function wheelToSubmit(page:Page){
 const height=page.viewportSize()!.height;
 const button=page.getByRole('button',{name:'שליחת משוב',exact:true});
 const bounds=await button.boundingBox();
 await page.mouse.move(8,Math.floor(height/2));
 await page.mouse.wheel(0,Math.max(250,bounds!.y+bounds!.height-height+48));
 // Check visibility before click: locator.click() can scroll clipped containers
 // programmatically even when ordinary scrolling is broken.
 return reachableSubmit(page);
}
for(const [width,height] of [[320,568],[390,844],[390,420],[650,360],[844,390],[1440,700]])for(const theme of ['light','dark']){
 test(`feedback submit is reachable by scrolling at ${width}x${height} ${theme}`,async({page},info)=>{
  await page.setViewportSize({width,height});
  await page.addInitScript(theme=>localStorage.setItem('branchquest.theme',theme),theme);
  const requests=await mockSubmission(page);await page.goto('/feedback');await ready(page);
  const button=await wheelToSubmit(page);
  if(width===390&&height===844&&theme==='light')await page.screenshot({path:info.outputPath('scrolled-submit.png')});
  await button.click();await expect(page.locator('.feedback-success')).toBeVisible();
  expect(requests).toHaveLength(1);expect(requests[0]).toMatchObject({category:'bug',description});
 });
}
for(const entry of ['header','planner More','tree More']){
 test(`feedback remains scrollable after opening from ${entry}`,async({page})=>{
  await setup(page,390);await page.setViewportSize({width:390,height:844});const before=await academic(page),requests=await mockSubmission(page);
  if(entry==='header')await page.locator('.mobile-header-feedback').click();
  else{
   if(entry==='tree More'){await page.locator('.mobile-app-navigation').getByRole('link',{name:'עץ קדמים',exact:true}).click();await expect(page.locator('.course-node').first()).toBeVisible();}
   await page.getByRole('button',{name:'עוד',exact:true}).click();
   await page.getByRole('dialog',{name:'עוד',exact:true}).getByRole('button',{name:'שליחת משוב',exact:true}).click();
  }
  await expect(page).toHaveURL(/\/feedback$/);await ready(page);
  expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
  const button=await wheelToSubmit(page);await button.click();await expect(page.locator('.feedback-success')).toBeVisible();
  expect(requests).toHaveLength(1);expect(await academic(page)).toEqual(before);
 });
}
test('About content remains reachable by scrolling on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/feedback');await expect(page.locator('#feedback-title')).toBeFocused();
 await page.getByRole('link',{name:'אודות / About',exact:true}).click();await expect(page).toHaveURL(/\/about$/);await expect(page.locator('.about-content')).toBeVisible();await page.evaluate(()=>document.fonts.ready);
 await page.mouse.move(8,400);await page.mouse.wheel(0,10000);
 await expect.poll(()=>page.evaluate(()=>scrollY+document.querySelector('.about-content')!.scrollTop)).toBeGreaterThan(100);
 await expect(page.locator('.about-content p').last()).toBeInViewport();
});
test('actual touch scrolling reaches and submits the feedback form',async({browser,browserName})=>{
 test.skip(browserName!=='chromium','Touch input in this regression uses Chromium CDP.');
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const page=await context.newPage(),requests=await mockSubmission(page);await page.goto(test.info().project.use.baseURL+'/feedback');await ready(page);
  const cdp=await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:10,y:720,id:1}]});
  for(let n=1;n<=12;n++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:10,y:720-n*50,id:1}]});await page.waitForTimeout(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const button=await reachableSubmit(page);await button.tap();await expect(page.locator('.feedback-success')).toBeVisible();expect(requests).toHaveLength(1);
 }finally{await context.close();}
});
