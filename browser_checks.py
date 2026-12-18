"""Exercise temporary copies in installed browsers, using disposable profiles."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from subprocess import DEVNULL, Popen, TimeoutExpired, run
from tempfile import TemporaryDirectory
from threading import Event, Thread
from urllib.parse import unquote
import secrets

# The completion navigation also works for file: pages without relaxing CORS.
PROBE = """
<script>
(async () => {
  const assert = (test, label) => { if (!test) throw Error(label); };
  const result = value => location.replace('RESULT_URL' + encodeURIComponent(value));
  try {
    location.hash = '#maps';
    showView();
    assert(!document.getElementById('maps').hidden,'routing');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<g transform="translate(10 5)" fill="#66945b"><rect width="10" height="10"/>' +
      '<path d="M10 10 Q20 0 30 10 L30 25 Z"/></g></svg>';
    const source = vectorSource(svg);
    assert(source.shapes.length === 2,'SVG paths');
    assert(source.shapes[0].points[0][0] === 10,'SVG transform');
    const file = new File([svg], 'woods.svg', {type:'image/svg+xml'});
    const input = document.getElementById('trace-file');
    const files = new DataTransfer();
    files.items.add(file);
    input.files = files.files;
    input.dispatchEvent(new Event('change'));
    for(let i=0;i<100 && document.getElementById('vector-tools').hidden;i++)
      await new Promise(done=>setTimeout(done,50));
    assert(!document.getElementById('vector-tools').hidden,'reference decoding');
    document.getElementById('map-convert').click();
    assert(JSON.parse(readPreference(mapStorage)).items.length===2,'vector import');
    document.getElementById('map-undo').click();
    assert(JSON.parse(readPreference(mapStorage)).items.length===0,'batch undo');
    result('passed');
  } catch(error) {result('failed '+String(error).slice(0,250));}
})();
</script>
"""


def installed_browsers():
    for family, names in [('Chrome', ('google-chrome', 'chromium', 'chromium-browser')),
                          ('Firefox', ('firefox', 'firefox-esr'))]:
        for name in names:
            path = which(name)
            if not path:
                continue
            try:
                if run([path, '--version'], stdout=DEVNULL, stderr=DEVNULL, timeout=10).returncode == 0:
                    yield family, path
                    break
            except (OSError, TimeoutExpired):
                continue
        else:
            print(f'Skipped {family} checks: no working executable on PATH.')


def check_browser(entry, hosted, family, executable):
    entry = Path(entry)
    token = '/' + secrets.token_hex(16) + '/'
    done = Event()
    responses = []

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def do_GET(self):
            if self.path.startswith(token):
                responses.append(unquote(self.path[len(token):]))
                self.send_response(204)
                self.end_headers()
                done.set()
                return
            super().do_GET()

    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(entry.parent))) as server, \
            TemporaryDirectory() as profile:
        origin = f'http://127.0.0.1:{server.server_port}'
        probe = entry.with_name('probe.html')
        probe.write_text(entry.read_text('utf8').replace('</body>', PROBE.replace('RESULT_URL', origin+token) + '</body>'), 'utf8')
        url = origin + '/probe.html' if hosted else probe.as_uri()
        args = (['--headless', '--no-first-run', '--disable-dev-shm-usage', '--user-data-dir='+profile]
                if family == 'Chrome' else ['--headless', '--no-remote', '--profile', profile])
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with Popen([executable, *args, url], stdout=DEVNULL, stderr=DEVNULL) as browser:
                try:
                    if not done.wait(45):
                        raise RuntimeError(f'{family} timed out on {entry.name}')
                    if responses[0] != 'passed':
                        raise RuntimeError(f'{family} {entry.name}: {responses[0]}')
                    print('Passed', family, entry.name)
                finally:
                    browser.terminate()
                    try:
                        browser.wait(timeout=5)
                    except TimeoutExpired:
                        browser.kill()
        finally:
            server.shutdown()
