const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const CHART=fs.readFileSync(path.join(__dirname,'node_modules/chart.js/dist/chart.umd.js'),'utf8'),AXE=fs.readFileSync(path.join(__dirname,'node_modules/axe-core/axe.min.js'),'utf8');
(async()=>{const b=await chromium.launch();
for (const html of process.argv.slice(2)) for (const vp of [[1366,768],[1600,900]]) {
  const ctx=await b.newContext({viewport:{width:vp[0],height:vp[1]}}); await ctx.addInitScript(()=>localStorage.setItem('eg-anes-ui-color-mode','ocean'));
  const p=await ctx.newPage(); await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:CHART}));
  await p.goto('file://'+path.resolve(html)); await p.waitForFunction(()=>window.EGSave&&document.querySelector('.sheet-masthead'));
  await p.evaluate(()=>document.body.classList.add('sheet-patient-open','sheet-plan-open')); await p.addScriptTag({content:AXE});
  const r=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['color-contrast']});return {pass:r.passes.reduce((a,v)=>a+v.nodes.length,0),incomplete:r.incomplete.reduce((a,v)=>a+v.nodes.length,0),inc:r.incomplete.flatMap(v=>v.nodes.map(n=>n.target.join(' ')+' :: '+(n.any[0]?.message||'').slice(0,90))),viol:r.violations.flatMap(v=>v.nodes.map(n=>n.target.join(' ')+' :: '+(n.any[0]?.data?('fg '+n.any[0].data.fgColor+' bg '+n.any[0].data.bgColor+' '+n.any[0].data.contrastRatio+':1 size '+n.any[0].data.fontSize):'')))};});
  console.log(`${html} ${vp.join('x')}: color-contrast passed=${r.pass} violations=${r.viol.length} needs-review=${r.incomplete}`); r.viol.slice(0,12).forEach(v=>console.log('   ',v)); (r.inc||[]).forEach(v=>console.log('   ?',v));
  await ctx.close(); }
await b.close();})();
