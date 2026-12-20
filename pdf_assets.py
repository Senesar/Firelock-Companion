"""Pin the browser renderer. No network calls are made by the finished app."""
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
import tarfile

CACHE = Path(__file__).resolve().parent / '.pdfjs'
DIGESTS = {
    'pdf.min.mjs': '0d29c4871eff0b72f3896825f2673ddf7dfbccf815a7095a5d14f5aa68fab0e5',
    'pdf.worker.min.mjs': '7fc442c268d107d656755252cf38c422a88e825b7f0caaac6a5f58364dff4179',
    'LICENSE': '0d542e0c8804e39aa7f37eb00da5a762149dc682d7829451287e11b938e94594',
    'LICENSE_JBIG2': '9e66b7f1b934a28b37f3bc4dac97915de1674271e79a0a88182a18ed9731b4d1',
    'LICENSE_OPENJPEG': 'a6af136f3e15038a666b61f376612a07d9a4e48cb7c01adbf3e33b3f14ab49b6',
    'LICENSE_PDFJS_JBIG2': 'aad3cce09842e00e9e11ad5e8fef8cc02fbc3a3768fe2f007443b9cee37aaee5',
    'LICENSE_PDFJS_OPENJPEG': '717fc62da03292dbb4dd0c8280bd4ce7bb8550dcf31d772bc93455fb50313425',
    'jbig2.wasm': 'e6bee67724a7b5436fe8162638e3708cfc8d52b6342db69a49715e30ff27cfdc',
    'openjpeg.wasm': '67b8e2b162da472e98cb48d3d32e3e38fff481b9b32ff4818e78bb248af88ab2',
}


def renderer_files(*, offline=False):
    CACHE.mkdir(exist_ok=True)
    missing = [name for name in DIGESTS if not (CACHE / name).is_file()]
    if missing:
        if offline:
            raise FileNotFoundError('Offline build needs .pdfjs files: ' + ', '.join(missing))
        # Only copy known files, never extract arbitrary archive paths.
        url = 'https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-5.6.205.tgz'
        with urlopen(url, timeout=60) as response, tarfile.open(fileobj=response, mode='r|gz') as archive:
            for member in archive:
                name = member.name.rsplit('/', 1)[-1]
                expected = 'package/LICENSE' if name == 'LICENSE' else (
                    'package/legacy/build/' if name.endswith('.mjs') else 'package/wasm/') + name
                if name in DIGESTS and member.name == expected and member.isfile():
                    content = archive.extractfile(member).read(5000000)
                    if sha256(content).hexdigest() != DIGESTS[name]:
                        raise ValueError('Invalid renderer download ' + name)
                    (CACHE / name).write_bytes(content)
    for name, checksum in DIGESTS.items():
        data = (CACHE / name).read_bytes()
        if sha256(data).hexdigest() != checksum:
            raise ValueError('Renderer checksum mismatch ' + name)
        yield name, data
