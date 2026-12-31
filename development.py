"""Local checks. Release builds always use the clean packaging path."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from subprocess import run, check_output, STDOUT, CalledProcessError
import json
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
CHECK = ROOT / 'check'


def logged(label, command):
    CHECK.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=CHECK, prefix=label+'-', suffix='.log', delete=False) as log:
        result = run(command, cwd=ROOT, stdout=log, stderr=STDOUT)
    if result.returncode:
        lines = Path(log.name).read_text(errors='replace').splitlines()
        print('\n'.join(line[:300] for line in lines[-12:]), file=sys.stderr)
        raise SystemExit(f'FAIL {label} · {log.name}')
    print(f'PASS {label} · {log.name}', flush=True)


def changed_files(base):
    def git(*args):
        return check_output(['git', *args], cwd=ROOT).decode().rstrip('\0').split('\0')
    try:
        tracked = git('diff', '--name-only', '--no-renames', '-z', base, '--')
    except CalledProcessError:
        if base != 'develop':
            raise
        print('No local develop branch, checking all tracked sources')
        tracked = git('ls-files', '-z')
    return {ROOT / name for name in tracked + git('ls-files', '--others', '--exclude-standard', '-z') if name}


def syntax(path):
    if not path.is_file():
        return
    if path.suffix in ('.js', '.cjs', '.mjs'):
        run(['node', '--check', str(path)], check=True)
    elif path.suffix == '.py':
        compile(path.read_bytes(), str(path), 'exec')
    elif path.suffix == '.json':
        json.loads(path.read_bytes())


def quick(base):
    files = changed_files(base)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(syntax, sorted(files)))
    print(f'Quick scan · {len(files)} changed paths · JS, Python and JSON syntax')


def preview(metrics=None):
    from prepare import restore
    from build import build
    restore()
    folder = CHECK / 'web'
    counts = build(folder, preview=True)
    if metrics is not None:
        metrics.update(counts)
    return folder


def standard(browser, routes=(), node_suite=True, metrics=None):
    folder = preview(metrics)
    with ThreadPoolExecutor(max_workers=2) as pool:
        if node_suite:
            node = pool.submit(logged, 'hosted', ['node', 'test.cjs', str(folder / 'index.html')])
        if browser:
            logged('browser', [sys.executable, 'browser_smoke.py', str(folder), *routes])
            findings = json.loads((CHECK / 'ui-audit.json').read_text())
            if findings:
                print(f'Review {len(findings)} UI observations in check/ui-audit.json')
        if node_suite:
            node.result()
