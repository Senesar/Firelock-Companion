"""Restore missing v8.7 JPEGs without replacing edits. Standard library only."""
from hashlib import sha256
from pathlib import Path
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent


def restore():
    (ROOT / 'assets').mkdir(exist_ok=True)
    seen = set()
    for archive in sorted((ROOT / 'art').glob('*.zip')):
        with ZipFile(archive) as pack:
            for name in pack.namelist():
                if name in seen or not re.fullmatch(r'assets/[0-9a-f]{24}\.jpg', name):
                    raise ValueError(f'Unexpected or repeated artwork path {name}')
                seen.add(name)
                path = ROOT / name
                if path.is_symlink():
                    raise ValueError(f'Unexpected link {name}')
                data = path.read_bytes() if path.exists() else pack.read(name)
                if sha256(data).hexdigest()[:24] != path.stem:
                    raise ValueError(f'Artwork mismatch {name}. Preserve edited art under a new hash.')
                if not path.exists():
                    path.write_bytes(data)
    if len(seen) != 1760:
        raise ValueError(f'Incomplete v8.7 artwork collection ({len(seen)} files)')
    print(f'Validated {len(seen)} original images')


if __name__ == '__main__':
    restore()
