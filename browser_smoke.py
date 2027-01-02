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


def check_lookup(page):
    page.locator('#find-open').click()
    page.locator('#find-kind').select_option('Units')
    page.locator('#find-more').click()
    result = page.locator('#find-results summary').nth(20)
    expect(result).to_be_focused()
    page.keyboard.press('Shift+Tab')
    previous = page.locator('#find-results summary').nth(19)
    expect(previous).to_be_focused()
    if not previous.evaluate("""e => {
        const box=e.getBoundingClientRect();
        return e.contains(document.elementFromPoint(box.x+10, box.y+10));
    }"""):
        raise ValueError('Focused lookup heading obscured')
    page.locator('#find-refine').click()
    expect(page.locator('#find-text')).to_be_focused()
    expect(page.locator('#find-text')).to_be_in_viewport()
    page.keyboard.press('Escape')
    expect(page.locator('#find-open')).to_be_focused()


def check_rules(page):
    page.locator('#ref-manual').click()
    query = page.locator('#lookup')
    height = page.locator('#manual').evaluate('el=>el.clientHeight')
    query.fill('zzzz-no-such-rule')
    assert height == page.locator('#manual').evaluate('el=>el.clientHeight')
    reset = page.locator('#rule-reset')
    reset.click()
    expect(query).to_be_focused()
    expect(query).to_have_value('')
    page.locator('#results summary').first.click()
    page.locator('#results details[open] button').first.click()
    page.locator('#rule-filter').select_option('Favorites')
    page.locator('#results summary').first.click()
    page.locator('#results details[open] button').first.click()
    expect(reset).to_be_focused()
    page.keyboard.press('Enter')
    expect(query).to_be_focused()
    expect(page.locator('#rule-filter')).to_have_value('All')


def check_empty_army(page):
    terms = page.locator('.record-copy .rule-term:visible')
    assert terms.evaluate_all('(buttons) => buttons.every(b => b.offsetWidth >= 44 && b.offsetHeight >= 44)'), 'Small Army rule button'
    search = page.locator('#search')
    search.fill('zzzz-no-such-unit')
    page.locator('.catalog-empty button').press('Enter')
    expect(search).to_be_focused()
    expect(search).to_have_value('')
    expect(page.locator('#catalog .unit-card').first).to_be_visible()
    if page.locator('#pane-force').is_visible():
        page.locator('#pane-force').click()
    page.locator('.roster-empty button').press('Enter')
    expect(search).to_be_focused()


def check_empty_print(page):
    page.locator('#print-preview-tab').click()
    page.locator('#browse-units').press('Enter')
    search = page.locator('#search')
    expect(search).to_be_focused()
    expect(search).to_be_in_viewport()
    if not search.evaluate("""e => {
        const r=e.getBoundingClientRect();
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;
    }"""):
        raise ValueError('Search obscured after leaving Print')
    page.go_back()
    expect(page.locator('#nav-print')).to_have_attribute('aria-current', 'page')


def check_populated_panels(page):
    page.set_viewport_size({'width': 320, 'height': 800})
    page.evaluate("location.hash='builder'")
    fields = page.locator('#catalog .quantity-input')
    for index in range(12):
        field = fields.nth(index)
        field.fill('90' if index == 0 else '1')
        field.press('Enter')
        expect(field).to_be_focused()
    page.locator('#pane-force').click()
    page.locator('.roster-management summary').click()
    sort = page.locator('#force-sort')
    sort.select_option('quantity')
    expect(page.locator('#roster-items .quantity-input').first).to_have_value('90')
    sort.select_option('category')
    page.locator('.roster-management summary').click()
    page.locator('#inventory-review summary').click()
    first = page.locator('#inventory-lines input').first
    first.check()
    expect(page.locator('#packing-reset')).to_be_enabled()
    page.locator('#packing-reset').click()
    expect(first).not_to_be_checked()
    page.locator('#inventory-review summary').click()
    last = page.locator('#roster-items .quantity-input').last
    last.fill('2')
    last.press('Enter')
    expect(last).to_be_focused()
    expect(last).to_be_in_viewport()
    page.keyboard.press('Tab')
    expect(page.locator('#roster-items .quantity .stepper:last-child').last).to_be_focused()
    page.evaluate("location.hash='print'")
    page.locator('#print-preview-tab').click()
    strip = page.locator('#targets')
    buttons = strip.locator('button')
    expect(strip.locator('[tabindex="0"]')).to_have_count(1)
    buttons.first.focus()
    for key, target in [('End', buttons.last), ('Home', buttons.first), ('ArrowRight', buttons.nth(1))]:
        page.keyboard.press(key)
        expect(target).to_be_focused()
        expect(target).to_have_attribute('aria-pressed', 'true')
        expect(target).to_be_in_viewport(ratio=0.95)
    page.keyboard.press('Tab')
    expect(page.locator('#paper-preview .placed').first).to_be_focused()


def check_scenario_layout(page):
    actions = page.locator('#scenario-actions')
    expect(actions).to_be_hidden()
    preset = page.locator('#preset')
    for index in (1, 0):
        preset.evaluate("""(e,index)=>{
            e.selectedIndex=index;
            e.dispatchEvent(new Event('change'));
        }""", index)
        if index:
            expect(actions).to_be_visible()
            if not actions.evaluate("""e=>[...e.children].every(button =>
                    button.offsetHeight>=48 && button.scrollWidth<=button.clientWidth+2)"""):
                raise ValueError('Scenario action label overflow')
    expect(actions).to_be_hidden()


def check_play_setup(page):
    page.evaluate("location.hash='assistant'")
    expect(page.locator('#restore-table')).to_be_disabled()
    page.locator('#play-library > summary').click()
    expect(page.locator('#saved-sessions')).to_contain_text('No snapshots')
    page.locator('#empty-table').click()
    page.locator('#play-controls > summary').click()
    page.locator('#checkpoint').click()
    expect(page.locator('#restore-table')).to_be_enabled()
    page.locator('#play-library > summary').click()
    page.locator('#session-name').fill('A' * 80)
    page.locator('#save-session').click()
    library = page.locator('#saved-sessions')
    expect(library).to_contain_text('A' * 80)
    for width, scale in [(320, 100), (320, 200), (768, 200)]:
        page.set_viewport_size({'width': width, 'height': 800})
        page.evaluate('v=>document.documentElement.style.fontSize=v+"%"', scale)
        if not library.evaluate('e=>e.scrollWidth<=e.clientWidth+2'):
            raise ValueError(f'Session overflow at {width}, {scale}%')
    page.locator('#session-progress').select_option('finished')
    expect(library).to_contain_text('No matching sessions')
    page.locator('#clear-session-filters').click()
    expect(library).to_contain_text('A' * 80)


def check_live_play(page):
    # Disposable table. Use different private markers to catch accidental disclosure.
    page.evaluate("""() => {
      const table=newBattle(null,[]);
      table.names=['LongName'.repeat(10),'Other player'];
      table.orders=['BLUE-PRIVATE','GRAY-PRIVATE'];
      table.clocks=true;
      table.board.step=4;
      table.board.objectives='Objective '.repeat(60);
      installBattle(table);
    }""")
    session = page.locator('#session')
    def action(name):
        return session.locator(f'[data-table-action="{name}"]')
    def layout():
        for width, height, scale in [(320, 568, 100), (320, 800, 200), (768, 1024, 200), (1024, 768, 100)]:
            page.set_viewport_size(dict(width=width, height=height))
            page.evaluate('s=>{document.documentElement.style.fontSize=s+"%";window.scrollTo(0,0)}', scale)
            expect(session.locator('.phase-actions > .button').first).to_have_attribute('data-table-action', 'pass')
            if not session.evaluate("""e=>document.documentElement.scrollWidth<=innerWidth+2 &&
                e.scrollWidth<=e.clientWidth+2 && [...e.querySelectorAll('.phase-actions button,.night-points button,.night-utility button')]
                .every(b=>b.offsetHeight>=44 && b.scrollWidth<=b.clientWidth+2)"""):
                raise ValueError(f'Live table overflow or small action at {width}, {scale}%')
            action('pass').scroll_into_view_if_needed()
            expect(action('pass')).to_be_in_viewport(ratio=.95)
    layout()
    page.locator('#table-display summary').click()
    expect(page.locator('#seat-times')).to_contain_text('Other player')
    page.locator('#table-display summary').click()
    expect(page.locator('#elapsed')).not_to_contain_text('LongName')
    session.locator('.phase-tools button').first.click()
    orders = page.locator('#orders')
    expect(orders).not_to_contain_text('BLUE-PRIVATE')
    orders.locator('.reveal-orders').click()
    expect(orders).to_contain_text('BLUE-PRIVATE')
    expect(orders).not_to_contain_text('GRAY-PRIVATE')
    orders.evaluate('e=>e.scrollTop=e.scrollHeight')
    expect(orders.locator('.hide-orders')).to_be_in_viewport()
    orders.locator('.hide-orders').click()
    expect(orders).to_be_empty()
    page.locator('#game-night').click()
    layout()
    expect(session.locator('.phase-tools')).to_have_count(0)
    expect(session).not_to_contain_text('PRIVATE')
    action('clock').click()
    expect(page.locator('#elapsed')).to_contain_text('Running')
    action('clock').click()
    expect(page.locator('#elapsed')).to_contain_text('Paused')
    action('pass').dblclick()
    expect(session.locator('.night-player')).to_contain_text('Other player')
    action('night-1-1').click()
    expect(session.locator('.action-receipt')).to_contain_text('GRAYFOR 1 VP')
    action('undo').click()
    expect(session.locator('.night-team strong').last).to_have_text('0')
    action('redo').click()
    expect(session.locator('.night-team strong').last).to_have_text('1')
    action('advance').dblclick()
    assert page.evaluate('battle.board.step') == 5, 'Double tap skipped Maneuver'
    expect(session.locator('.action-receipt')).to_contain_text('Undo to go back')
    action('undo').click()
    assert page.evaluate('battle.board.step') == 4, 'Undo did not restore Fire'


def smoke(page, routes):
    from audit_ui import inspect, report
    findings = []
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    action = page.locator('#home-edit')
    for theme in ('light', 'dark', 'contrast'):
        page.evaluate('theme => document.documentElement.dataset.theme=theme', theme)
        action.hover()
        expect(action).to_have_css('text-decoration-line', 'underline')
    for width, scale in [(320, 100), (320, 200), (768, 200), (3440, 100)]:
        page.set_viewport_size({'width': width, 'height': 800})
        page.evaluate('scale => document.documentElement.style.fontSize=scale+"%"', scale)
        for route in routes:
            print(width, scale, route, flush=True)
            page.evaluate('name => location.hash=name', route)
            expect(page.locator('#nav-'+route)).to_have_attribute('aria-current', 'page')
            if route in ('home', 'builder', 'scenarios'):
                assert page.evaluate("""route => {
                  const root = document.documentElement;
                  const saved = root.dataset.reduceArt;
                  const panel = document.getElementById(route);
                  const measure = () => JSON.stringify([...panel.querySelectorAll('button,a,input,select,summary')]
                    .map(el => el.getBoundingClientRect()));
                  try {
                    root.dataset.reduceArt = 'false';
                    const before = measure();
                    root.dataset.reduceArt = 'true';
                    return before === measure() && !panel.querySelector('.scene').getClientRects().length;
                  } finally {
                    root.dataset.reduceArt = saved;
                  }
                }""", route), f'Art moved controls on {route} at {width}/{scale}'
            assert page.evaluate("""() => document.documentElement.scrollHeight <= innerHeight + 1 &&
                getComputedStyle(document.querySelector('main:not([hidden])')).outlineStyle === 'none'"""), (
                    route, width, scale, 'document overflow or workspace outline')
            inspect(page, route, width, scale, findings)
            if route == 'builder':
                check_empty_army(page)
            if route == 'scenarios':
                check_scenario_layout(page)
            if route == 'print':
                check_empty_print(page)
            if route == 'reference':
                check_rules(page)
                check_lookup(page)
    if 'builder' in routes:
        page.evaluate("location.hash='maps'")
        expect(page.locator('#nav-builder')).to_have_attribute('aria-current', 'page')
        expect(page.locator('#maps')).to_be_hidden()
        expect(page.locator('#route-picker option[value=maps],a[href="#maps"]')).to_have_count(0)
    if 'builder' in routes or 'print' in routes:
        check_populated_panels(page)
    if 'assistant' in routes:
        check_play_setup(page)
        check_live_play(page)
    report(findings)
    if errors:
        raise RuntimeError(errors[:3])


def run_preview(folder, callback):
    handler = partial(QuietHandler, directory=folder)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = playwright.chromium.launch(executable_path=which('chromium') or which('google-chrome'))
        try:
            page = browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/#home')
            callback(page)
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    from workspace_index import ROUTES
    run_preview(sys.argv[1], lambda page: smoke(page, sys.argv[2:] or ROUTES))
