/* Presentation only: no changes to clinical values, ranges, persistence or export. */
(() => {
  'use strict';
  const scope = () => document.body?.matches('.eg-sheet[data-color-mode="ocean"]');
  const saved = new WeakMap();
  const unitLabels=new Map();
  const units={anes:['Anesthetic','%'],o2:['O₂','L/min'],spo2:['SpO₂','%'],etco2:['ETCO₂','mmHg'],peak:['Peak','cmH₂O'],tv:['TV','mL'],rr:['RR','bpm'],pulse:['Pulse (•)','bpm'],sysBP:['Sys BP (V)','mmHg'],diaBP:['Dia BP (^)','mmHg'],meanBP:['Mean BP (x)','mmHg']};
  const syncUnits=()=>{
    if(!scope()) {unitLabels.forEach((saved,label)=>{label.innerHTML=saved.html;if(saved.for===null)label.removeAttribute('for');else label.setAttribute('for',saved.for);});unitLabels.clear();return;}
    Object.entries(units).forEach(([id,[name,unit]])=>{
      const label=document.getElementById(id)?.closest('.input-group')?.querySelector('label');
      if(!label||unitLabels.has(label))return;
      unitLabels.set(label,{html:label.innerHTML,for:label.getAttribute('for')});label.htmlFor=id;label.textContent=name;
      const span=document.createElement('span');span.className='cc-unit';span.textContent=unit;label.append(span);
    });
  };
  const keyStyle = chart => {
    const o = chart.config.options;
    return {
      xGrid:o.scales.x.grid.color, yGrid:o.scales.y.grid.color,
      yText:o.scales.y.ticks.color, legend:o.plugins.legend.labels.color,
      outlines:chart.data.datasets.map(d=>({color:d.pointBorderColor,width:d.pointBorderWidth}))
    };
  };
  const styleChart = chart => {
    const o = chart.config.options;
    if (scope() && !printing) {
      if (!saved.has(chart)) saved.set(chart,keyStyle(chart));
      const css=getComputedStyle(document.body);
      o.scales.x.grid.color=css.getPropertyValue('--cc-chart-grid').trim();
      o.scales.y.grid.color=css.getPropertyValue('--cc-chart-grid').trim();
      o.scales.y.ticks.color=css.getPropertyValue('--cc-chart-text').trim();
      o.plugins.legend.labels.color=css.getPropertyValue('--cc-chart-text').trim();
      // Original fill colors, point shapes, sizes, line colors and data stay intact.
      chart.data.datasets.slice(0,8).forEach(d=>{d.pointBorderColor=css.getPropertyValue('--cc-chart-outline').trim();d.pointBorderWidth=1;});
    } else if (saved.has(chart)) {
      const s=saved.get(chart);
      o.scales.x.grid.color=s.xGrid;o.scales.y.grid.color=s.yGrid;
      if(s.yText===undefined) delete o.scales.y.ticks.color;else o.scales.y.ticks.color=s.yText;
      o.plugins.legend.labels.color=s.legend;
      chart.data.datasets.forEach((d,i)=>{
        const v=s.outlines[i];
        if(v.color===undefined) delete d.pointBorderColor;else d.pointBorderColor=v.color;
        if(v.width===undefined) delete d.pointBorderWidth;else d.pointBorderWidth=v.width;
      });
      saved.delete(chart);
    }
  };
  let printing=false;
  const refresh=()=>{
    syncUnits();
    if(window.Chart) Object.values(Chart.instances).forEach(chart=>{styleChart(chart);chart.update('none');});
  };
  const init=()=>{
    if(window.Chart) Chart.register({id:'evergreenClinicalCurrent',beforeUpdate:styleChart});
    new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-color-mode']});
    window.addEventListener('beforeprint',()=>{printing=true;refresh();});
    window.addEventListener('afterprint',()=>{printing=false;refresh();});
    refresh();
  };
  if(document.readyState==='complete') init();else window.addEventListener('load',init,{once:true});
})();
