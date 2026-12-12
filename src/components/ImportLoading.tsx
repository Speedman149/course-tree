import ImportDialog from './ImportDialog';
/** Loading participates in the same parent, Back and focus protections as the ready task. */
export default function ImportLoading({onClose,title='ייבוא מ־Cheesefork'}:{onClose:()=>void;title?:string}){return <ImportDialog title={title} onClose={onClose} footer={<button data-dialog-close onClick={onClose}>ביטול</button>}><p role="status">{title==='ייבוא מ־Cheesefork'?'פותחים את הייבוא…':'פותחים את החלון…'}</p></ImportDialog>;}
