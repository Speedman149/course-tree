import type {TranscriptPage,TranscriptItem} from '../../src/lib/transcript';
export const item=(str:string,x:number,y:number,width=40,height=10):TranscriptItem=>({str,x,y,width,height});
export function transcriptPage(number=1,rtl=false,header=true,offset=0):TranscriptPage {
 const xs=rtl?[550,330,230,80]:[30,290,390,510];
 const headers=rtl?['מקצוע','ניקוד','ציון','סמסטר']:['SUBJECT','CREDITS','GRADE','SEMESTER'];
 const rows=[['00000001','Synthetic course','3.5','55'],['00000002','Another course','2.5','38'],['00000003','Exempt course','4','94 Exemption'],['00000004','No credits','0','Exemption without points']];
 const items=header?headers.map((s,i)=>item(s,xs[i],700)):[];
 rows.forEach(([id,name,credits,grade],i)=>{const y=650-i*40;items.push(item(String(Number(id)+offset).padStart(8,'0'),xs[0],y),item(name,rtl?415:85,y,100),item(credits,xs[1],y,15),item(grade,xs[2]-grade.length*2,y,grade.length*4),item(rtl?'2025-2026 חורף':'2025-2026 Winter',xs[3]-20,y,80));});
 items.push(item(rtl?'ציון מעבר מינימלי הוא 55':'Minimum passing grade is 55',30,20,180));
 return {number,width:600,items};
}
/** Tiny synthetic PDF writer: no original student data, files or snapshots. */
export function syntheticPDF(pageTexts:string[][]):Buffer {
 const objects:string[]=['','<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const pageIds:number[]=[];
 for(const lines of pageTexts){const pageId=objects.length,streamId=pageId+1;pageIds.push(pageId);const stream=lines.join('\n');objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> >> /Contents ${streamId} 0 R >>`,`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);}
 objects[2]=`<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] >>`;
 let body='%PDF-1.4\n';const offsets=[0];
 objects.slice(1).forEach((o,i)=>{offsets.push(Buffer.byteLength(body));body+=`${i+1} 0 obj\n${o}\nendobj\n`;});
 const start=Buffer.byteLength(body);body+=`xref\n0 ${objects.length}\n0000000000 65535 f \n${offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
 return Buffer.from(body);
}
export function pdfPage(number=1,header=true,id='02340114',grade='85',credits='4',semester='Winter'){
 const text=(s:string,x:number,y:number)=>`BT /F1 10 Tf 1 0 0 1 ${x} ${y} Tm (${s.replace(/[()\\]/g,'\\$&')}) Tj ET`;
 return [...(header?['SUBJECT','CREDITS','GRADE','SEMESTER'].map((s,i)=>text(s,[30,280,380,505][i],700)):[]),text(id,30,650),text('Synthetic course',85,650),text(credits,290,650),text(grade,370,650),text(`2025-2026 ${semester}`,480,650),text(`Page ${number}`,30,35),text('Minimum passing grade is 55',30,20)];
}
