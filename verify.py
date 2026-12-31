"""Run the clean-checkout build and test the packaged outputs."""
from browser_checks import installed_browsers, check_browser
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from hashlib import sha256
import argparse
import base64
import os
import json
import re
import sys

ROOT = Path(__file__).resolve().parent


def check(*args):
    run(args, cwd=ROOT, check=True)


def jpeg_size(path):
    """Read baseline or progressive JPEG frame dimensions without a decoder."""
    data = path.read_bytes()
    offset = 2
    while data[offset:offset+1] == b'\xff':
        marker = data[offset+1]
        if marker in (0xc0, 0xc1, 0xc2):
            return (int.from_bytes(data[offset+7:offset+9], 'big'),
                    int.from_bytes(data[offset+5:offset+7], 'big'))
        if marker in (0xda, 0xd9):
            break
        offset += 2 + int.from_bytes(data[offset+2:offset+4], 'big')
    raise ValueError(f'No supported JPEG frame in {path}')


def check_artwork():
    from build import read_data, catalog
    for version, spec in read_data('game')['rulesets'].items():
        count = 0
        for tile in catalog(version, spec)['tiles']:
            if tile.get('proxy'):
                continue
            variants = [tile['alternate'], tile['booklet']] if 'alternate' in tile else [tile]
            for variant in variants:
                width, height = jpeg_size(ROOT / variant['artUrl'])
                # Allow raster rounding when checking the two faces and base.
                expected = (80 + tile['base']) / tile.get('baseWidth', 40)
                if abs(width / height / expected - 1) > .01:
                    raise ValueError(f"Check standee proportions for {tile['id']} {width}x{height}")
                count += 1
        print(f'Checked proportions of {count} standee images for {version}')


def archive_digest(path):
    # The standalone HTML is large. Compare archives without retaining either in memory.
    digest = sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            digest.update(block)
    return digest.hexdigest()


# Explicit allowlist. New files, renames out of scope and mixed changes run the full suite.
GUIDES = frozenset("""
AGENTS.md
ARCHITECTURE.md
ARCHIVE_DESIGN_DECISIONS.md
ARCHIVE_PROGRESS.md
ARCHIVE_ROADMAP.md
ARCHIVE_UI_REVIEW.md
AUDIT.md
CHANGELOG.md
DESIGN_DECISIONS.md
DESIGN_SYSTEM.md
FEATURE_PARITY.md
GAME_DATA.md
PROGRESS.md
README.md
ROADMAP.md
SCOPE.md
TESTING.md
UI_REVIEW.md
""".split())


def guides_only(base):
    if not re.fullmatch(r'[0-9a-f]{40}', base):
        return False
    result = run(['git', 'diff', '--no-renames', '--name-only', '-z', base, 'HEAD', '--'],
                 cwd=ROOT, stdout=-1)
    if result.returncode:
        return False
    paths = set(result.stdout.decode('utf8', 'replace').rstrip('\0').split('\0'))
    return paths <= GUIDES and all((ROOT / path).is_file() and not (ROOT / path).is_symlink()
                                   for path in paths)


def verify_docs(folder):
    for name in GUIDES:
        if not (folder / name).read_text('utf8').strip():
            raise ValueError(f'Empty guide: {name}')
    # README navigation uses plain English headings with unique anchors.
    guide = (folder / 'README.md').read_text('utf8')
    headings = re.findall(r'^#{1,6} (.+)$', guide, re.MULTILINE)
    anchors = {re.sub(r'[^a-z0-9 -]', '', title.lower()).replace(' ', '-') for title in headings}
    for anchor in re.findall(r'\]\(#([^)]+)\)', guide):
        if anchor not in anchors:
            raise ValueError(f'Missing README section: {anchor}')
    # Verify the documents players receive, including nested references.
    for doc in folder.glob('*.md'):
        for link in re.findall(r'\]\(([^)]+)\)', doc.read_text('utf8')):
            if link.startswith(('https://', 'http://', '#')):
                continue
            if not (folder / link.split('#')[0]).is_file():
                raise ValueError(f'Missing source archive link in {doc.name}: {link}')
    print('Checked documentation and local links')


def verify_rebuild(folder, prefix):
    """Catch missing files and accidental dependencies on the Git checkout."""
    verify_docs(folder)
    run([sys.executable, 'build.py', '--offline'], cwd=folder, check=True)
    for variant in ('Web', 'Offline', 'Source'):
        name = f'{prefix}_{variant}.zip'
        original = archive_digest(ROOT / 'dist' / name)
        rebuilt = archive_digest(folder / 'dist' / name)
        if original != rebuilt:
            raise ValueError(f'Offline rebuild differs from {name}')
        print(f'Reproducible {name} {original}')


def package_digests(entry, hosted, game):
    """Compare actual shipped bytes across the two packaging formats."""
    html = entry.read_bytes()
    identity = f"TACOM 198X {game['builder']} · Rules {game['version']} · Build ".encode()
    build = re.search(rb'<p id="build-info">' + re.escape(identity) + rb'([a-f0-9]{12})</p>', html)
    if not build:
        raise ValueError(f'Unexpected builder or rules version in {entry.name}')
    result = {'build-info': build[1]}
    for match in re.finditer(rb'<script type="application/octet-stream" id="([^"]+)">(.*?)</script>', html, re.S):
        name = match[1].decode('ascii')
        if name in result:
            raise ValueError(f'Duplicate resource {name}')
        body = match[2]
        # Hosted PDF modules are references. Licenses remain inline in both.
        if hosted and re.fullmatch(rb'assets/[0-9a-f]{24}\.(js|wasm)', body):
            data = (entry.parent / body.decode('ascii')).read_bytes()
        else:
            data = base64.b64decode(body, validate=True)
        result[name] = sha256(data).digest()
    if hosted:
        for path in (entry.parent / 'assets').iterdir():
            if path.suffix not in ('.jpg', '.webp'):
                continue
            result['assets/' + path.name] = sha256(path.read_bytes()).digest()
    for name, pattern in [('catalog', rb'<script type="application/json" id="standee-data">(.*?)</script>'),
                          ('scripts', rb'<script>(.*?)</script>'), ('styles', rb'<style>(.*?)</style>')]:
        blocks = [sha256(m[1]).digest() for m in re.finditer(pattern, html, re.S)]
        if not blocks:
            raise ValueError(f'Missing {name} in {entry.name}')
        result[name] = blocks
    return result


def verify(release=False):
    browsers = list(installed_browsers())
    missing = {'Chrome', 'Firefox'} - {family for family, _ in browsers}
    if release and missing:
        raise RuntimeError('Release checks require a working browser on PATH. Missing ' + ', '.join(sorted(missing)))
    check(sys.executable, 'prepare.py')
    check(sys.executable, 'build.py')
    check_artwork()
    game = json.loads((ROOT / 'data/game.json').read_text('utf8'))
    version = game['builder']
    prefix = 'Firelock_Builder_v' + version.replace('.', '_')
    web = None
    for variant in ('Web', 'Offline', 'Source'):
        name = f'{prefix}_{variant}'
        with TemporaryDirectory() as folder, ZipFile(ROOT / 'dist' / (name + '.zip')) as archive:
            if archive.testzip() is not None:
                raise ValueError(f'Corrupt archive: {name}')
            print('Package bytes', variant, 'zip', (ROOT / 'dist' / (name + '.zip')).stat().st_size,
                  'expanded', sum(item.file_size for item in archive.infolist()))
            archive.extractall(folder)
            if variant == 'Source':
                verify_rebuild(Path(folder), prefix)
                continue
            entry = 'index.html' if variant == 'Web' else name + '.html'
            packaged = package_digests(Path(folder) / entry, variant == 'Web', game)
            if variant == 'Web':
                web = packaged
            else:
                differences = sorted(k for k in web.keys() | packaged.keys() if web.get(k) != packaged.get(k))
                if differences:
                    raise ValueError('Hosted and offline content differs for ' + ', '.join(differences[:10]))
                print('Matched hosted and offline content', len(web), 'entries')
            from development import logged
            logged(variant, ['node', 'test.cjs', str(Path(folder) / entry)])
            for family, executable in browsers:
                check_browser(Path(folder) / entry, variant == 'Web', family, executable)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--quick', action='store_true', help='Changed syntax and documentation')
    modes.add_argument('--standard', action='store_true', help='Incremental web build and hosted Node suite')
    parser.add_argument('--base', default='develop', help='Local comparison ref for quick checks')
    parser.add_argument('--browser', action='store_true', help='Include Chromium smoke checks with --standard')
    modes.add_argument('--release', action='store_true', help='Require Chrome and Firefox for both packages')
    modes.add_argument('--docs', action='store_true', help='Check guides and local links only')
    modes.add_argument('--pr-base', default='', help='Run focused checks for documentation-only PRs')
    args = parser.parse_args()
    if args.browser and not args.standard:
        parser.error('--browser requires --standard')
    if args.quick or args.standard:
        from development import quick, standard
        verify_docs(ROOT)
        quick(args.base)
        if args.standard:
            standard(args.browser)
    elif not args.release and (args.docs or (args.pr_base and guides_only(args.pr_base))):
        verify_docs(ROOT)
    else:
        verify(args.release or os.environ.get('GITHUB_ACTIONS') == 'true')
