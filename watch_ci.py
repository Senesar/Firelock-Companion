"""Watch one PR head or a develop push, without merging or deploying."""
from datetime import datetime
import argparse
import json
import re
import subprocess
import time


def gh(*args):
    return json.loads(subprocess.check_output(['gh', *args], text=True))


def pr_head(number):
    pr = gh('pr', 'view', number, '--json', 'headRefOid,baseRefName,state')
    if pr['baseRefName'] != 'develop' or pr['state'] != 'OPEN':
        raise SystemExit('Expected an open PR targeting develop')
    return pr['headRefOid']


def watch(pr, sha, *, pages=True):
    durations = {}
    required = {'Build and verify'}
    if pr:
        current = pr_head(pr)
        if sha and sha != current:
            raise SystemExit('Unexpected PR head')
        sha = current
    else:
        if not re.fullmatch('[0-9a-f]{40}', sha):
            raise SystemExit('Provide the full develop commit SHA')
        if pages:
            required.add('Deploy Firelock Companion to Pages')
    print('Watching', sha, flush=True)
    deadline = time.monotonic() + 1800
    while time.monotonic() < deadline:
        filters = ['--event', 'pull_request'] if pr else ['--event', 'push', '--branch', 'develop']
        runs = gh('run', 'list', '--commit', sha, *filters, '--json',
                  'workflowName,status,conclusion,url,createdAt,updatedAt')
        latest = {r['workflowName']: r for r in sorted(runs, key=lambda r: r['createdAt'])}
        for name in sorted(required):
            run = latest.get(name)
            if not run or run['status'] != 'completed':
                continue
            if run['conclusion'] != 'success':
                raise SystemExit(f"{name} {run['conclusion']} {run['url']}")
            print('PASS', name, run['url'], flush=True)
            if run.get('updatedAt'):
                start, end = [datetime.fromisoformat(run[k].replace('Z', '+00:00'))
                              for k in ('createdAt', 'updatedAt')]
                durations[name] = (end-start).total_seconds()
            required.remove(name)
        if not required:
            if pr and pr_head(pr) != sha:
                raise SystemExit('PR head changed, rerun checks')
            return durations
        time.sleep(30)
    raise SystemExit('Timed out waiting for ' + ', '.join(sorted(required)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--pr')
    mode.add_argument('--develop')
    args = parser.parse_args()
    watch(args.pr, args.develop)
