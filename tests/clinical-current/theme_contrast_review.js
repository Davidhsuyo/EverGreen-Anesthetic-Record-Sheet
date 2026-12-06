const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const CHART=fs.readFileSync('node_modules/chart.js/dist/chart.umd.js','utf8');
(async()=>{const b=await chromium.launch();
for (const m of (process.env.MODES||'dark,white,paper,linen,warmgray,coolgray,greige,softgray,parchment,dimgray').split(',')) {
 const ctx=await b.newContext({viewport:{width:1600,height:900}}); await ctx.addInitScript(x=>localStorage.setItem('eg-anes-ui-color-mode',x),m);
 const p=await ctx.newPage(); await p.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({contentType:'application/javascript',body:CHART}));
 await p.goto('file://'+path.resolve('after.html')); await p.waitForTimeout(500);
 await p.fill('#start-anes-time','09:00').catch(()=>{});
 const rows=await p.evaluate(()=>{
  const parse=c=>(c.match(/[\d.]+/g)||[]).map(Number);
  const lum=([r,g,b])=>{const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{for(let n=e;n;n=n.parentElement){const c=parse(getComputedStyle(n).backgroundColor);if(c.length<4||c[3]>0.5)return c.slice(0,3);}return [255,255,255]};
  const cr=(a,b)=>{const L=[lum(a),lum(b)].sort((x,y)=>y-x);return (L[0]+.05)/(L[1]+.05)};
  const sel=['.sheet-wordmark > strong','.sheet-wordmark > small','.sheet-title h1','.sheet-title > small','.sheet-color-choice','#sheet-rail-toggle','#eg-save-bar .eg-label','#eg-save-bar .eg-time','#eg-save-bar .eg-drive',
   '.sheet-rail-nav button','.sheet-rail-nav button small','.sheet-rail-nav button[aria-current]','.sheet-rail-nav button[aria-current] small','.time-event input','.time-event','input[placeholder="_____"]'];
  return sel.flatMap(s=>[...document.querySelectorAll(s)].slice(0,2).map(e=>{const fg=parse(getComputedStyle(e).color).slice(0,3),bg=bgOf(e);return [s,cr(fg,bg).toFixed(2),getComputedStyle(e).fontSize,fg.join(','),bg.join(',')]}));
 });
 // linen: worst case = text over a grid line (white 12% over accent)
 const min=Math.min(...rows.map(r=>+r[1])); console.log(`== ${m}: min ${min.toFixed(2)}`); rows.filter(r=>+r[1]<7).forEach(r=>console.log('  ',r.join('  ')));
 await ctx.close();}
await b.close();})();
