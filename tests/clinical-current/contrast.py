import sys,itertools
def lum(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    f=lambda c: c/12.92 if c<=0.04045 else ((c+0.055)/1.055)**2.4
    return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b)
def cr(a,b):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
T=dict(canvas='#e8e7e1',surface='#fcfbf8',surface2='#f3f2ec',surface3='#e8e6de',
 ink='#191a17',ink2='#45463f',ink3='#5f6058',ink4='#8a8b82',
 rule='#d9d7ce',field_rule='#868880',
 accent='#f26722',accent_hover='#e25a14',accent_active='#c64c0d',accent_text='#a63f0a',
 danger='#b3261e',danger_bg='#fbeae8',warn='#7a5300',warn_bg='#fbf1d9',ok='#2f6b3f',
 sel='#191a17',onsel='#fcfbf8')
pairs=[('ink','surface',4.5),('ink','surface2',4.5),('ink','surface3',4.5),('ink2','surface',4.5),('ink2','surface2',4.5),('ink2','surface3',4.5),
('ink3','surface',4.5),('ink3','surface2',4.5),('ink3','surface3',4.5),('ink3','canvas',4.5),
('field_rule','surface',3),('field_rule','surface2',3),('accent','surface',3),('accent','surface2',3),('ink','accent',4.5),('ink','accent_hover',4.5),('ink','accent_active',4.5),
('accent_text','surface',4.5),('accent_text','surface2',4.5),('danger','surface',4.5),('danger','danger_bg',4.5),('warn','warn_bg',4.5),('ok','surface',4.5),('onsel','sel',4.5),('accent','sel',3),('ink4','surface',3)]
for a,b,need in pairs:
    v=cr(T[a],T[b]); print(f"{a:12s} on {b:9s} {v:5.2f}:1  need {need}  {'PASS' if v>=need else 'FAIL'}")
# accent vs danger distinguishability (hue)
import colorsys
for k in ('accent','danger','warn'):
    h=T[k].lstrip('#'); r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]; print(k,'hue',round(colorsys.rgb_to_hls(r,g,b)[0]*360))
