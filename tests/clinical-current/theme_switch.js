const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const CHART=fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8');
const html=process.argv[2]||'after.html';
const opts=p=>p.evaluate(()=>{const c=charts[0],s=c.options.scales,l=c.options.plugins.legend.labels;return JSON.stringify({xg:s.x.grid.color,yg:typeof s.y.grid.color,yf:s.y.ticks.font,yc:s.y.ticks.color,lf:l.font,lc:l.color})});
(async()=>{const b=await chromium.launch(); const out={};
 const open=async m=>{const ctx=await b.newContext({viewport:{width:1600,height:900}}); await ctx.addInitScript(x=>localStorage.setItem('eg-anes-ui-color-mode',x),m);
   const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:CHART}));
   await p.goto('file://'+path.resolve(html)); await p.waitForTimeout(500); return {ctx,p,errs};};
 for (const m of ['earth','ocean','dark','white','paper','linen','warmgray','coolgray','greige','softgray','parchment','dimgray']) { const {ctx,p}=await open(m); out['native_'+m]=await opts(p); await ctx.close(); }
 const {ctx,p,errs}=await open('ocean'); const seq=['dark','white','paper','linen','warmgray','coolgray','greige','softgray','parchment','dimgray','ocean','classic','dimgray','earth'];
 const steps=[];
 for (const m of seq){ await p.selectOption('#sheet-color-mode',m); await p.waitForTimeout(150); const o=await opts(p);
   const nat=out['native_'+m]; steps.push([m, nat? o===nat : '(no native)']); out['seq_'+m]=o; }
 out.classicEqualsEarthNative = out['seq_classic']===out['native_earth'];   // unthemed modes share the chart defaults
 out.finalEarthEqualsNative = out['seq_earth']===out['native_earth'];
 await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint'))); out.printDuringEarth=(await opts(p))===out['native_earth'];
 await p.selectOption('#sheet-color-mode','paper'); await p.waitForTimeout(150);
 await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint'))); await p.waitForTimeout(100); out.printDuringPaperIsOriginal=(await opts(p))===out['native_earth'];
 await p.evaluate(()=>window.dispatchEvent(new Event('afterprint'))); await p.waitForTimeout(100); out.afterPrintPaperRestyled=(await opts(p))===out['native_paper'];
 console.log(JSON.stringify({steps,classicEqualsEarthNative:out.classicEqualsEarthNative,finalEarthEqualsNative:out.finalEarthEqualsNative,printDuringEarth:out.printDuringEarth,printDuringPaperIsOriginal:out.printDuringPaperIsOriginal,afterPrintPaperRestyled:out.afterPrintPaperRestyled,oceanNative:out.native_ocean,errors:errs},null,1));
 await b.close();})();
