"""Report likely UI defects in the hosted preview. Findings need visual review."""
import argparse
import json
from workspace_index import ROUTES

from browser_smoke import run_preview
from development import CHECK, preview



# Conservative geometry heuristics. Ignore hidden elements and measure opaque
# surfaces only, since computed CSS cannot resolve text against illustrations.
SCAN = """() => {
  const findings = [];
  const identify = e => e.id ? '#'+e.id : e.localName+'.'+[...e.classList].join('.');
  const report = (kind,e,detail) => findings.push([kind,identify(e),detail]);
  const root=document.documentElement;
  if(root.scrollWidth>root.clientWidth+2) report('page overflow',root,root.scrollWidth-root.clientWidth);
  const rgb = s => s.startsWith('rgb(') ? s.match(/[0-9.]+/g).map(Number) : null;
  const lum = c => c.reduce((sum,n,i)=>{
    n/=255;
    return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  },0);
  const controls='button,a.button,summary,select,input:not([type=checkbox],[type=radio],[type=hidden])';
  const rects=[];
  for(const e of document.querySelectorAll('main:not([hidden]) *, .routes *')){
    const r=e.getBoundingClientRect();
    if(!r.width || !r.height || e.closest('.sr-only,[hidden],template,svg,dialog:not([open])')) continue;
    const s=getComputedStyle(e);
    if(s.visibility!=='visible'||s.opacity==='0') continue;
    if(e.matches(controls)){
      if(!e.disabled && (r.width<43.9||r.height<43.9))
        report('small target',e,[Math.round(r.width),Math.round(r.height)]);
      if(!e.matches('input,select') && (e.scrollWidth>e.clientWidth+2 || e.scrollHeight>e.clientHeight+2))
        report('clipping',e,[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
      if(r.bottom>0 && r.top<innerHeight && r.right>0 && r.left<innerWidth){
        for(const [other,b] of rects){
          const x=Math.max(b.left,r.left),y=Math.max(b.top,r.top);
          if(Math.min(b.right,r.right)-x<5 || Math.min(b.bottom,r.bottom)-y<5 || other.contains(e)) continue;
          const stack=document.elementsFromPoint(x+2,y+2);
          if(stack.includes(e)&&stack.includes(other)) report('overlap',e,identify(other));
        }
        rects.push([e,r]);
      }
    }
    if(!e.children.length && !e.textContent.trim() && r.height>innerHeight*.45 &&
       !e.matches('img,canvas,textarea,video,iframe,select,input,.print-boundary') && s.backgroundImage==='none')
      report('large empty area',e,Math.round(r.height));
    if(e.disabled || ![...e.childNodes].some(n=>n.nodeType===3 && n.textContent.trim())) continue;
    const fg=rgb(s.color);
    if(!fg) continue;
    for(let p=e;p;p=p.parentElement){
      const style=getComputedStyle(p);
      if(style.backgroundImage!=='none'||style.opacity!=='1') break;
      const bg=rgb(style.backgroundColor);
      if(!bg){
        if(style.backgroundColor!=='rgba(0, 0, 0, 0)') break;
        continue;
      }
      const a=lum(fg),b=lum(bg),size=parseFloat(s.fontSize);
      const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      if(ratio<(size>=24 || (size>=18.67&&Number(s.fontWeight)>=700)?3:4.5))
        report('contrast',e,ratio.toFixed(2));
      break;
    }
  }
  return findings;
}"""


def inspect(page, route, width, scale, findings):
    for kind, selector, detail in page.evaluate(SCAN):
        findings.append(dict(route=route, width=width, scale=scale, kind=kind,
                             selector=selector, detail=detail))


def report(findings):
    target = CHECK / 'ui-audit.json'
    target.write_text(json.dumps(findings, indent=2))
    unique = {(f['route'], f['kind'], f['selector']): f for f in findings}
    print(f'UI audit · {len(unique)} distinct findings · {target}')
    for row in list(unique.values())[:10]:
        print(row['route'], row['width'], row['scale'], row['kind'], row['selector'], row['detail'])


def audit(page, routes):
    from playwright.sync_api import expect
    findings = []
    for width, height, scale in [(320,568,100), (320,800,200), (768,1024,100), (1024,768,100)]:
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate('s=>document.documentElement.style.fontSize=s+"%"', scale)
        for route in routes:
            page.evaluate('r=>location.hash=r', route)
            expect(page.locator('#nav-'+route)).to_have_attribute('aria-current', 'page')
            page.evaluate('()=>document.fonts.ready.then(()=>new Promise(requestAnimationFrame))')
            inspect(page, route, width, scale, findings)
    report(findings)


def self_test(page):
    page.set_content("""<main style="background:white;color:black">
      <button id="tiny" style="width:30px;height:25px">X</button>
      <p style="color:#eee">Faint text</p>
      <div style="height:500px"></div><div style="width:200vw">Wide</div>
      <button style="position:fixed;top:50px;left:5px;width:90px;height:50px;overflow:hidden;white-space:nowrap">Long clipped control label</button>
      <button style="position:fixed;top:50px;left:45px;width:90px;height:50px">Overlap</button>
    </main>""")
    kinds = {item[0] for item in page.evaluate(SCAN)}
    missing = {'small target','contrast','overlap','clipping','large empty area','page overflow'} - kinds
    if missing:
        raise ValueError(f'Missed audit fixtures {missing}')
    print('Detected all six UI defect fixtures')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--self-test', action='store_true')
    parser.add_argument('--routes', nargs='+', choices=ROUTES, default=ROUTES)
    args = parser.parse_args()
    if args.self_test:
        from playwright.sync_api import sync_playwright
        from shutil import which
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=which('chromium') or which('google-chrome'))
            self_test(browser.new_page())
            browser.close()
    else:
        run_preview(preview(), lambda page: audit(page, args.routes))
