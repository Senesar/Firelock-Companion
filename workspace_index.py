"""Build a local source and test lookup and plan focused browser coverage."""
from collections import defaultdict
import json
import re
from development import ROOT, CHECK

ROUTES = 'home builder scenarios print assistant reference maps settings'.split()
# This is a coverage policy. Inferred function calls are lookup hints only.
GROUPS = {
    'builder print': 'army army-qr catalog lists unit-record',
    'print builder': 'layout preview print-review packet cutting pdf token-picker token-print workshop',
    'assistant scenarios': 'game-night session-library guided-setup dashboard',
    'scenarios assistant maps builder print': 'scenarios missions',
    'maps': 'map-editor map-tools map-output map-vector map-import map-model book-pages',
    'reference assistant': 'reference combat quick-find',
}
COVERAGE = {f'src/{name}.js': routes.split() for routes, names in GROUPS.items() for name in names.split()}


def plan(paths):
    routes = set()
    for path in paths:
        routes.update(COVERAGE.get(path, ROUTES))
    return [r for r in ROUTES if r in routes], paths != {'src/style.css'}


def refresh():
    sources = {p.name: p.read_text() for p in sorted((ROOT / 'src').glob('*.js'))}
    owners = defaultdict(set)
    for name, source in sources.items():
        for symbol in re.findall(r'^(?:async )?function (\w+)\(', source, re.M):
            owners[symbol].add(name)
    tests = {p: (ROOT / p).read_text().splitlines() for p in
             ('test.cjs', 'browser_checks.py', 'browser_smoke.py')}
    modules = {}
    for name, source in sources.items():
        calls = set(re.findall(r'\b(\w+)\s*\(', source))
        dependencies = {owner for call in calls for owner in owners.get(call, ())} - {name}
        symbols = {key for key, files in owners.items() if name in files}
        symbols.update(re.findall(r"control\(['\"]([\w-]+)['\"]\)", source))
        locations = {}
        if symbols:
            pattern = re.compile(r'\b(?:'+'|'.join(map(re.escape, sorted(symbols)))+r')\b')
            for file, lines in tests.items():
                hits = [n for n, line in enumerate(lines, 1) if pattern.search(line)]
                if hits:
                    locations[file] = hits[:5]
        modules[name] = dict(routes=COVERAGE.get('src/'+name, ['shared']),
                             calls=sorted(dependencies), tests=locations)
    guide = (ROOT / 'TESTING.md').read_text().split('## Workspace lookup')[-1].split('## ')[0]
    index = dict(queue=(ROOT / 'PROGRESS.md').read_text(), lookup=guide.strip(), modules=modules)
    CHECK.mkdir(exist_ok=True)
    target = CHECK / 'index.json'
    data = json.dumps(index, ensure_ascii=False, sort_keys=True)
    if not target.exists() or target.read_text() != data:
        target.write_text(data)
    return modules


if __name__ == '__main__':
    import sys
    modules = refresh()
    if sys.argv[1:]:
        for name in sys.argv[1:]:
            print(name, modules[name])
    else:
        print(len(modules), 'modules · check/index.json')
