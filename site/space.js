// Keep leasing status in sync with the public floor directory.
const levels=window.plazaDirectory.levels;
const code=document.body.dataset.level;
const open=code==='GM'?window.plazaDirectory.combined&&levels.G.status==='available'&&levels.M.status==='available':levels.B.status==='available';
const enquiry=document.querySelector('#enquire');
if(open)enquiry.textContent='Leasing enquiry';
else{
  enquiry.textContent='Check other spaces';
  enquiry.href='../index.html#available';
}
