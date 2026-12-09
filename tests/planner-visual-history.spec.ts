import {test,expect} from '@playwright/test';
import {fixture,setup,academic,B} from './helpers/planner-refinement';
test('bulk completion after resolving a selected failure preserves archived history and grade 47',async({page})=>{
 const s=fixture();s.entries[0]={...s.entries[0],courseId:B,status:'failed',grade:47};await setup(page,1440,'light',s);
 await page.getByRole('button',{name:'בחירת קורסים',exact:true}).click();for(const id of ['done','later'])await page.locator(`[data-entry="${id}"] input[type="checkbox"]`).check();
 await page.locator('.planner-search-bar input.search-input').fill(B);await page.getByRole('option').first().click();await page.getByRole('dialog').locator('[data-destination="s1"]').click();await page.getByRole('button',{name:'הוספה',exact:true}).click();await page.getByRole('button',{name:'השתמש בקורס החדש',exact:true}).click();await page.getByRole('button',{name:'אישור הבחירה',exact:true}).click();
 const archived=(await academic(page)).entries.find((e:any)=>e.id==='done');expect(archived).toMatchObject({status:'failed',grade:47,archived:true});await expect(page.getByRole('region',{name:'פעולות לקורסים שנבחרו'})).toContainText('1 נבחרו');page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'סימון כהושלם',exact:true}).click();
 const after=await academic(page);expect(after.entries.find((e:any)=>e.id==='done')).toEqual(archived);expect(after.entries.find((e:any)=>e.id==='later').status).toBe('completed');await page.getByRole('button',{name:'ביטול פעולה',exact:true}).click();expect((await academic(page)).entries.find((e:any)=>e.id==='done')).toEqual(archived);expect((await academic(page)).entries.find((e:any)=>e.id==='later').status).toBe('planned');
});
