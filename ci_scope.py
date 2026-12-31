"""Select CI work. Only a successful full PR run can cover a develop merge."""
import json
import os
from pathlib import Path
from subprocess import check_output, SubprocessError
from urllib.request import Request, urlopen

from verify import guides_only


def github(path):
    repo = os.environ['GITHUB_REPOSITORY']
    request = Request(f'https://api.github.com/repos/{repo}/{path}', headers={
        'Authorization': 'Bearer ' + os.environ['GH_TOKEN']})
    with urlopen(request, timeout=8) as response:
        return json.load(response)


def verified_run(repo, commit, tree, get=github):
    # Squash merges change commit IDs. Match the merged PR, its exact head
    # and the tree checked out by the successful run, including the base.
    prs = [pr for pr in get(f'commits/{commit}/pulls')
           if pr['merged_at'] and pr['merge_commit_sha'] == commit
           and pr['base']['ref'] == 'develop' and pr['head']['repo']
           and pr['head']['repo']['full_name'] == repo]
    if len(prs) != 1:
        return None
    pr = prs[0]
    head = pr['head']['sha']
    runs = get(f'actions/workflows/verify.yml/runs?event=pull_request&head_sha={head}')['workflow_runs']
    if not runs:
        return None
    run = max(runs, key=lambda item: item['id'])
    if (run['head_sha'] != head or run['event'] != 'pull_request'
            or run['conclusion'] != 'success' or run['status'] != 'completed'
            or run['path'] != '.github/workflows/verify.yml'):
        return None
    # Read metadata only. Never download or execute PR artifacts.
    marker = f"verified-{pr['number']}-{tree}-{run['run_attempt']}"
    artifacts = get(f"actions/runs/{run['id']}/artifacts")['artifacts']
    if any(a['name'] == marker and not a['expired'] for a in artifacts):
        return run['id']
    return None


def scope(event, ref, payload):
    if event == 'pull_request':
        return 'docs' if guides_only(payload['pull_request']['base']['sha']) else 'full'
    if event != 'push' or ref != 'refs/heads/develop':
        return 'full'
    if guides_only(payload.get('before', '')):
        return 'docs'
    try:
        tree = check_output(['git', 'rev-parse', 'HEAD^{tree}'], text=True).strip()
        run = verified_run(os.environ['GITHUB_REPOSITORY'], os.environ['GITHUB_SHA'], tree)
        if run:
            message = f'Reused full verification from run {run} for tree {tree}'
            print(message)
            with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as summary:
                print(message, file=summary)
            return 'reuse'
    except (OSError, SubprocessError, ValueError, KeyError, TypeError) as error:
        print('Verification evidence unavailable:', type(error).__name__)
    return 'full'


if __name__ == '__main__':
    mode = scope(os.environ['GITHUB_EVENT_NAME'], os.environ['GITHUB_REF'],
                 json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text()))
    print('Verification scope', mode)
    with open(os.environ['GITHUB_OUTPUT'], 'a') as output:
        print('mode=' + mode, file=output)
