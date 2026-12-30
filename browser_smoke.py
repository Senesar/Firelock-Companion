"""Exercise the local hosted preview in Chromium with Python Playwright."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright, expect


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def smoke(page):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    action = page.locator('#home .button.primary').first
    for theme in ('light', 'dark', 'contrast'):
        page.evaluate('theme => document.documentElement.dataset.theme=theme', theme)
        action.hover()
        expect(action).to_have_css('text-decoration-line', 'underline')
    for width, scale in [(320, 100), (320, 200), (768, 200), (3440, 100)]:
        page.set_viewport_size({'width': width, 'height': 800})
        page.evaluate('scale => document.documentElement.style.fontSize=scale+"%"', scale)
        for route in 'home builder scenarios print assistant reference maps settings'.split():
            print(width, scale, route, flush=True)
            page.evaluate('name => location.hash=name', route)
            expect(page.locator('#nav-'+route)).to_have_attribute('aria-current', 'page')
            if route == 'maps':
                page.locator('#map-reference').evaluate('e => e.open=true')
                toggle = page.locator('#trace-visible')
                toggle.focus()
                page.keyboard.press('Shift+Tab')
                page.keyboard.press('Tab')
                expect(toggle).to_be_focused()
                label = toggle.locator('..')
                expect(label).to_have_css('text-decoration-line', 'underline')
                if not label.evaluate("""e => e.scrollWidth <= e.clientWidth+2 &&
                    e.offsetHeight>=44 && e.getBoundingClientRect().right<=innerWidth+2"""):
                    raise ValueError('Reference toggle overflow')
    if errors:
        raise RuntimeError(errors[:3])


if __name__ == '__main__':
    handler = partial(QuietHandler, directory=sys.argv[1])
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = playwright.chromium.launch(executable_path=which('chromium') or which('google-chrome'))
        try:
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/#home')
            smoke(page)
        finally:
            browser.close()
            server.shutdown()
