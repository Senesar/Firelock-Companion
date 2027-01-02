"""Build both Firelock distributions from one validated catalog. Python 3.10+."""
import argparse
import os
import subprocess
from web_bundle import web_files
from pdf_assets import renderer_files
import base64
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
MODULES = ('layout', 'assets', 'token-print', 'pdf', 'storage', 'roster', 'force-rules', 'army', 'army-qr', 'lists', 'catalog', 'unit-record',
           'preview', 'token-picker', 'workshop', 'print-review', 'packet', 'cutting', 'download', 'scenarios', 'interface', 'choice-search', 'quick-find', 'combat', 'reference', 'missions', 'session', 'logistics', 'players', 'fire-schedule', 'session-library', 'command', 'reinforcements', 'objectives', 'guided-setup', 'game-night', 'dashboard', 'map-model', 'map-output', 'map-import', 'book-pages', 'map-tools', 'map-vector', 'deployment', 'map-editor', 'offline', 'backup', 'startup')


def read_data(name):
    return json.loads((ROOT / 'data' / (name + '.json')).read_text('utf8'))


def unique(values, description):
    seen = set()
    for value in values:
        if not value or value in seen:
            raise ValueError(f'Invalid or duplicate {description}: {value!r}')
        seen.add(value)
    return seen


def add_immortals(tiles, profiles, purchases):
    """FM 100-1-AP p. 28. Inherit equipment and both art choices from the base team."""
    originals = {t['id']: t for t in tiles}
    for option in purchases:
        base = originals[option['base']]
        team = profiles[base['faction']]
        card = team[base['name']]
        name = option['name']
        if name in team or not re.search(r'Q\d+', card['stats']):
            raise ValueError(f'Invalid Immortal purchase {name}')
        stats = re.sub(r'Q(\d+)', lambda m: 'Q'+str(int(m[1])+1), card['stats'], count=1)
        traits, *equipment = card['lines']
        if 'mandate' in option:
            # Kin Lam replaces the Political Officers rating. It is still not a TACOM.
            traits = traits.replace('Mandate (3)', f"Mandate ({option['mandate']})")
        team[name] = dict(card, stats=stats, tags=card['tags']+['Fearless', 'Immortals'],
                          lines=[traits+', Fearless, Immortals', *equipment],
                          source=card['source']+' + PDF p. 28')
        tiles.append(dict(base, id=base['id']+'-RN', name=name, points=option['points']))


def catalog(version, spec):
    # Dataset prefixes keep historical files stable when another release ships.
    if not re.fullmatch(r'\d+\.\d+\.\d+', version) or tuple(map(int, version.split('.'))) < (0, 9, 8):
        raise ValueError(f'Unsupported release {version}')
    def dataset(name):
        return read_data(spec['prefix'] + name)
    factions = spec['factions']
    game = dict(version=version, factions=factions)
    details = read_data(spec['supplement'])
    profiles = read_data(spec['profiles'])
    # Display art belongs to a profile, independent of print variants and saves.
    if 'illustrations' in spec:
        for faction, artwork in read_data(spec['illustrations']).items():
            for name, path in artwork.items():
                if not path.endswith('.webp') or name not in profiles.get(faction, {}):
                    raise ValueError(f'Invalid illustration for {faction} / {name}')
                profiles[faction][name]['illustrationUrl'] = path
    for faction, units in profiles.items():
        if faction not in factions:
            raise ValueError(f'Unknown faction {faction}')
        for name, profile in units.items():
            if not all(profile.get(k) for k in ('stats', 'category', 'source', 'role')):
                raise ValueError(f'Incomplete profile {name}')
    details['profiles'] = profiles
    for field in ('weapons', 'abilities', 'rules', 'terrain', 'provenance'):
        if not isinstance(details[field], dict):
            raise ValueError(f'Invalid {field} for {version}')
    unique((f['prefix'] for f in factions.values()), 'faction prefix')
    tiles = []
    for name in factions:
        for tile in dataset(name.lower().replace(' ', '-')):
            if tile['faction'] != name or tile['base'] not in (40, 60) or not tile['name']:
                raise ValueError(f'Invalid unit in {name}: {tile["id"]}')
            variants = [tile['booklet'], tile['alternate']] if 'alternate' in tile else [tile]
            for variant in variants:
                if not tile.get('proxy') and not (variant.get('artUrl') and variant.get('thumbUrl')):
                    raise ValueError(f'Missing artwork: {tile["id"]}')
            tiles.append(tile)
    if 'immortals' in spec:
        add_immortals(tiles, profiles, read_data(spec['immortals']))
    ids = unique((tile['id'] for tile in tiles), 'unit ID')
    presets = dataset('presets')
    unique((preset['id'] for preset in presets), 'scenario ID')
    for preset in presets:
        for side in ('blue', 'gray'):
            for key, count in preset[side]['units'].items():
                if key not in ids or type(count) is not int or count < 1:
                    raise ValueError(f'Invalid selection in {preset["id"]}: {key} x {count}')
    resources = dataset('resources')
    tokens = [item for group in ('pins', 'status', 'command', 'corpses', 'husks', 'emplacements')
              for item in resources[group]]
    unique((item['id'] for item in tokens), 'token ID')
    for token in tokens:
        if 'faction' in token and token['faction'] not in factions:
            raise ValueError(f'Unknown token faction: {token["id"]}')
    return dict(game=game, details=details, tiles=tiles, presets=presets, resources=resources)


def asset_paths(value):
    """Follow nested alternates, booklet art and label pages as well as units."""
    if isinstance(value, list):
        for item in value:
            yield from asset_paths(item)
    elif isinstance(value, dict):
        for key, item in value.items():
            if key in ('artUrl', 'thumbUrl', 'illustrationUrl'):
                yield item
            else:
                yield from asset_paths(item)


def write_entry(archive, name, content):
    # Fixed timestamps and sorted inputs keep repeated builds comparable.
    info = ZipInfo(name)
    if not name.endswith(('.jpg', '.webp')):
        info.compress_type = ZIP_DEFLATED
    archive.writestr(info, content)


def build(out, *, offline=False, preview=False):
    game = read_data('game')
    editions = {key: catalog(key, spec) for key, spec in game['rulesets'].items()}
    if game['version'] not in editions:
        raise ValueError('Default ruleset missing')
    data = dict(defaultVersion=game['version'], editions=editions, scenes=read_data('scenes'))
    paths = sorted(set(asset_paths(data)))
    for path in paths:
        if not re.fullmatch(r'assets/[a-f0-9]{24}\.(?:jpg|webp)', path):
            raise ValueError(path)
        content = (ROOT / path).read_bytes()
        if hashlib.sha256(content).hexdigest()[:24] != Path(path).stem:
            raise ValueError(f'Artwork checksum mismatch: {path}')
    out.mkdir(parents=True, exist_ok=True)
    base = 'Firelock_Builder_v' + game['builder'].replace('.', '_')
    renderer = dict(renderer_files(offline=offline))
    modules = ''.join(f'<script type="application/octet-stream" id="renderer-{name}">'
                      + base64.b64encode(content).decode('ascii') + '</script>'
                      for name, content in renderer.items())
    # Only the standalone file needs inline PDF.js. Keep licenses in both pages.
    deferred = {}
    hosted_sources = {}
    for name, content in renderer.items():
        if name.startswith('LICENSE'):
            continue
        suffix = 'wasm' if name.endswith('.wasm') else 'js'
        path = f'assets/{hashlib.sha256(content).hexdigest()[:24]}.{suffix}'
        deferred[path] = content
        hosted_sources[name] = path
    hosted_modules = ''.join(f'<script type="application/octet-stream" id="renderer-{name}">'
                             + (hosted_sources.get(name) or base64.b64encode(content).decode('ascii')) + '</script>'
                             for name, content in renderer.items())
    vendor = (ROOT / 'vendor/pdf-lib.js').read_text('utf8')
    # Pages builds independently of verify.py. Reject broken browser scripts
    # before packaging there too, while keeping local builds Python-only.
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        for name in MODULES:
            subprocess.run(['node', '--check', str(SRC / (name + '.js'))], check=True)
    scripts = [vendor, (ROOT / 'vendor/army-qr.js').read_text('utf8')] + [(SRC / (name + '.js')).read_text('utf8') for name in MODULES]
    payload = json.dumps(data, separators=(',', ':'), ensure_ascii=False).replace('<', r'\u003c')
    fields = dict(version=game['version'], builder=game['builder'],
                  styles=(SRC / 'style.css').read_text('utf8'),
                  data=f'<script type="application/json" id="standee-data">{payload}</script>',
                  scripts=modules+'\n'.join(f'<script>\n{s}\n</script>' for s in scripts))
    template = (SRC / 'index.html').read_text('utf8')
    # Identify the same sources in both packages without requiring a Git checkout.
    fields['fingerprint'] = hashlib.sha256((game['builder']+template+fields['styles']+fields['scripts']+payload).encode()).hexdigest()[:12]

    def render(assets, hosted=False):
        fields['revision'] = 'OFFLINE_BUILD_ID' if hosted else ''
        total = sum((ROOT / path).stat().st_size for path in paths) + sum(map(len, deferred.values()))
        fields['download'] = str(1 + total // 1000000)
        fields['install'] = ('<link rel="manifest" href="manifest.webmanifest">'
                             '<link rel="apple-touch-icon" href="field-192.png">'
                             '<meta name="theme-color" content="#17231e">'
                             '<script type="application/json" id="pack-files">' + json.dumps(paths + list(deferred)) + '</script>') if hosted else ''

        fields['assets'] = assets
        values = dict(fields)
        if hosted:
            values['scripts'] = hosted_modules + fields['scripts'][len(modules):]
        return re.sub(r'{{(\w+)}}', lambda match: values[match[1]], template)

    files = web_files(render('', True), (SRC / 'sw.js').read_bytes(), paths, ROOT, deferred)
    if preview:
        # Local iteration only. Compare bytes so edits and damaged cache entries
        # are detected even when timestamps and lengths are unchanged.
        changed = 0
        for name in [*files, *paths]:
            target = out / name
            content = files[name] if name in files else (ROOT / name).read_bytes()
            if target.is_file() and target.read_bytes() == content:
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content)
            changed += 1
        print(f'Web preview updated {changed} files')
        return dict(updated=changed, reused=len(files)+len(paths)-changed)

    with ZipFile(out / (base + '_Web.zip'), 'w') as archive:
        for name, data_file in files.items():
            write_entry(archive, name, data_file)
        for path in paths:
            write_entry(archive, path, (ROOT / path).read_bytes())
    embedded = '\n'.join(
        f'<script type="application/octet-stream" id="{path}">'
        + base64.b64encode((ROOT / path).read_bytes()).decode('ascii') + '</script>'
        for path in paths)
    with ZipFile(out / (base + '_Offline.zip'), 'w') as archive:
        write_entry(archive, base + '_Offline.html', render(embedded))
    with ZipFile(out / (base + '_Source.zip'), 'w') as archive:
        for name, data_file in renderer.items():
            write_entry(archive, '.pdfjs/' + name, data_file)
        for folder in ('src', 'vendor', 'data'):
            for file in sorted((ROOT / folder).iterdir()):
                write_entry(archive, file.relative_to(ROOT).as_posix(), file.read_bytes())
        for path in paths + ['build.py', 'pdf_assets.py', 'web_bundle.py', 'test.cjs', 'browser_checks.py',
                             'ARCHIVE_PROGRESS.md', 'ARCHIVE_ROADMAP.md', 'ARCHIVE_DESIGN_DECISIONS.md', 'ARCHIVE_UI_REVIEW.md',
                             'FEATURE_PARITY.md', 'UI_REVIEW.md', 'fixtures/v10-backup.json', 'benchmark-layout.cjs',
                             'README.md', 'AGENTS.md', 'DESIGN_SYSTEM.md', 'DESIGN_DECISIONS.md', 'AUDIT.md', 'PROGRESS.md', 'CHANGELOG.md', 'ROADMAP.md',
                             'ARCHITECTURE.md', 'SCOPE.md', 'TESTING.md', 'GAME_DATA.md']:
            write_entry(archive, path, (ROOT / path).read_bytes())
    print(base, sum(len(edition['tiles']) for edition in editions.values()), 'units,', len(paths), 'unique assets')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=ROOT / 'dist')
    parser.add_argument('--offline', action='store_true', help='Require the bundled PDF renderer cache without downloading')
    args = parser.parse_args()
    build(args.out, offline=args.offline)
