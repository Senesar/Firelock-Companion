"""Run the clean-checkout build and test the packaged outputs."""
from browser_checks import installed_browsers, check_browser
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from hashlib import sha256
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


def verify_rebuild(folder, prefix):
    """Catch missing files and accidental dependencies on the Git checkout."""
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
    run([sys.executable, 'build.py', '--offline'], cwd=folder, check=True)
    for variant in ('Web', 'Offline', 'Source'):
        name = f'{prefix}_{variant}.zip'
        original = archive_digest(ROOT / 'dist' / name)
        rebuilt = archive_digest(folder / 'dist' / name)
        if original != rebuilt:
            raise ValueError(f'Offline rebuild differs from {name}')
        print(f'Reproducible {name} {original}')


def verify():
    check(sys.executable, 'prepare.py')
    check(sys.executable, 'build.py')
    check_artwork()
    version = json.loads((ROOT / 'data/game.json').read_text('utf8'))['builder']
    prefix = 'Firelock_Builder_v' + version.replace('.', '_')
    browsers = list(installed_browsers())
    for variant in ('Web', 'Offline', 'Source'):
        name = f'{prefix}_{variant}'
        with TemporaryDirectory() as folder, ZipFile(ROOT / 'dist' / (name + '.zip')) as archive:
            if archive.testzip() is not None:
                raise ValueError(f'Corrupt archive: {name}')
            archive.extractall(folder)
            if variant == 'Source':
                verify_rebuild(Path(folder), prefix)
                continue
            entry = 'index.html' if variant == 'Web' else name + '.html'
            check('node', 'test.cjs', str(Path(folder) / entry))
            for family, executable in browsers:
                check_browser(Path(folder) / entry, variant == 'Web', family, executable)


if __name__ == '__main__':
    verify()
