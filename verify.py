"""Run the clean-checkout build and test the packaged outputs."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import sys

ROOT = Path(__file__).resolve().parent


def check(*args):
    run(args, cwd=ROOT, check=True)


def verify():
    check(sys.executable, 'prepare.py')
    check(sys.executable, 'build.py')
    version = json.loads((ROOT / 'data/game.json').read_text('utf8'))['builder']
    prefix = 'Firelock_Builder_v' + version.replace('.', '_')
    for variant in ('Web', 'Offline', 'Source'):
        name = f'{prefix}_{variant}'
        with TemporaryDirectory() as folder, ZipFile(ROOT / 'dist' / (name + '.zip')) as archive:
            if archive.testzip() is not None:
                raise ValueError(f'Corrupt archive: {name}')
            if variant == 'Source':
                continue
            archive.extractall(folder)
            entry = 'index.html' if variant == 'Web' else name + '.html'
            check('node', 'test.cjs', str(Path(folder) / entry))


if __name__ == '__main__':
    verify()
