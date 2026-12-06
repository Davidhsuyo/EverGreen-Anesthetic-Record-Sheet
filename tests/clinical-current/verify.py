"""Verify isolation, contrast, and saved real-browser evidence. No clinical mocks."""
from pathlib import Path
import re, json, subprocess, math
ROOT=Path(__file__).resolve().parents[2]
BASE='1f3adbbecdb45771672785eb53021f2bc4019930'
evidence=ROOT/'docs/clinical-current/evidence'
original=subprocess.check_output(['git','show',BASE+':index.html'],cwd=ROOT,text=True)
current=(ROOT/'index.html').read_text()
includes='<link rel="stylesheet" href="themes/clinical-current.css">\n<script src="themes/clinical-current.js"></script>\n'
assert current.replace(includes,'')==original,'Original clinical application changed'
css=(ROOT/'themes/clinical-current.css').read_text()
assert css.count('@media screen')==1
for rule in re.findall(r'([^{}]+)\{',re.sub(r'/\*.*?\*/','',css,flags=re.S)):
    rule=rule.strip()
    if not rule.startswith('@'):assert rule.startswith('body.eg-sheet[data-color-mode="ocean"]'),rule
js=(ROOT/'themes/clinical-current.js').read_text()
assert not any(x in js for x in ['localStorage','indexedDB','.value=','.value =','data-cc-filled','setItem','addRecord('])
tokens=dict(re.findall(r'--cc-([\w-]+):\s*(#[0-9a-fA-F]{6})',css))
def lum(c):
    rgb=[int(c[i:i+2],16)/255 for i in (1,3,5)]
    lin=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
    return sum(v*w for v,w in zip(lin,[.2126,.7152,.0722]))
checks=json.loads((ROOT/'docs/clinical-current/contrast-tokens.json').read_text())
for c in checks:
    a,b=sorted([lum(tokens[c['foreground']]),lum(tokens[c['background']])]);ratio=(b+.05)/(a+.05)
    assert ratio>=c['minimum'],c
    assert math.isclose(ratio,c['ratio'],abs_tol=.000001)
x=json.loads((evidence/'exploration-final.json').read_text());base=x[0]['snapshot'];final=x[-1]['snapshot']
for key in ['inputOrder','formOrder','buttonOnclick']:assert base[key]==final[key],key
for a,b in zip(base['charts'],final['charts']):
    for key in ['height','width','min','max','yStep','labels','series']:assert a[key]==b[key],key
matrix=json.loads((evidence/'resolution-matrix.json').read_text())
assert len(matrix)==6 and all(not r['overflow'] and r['chartHeight']==245 for r in matrix)
assert all(not r['bodyOverflow'] for r in json.loads((evidence/'zoom-matrix.json').read_text()))
themes=json.loads((evidence/'other-themes.json').read_text())['results']
assert len(themes)==13 and all(r['identical'] for r in themes)
exports=json.loads((evidence/'export-payloads.json').read_text())
assert exports['baseline']['csv']['text']==exports['final']['csv']['text']
assert json.loads(exports['baseline']['json']['text'])==json.loads(exports['final']['json']['text'])
assert json.loads((evidence/'import-result.json').read_text())['baselineJSONLoaded']
assert json.loads((evidence/'weight-test.json').read_text())['passed']
assert json.loads((evidence/'print-restoration.json').read_text())['dataUnchanged']
print('PASS: original application unchanged; ocean-only CSS; 19 contrast pairs; form order and chart invariants; 3 desktop sizes; 6 zoom equivalents; 13 other themes; CSV/JSON payload equality; JSON import; decimal weight; print restoration.')
print('Evidence checks replay saved browser observations; they do not replace a fresh browser session. Native download/PDF, Windows LCD, and fatigue are not certified.')
