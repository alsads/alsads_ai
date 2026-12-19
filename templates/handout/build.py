#!/usr/bin/env python3
"""قالب ملازم السادس AI: ورقة بيضاء كلاسيكية بالوسط، أطراف بطابع الموقع، علامة مائية،
وتدرج لوني من لون الموقع (يسار) إلى لون المادة (يمين). لون كل مادة هو نفس لونها بالموقع.

الاستخدام:
  python3 build.py --subject physics --body body.html --out ملزمة.pdf [--sub "السادس العلمي · الفصل الأول"]
  python3 build.py --subject physics --blank --out فارغة.pdf      # قالب فارغ
  python3 build.py --all-blank --outdir out                       # قوالب كل المواد فارغة
الفاصل بين الصفحات داخل ملف المحتوى:  <!--page-->
المتطلبات: python3 و playwright (chromium)."""
import argparse, base64, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = os.path.join(HERE, '..', '..', 'logo.png')
CSS = open(os.path.join(HERE, 'style.css'), encoding='utf-8').read()
SUBJ = json.load(open(os.path.join(HERE, 'subjects.json'), encoding='utf-8'))
BRAND_CSS = '.brand{display:flex;align-items:center;gap:2.6mm;direction:ltr}.brand .bn{direction:rtl;text-align:left;line-height:1.15}.bn i{display:block;font-style:normal;font-family:"DejaVu Sans Condensed","DejaVu Sans",sans-serif;font-weight:700;font-size:4.3mm;color:#eaf4ff;text-align:left;direction:rtl}.bn u{display:block;text-decoration:none;direction:ltr;font-family:"DejaVu Sans",sans-serif;font-size:1.9mm;letter-spacing:.75mm;color:#65e5d2;margin-top:.7mm;font-weight:700}\n'

def theme_css(h):
    return f'''
:root{{--sd:color-mix(in srgb,hsl({h} 70% 50%) 48%,#0a1a33);--sa:hsl({h} 70% 62%);--sm:hsl({h} 70% 50%);--st:hsl({h} 75% 34%);--sl:hsl({h} 80% 72%)}}
.page{{background:linear-gradient(90deg,#0b2038 0%,#0a1a33 38%,var(--sd) 100%)!important}}
.page:before{{background:radial-gradient(55% 30% at 12% 0%,rgba(101,229,210,.22),transparent),radial-gradient(60% 32% at 92% 100%,hsl({h} 70% 50% / .18),transparent),radial-gradient(50% 25% at 95% 0%,hsl({h} 70% 50% / .14),transparent)!important}}
.top span{{color:var(--sl)!important}}
h2:before{{background:var(--sm)!important}}
.tag{{border-color:var(--sm)!important;color:var(--st)!important}}
.foot b{{color:var(--sl)!important}}
.wm div{{color:var(--sd)!important}}
'''

def frame_svg(h):
    return (f'<svg style="position:absolute;inset:0;width:210mm;height:297mm" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg"><defs>'
            f'<linearGradient id="fg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="210" y2="0"><stop offset="0" stop-color="#65e5d2" stop-opacity=".7"/>'
            f'<stop offset="1" stop-color="hsl({h} 70% 62%)" stop-opacity=".8"/></linearGradient></defs>'
            f'<rect x="2.2" y="2.2" width="205.6" height="292.6" rx="4" fill="none" stroke="url(#fg)" stroke-width=".35"/></svg>')

def build_html(subject, pages, sub, title=None):
    S = SUBJ[subject]; h = S['h']
    logo = 'data:image/png;base64,' + base64.b64encode(open(LOGO, 'rb').read()).decode()
    title = title or ('ملخص ' + S['name'])
    out = []
    for i, body in enumerate(pages, 1):
        out.append(f'''<div class="page">{frame_svg(h)}
<div class="top"><div><b>{title}</b><span>{sub}</span></div><div class="brand"><img src="{logo}"><div class="bn"><i>السادس AI</i><u>ALSADS · AI</u></div></div></div>
<div class="sheet"><div class="wm"><img src="{logo}"><div>السادس AI</div></div><div class="in">{body}</div></div>
<div class="foot"><span style="direction:ltr">@alsads_ai</span><span>صفحة {i}</span><b>السادس AI</b></div></div>''')
    return f'<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><style>{CSS}\n{BRAND_CSS}{theme_css(h)}</style><body>{"".join(out)}</body></html>'

def render(html, out):
    from playwright.sync_api import sync_playwright
    tmp = out + '.tmp.html'
    open(tmp, 'w', encoding='utf-8').write(html)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 794, 'height': 1123})
        pg.goto('file://' + os.path.abspath(tmp)); pg.wait_for_timeout(400)
        over = pg.evaluate('''()=>[...document.querySelectorAll('.sheet')].map((s,i)=>Math.round(s.querySelector('.in').getBoundingClientRect().bottom-s.getBoundingClientRect().bottom)).map((d,i)=>d>0?[i+1,d]:null).filter(Boolean)''')
        pg.pdf(path=out, width='210mm', height='297mm', print_background=True); b.close()
    os.remove(tmp)
    for n, d in over: print(f'تنبيه: محتوى الصفحة {n} يزيد عن الورقة بمقدار {d}px، قسّمه بفاصل <!--page-->', file=sys.stderr)

def main():
    a = argparse.ArgumentParser(); a.add_argument('--subject'); a.add_argument('--body'); a.add_argument('--out')
    a.add_argument('--sub', default='السادس العلمي'); a.add_argument('--title'); a.add_argument('--blank', action='store_true')
    a.add_argument('--all-blank', action='store_true'); a.add_argument('--outdir', default='.')
    r = a.parse_args()
    if r.all_blank:
        os.makedirs(r.outdir, exist_ok=True)
        for k in SUBJ: render(build_html(k, [''], r.sub), os.path.join(r.outdir, f'قالب-{SUBJ[k]["name"]}.pdf'))
        return
    if not r.subject or r.subject not in SUBJ or not r.out: a.error('--subject (' + ','.join(SUBJ) + ') و --out مطلوبان')
    pages = [''] if r.blank else [x.strip() for x in open(r.body, encoding='utf-8').read().split('<!--page-->')]
    pages = ['<div class="in-fix"></div>' if not p else p for p in pages]
    render(build_html(r.subject, pages, r.sub, r.title), r.out)
if __name__ == '__main__': main()
