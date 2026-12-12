/** Parse on commit; input components keep empty and partial string drafts. */
export function integerDraft(value:string,min:number,max:number):number|null {
 const text=value.trim();
 if(!/^\d+$/.test(text))return null;
 const number=Number(text);
 return Number.isSafeInteger(number)&&number>=min&&number<=max?number:null;
}
export const academicYearDraft=(value:string)=>integerDraft(value,1950,2200);
