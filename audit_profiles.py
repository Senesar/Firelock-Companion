"""Optional source audit. Run with the supplied PDF directory and PyMuPDF.

Only local books are read. This checks transcription, not whether conditional
rules have been interpreted correctly or whether a card is exhaustive.
"""
import argparse
import json
import re
from collections import defaultdict
from pathlib import Path

DATA = Path(__file__).parent / 'data'
BOOKS = {
    'FM 100-1-8X': 'FM 100-1', 'FM 100-2-8X': 'FM 100-2',
    'FM 100-3-8X': 'FM 100-3', 'FM 100-4-8X': 'FM 100-4',
    'FM 100-1-AP': 'IMMORTAL', 'FM 100-2-AP': 'THE NEW ',
    'FM 100-3-AP': 'HAMA TYR', 'FM 3-AP': 'OVERSEAS',
    'FM 1-8X-1': 'FM 1-8X-1',
    'FM 1-8X-2': 'FM 1-8X-2',
}
# Display aliases and paraphrased notes require separate manual review.
ALIASES = {'Baronial Tenant': 'Tenant Officer', 'BOA33 “Nail” (Prisoner Barge)': 'BOA33 “Nail”'}


def normalized(text):
    return re.sub('[^a-z0-9/+-]', '', text.lower())


def audit(folder):
    import fitz
    books = {}
    for code, prefix in BOOKS.items():
        path, = folder.glob(prefix + '*.pdf')
        books[code] = fitz.open(path)
    demo = books['FM 1-8X-1']
    if len(demo) < 22 or 'REUNIÓN' not in demo[21].get_text().upper():
        raise ValueError('Supply the updated Group Demo Packet with Reunión on PDF page 22.')
    errors = []
    reviewed = []
    count = 0
    for faction, profiles in json.loads((DATA / 'army-098.json').read_text(encoding='utf8')).items():
        prices = defaultdict(set)
        path = DATA / (faction.lower().replace(' ', '-') + '.json')
        for unit in json.loads(path.read_text(encoding='utf8')):
            if not unit.get('blind'):
                prices[unit['name']].add(unit['points'])
        for name in prices.keys() - profiles.keys():
            errors.append((name, 'missing profile'))
        for name, card in profiles.items():
            count += 1
            source = card['source']
            code = source.split(' · ')[0]
            book = books[code]
            if code not in ('FM 1-8X-1', 'FM 1-8X-2'):
                edition = re.search(r'Edition ([0-9.]+)', book[2].get_text())[1]
                if edition not in source:
                    errors.append((name, 'edition'))
            page = book[int(source.split()[-1])-1].get_text()
            text = normalized(page)
            tank = 'p. 10, ' in source
            purchase = book[9].get_text() if tank else page
            title = normalized(ALIASES.get(name, name))
            allowed = set()
            for line in purchase.splitlines():
                if normalized(line).startswith(title):
                    for match in re.findall(r'(\d+(?:/\d+)?)\s*pts', line, re.I):
                        allowed.update(map(int, match.split('/')))
            expected = prices[name] | {card[key] for key in ('extraPrice', 'pairPrice') if key in card}
            if not prices[name] or expected != allowed:
                errors.append((name, 'prices', expected, allowed))
            stats = card['stats']
            if tank:
                # Reverse the p. 10 upgrade before comparing to the hull.
                if not stats.endswith(', C4') or 'Brigade (4, 6”)' not in card['lines']:
                    errors.append((name, 'command upgrade'))
                stats = re.sub(r'Q(\d+)', lambda m: 'Q'+str(int(m[1])-1), stats[:-4])
            if normalized(stats) not in text:
                errors.append((name, 'statistics'))
            for line in card['lines']:
                if normalized(line) in text or (tank and line == 'Brigade (4, 6”)'):
                    continue
                if (name == 'Baronial Tenant' and line.startswith('Brigade')) or (
                    name in ('VC.44U “Tormenta”', 'CK-B SPECIAL “AMPHORA”', 'BOA33 “Nail” (Prisoner Barge)')
                    and line.startswith(('Clearing move', 'Cannot be targeted', 'Neutral.'))):
                    reviewed.append((name, line))
                else:
                    errors.append((name, 'card line', line))
        print(f'{faction}: {len(profiles)} profiles')
    # The alternate card inherits its audited equipment. Check its purchase
    # separately because the base page does not contain the upgrade price.
    page = books['FM 100-1-AP'][27].get_text()
    for option in json.loads((DATA / 'immortals-098.json').read_text(encoding='utf8')):
        lines = [line for line in page.splitlines() if line.startswith(option['name']+' - ')]
        if len(lines) != 1 or not lines[0].strip().endswith(f" {option['points']} pts"):
            errors.append((option['name'], 'Immortal price'))
    for item in reviewed:
        print('Manual comparison:', *item)
    for item in errors:
        print('Mismatch:', *item)
    print(count, 'profiles,', len(errors), 'unexpected mismatches')
    return bool(errors)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    raise SystemExit(audit(parser.parse_args().folder))
