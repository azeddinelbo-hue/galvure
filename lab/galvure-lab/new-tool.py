#!/usr/bin/env python3
"""Build a GALVURE Lab tool: swap the TOOL block of the shell for your own.
usage: python3 -I new-tool.py <your-tool.js> <out-folder>/<tool-name>.html
The js file holds only the block between /* ==== TOOL:BEGIN ==== */ and /* ==== TOOL:END ==== */ (markers included).
Fonts are copied next to the output. Run again after every edit: the shell is never edited by hand inside a tool."""
import sys,re,os,shutil
here=os.path.dirname(os.path.abspath(__file__))
shell=open(os.path.join(here,'shell','galvure-lab-shell.html'),encoding='utf-8').read()
tool=open(sys.argv[1],encoding='utf-8').read().strip()
a=shell.index('/* ==== TOOL:BEGIN'); b=shell.index('/* ==== TOOL:END ==== */')+len('/* ==== TOOL:END ==== */')
out=shell[:a]+tool+shell[b:]
if 'id:' not in tool or 'render(' not in tool: sys.exit('tool block needs id and render()')
out=re.sub(r'<title>[^<]*</title>','<title>'+re.search(r"name:'([^']+)'",tool).group(1)+'</title>',out,count=1)
dst=sys.argv[2]; os.makedirs(os.path.dirname(os.path.abspath(dst)),exist_ok=True)
open(dst,'w',encoding='utf-8').write(out)
fd=os.path.join(os.path.dirname(os.path.abspath(dst)),'fonts'); os.makedirs(fd,exist_ok=True)
for f in os.listdir(os.path.join(here,'shell','fonts')): shutil.copy(os.path.join(here,'shell','fonts',f),fd)
ld=os.path.join(os.path.dirname(os.path.abspath(dst)),'lib')
if os.path.isdir(os.path.join(here,'shell','lib')):
    shutil.copytree(os.path.join(here,'shell','lib'),ld,dirs_exist_ok=True)
print('built',dst,len(out),'bytes')
