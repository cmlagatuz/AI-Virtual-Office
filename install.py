"""Offline, non-overwriting template installer. Dry run by default."""
from pathlib import Path
import argparse, shutil, sys

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--target', required=True, type=Path)
    parser.add_argument('--apply', action='store_true')
    parser.add_argument('--skip-conflicts', action='store_true')
    args = parser.parse_args()
    source = Path(__file__).resolve().parent / 'repo-template'
    target = args.target.expanduser().resolve()
    if not source.is_dir():
        parser.error('repo-template is missing')
    if target == source or source in target.parents or target in source.parents:
        parser.error('choose a project directory separate from the extracted kit')
    if target.exists() and not target.is_dir():
        parser.error('target is not a directory')
    pending, conflicts, identical = [], [], []
    for src in sorted(source.rglob('*')):
        if not src.is_file():
            continue
        rel = src.relative_to(source)
        dest = target / rel
        if any(p.is_symlink() for p in (dest, *dest.parents) if p != target.parent):
            conflicts.append((rel, 'symlink path')); continue
        if any(p.exists() and not p.is_dir() for p in dest.parents if p != dest):
            conflicts.append((rel, 'parent is not a directory')); continue
        if dest.exists():
            if dest.is_file() and src.read_bytes() == dest.read_bytes(): identical.append(rel)
            else: conflicts.append((rel, 'existing different file or directory'))
        else: pending.append((src, dest))
    for _, dest in pending: print('ADD', dest.relative_to(target))
    for rel in identical: print('UNCHANGED', rel)
    for rel, why in conflicts: print('CONFLICT', rel, '-', why)
    print(f'{len(pending)} new, {len(identical)} identical, {len(conflicts)} conflicts')
    if not args.apply:
        print('Dry run: no files changed. Use --apply after review.'); return 0
    if conflicts and not args.skip_conflicts:
        print('Stopped without changes. Merge conflicts manually or explicitly use --skip-conflicts.'); return 2
    for src, dest in pending:
        dest.parent.mkdir(parents=True, exist_ok=True)
        # Exclusive create prevents overwriting even if destination appeared after preflight.
        with src.open('rb') as inp, dest.open('xb') as out:
            shutil.copyfileobj(inp, out)
    print('Copied new files only. Review git diff/status before committing.')
    return 0

if __name__ == '__main__':
    sys.exit(main())
