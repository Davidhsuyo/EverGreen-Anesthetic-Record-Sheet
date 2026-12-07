// node print_layout.js <html> <outDir>
// A3 PDF (the page size the app's print CSS asks for) for 3 scenarios: short case with hard-to-wrap values,
// 40-record case (two monitoring pages), and an extra empty monitoring page.
// Checks: grid cell width in print is still >= 47px (PRINT_CELL_W in index.html assumes it), no print-only
// marks left after afterprint, grid cell DOM identical after the print cycle, no console errors.
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
var html=process.argv[2]; var CHART=fs.readFileSync(path.join(__dirname,'node_modules/chart.js/dist/chart.umd.js'),'utf8');
const H=fs.readFileSync(path.join(__dirname,'harness.js'),'utf8');
eval(H.slice(H.indexOf('const FIXED_NOW'), H.indexOf("\n}\n", H.indexOf('async function seed'))+3));
const out=process.argv[3]; fs.mkdirSync(out,{recursive:true});
async function cell(page,id,v){ await page.evaluate(([id,v])=>{const c=document.getElementById(id); c.textContent=v; c.dispatchEvent(new Event('input',{bubbles:true}));},[id,v]); }
async function printPdf(page,name){
  const r=await page.evaluate(()=>{ forceExpandAll(); window.dispatchEvent(new Event('beforeprint'));
    return {pfit:document.querySelectorAll('[data-pfit]').length, empty:document.querySelectorAll('.eg-print-empty').length}; });
  await page.waitForTimeout(400); await page.emulateMedia({media:'print'});
  await page.setViewportSize({width:1512,height:1000});
  const cw=await page.evaluate(()=>document.getElementById('row-anes-0').clientWidth);
  fs.writeFileSync(`${out}/${name}.pdf`, await page.pdf({preferCSSPageSize:true,printBackground:true}));
  await page.emulateMedia({media:'screen'}); await page.setViewportSize({width:1600,height:900});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  const left=await page.evaluate(()=>document.querySelectorAll('[data-pfit],.eg-print-empty,.eg-print-blank,#eg-print-running').length);
  return {...r, printCellW:cw, leftover:left};
}
(async()=>{
  const b=await chromium.launch(); const res={};
  // S1 short case with hard-to-wrap values
  { const {page,errors}=await open(b,'classic',1600,900); await seed(page);
    await page.locator('.time-event input').first().fill('08:58'); await cell(page,'row-anes-1','ISO 1.3%/0.9'); await cell(page,'row-anes-2','ISO 1.6/1.0 %');
    await cell(page,'row-o2-0','100, 3.2L/min'); await cell(page,'row-cri-1','F3ug/kg/h + K0.3mg/kg/h'); await cell(page,'row-cri-2','F2=2.4/1.2'); await cell(page,'row-cri-3','Dobu5ug/kg/min'); await cell(page,'row-cri-4','NE0.1ug/kg/min');
    const before=await page.evaluate(()=>[...document.querySelectorAll('.data-cell')].map(c=>c.innerHTML).join('|'));
    res.short=await printPdf(page,'short');
    const after=await page.evaluate(()=>[...document.querySelectorAll('.data-cell')].map(c=>c.innerHTML).join('|'));
    res.short.cellsUnchanged = before===after; res.short.errors=errors; await page.context().close(); }
  // S2 long case: 40 records -> second monitoring page
  { const {page,errors}=await open(b,'classic',1600,900); await seed(page);
    for (let i=6;i<40;i++){ const t=`${String(9+Math.floor((i*5)/60)).padStart(2,'0')}:${String((i*5)%60).padStart(2,'0')}`;
      await page.fill('#record-time',t); await page.fill('#spo2','98'); await page.fill('#pulse','100'); await page.fill('#sysBP','110'); await page.fill('#diaBP','60'); await page.fill('#meanBP','78'); await page.fill('#temp','37.1');
      await page.click('.input-panel .btn-add'); await page.waitForTimeout(40); }
    res.long=await printPdf(page,'long'); res.long.errors=errors; await page.context().close(); }
  // S3 extra empty page
  { const {page,errors}=await open(b,'classic',1600,900); await seed(page);
    await page.locator('#btn-add-next-page').click(); await page.waitForTimeout(200);
    res.emptypage=await printPdf(page,'emptypage'); res.emptypage.errors=errors; await page.context().close(); }
  const fail=[];
  for (const [k,r] of Object.entries(res)) {
    if (r.printCellW < 47) fail.push(`${k}: print cell width ${r.printCellW} < 47`);
    if (r.leftover) fail.push(`${k}: ${r.leftover} print marks left after afterprint`);
    if (r.errors.length) fail.push(`${k}: console errors ${r.errors.join(' | ')}`);
  }
  if (res.short.cellsUnchanged !== true) fail.push('short: grid cells changed by the print cycle');
  fs.writeFileSync(`${out}/result.json`,JSON.stringify(res,null,1)); console.log(JSON.stringify(res));
  console.log(fail.length ? 'FAIL\n'+fail.join('\n') : 'PASS'); await b.close(); process.exitCode = fail.length ? 1 : 0;
})();
