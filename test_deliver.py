"""Offline delivery guard tests. No remote writes."""
import unittest
from unittest.mock import patch

import deliver
import watch_ci


class DeliveryTests(unittest.TestCase):
    def test_scope(self):
        for paths, expected in [
            ({'README.md'}, 'docs'), ({'TESTING.md', 'deliver.py'}, 'tools'),
            ({'src/style.css', 'watch_ci.py'}, 'app'), ({'unknown'}, 'app'),
            ({'.github/workflows/static.yml'}, 'app')
        ]:
            self.assertEqual(deliver.scope(paths), expected)
        with self.assertRaises(SystemExit):
            deliver.scope(set())

    def test_checkout(self):
        for branch, dirty in [('main', ''), ('develop', ''), ('', ''), ('feature/ui', ' M src/style.css')]:
            with patch('deliver.git', side_effect=[branch, dirty]), self.assertRaises(SystemExit):
                deliver.clean_head()

    def test_merge_guard(self):
        def ref(name, sha):
            return dict(ref=name, sha=sha, repo=dict(full_name=deliver.REPO))
        pr = dict(state='open', draft=False, mergeable_state='clean',
                  head=ref('feature/ui', 'tested'), base=ref('develop', 'base'))
        def validate():
            deliver.validate_pr(pr, 'feature/ui', 'tested', 'base', ready=True)
        validate()
        for item, key, value in [
            (pr, 'draft', True), (pr, 'state', 'closed'), (pr, 'mergeable_state', 'blocked'),
            (pr['base'], 'ref', 'main'), (pr['base'], 'sha', 'moved'),
            (pr['head'], 'sha', 'untested'), (pr['head']['repo'], 'full_name', 'fork/repo')
        ]:
            with self.subTest(key=key), patch.dict(item, {key: value}), self.assertRaises(SystemExit):
                validate()

    @patch('deliver.time.sleep')
    @patch('deliver.gh')
    def test_pr_propagation(self, gh, sleep):
        def response(sha, base='base'):
            remote = dict(full_name=deliver.REPO)
            return dict(state='open', draft=False, head=dict(ref='feature/a', sha=sha, repo=remote),
                        base=dict(ref='develop', sha=base, repo=remote))
        args = ('url', 'feature/a', 'new', 'base', 'old')
        gh.side_effect = [response('old'), response('new')]
        deliver.check_pushed_pr(*args)
        sleep.assert_called_once_with(1)
        for stale in [response('other'), response('old', 'changed')]:
            gh.side_effect = [stale]
            with self.assertRaises(SystemExit):
                deliver.check_pushed_pr(*args)
        gh.side_effect = [response('old')]*4
        with self.assertRaises(SystemExit):
            deliver.check_pushed_pr(*args)

    @patch('watch_ci.gh')
    def test_monitor(self, gh):
        success = dict(workflowName='Build and verify', createdAt='now', status='completed',
                       conclusion='success', url='test')
        gh.return_value = [success]
        with patch('builtins.print'), patch('watch_ci.time.sleep', side_effect=AssertionError):
            watch_ci.watch(None, 'a'*40, pages=False)
        with patch('watch_ci.pr_head', side_effect=['tested','changed']), patch('builtins.print'):
            with self.assertRaises(SystemExit):
                watch_ci.watch('1', 'tested')
        gh.return_value = [dict(success, conclusion='failure')]
        with patch('builtins.print'), self.assertRaises(SystemExit):
            watch_ci.watch(None, 'a'*40, pages=False)
