#!/usr/bin/env python3
"""Rebuild shell/galvure-lab-shell.html from src/ (css, body, shell.js, blank-tool.js, logos). Run after editing anything in src/, then rebuild each tool with new-tool.py."""
import os
h=os.path.dirname(os.path.abspath(__file__));r=lambda p:open(os.path.join(h,p),encoding='utf-8').read()
body=r('src/body.html').replace('@@LOGOW@@',r('src/logo-white.b64').strip()).replace('@@LOGOR@@',r('src/logo-red.b64').strip())
html='<!DOCTYPE html>\n<html lang="en" data-theme="dark">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">\n<meta name="theme-color" content="#0B0D10">\n<meta name="color-scheme" content="dark light">\n<title>GALVURE Lab</title>\n<style>\n'+r('src/shell.css')+'\n</style>\n</head>\n<body>\n'+body+'<script>\n'+r('src/blank-tool.js').strip()+'\n\n'+r('src/shell.js').replace('/*@@MODULES@@*/',r('src/mod-controls.js')+'\n'+r('src/mod-curves.js')).replace('/*@@WORKSPACE@@*/',r('src/mod-workspace.js'))+'\n</script>\n</body>\n</html>\n'
open(os.path.join(h,'shell','galvure-lab-shell.html'),'w',encoding='utf-8').write(html);print('shell built',len(html))
