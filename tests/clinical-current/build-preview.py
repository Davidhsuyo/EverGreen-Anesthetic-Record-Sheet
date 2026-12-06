from pathlib import Path
import subprocess, shutil, json
root=Path(__file__).resolve().parents[2];out=root/'dist';out.mkdir(exist_ok=True)
shutil.copytree(root/'themes',out/'themes',dirs_exist_ok=True)
baseline=subprocess.check_output(['git','show','1f3adbbecdb45771672785eb53021f2bc4019930:index.html'],cwd=root,text=True)
final=(root/'index.html').read_text()
fixture=r'''<style id="cc-qa-stable">body * {transition:none!important;animation:none!important}</style><script>
(() => {
const prefix='eg-cc-qa-VARIANT-';
localStorage.setItem(prefix+'ui-color-mode',new URLSearchParams(location.search).get('theme')||'ocean');
localStorage.setItem(prefix+'ui-senior-v2','false');
window.addEventListener('load',()=>{
const snapshot=document.createElement('script');snapshot.type='application/json';snapshot.id='cc-qa-snapshot';snapshot.dataset.variant='VARIANT';document.body.append(snapshot);
const exportTrace=document.createElement('script');exportTrace.type='application/json';exportTrace.id='cc-qa-exports';exportTrace.textContent='{}';document.body.append(exportTrace);
const exports={};const nativeClick=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(...args){
 if(this.download){const filename=this.download,href=this.href;let payload;
  if(href.startsWith('data:'))payload=Promise.resolve(decodeURIComponent(href.slice(href.indexOf(',')+1)));
  else if(href.startsWith('blob:'))payload=fetch(href).then(r=>r.text());
  if(payload)payload.then(text=>{exports[filename.endsWith('.csv')?'csv':'json']={filename,text};exportTrace.textContent=JSON.stringify(exports);});
 }
 return nativeClick.apply(this,args);
};
const read=()=>{
 const instance=Object.values(window.Chart?.instances||{});
 const form=document.querySelector('.ucd-form-container');
 const metrics={width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,theme:document.body.dataset.colorMode,
  tableTop:document.querySelector('#grids-wrapper')?.getBoundingClientRect().top+scrollY,
  inputPanelHeight:document.querySelector('.input-panel')?.getBoundingClientRect().height,
  inputOrder:[...document.querySelectorAll('.input-panel input,.input-panel select')].map(e=>e.id),
  formOrder:[...form.querySelectorAll('input,select,textarea')].map(e=>e.id||e.name||e.type),
  charts:instance.map(c=>({height:c.height,width:c.width,min:c.options.scales.y.min,max:c.options.scales.y.max,
   yStep:c.options.scales.y.ticks.stepSize,labels:c.data.labels,
   series:c.data.datasets.slice(0,8).map(d=>({label:d.label,data:d.data,fill:d.backgroundColor,color:d.borderColor,shape:d.pointStyle,radius:d.pointRadius,rotation:d.rotation,showLine:d.showLine})),
   grid:c.options.scales.y.grid.color,outline:c.data.datasets[0].pointBorderColor})),
  buttonOnclick:document.querySelector('.btn-add')?.getAttribute('onclick')};
 snapshot.textContent=JSON.stringify(metrics);
};
const set=(id,v)=>{const el=document.getElementById(id);if(!el)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
window.addEventListener('message',e=>{
 if(e.origin!==location.origin)return;
 if(e.data==='qa-seed'){
  set('patient-id','QA-CLINICAL');set('patient-name','驗收測試');set('patient-weight','21.1');
  const weight=document.querySelector('.eg-dosing-weight-input');if(weight){weight.value='21.1';weight.dispatchEvent(new Event('input',{bubbles:true}));}
  for(let i=0;i<4;i++){
   Object.entries({'record-time':'10:'+String(i*5).padStart(2,'0'),anes:'1.5',o2:'1',spo2:String(98-i%2),etco2:String(36+i),peak:'12',tv:'180',rr:'14',pulse:String(85+i*3),sysBP:String(110-i*2),diaBP:String(65+i),meanBP:String(80+i),fluids:'20',temp:'37.5',cri:''}).forEach(([k,v])=>set(k,v));
   document.querySelector('.btn-add').click();
  }
 }
 if(e.data==='qa-states'){
  const p=document.querySelector('.input-panel');const area=document.createElement('div');area.id='qa-state-fixtures';area.innerHTML='<label>唯讀<input readonly value="readonly"></label><label>停用<input disabled value="disabled"></label><label>錯誤<input aria-invalid="true" value="invalid"></label>';p.append(area);
 }
 if(e.data==='qa-beforeprint')window.dispatchEvent(new Event('beforeprint'));
 if(e.data==='qa-afterprint')window.dispatchEvent(new Event('afterprint'));
 read();
});
const seedButton=document.createElement('button');seedButton.id='cc-qa-seed';seedButton.type='button';seedButton.textContent='QA 載入驗收資料';seedButton.onclick=()=>window.postMessage('qa-seed',location.origin);document.body.append(seedButton);
read();document.addEventListener('input',()=>setTimeout(read,50));document.addEventListener('click',()=>setTimeout(read,100));document.addEventListener('change',()=>setTimeout(read,100));
});
})();
</script>'''
for name in ['baseline','a','b','c','final']:
 s=baseline if name=='baseline' else final
 s=s.replace('eg-anes-draft:',f'eg-cc-qa-{name}-draft:').replace('eg-anes-ui-',f'eg-cc-qa-{name}-ui-').replace("indexedDB.open('eg-anesthesia'",f"indexedDB.open('eg-cc-qa-{name}'")
 s=s.replace('const drafts = findDrafts();','const drafts = [];')
 s=s.replace('</head>',fixture.replace('VARIANT',name)+'</head>',1)
 if name in ['a','b','c']:s=s.replace('</body>',f'<link rel="stylesheet" href="exploration-{name}.css"></body>')
 (out/f'qa-{name}.html').write_text(s)
(out/'exploration-a.css').write_text('''@media screen {
body.eg-sheet[data-color-mode="ocean"] .sheet-masthead {border-bottom:0;min-height:104px;align-items:flex-start;padding-top:20px}
body.eg-sheet[data-color-mode="ocean"] .sheet-wordmark {border:0;align-self:stretch;background:var(--cc-text);padding:12px 16px;min-width:210px}
body.eg-sheet[data-color-mode="ocean"] .sheet-wordmark strong {color:var(--cc-surface);font-size:30px;line-height:1}
body.eg-sheet[data-color-mode="ocean"] .sheet-wordmark small {color:var(--cc-surface);font-size:13px}
body.eg-sheet[data-color-mode="ocean"] .sheet-title h1 {font-size:30px;font-weight:800;letter-spacing:-.04em}
body.eg-sheet[data-color-mode="ocean"] .sheet-caseband {border-block:3px solid var(--cc-text);background:var(--cc-selected);padding-inline:12px}
body.eg-sheet[data-color-mode="ocean"] .sheet-case-name {font-size:34px}
body.eg-sheet[data-color-mode="ocean"] .sheet-rail-nav {border-left:4px solid var(--cc-text)!important}
body.eg-sheet[data-color-mode="ocean"] .sheet-rail-nav button small {font-size:24px}
body.eg-sheet[data-color-mode="ocean"] .sheet-monitorbar {border-top:3px solid var(--cc-text);border-bottom:1px solid var(--cc-text)}
body.eg-sheet[data-color-mode="ocean"] .sheet-input-heading {font-size:18px;letter-spacing:.08em}
}''')
(out/'exploration-b.css').write_text('''@media screen {body.eg-sheet[data-color-mode="ocean"] .sheet-monitorbar h2 {font-size:18px;letter-spacing:.06em}body.eg-sheet[data-color-mode="ocean"] .record-table td {border-color:var(--cc-border-strong)}body.eg-sheet[data-color-mode="ocean"] .sheet-title h1 {font-size:24px}}''')
(out/'exploration-c.css').write_text('''@media screen {
body.eg-sheet[data-color-mode="ocean"] {--cc-accent:#414c43;--cc-selected:#e8ece6}
body.eg-sheet[data-color-mode="ocean"] .sheet-masthead {min-height:66px;border-bottom:1px solid var(--cc-border-strong);display:grid;grid-template-columns:150px 1fr auto;gap:16px;padding-block:8px}
body.eg-sheet[data-color-mode="ocean"] .sheet-wordmark strong {font-size:18px;letter-spacing:0}
body.eg-sheet[data-color-mode="ocean"] .sheet-title h1 {font-size:17px;letter-spacing:0;font-weight:500}
body.eg-sheet[data-color-mode="ocean"] .sheet-caseband {background:var(--cc-surface-secondary);padding:10px;min-height:58px;border-bottom:2px solid var(--cc-text)}
body.eg-sheet[data-color-mode="ocean"] .sheet-case-name {font:700 24px/1.3 var(--cc-number)}
body.eg-sheet[data-color-mode="ocean"] .input-panel {background:transparent;border-bottom:1px solid var(--cc-border-strong);padding-inline:0}
body.eg-sheet[data-color-mode="ocean"] .sheet-input-heading {display:none}
body.eg-sheet[data-color-mode="ocean"] .sheet-times {border-color:var(--cc-border)}
body.eg-sheet[data-color-mode="ocean"] .input-group :is(input,select) {border-width:0 0 1px;background:var(--cc-surface-secondary)}
body.eg-sheet[data-color-mode="ocean"] .sheet-rail-nav button {flex-direction:row;gap:6px;writing-mode:vertical-rl;min-height:92px}
body.eg-sheet[data-color-mode="ocean"] .sheet-monitorbar h2 {font-family:var(--cc-number);font-weight:500}
}''')
(out/'index.html').write_text('''<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Clinical Current｜設計驗收</title><style>
*{box-sizing:border-box}body{margin:0;background:#dfe3dd;color:#202722;font:14px Arial,"Microsoft JhengHei",sans-serif}header{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px 16px;background:#fafbf8;border-bottom:1px solid #7b877b;position:relative;z-index:1;width:100vw}header strong{font-size:16px}select,button{font:inherit;padding:6px 10px;background:#fafbf8;border:1px solid #7b877b;color:#202722}button{cursor:pointer}label{display:flex;gap:6px;align-items:center}#stage{margin:0;overflow:visible}iframe{border:0;display:block;transform-origin:top left}#foot{padding:16px;line-height:1.6;max-width:1100px}a{color:#245b73}#metrics{white-space:pre-wrap}
</style><header><strong>EVERGREEN / CLINICAL CURRENT</strong><label>方向<select id="direction"><option value="baseline">改善前</option><option value="a">A 洋流原型精神</option><option value="b">B 臨床編輯式</option><option value="c">C 工業節制</option><option value="final" selected>整合版本 B＋C</option></select></label><label>視窗<select id="viewport"><option>1366×768</option><option>1600×900</option><option>1920×1080</option><option>390×844</option></select></label><label>縮放等效<select id="zoom"><option value="1">100%</option><option value="1.25">125%</option><option value="1.5">150%</option></select></label><button id="seed">載入測試資料</button><button id="read">讀取驗收資料</button><button id="states">檢查元件狀態</button><button id="beforeprint">列印前圖表還原</button><button id="afterprint">列印後恢復</button></header><main id="stage"><iframe title="麻醉紀錄表驗收" id="app"></iframe></main><section id="foot"><p>獨立預覽／不連接正式病歷。所有「驗收測試」數值皆為合成資料。</p><p>縮放等效：以相同可用 CSS 視窗尺寸及放大倍率模擬排版，並非瀏覽器原生縮放或 Windows／LCD 實機認證。</p><pre id="metrics"></pre></section><script>
const app=document.getElementById('app'),d=document.getElementById('direction'),v=document.getElementById('viewport'),z=document.getElementById('zoom');
function route(){let [w,h]=v.value.split('×').map(Number),zoom=Number(z.value);app.src='qa-'+d.value+'.html';app.style.width=Math.round(w/zoom)+'px';app.style.height=Math.round(h/zoom)+'px';app.style.transform='scale('+zoom+')';document.getElementById('stage').style.width=w+'px';document.getElementById('stage').style.height=h+'px'}
[d,v,z].forEach(e=>e.addEventListener('change',route));route();
for(const k of ['seed','states','beforeprint','afterprint'])document.getElementById(k).onclick=()=>app.contentWindow.postMessage('qa-'+k,location.origin);
document.getElementById('read').onclick=()=>{app.contentWindow.postMessage('qa-read',location.origin);setTimeout(()=>{document.getElementById('metrics').textContent=app.contentDocument.getElementById('cc-qa-snapshot')?.textContent||'載入中'},400)};
</script></html>''')
print('Built isolated baseline / A / B / C / final preview pages')
