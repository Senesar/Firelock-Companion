"""Deliver a committed TACOM milestone to develop. Never targets production."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from development import CHECK, quick, standard
from workspace_index import plan, refresh, ROUTES

from verify import GUIDES, ROOT
from watch_ci import gh, watch

REPO = 'Senesar/Firelock-Companion'
TOOLS = {'ci_scope.py', 'test_ci_scope.py', 'development.py', 'verify.py',
         'watch_ci.py', 'deliver.py', 'test_deliver.py', 'browser_smoke.py',
         'browser_checks.py', 'test.cjs', 'workspace_index.py', 'audit_ui.py', 'test_efficiency.py',
         'preview_scope.py', '.github/workflows/verify.yml'}


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def output(*args):
    return subprocess.check_output(args, text=True).strip()


def git(*args):
    return output('git', *args)


def scope(paths):
    require(paths, 'No changes from develop')
    if paths <= GUIDES:
        return 'docs'
    return 'tools' if paths <= GUIDES | TOOLS else 'app'


def validate_pr(pr, branch, head, base, ready=False):
    require(pr['state'] == 'open' and not pr['draft'], 'Expected an open, non-draft PR')
    for side, ref, sha in [('base', 'develop', base), ('head', branch, head)]:
        item = pr[side]
        require(item['ref'] == ref and item['sha'] == sha and
                item['repo']['full_name'] == REPO, f'PR {side} changed, review before retrying')
    if ready:
        require(pr['mergeable_state'] == 'clean', 'PR blocked or checks incomplete')


def check_pushed_pr(endpoint, branch, head, base, previous=None):
    # GitHub can briefly report the prior PR head after a successful push.
    # Wait only for that exact revision. Reject unrelated changes immediately.
    for delay in (1, 2, 4, 0):
        pr = gh('api', endpoint)
        if not delay or not previous or previous == head or pr['head']['sha'] != previous:
            return validate_pr(pr, branch, head, base)
        validate_pr(pr, branch, previous, base)
        time.sleep(delay)


def clean_head():
    branch = git('branch', '--show-current')
    require(branch.startswith('feature/'), 'Use a feature/* branch')
    require(not git('status', '--porcelain', '--untracked-files=all'), 'Commit or resolve outstanding changes')
    return branch, git('rev-parse', 'HEAD')


def check_local(mode, base, paths, metrics):
    refresh()
    metrics['mode'] = mode
    metrics['routes'] = []
    metrics['node'] = False
    if mode == 'docs':
        commands = [['verify.py', '--docs']]
    elif mode == 'tools':
        commands = [['verify.py', '--quick', '--base', base],
                    ['-m', 'unittest', 'test_ci_scope', 'test_deliver', 'test_efficiency']]
    else:
        from verify import verify_docs
        verify_docs(ROOT)
        quick(base)
        routes, node = plan(paths - GUIDES - TOOLS)
        metrics.update(routes=routes, node=node, skipped_routes=sorted(set(ROUTES)-set(routes)))
        print('Browser', ', '.join(routes), '· Node', 'run' if node else 'skipped')
        standard(True, routes, node, metrics)
        return
    for command in commands:
        subprocess.run([sys.executable, *command], check=True)


def deliver(merge):
    branch, head = clean_head()
    for flags in [[], ['--push']]:
        url = git('remote', 'get-url', *flags, '--all', 'origin').removesuffix('.git')
        require(url in ('https://github.com/'+REPO, 'git@github.com:'+REPO), 'Unexpected TACOM remote')
    os.environ['GH_REPO'] = REPO
    os.environ['GH_PROMPT_DISABLED'] = '1'
    git('fetch', '--quiet', 'origin', 'refs/heads/develop')
    base = git('rev-parse', 'FETCH_HEAD')
    require(git('merge-base', base, head) == base, 'Integrate current develop before delivery')
    paths = set(git('diff', '--no-renames', '--name-only', '-z', base, head).rstrip('\0').split('\0'))
    paths.discard('')
    mode = scope(paths)
    title = git('log', '-1', '--format=%s')
    body = git('log', '-1', '--format=%b')
    require(body, 'Include milestone scope, work IDs and remaining gaps in the commit body')
    prs = gh('pr', 'list', '--head', branch, '--state', 'open', '--json', 'number')
    require(len(prs) <= 1, 'Ambiguous feature PR')
    if prs:
        number = str(prs[0]['number'])
        prior = gh('api', f'repos/{REPO}/pulls/{number}')
        validate_pr(prior, branch, prior['head']['sha'], base)
        require(git('merge-base', prior['head']['sha'], head) == prior['head']['sha'],
                'Remote feature history diverged')
    print(f'{mode} · {len(paths)} paths · {head[:8]}', flush=True)
    metrics = dict(head=head, paths=len(paths))
    started = time.monotonic()
    check_local(mode, base, paths, metrics)
    metrics['local_seconds'] = round(time.monotonic()-started, 2)
    require(clean_head() == (branch, head), 'Local checkout changed during checks')
    git('push', '--quiet', 'origin', f'{head}:refs/heads/{branch}')
    if not prs:
        url = output('gh', 'pr', 'create', '--base', 'develop', '--head', branch,
                     '--title', title, '--body', body+f'\n\nLocal verification passed ({mode}).')
        number = url.split('/')[-1]
    endpoint = f'repos/{REPO}/pulls/{number}'
    print(f'https://github.com/{REPO}/pull/{number}', flush=True)
    check_pushed_pr(endpoint, branch, head, base, prior['head']['sha'] if prs else None)
    metrics['pr'] = number
    metrics['pr_seconds'] = watch(number, head)
    output('gh', 'pr', 'checks', number, '--watch', '--interval', '20', '--fail-fast')
    if not merge:
        return
    require(clean_head() == (branch, head), 'Local checkout changed during CI')
    validate_pr(gh('api', endpoint), branch, head, base, ready=True)
    result = gh('api', '--method', 'PUT', endpoint+'/merge', '-f', 'merge_method=squash',
                '-f', 'sha='+head)
    require(result['merged'], 'Merge did not complete')
    sha = result['sha']
    print('Merged into develop', sha, flush=True)
    metrics['develop_seconds'] = watch(None, sha, pages=mode == 'app')
    metrics['merge'] = sha
    metrics['elapsed_seconds'] = round(time.monotonic()-started, 2)
    with (CHECK / 'efficiency.jsonl').open('a') as log:
        print(json.dumps(metrics), file=log)
    print(f"Local {metrics['local_seconds']}s · delivery {metrics['elapsed_seconds']}s · check/efficiency.jsonl")
    Path('check').mkdir(exist_ok=True)
    Path('check/verified-develop').write_text(sha+'\n')
    print('Verified develop', sha[:8], '· Pages confirmed' if mode == 'app' else '· no Pages wait')


if __name__ == '__main__':
    os.chdir(ROOT)
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--develop', action='store_true', help='Publish, verify and squash into develop')
    mode.add_argument('--pr-only', action='store_true', help='Publish and check without merging')
    try:
        deliver(parser.parse_args().develop)
    except subprocess.CalledProcessError as error:
        if error.stdout:
            print(error.stdout[-1200:], file=sys.stderr)
        raise SystemExit(f'{error.cmd[0]} {error.cmd[1]} failed ({error.returncode})')
