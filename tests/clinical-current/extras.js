const { chromium } = require('playwright');
const fs=require('fs'),path=require('path');
const CHART=fs.readFileSync(path.join(__dirname,'node_modules/chart.js/dist/chart.umd.js'),'utf8');
const AXE=fs.readFileSync(path.join(__dirname,'node_modules/axe-core/axe.min.js'),'utf8');
const [,,html,out]=process.argv; fs.mkdirSync(out,{recursive:true});
async function open(b,mode,w=1600,h=900,extraCss=''){
  const ctx=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true});
  await ctx.addInitScript(m=>localStorage.setItem('eg-anes-ui-color-mode',m),mode);
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('dialog',d=>d.accept());
  await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:CHART}));
  await p.goto('file://'+path.resolve(html)); await p.waitForFunction(()=>window.EGSave&&document.querySelector('.sheet-masthead'));
  if(extraCss) await p.addStyleTag({content:extraCss});
  await p.evaluate(()=>document.body.classList.add('sheet-patient-open')); await p.fill('#patient-name','小豆 Mochi'); await p.fill('#patient-weight','12.4'); await p.dispatchEvent('#patient-weight','input'); await p.evaluate(()=>document.body.classList.remove('sheet-patient-open'));
  for(const [t,pu,sy,di,me] of [['09:00','112','128','72','92'],['09:05','104','118','64','84']]){
    await p.fill('#record-time',t);await p.fill('#pulse',pu);await p.fill('#sysBP',sy);await p.fill('#diaBP',di);await p.fill('#meanBP',me);await p.fill('#spo2','98');
    await p.click('.input-panel .btn-add');}
  for(let i=0;i<8;i++){const bt=p.locator('.line-toggle-btn').nth(i); if(!(await bt.getAttribute('class')).includes('active')) await bt.click();}
  await p.waitForTimeout(200); return {ctx,p,errs};
}
const chartOpts=p=>p.evaluate(()=>{const c=charts[0];const s=c.options.scales;return JSON.stringify({xg:s.x.grid.color,yg:typeof s.y.grid.color,yf:s.y.ticks.font,yc:s.y.ticks.color,lf:c.options.plugins.legend.labels.font,lc:c.options.plugins.legend.labels.color});});
(async()=>{
  const b=await chromium.launch(); const R={};
  // 1. chart chrome restore: earth native vs ocean->earth
  { const {ctx,p}=await open(b,'earth'); R.earthNative=await chartOpts(p);
    const el=p.locator('#anesthesiaChart-1'); await el.screenshot({path:out+'/chart_earth_native.png'}); await ctx.close(); }
  { const {ctx,p}=await open(b,'ocean'); R.oceanOpts=await chartOpts(p); await p.locator('#anesthesiaChart-1').screenshot({path:out+'/chart_ocean.png'});
    await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint'))); R.oceanDuringPrint=await chartOpts(p);
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint'))); R.oceanAfterPrint=await chartOpts(p);
    await p.selectOption('#sheet-color-mode','earth'); await p.waitForTimeout(150);
    R.oceanThenEarth=await chartOpts(p); await p.locator('#anesthesiaChart-1').screenshot({path:out+'/chart_ocean_then_earth.png'}); await ctx.close(); }
  // 2. axe colour-contrast, ocean, with patient + plan open
  for (const tag of ['ocean']) {
    const {ctx,p}=await open(b,tag); await p.evaluate(()=>document.body.classList.add('sheet-patient-open','sheet-plan-open'));
    await p.addScriptTag({content:AXE});
    R['axe_'+tag]=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:['color-contrast','target-size','focus-order-semantics']});
      return r.violations.map(v=>({id:v.id,n:v.nodes.length,ex:v.nodes.slice(0,6).map(x=>x.target.join(' ')+' :: '+(x.any[0]?.message||'').slice(0,110))}));});
    await ctx.close(); }
  // 3. states
  { const {ctx,p}=await open(b,'ocean'); 
    await p.evaluate(()=>document.body.classList.add('sheet-patient-open','sheet-plan-open'));
    // add a premed drug so readonly calc fields exist
    const sel=p.locator('.plan-block .drug-selector').first(); const opts=await sel.locator('option').allTextContents();
    const pick=await sel.locator('option').nth(2).getAttribute('value'); await sel.selectOption(pick);
    await p.waitForTimeout(150);
    await p.locator('.plan-container').scrollIntoViewIfNeeded();
    await p.locator('.plan-block').first().screenshot({path:out+'/state_plan_readonly.png'});
    await p.evaluate(()=>window.scrollTo(0,0)); await p.evaluate(()=>document.body.classList.remove('sheet-patient-open','sheet-plan-open'));
    await p.fill('#etco2','44'); await p.fill('#spo2','abc').catch(()=>{});
    await p.focus('#pulse'); await p.keyboard.press('Tab'); // keyboard focus → :focus-visible on sysBP
    await p.locator('.input-panel').screenshot({path:out+'/state_input_focus.png'});
    await p.evaluate(()=>{const d=document.getElementById('o2');d.disabled=true;});
    await p.locator('.sheet-main-vitals').screenshot({path:out+'/state_disabled.png'});
    await ctx.close(); }
  // 4. senior mode + ocean
  { const ctx=await b.newContext({viewport:{width:1600,height:900}}); await ctx.addInitScript(()=>{localStorage.setItem('eg-anes-ui-color-mode','ocean');localStorage.setItem('eg-anes-ui-senior-v2','on');});
    const p=await ctx.newPage(); await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:CHART}));
    await p.goto('file://'+path.resolve(html)); await p.waitForTimeout(500); await p.screenshot({path:out+'/senior_ocean.png'}); await ctx.close(); }
  // 5. no-orange self-critique
  { const {ctx,p}=await open(b,'ocean',1600,900,':root body.eg-sheet[data-color-mode="ocean"]{--cc-accent:#5f6058!important;--cc-accent-active:#5f6058!important}.sheet-color-choice::before{background:#5f6058!important}');
    await p.evaluate(()=>window.scrollTo(0,0)); await p.screenshot({path:out+'/no_orange.png'}); await ctx.close(); }
  // 6. mobile
  { const {ctx,p}=await open(b,'ocean',390,844); await p.evaluate(()=>window.scrollTo(0,0)); await p.screenshot({path:out+'/mobile_390.png'});
    R.mobileOverflow=await p.evaluate(()=>document.documentElement.scrollWidth); await ctx.close(); }
  // 7. dialog
  { const {ctx,p}=await open(b,'ocean'); await p.click('#sheet-senior-toggle'); await p.fill('#sheet-senior-age','35'); await p.waitForTimeout(100);
    await p.screenshot({path:out+'/dialog_ocean.png'}); await ctx.close(); }
  fs.writeFileSync(out+'/extras.json',JSON.stringify(R,null,1)); await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
