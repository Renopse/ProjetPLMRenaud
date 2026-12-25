#!/usr/bin/env python3
"""Assemble le jeu en ligne Sweet Valley (un seul fichier HTML) à partir de src/.
Usage : python3 sweet-valley/build.py [sortie]   (défaut : docs/index.html à la racine du dépôt)"""
import os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, 'src')
tpl = open(os.path.join(src, 'template.html'), encoding='utf-8').read()
html = re.sub(r'/\*@@([\w.]+)@@\*/', lambda m: open(os.path.join(src, m.group(1)), encoding='utf-8').read(), tpl)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'docs', 'index.html')
open(out, 'w', encoding='utf-8').write(html)
print(out, len(html), 'octets')
