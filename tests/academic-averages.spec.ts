import {openList,visualSelect,visualField,chooseIncoming,confirmChoices,showSemester,closeBrowsingPanel,closeContextSearch,ensureProgress,editRecord} from './helpers/visual-planner';
import {test,expect} from '@playwright/test';
import {fixture,setup,academic,searchCourse,list,A,B,C,D} from './helpers/planner-refinement';
import {auditDark as contrast} from './helpers/theme';
import {planEnvelope,sharedPlanURL,planFromHash} from '../src/lib/planner-transfer';

for(const theme of ['light','dark'])for(const width of [1440,390])test(`local cumulative and exemption averages update privately at ${width}px ${theme}`,async({page,baseURL},info)=>{
 test.setTimeout(60000);
 const s=fixture();s.entries=[{id:'regular',courseId:A,status:'completed',location:'s1',quantity:1,grade:90,credits:3},{id:'planned',courseId:B,status:'planned',location:'s2',quantity:1,grade:100},{id:'inactive',courseId:D,status:'completed',location:'alt',quantity:1,grade:100,credits:9}];
 await setup(page,width,theme,s);await page.locator('.planner-progress-summary').click();
 const check=async(overall:string,exempt:string)=>{await ensureProgress(page);await expect(page.locator('.planner-cumulative-average')).toContainText(overall);await expect(page.locator('.planner-exemption-average')).toContainText(exempt);await expect(page.locator('.planner-exemption-average')).toHaveAttribute('title','אומדן מקומי · לא ממוצע רשמי');};
 await check('90.0','—');
 let dialog=await searchCourse(page,C);await visualSelect(dialog,'מצב אקדמי להוספה','exempt-credit');await visualSelect(dialog,'סמסטר להוספת הקורס','exemptions');await dialog.getByLabel('ציון הקורס').fill('80');await dialog.getByLabel('נקודות זכות מוכרות').fill('2');await dialog.getByRole('button',{name:'הוספה',exact:true}).click();await closeContextSearch(page);await check('86.0','80.0');
 expect((await contrast(page,'.planner-workspace')).failures).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);await page.screenshot({path:info.outputPath('academic-averages.png'),fullPage:true});
 const exemption=(await academic(page)).entries.find((e:any)=>e.courseId===C);await openList(page,'רשימת פטורים');
 const edit=(id:string)=>editRecord(page,id);
 dialog=await edit(exemption.id);await dialog.getByLabel('ציון הקורס').fill('100');await dialog.getByLabel('נקודות זכות מוכרות').fill('1');await visualSelect(dialog,'מיקום הקורס','s1');await dialog.getByRole('button',{name:'שמירה',exact:true}).click();await check('92.5','100.0');await expect(page.locator('[data-semester="s1"] .planner-semester-statistics')).toContainText('ממוצע 90.0');
 dialog=await edit(exemption.id);await visualSelect(dialog,'מיקום הקורס','alt');await dialog.getByRole('button',{name:'שמירה',exact:true}).click();await check('90.0','—');expect((await academic(page)).entries.filter((e:any)=>e.courseId===C)).toHaveLength(1);
 dialog=await edit(exemption.id);await visualSelect(dialog,'מיקום הקורס','exemptions');await dialog.getByRole('button',{name:'שמירה',exact:true}).click();await check('92.5','100.0');
 dialog=await edit(exemption.id);await visualSelect(dialog,'מצב אקדמי','exempt-zero');page.once('dialog',d=>d.accept());await dialog.getByRole('button',{name:'שמירה',exact:true}).click();await check('90.0','—');expect((await academic(page)).entries.find((e:any)=>e.id===exemption.id)).toMatchObject({grade:100,credits:0,status:'exempt-zero',location:'exemptions'});
 const hash=new URL(sharedPlanURL(planEnvelope(await academic(page),'synthetic','share'),baseURL!)).hash,publicPlan=planFromHash(hash)!;expect(publicPlan.plan.entries.every(e=>e.grade===undefined&&e.credits===undefined&&e.status==='planned')).toBe(true);expect(hash).not.toMatch(/average|grade/);
 dialog=await edit('regular');await visualSelect(dialog,'מצב אקדמי','planned');page.once('dialog',d=>d.accept());await dialog.getByRole('button',{name:'שמירה',exact:true}).click();await check('—','—');
 await page.reload();await expect(page.locator('.planner-workspace')).toBeVisible();await page.locator('.planner-progress-summary').click();await check('—','—');
});