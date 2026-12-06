// Usage: node harness.js <html> <outDir> <mode> [modes=comma] [viewports=WxH,..] [zoom=1]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const CHART = fs.readFileSync(path.join(__dirname,'node_modules/chart.js/dist/chart.umd.js'),'utf8');
const [,, html, outDir, what='shots', modesArg='ocean', vpArg='1366x768,1600x900,1920x1080', zoomArg='1'] = process.argv;
fs.mkdirSync(outDir,{recursive:true});
const FIXED_NOW = new Date('2026-12-06T09:00:00+08:00').valueOf();

async function open(browser, mode, w, h, zoom=1) {
  const ctx = await browser.newContext({ viewport:{width:Math.round(w/zoom),height:Math.round(h/zoom)}, deviceScaleFactor: zoom, acceptDownloads:true, timezoneId:'Asia/Taipei', locale:'zh-TW' });
  await ctx.addInitScript(([m,now]) => {
    localStorage.setItem('eg-anes-ui-color-mode', m);
    const D = Date; const off = now - D.now();
    // freeze clock-ish for deterministic labels
    window.Date = class extends D { constructor(...a){ if(a.length) super(...a); else super(D.now()+off); } static now(){ return D.now()+off; } };
  }, [mode, FIXED_NOW]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.route('**/cdn.jsdelivr.net/**', r => r.fulfill({ contentType:'application/javascript', body: CHART }));
  await page.goto('file://' + path.resolve(html));
  await page.waitForFunction(() => window.EGSave && document.querySelector('.sheet-masthead'));
  for (const f of (process.env.INJECT||'').split(',').filter(Boolean)) await page.addStyleTag({ content: fs.readFileSync(f,'utf8') });
  await page.waitForTimeout(300);
  return { ctx, page, errors };
}

async function seed(page) {
  await page.evaluate(() => { document.body.classList.add('sheet-patient-open'); });
  await page.fill('#patient-id', 'EG-2026-1206');
  await page.fill('#patient-name', '小豆 Mochi');
  await page.selectOption('#patient-species', 'Canine');
  await page.fill('#patient-weight', '12.4');
  await page.dispatchEvent('#patient-weight','input');
  await page.fill('#patient-date', '2026-12-06');
  await page.evaluate(() => { document.body.classList.remove('sheet-patient-open'); });
  const rows = [
    ['09:00','2','1.5','98','38','12','120','12','112','128','72','92','50','38.2'],
    ['09:05','2.2','1.5','99','40','13','118','11','104','118','64','84','55','38.0'],
    ['09:10','2','1.5','98','42','13','120','10','96','104','56','74','60','37.8'],
    ['09:15','1.8','1.5','97','44','14','122','10','92','96','50','66','70','37.6'],
    ['09:20','1.8','1.5','98','41','13','120','12','98','108','58','76','75','37.5'],
    ['09:25','1.6','1.5','99','39','12','118','12','102','116','62','82','80','37.4'],
  ];
  for (const r of rows) {
    const [t,anes,o2,spo2,etco2,peak,tv,rr,pulse,sys,dia,mean,fl,temp]=r;
    await page.fill('#record-time', t);
    await page.fill('#anes', anes); await page.fill('#o2', o2); await page.fill('#spo2', spo2);
    await page.fill('#etco2', etco2); await page.fill('#peak', peak); await page.fill('#tv', tv);
    await page.fill('#rr', rr); await page.fill('#pulse', pulse); await page.fill('#sysBP', sys);
    await page.fill('#diaBP', dia); await page.fill('#meanBP', mean); await page.fill('#fluids', fl); await page.fill('#temp', temp);
    await page.click('.input-panel .btn-add');
    await page.waitForTimeout(80);
  }
  await page.fill('#intub-time','08:55'); await page.dispatchEvent('#intub-time','change');
  // turn on all chart lines
  const n = await page.locator('.line-toggle-btn').count();
  for (let i=0;i<n;i++){ const b=page.locator('.line-toggle-btn').nth(i); if(!(await b.getAttribute('class')).includes('active')) await b.click(); }
  await page.waitForTimeout(200);
}

async function dl(page, fn) {
  const [d] = await Promise.all([page.waitForEvent('download',{timeout:5000}), page.evaluate(fn)]);
  return fs.readFileSync(await d.path(),'utf8');
}

(async () => {
  const browser = await chromium.launch();
  const modes = modesArg.split(',');
  if (what === 'shots') {
    for (const vp of vpArg.split(',')) {
      const [w,h]=vp.split('x').map(Number);
      for (const m of modes) {
        const { ctx, page, errors } = await open(browser, m, w, h, Number(zoomArg));
        await seed(page);
        await page.evaluate(()=>window.scrollTo(0,0));
        const tag = `${m}_${vp}${zoomArg!=='1'?'_z'+zoomArg:''}`;
        await page.screenshot({ path: `${outDir}/${tag}_fold.png` });
        await page.screenshot({ path: `${outDir}/${tag}_full.png`, fullPage:true });
        const metrics = await page.evaluate(()=>({docH:document.documentElement.scrollHeight, docW:document.documentElement.scrollWidth, vw:innerWidth,
          tableTop: document.querySelector('#grids-wrapper').getBoundingClientRect().top+scrollY,
          monitorTop: document.querySelector('.sheet-monitorbar').getBoundingClientRect().top+scrollY,
          addBtnBottom: document.querySelector('.input-panel .btn-add').getBoundingClientRect().bottom+scrollY}));
        // patient + plan open
        await page.evaluate(()=>{document.body.classList.add('sheet-patient-open','sheet-plan-open');});
        await page.evaluate(()=>document.querySelector('.ucd-top-info').scrollIntoView());
        await page.screenshot({ path: `${outDir}/${tag}_patient.png` });
        await page.evaluate(()=>document.querySelector('.plan-container').scrollIntoView());
        await page.screenshot({ path: `${outDir}/${tag}_plan.png` });
        await page.evaluate(()=>{document.body.classList.remove('sheet-patient-open','sheet-plan-open');document.querySelector('.bottom-export-panel').scrollIntoView({block:'end'});});
        await page.screenshot({ path: `${outDir}/${tag}_export.png` });
        fs.writeFileSync(`${outDir}/${tag}_metrics.json`, JSON.stringify({...metrics, errors},null,1));
        await ctx.close();
      }
    }
  } else if (what === 'print') {
    // PDF export is window.print(): fire beforeprint, switch to print media, capture, restore.
    for (const m of modes) {
      const { ctx, page, errors } = await open(browser, m, 1600, 900);
      await seed(page);
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
      await page.emulateMedia({ media:'print' });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${outDir}/${m}_print.png`, fullPage:true });
      const pdf = await page.pdf({ format:'A4', printBackground:true });
      fs.writeFileSync(`${outDir}/${m}_print.pdf`, pdf);
      const info = await page.evaluate(()=>({ text: document.body.innerText.length, strips: [...document.querySelectorAll('.cc-idstrip')].filter(e=>getComputedStyle(e).display!=='none').length }));
      fs.writeFileSync(`${outDir}/${m}_print.json`, JSON.stringify({...info, errors},null,1));
      await ctx.close();
    }
  } else if (what === 'func') {
    const out = {};
    for (const m of modes) {
      const { ctx, page, errors } = await open(browser, m, 1600, 900);
      await seed(page);
      const r = {};
      r.serialized = await page.evaluate(()=>{ const s=EGSave.config.serialize(); return typeof s==='string'?JSON.parse(s):s; });
      r.csv = await dl(page, ()=>exportCSV());
      r.json = JSON.parse(await dl(page, ()=>saveToJSON()));
      r.summary = await page.evaluate(()=>['sheet-name','sheet-id','sheet-species','sheet-actual','sheet-dose','sheet-basis','sheet-last'].map(i=>document.getElementById(i).textContent));
      r.chart = await page.evaluate(()=>charts[0].data.datasets.map(d=>({label:d.label,color:d.borderColor,style:d.pointStyle&&d.pointStyle.toString().slice(0,20),data:d.data.slice(0,8)})));
      r.yTickLabels = await page.evaluate(()=>charts.map(c=>c.scales.y.ticks.map(t=>t.label).join(',')).filter((v,i,a)=>a.indexOf(v)===i));
      r.chartScale = await page.evaluate(()=>({min:charts[0].options.scales.y.min,max:charts[0].options.scales.y.max}));
      // keyboard: Tab order of first 15 focusables
      await page.evaluate(()=>window.scrollTo(0,0)); await page.mouse.click(5,5);
      const order=[]; for(let i=0;i<15;i++){ await page.keyboard.press('Tab'); order.push(await page.evaluate(()=>{const a=document.activeElement;return a.id||a.className||a.tagName;})); }
      r.tabOrder = order;
      // restore round-trip: reload page, load JSON via deserialize
      r.errors = errors;
      out[m] = r;
      await ctx.close();
    }
    fs.writeFileSync(`${outDir}/func.json`, JSON.stringify(out,null,1));
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
