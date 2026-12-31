"""Netlify ignore command. Exit zero only for known non-site changes."""
import os
import re
import subprocess

from deliver import GUIDES, TOOLS


def skip_preview(base):
    if not re.fullmatch('[0-9a-f]{40}', base):
        return False
    diff = subprocess.run(['git', 'diff', '--no-renames', '--name-only', '-z', base, 'HEAD', '--'],
                          capture_output=True)
    if diff.returncode:
        return False
    paths = set(diff.stdout.decode('utf8', 'replace').rstrip('\0').split('\0'))
    return paths <= GUIDES | TOOLS


if __name__ == '__main__':
    raise SystemExit(0 if skip_preview(os.environ.get('CACHED_COMMIT', '')) else 1)
