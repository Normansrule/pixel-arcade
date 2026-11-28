#!/usr/bin/env python3
"""Bundle the arcade into one self-contained file: dist/pixel-arcade.html"""
import re, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(os.path.dirname(HERE))  # paths below are relative to the repo root
subprocess.run([sys.executable, os.path.join(HERE, 'make_pwa.py')], check=True)
src = open('index.html', encoding='utf-8').read()
src = src.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + open('style.css', encoding='utf-8').read() + '</style>')
src = src.replace('<link rel="stylesheet" href="shell.css">', '<style>\n' + open('shell.css', encoding='utf-8').read() + '</style>')
src = re.sub(r'<script src="([^"]+)"></script>', lambda m: '<script>\n' + open(m.group(1), encoding='utf-8').read() + '</script>', src)
import base64
if os.path.exists('docs/kart.png'):
    src = src.replace('src="docs/kart.png"', 'src="data:image/png;base64,' + base64.b64encode(open('docs/kart.png','rb').read()).decode() + '"')
src = src.replace('href="kart/"', 'href="https://normansrule.github.io/pixel-arcade/kart/"')
# full-3D cabinets live in their own folders; point the single-file build at the live site
BASE = 'https://normansrule.github.io/pixel-arcade/'
src = re.sub(r"href:'([a-z0-9]+/)'", lambda m: "href:'" + BASE + m.group(1) + "'", src)
src = re.sub(r"img:'(docs/(?:cards/)?[a-z0-9]+\.(?:png|jpg))'", lambda m: "img:'" + BASE + m.group(1) + "'", src)
src = re.sub(r'href="([a-z0-9]+)/"', lambda m: 'href="' + BASE + m.group(1) + '/"', src)
src = re.sub(r'url\((docs/[a-z0-9]+\.png)\)', lambda m: 'url(' + BASE + m.group(1) + ')', src)
src = re.sub(r'src="(docs/[a-z0-9]+\.png)"', lambda m: 'src="' + BASE + m.group(1) + '"', src)
src = src.replace('href="fonts/fonts.css"', 'href="' + BASE + 'fonts/fonts.css"')
src = src.replace("im.src='docs/thumbs/'", "im.src='" + BASE + "docs/thumbs/'")
src = src.replace("querySelector('img').src='docs/thumbs/'", "querySelector('img').src='" + BASE + "docs/thumbs/'")  # filmstrip frames
os.makedirs('dist', exist_ok=True)
open('dist/pixel-arcade.html', 'w', encoding='utf-8').write(src)
print('dist/pixel-arcade.html', len(src) // 1024, 'KB')
