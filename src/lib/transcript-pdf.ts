import type {TranscriptPage, TranscriptResult} from './transcript';
import {parseTranscriptPages} from './transcript';
export class TranscriptError extends Error {}
export async function readTranscript(file:File, signal:AbortSignal, onProgress:(page:number,total:number)=>void):Promise<TranscriptResult>{
 if(file.size>20*1024*1024)throw new TranscriptError('הקובץ גדול מדי. הגודל המרבי הוא 20MB.');
 if(!file.size||!file.name.toLowerCase().endsWith('.pdf'))throw new TranscriptError('בחרו קובץ PDF תקין.');
 const data=new Uint8Array(await file.arrayBuffer());
 if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw new TranscriptError('הקובץ אינו PDF תקין.');
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const {default:workerURL}=await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
 if(signal.aborted)throw new DOMException('Cancelled','AbortError');
 pdfjs.GlobalWorkerOptions.workerSrc=workerURL;
 const task=pdfjs.getDocument({data,useWorkerFetch:false,disableFontFace:true,useSystemFonts:false,isOffscreenCanvasSupported:false,stopAtErrors:true,verbosity:0});
 // No viewer, rendering, annotations, links, attachments or scripting APIs are used.
 const abort=()=>{void task.destroy().catch(()=>{});};
 signal.addEventListener('abort',abort,{once:true});
 let timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;abort();},60_000);
 const pages:TranscriptPage[]=[];
 try{
  const pdf=await task.promise;
  if(pdf.numPages>200)throw new TranscriptError('המסמך ארוך מדי. ניתן לעבד עד 200 עמודים.');
  let totalItems=0;
  for(let n=1;n<=pdf.numPages;n++){
   if(timedOut)throw new TranscriptError('העיבוד נמשך זמן רב מדי. נסו מסמך קטן יותר.');
   if(signal.aborted)throw new DOMException('Cancelled','AbortError');
   onProgress(n,pdf.numPages);
   try{
    const page=await pdf.getPage(n),content=await page.getTextContent(),width=page.view[2]-page.view[0];
    totalItems+=content.items.length;
    if(totalItems>200_000)throw new TranscriptError('המסמך מורכב מדי לעיבוד בטוח.');
    pages.push({number:n,width,items:content.items.flatMap(i=>'str' in i?[{str:i.str,x:i.transform[4],y:i.transform[5],width:i.width,height:i.height}]:[])});
    page.cleanup();
   }catch(error){if(error instanceof TranscriptError)throw error;pages.push({number:n,width:1,items:[],unreadable:true});}
  }
  if(!pages.some(p=>p.items.some(i=>i.str.trim())))throw new TranscriptError('לא נמצאה שכבת טקסט קריאה. קבצים סרוקים אינם נתמכים; בחרו תדפיס רשמי עם טקסט שניתן לסמן.');
  const result=parseTranscriptPages(pages);
  if(!result.records.length)throw new TranscriptError('לא זוהתה טבלת קורסים נתמכת. בדקו שזהו גיליון ציונים רשמי של הטכניון עם שכבת טקסט קריאה.');
  return result;
 }catch(error){
  if(signal.aborted)throw new DOMException('Cancelled','AbortError');
  if(error instanceof TranscriptError)throw error;
  if(error&&typeof error==='object'&&'name' in error&&error.name==='PasswordException')throw new TranscriptError('המסמך מוגן בסיסמה. בחרו עותק PDF שאינו מוגן.');
  throw new TranscriptError('לא ניתן לקרוא את המסמך. ייתכן שהוא פגום, מוצפן או שאינו נתמך.');
 }finally{clearTimeout(timer);signal.removeEventListener('abort',abort);await task.destroy().catch(()=>{});pages.length=0;}
}
