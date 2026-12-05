#!/usr/bin/env python3
"""Mandatory icon acceptance; central Nexus implementation, fail closed."""
import os,pathlib,subprocess,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
NEXUS=pathlib.Path(os.environ.get('CORTEX_NEXUS_ROOT',str(pathlib.Path.home()/'Cortex/Nexus')))
guard=NEXUS/'tools/app-verteilung/icon_guard.py'
if not guard.is_file():raise SystemExit('Icon-Abnahme blockiert: Nexus icon_guard.py fehlt (ICONQR1).')
args=sys.argv[1:]
if args==['--source']:
 import json
 config=json.loads((ROOT/'brand/icons.json').read_text())
 args=[str(ROOT/g['directory']/n) for g in config['groups'] for n in ('icon.icns','icon-dark.icns')]
if not args:raise SystemExit('Icon-Abnahme braucht fertige Bundle-Pfade oder --source.')
raise SystemExit(subprocess.run([sys.executable,str(guard),*args],stdin=subprocess.DEVNULL).returncode)
