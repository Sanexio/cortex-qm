#!/usr/bin/env python3
"""Wrap the project's Tauri build and inspect the finished macOS bundle."""
import os,pathlib,subprocess,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
args=sys.argv[1:]
def run(cmd):
 return subprocess.run(cmd,stdin=subprocess.DEVNULL).returncode
building='build' in args
if building:
 rc=run([sys.executable,str(ROOT/'tools/icon_abnahme.py'),'--source'])
 if rc:raise SystemExit(rc)
rc=run(['tauri',*args])
if rc or not building or sys.platform!='darwin':raise SystemExit(rc)
search=[pathlib.Path(os.environ['CARGO_TARGET_DIR'])] if os.environ.get('CARGO_TARGET_DIR') else [ROOT/'src-tauri/target',ROOT/'app/src-tauri/target',ROOT/'tauri/src-tauri/target',ROOT/'tauri/target']
bundles=sorted({p for base in search if base.exists() for p in base.glob('**/release/bundle/macos/*.app')})
if not bundles:raise SystemExit('Icon-Abnahme blockiert: fertiges macOS-Bundle fehlt.')
raise SystemExit(run([sys.executable,str(ROOT/'tools/icon_abnahme.py'),*[str(p) for p in bundles]]))
