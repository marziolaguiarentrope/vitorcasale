"""Original lightweight SVG illustrations; no remote imagery or runtime canvas."""
from pathlib import Path
from math import sin, cos, pi

ASSETS = Path(__file__).resolve().parent.parent / 'assets'

def save(name, body, defs='', bg='#e6e3d9'):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 590" fill="none">
    <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="{bg}"/><stop offset="1" stop-color="{bg}"/></linearGradient><filter id="shadow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="17"/></filter><linearGradient id="stone" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fcf6e9"/><stop offset=".45" stop-color="#ddd3bb"/><stop offset="1" stop-color="#a69a7a"/></linearGradient><radialGradient id="pearl" cx=".3" cy=".25" r=".8"><stop stop-color="#fff9e9"/><stop offset=".5" stop-color="#e4d9c1"/><stop offset="1" stop-color="#a89d83"/></radialGradient>{defs}</defs>
    <path fill="url(#paper)" d="M0 0h900v590H0z"/>{body}</svg>'''
    (ASSETS / (name + '.svg')).write_text(svg, encoding='utf-8')

def hero():
    paths = []
    for k in range(80):
        v = k / 80 * 2 * pi
        points = []
        for j in range(241):
            u = j / 240 * 2 * pi
            # Twisted ribbon-like torus, projected from 3D.
            r = 57 * cos(v + u)
            x = (164 + r) * cos(u)
            y = (164 + r) * sin(u)
            z = 78 * sin(v + u)
            y, z = y * cos(.88) - z * sin(.88), y * sin(.88) + z * cos(.88)
            x, z = x * cos(.25) + z * sin(.25), -x * sin(.25) + z * cos(.25)
            x, y = x * cos(-.45) - y * sin(-.45), x * sin(-.45) + y * cos(-.45)
            perspective = 900 / (900 - z)
            points.append((320 + x * 1.14 * perspective, 318 + y * 1.45 * perspective))
        d = 'M' + ' '.join(f'{x:.1f},{y:.1f}' for x,y in points) + 'Z'
        opacity = .3 + .55 * ((sin(v) + 1) / 2)
        width = .65 if k % 4 else 1.1
        paths.append(f'<path d="{d}" stroke="url(#ribbon)" stroke-width="{width}" opacity="{opacity:.2f}"/>')
    art = ''.join(paths)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 660" fill="none"><defs>
      <radialGradient id="halo"><stop stop-color="#8e7752" stop-opacity=".19"/><stop offset="1" stop-color="#12322e" stop-opacity="0"/></radialGradient>
      <radialGradient id="core"><stop stop-color="#9a865c" stop-opacity=".12"/><stop offset="1" stop-color="#132d29" stop-opacity="0"/></radialGradient>
      <linearGradient id="ribbon" x1="120" y1="100" x2="490" y2="530" gradientUnits="userSpaceOnUse"><stop stop-color="#667f73" stop-opacity=".4"/><stop offset=".26" stop-color="#bca982"/><stop offset=".45" stop-color="#f5d7a7"/><stop offset=".61" stop-color="#a58c64"/><stop offset=".8" stop-color="#547267"/><stop offset="1" stop-color="#bfa37b" stop-opacity=".6"/></linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="9"/></filter>
    </defs><ellipse cx="330" cy="330" rx="310" ry="300" fill="url(#halo)"/><ellipse cx="330" cy="310" rx="205" ry="230" fill="url(#core)"/>
    <g opacity=".23" filter="url(#blur)">{''.join(paths[::10])}</g>
    {art}
    <g stroke="#cbb58c" stroke-opacity=".18" stroke-width=".6"><path d="M32 155h18m-9-9v18M579 440h16m-8-8v16M105 514h12m-6-6v12"/><path d="M503 101h38M520 84v34" stroke-opacity=".1"/></g>
    <g fill="#d7c59d"><circle cx="127" cy="213" r="1" opacity=".5"/><circle cx="521" cy="164" r="1.2" opacity=".6"/><circle cx="486" cy="493" r="1" opacity=".4"/></g>
    </svg>'''
    (ASSETS / 'encontro.svg').write_text(svg, encoding='utf-8')

def blog_art():
    tangled = []
    for k in range(21):
        points = []
        for j in range(220):
            t=j/219
            x=130+640*t
            amp=120*(1-t)+10
            y=300+amp*sin(t*6*pi+k*.21)+35*cos(t*9*pi+k*.12)
            points.append(f'{x:.1f},{y:.1f}')
        tangled.append('<path d="M'+' '.join(points)+'" stroke="url(#thread)" stroke-width="1.4" opacity=".8"/>')
    save('art-ansiedade', '<circle cx="660" cy="170" r="180" fill="#b4bd9e" opacity=".03"/>'+''.join(tangled), '<linearGradient id="thread" x1="130" y1="300" x2="770" y2="300" gradientUnits="userSpaceOnUse"><stop stop-color="#8eaa96"/><stop offset=".5" stop-color="#dcc8a0"/><stop offset="1" stop-color="#f4dfb5"/></linearGradient>', '#1c3936')
    save('art-pausa', '''<ellipse cx="475" cy="470" rx="220" ry="25" fill="#79735d" opacity=".15" filter="url(#shadow)"/><path d="M200 330h500v118H200z" fill="url(#stone)"/><path d="m700 330 58-32v115l-58 35z" fill="#b5ab92"/><path d="m200 330 58-32h500l-58 32Z" fill="#e9e1cd"/><ellipse cx="455" cy="329" rx="89" ry="15" fill="#79735d" opacity=".2" filter="url(#shadow)"/><circle cx="450" cy="234" r="96" fill="url(#pearl)"/><path d="M110 448h680" stroke="#c9c4b4"/><circle cx="745" cy="130" r="40" stroke="#b4ad98" stroke-width=".8"/>''', bg='#e6e2d6')
    save('art-vinculos', '''<ellipse cx="450" cy="476" rx="210" ry="20" fill="#7f6850" opacity=".13" filter="url(#shadow)"/><circle cx="345" cy="292" r="156" fill="url(#left)" stroke="#9f8e73" stroke-opacity=".5"/><circle cx="555" cy="292" r="156" fill="url(#right)" stroke="#829583" stroke-opacity=".5"/><circle cx="345" cy="292" r="137" stroke="#fff7dc" stroke-opacity=".45"/><circle cx="555" cy="292" r="137" stroke="#f2f4dd" stroke-opacity=".45"/><path d="M450 100v390" stroke="#a79c7f" stroke-opacity=".4" stroke-dasharray="3 8"/>''', '<radialGradient id="left" cx=".3" cy=".2"><stop stop-color="#f7e6c6" stop-opacity=".8"/><stop offset="1" stop-color="#bdaa87" stop-opacity=".45"/></radialGradient><radialGradient id="right" cx=".3" cy=".2"><stop stop-color="#c4d0b8" stop-opacity=".85"/><stop offset="1" stop-color="#80967f" stop-opacity=".55"/></radialGradient>', '#dedfd2')
    save('art-tcc', '''<path d="m280 352 165-176 188 176H280Z" stroke="#9c8f72" stroke-width="1.3"/><path d="m280 352 165-176 188 176" stroke="#f8edc8" stroke-width="3" opacity=".3"/><ellipse cx="450" cy="474" rx="240" ry="23" fill="#4d5548" opacity=".14" filter="url(#shadow)"/><circle cx="445" cy="177" r="73" fill="url(#pearl)"/><rect x="210" y="292" width="140" height="140" rx="70" fill="url(#sage)"/><path d="m633 282 85 148H548Z" fill="url(#stone)"/><circle cx="445" cy="177" r="92" stroke="#7c8c7633"/>''', '<linearGradient id="sage"><stop stop-color="#a9b99a"/><stop offset="1" stop-color="#6c836d"/></linearGradient>', '#e5e7dc')
    save('art-encontro', '''<path d="M160 451V237a125 125 0 0 1 250 0v214Z" fill="url(#arch)"/><path d="M490 451V237a125 125 0 0 1 250 0v214Z" fill="url(#arch2)"/><path d="M184 451V237a101 101 0 0 1 202 0v214M514 451V237a101 101 0 0 1 202 0v214" stroke="#ded9bc" opacity=".5"/><path d="M110 453h680" stroke="#a7ae9633"/><ellipse cx="450" cy="461" rx="260" ry="15" fill="#000" opacity=".18" filter="url(#shadow)"/><path d="m410 450 80-80v80Z" fill="#e9d5a9" opacity=".1"/>''', '<linearGradient id="arch" x1=".2" y1="0" x2="1" y2="1"><stop stop-color="#c8bb94"/><stop offset="1" stop-color="#657a67"/></linearGradient><linearGradient id="arch2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8d9b7e"/><stop offset="1" stop-color="#bfb48f"/></linearGradient>', '#243c34')
    save('art-perspectiva', '''<path d="M0 590 570 0h190L190 590Z" fill="#f8edcf" opacity=".25"/><path d="M140 470V194h365v276H140Z" fill="#ccc3ac"/><path d="M178 470V230h288v240H178Z" fill="#e8e2d2"/><path d="M292 470V152h365v318H292Z" fill="#b5baa5"/><path d="M330 470V190h288v280H330Z" fill="#e1e3d5"/><path d="M446 470V111h305v359H446Z" fill="#96a28c"/><path d="M484 470V149h229v321H484Z" fill="#d6ddcc"/><path d="m484 470 229-321v321Z" fill="#f9efd1" opacity=".45"/><path d="m751 111 32-19v359l-32 19Z" fill="#778873"/><path d="M90 472h735" stroke="#a4ac95"/><circle cx="598" cy="338" r="48" fill="url(#pearl)"/>''', bg='#e6e2d6')

if __name__ == '__main__':
    hero()
    blog_art()
    print('Created 7 original SVG illustrations.')
