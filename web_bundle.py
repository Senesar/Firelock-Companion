"""Static hosting files for the optional offline download."""
import hashlib
import json
import struct
import zlib


def field_icon(size):
    """Draw the brass field flag as a standard RGB PNG without build dependencies."""
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

    pixels = bytearray()
    for row in range(size):
        pixels.append(0)
        y = row / size
        for col in range(size):
            x = col / size
            pole = .25 <= x <= .30 and .19 <= y <= .81
            flag = .30 < x < .78 - .8 * (.16 - abs(y - .36)) and .20 <= y <= .52
            base = .17 <= x <= .39 and .79 <= y <= .83
            pixels.extend((218, 184, 111) if pole or flag or base else (23, 35, 30))
    header = struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(pixels, 9)) + chunk(b'IEND', b'')


def web_files(html, worker, paths, root, deferred):
    icons = [{'src': f'field-{n}.png', 'sizes': f'{n}x{n}', 'type': 'image/png'} for n in (192, 512)]
    manifest = dict(name='Firelock 198X Companion', short_name='Firelock', start_url='./index.html',
                    display='standalone', scope='./', theme_color='#17231e', background_color='#171b19', icons=icons)
    files = {'manifest.webmanifest': json.dumps(manifest).encode(), 'sw.js': worker,
             'field-192.png': field_icon(192), 'field-512.png': field_icon(512)}
    files.update(deferred)
    digest = hashlib.sha256(html.encode())
    for data in files.values():
        digest.update(data)
    revision = digest.hexdigest()[:20]
    index = html.replace('OFFLINE_BUILD_ID', revision).encode()
    files['index.html'] = index
    artwork = sum((root / path).stat().st_size for path in paths)
    size = artwork + len(index) + sum(map(len, deferred.values()))
    files['version.json'] = json.dumps(dict(revision=revision, size=size)).encode()
    files['pack.json'] = json.dumps(dict(revision=revision, paths=paths + list(deferred), size=size,
                                        sha256=hashlib.sha256(index).hexdigest())).encode()
    return files
