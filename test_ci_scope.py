"""Exercise verification routing without network calls or package builds."""
import unittest
from unittest.mock import patch
import ci_scope as ci


class VerificationScope(unittest.TestCase):
    def setUp(self):
        self.pr = dict(number=7, merged_at='today', merge_commit_sha='merge',
                       base=dict(ref='develop'), head=dict(sha='head', repo=dict(full_name='repo')))
        self.run_info = dict(id=42, head_sha='head', event='pull_request', status='completed',
                             conclusion='success', path='.github/workflows/verify.yml', run_attempt=2)
        self.marker = dict(name='verified-7-tree-2', expired=False)

    def lookup(self, tree='tree'):
        responses = iter([[self.pr], dict(workflow_runs=[self.run_info]), dict(artifacts=[self.marker])])
        return ci.verified_run('repo', 'merge', tree, lambda path: next(responses))

    def test_exact_match(self):
        self.assertEqual(self.lookup(), 42)
        self.assertIsNone(self.lookup('different'))

    def test_missing_or_stale_evidence(self):
        for record, changes in [
            (self.pr, dict(merge_commit_sha='other', merged_at=None)),
            (self.run_info, dict(head_sha='other', conclusion='failure', status='queued',
                                 run_attempt=3, event='push', path='other.yml')),
            (self.marker, dict(expired=True, name='documentation')),
        ]:
            for key, value in changes.items():
                with self.subTest(key=key), patch.dict(record, {key: value}):
                    self.assertIsNone(self.lookup())
        self.assertIsNone(ci.verified_run('repo', 'direct', 'tree', lambda path: []))

    @patch.object(ci, 'guides_only', return_value=True)
    def test_protected_runs(self, guides):
        for event, ref in [('push', 'refs/heads/main'), ('push', 'refs/tags/v1'),
                           ('workflow_dispatch', 'refs/heads/develop')]:
            self.assertEqual(ci.scope(event, ref, {}), 'full')
        guides.assert_not_called()
        self.assertEqual(ci.scope('push', 'refs/heads/develop', {'before': 'base'}), 'docs')
        payload = dict(pull_request=dict(base=dict(sha='base')))
        self.assertEqual(ci.scope('pull_request', 'refs/pull/7/merge', payload), 'docs')
        guides.return_value = False
        self.assertEqual(ci.scope('pull_request', 'refs/pull/7/merge', payload), 'full')

    @patch.dict(ci.os.environ, GITHUB_REPOSITORY='repo', GITHUB_SHA='merge')
    @patch.object(ci, 'verified_run', side_effect=TimeoutError)
    def test_api_failure(self, lookup):
        self.assertEqual(ci.scope('push', 'refs/heads/develop', {}), 'full')
        lookup.assert_called_once()
