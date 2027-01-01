"""Offline tests for local coverage selection and deployment exclusions."""
from subprocess import CompletedProcess
import unittest
from unittest.mock import patch

from deliver import GUIDES, ROOT, TOOLS
from preview_scope import skip_preview
from workspace_index import plan, ROUTES


class EfficiencyTests(unittest.TestCase):
    def test_selection(self):
        self.assertEqual(plan({'src/style.css'}), (ROUTES, False))
        self.assertEqual(plan({'src/dashboard.js'}), (['scenarios', 'assistant'], True))
        self.assertEqual(plan({'src/map-editor.js'}), (['scenarios'], True))
        self.assertEqual(plan({'src/catalog.js'}), (['builder', 'print'], True))
        for shared in ('src/interface.js', 'unknown', 'src/style.css'):
            self.assertEqual(plan({'src/catalog.js', shared}), (ROUTES, True))

    def test_pages_scope(self):
        workflow = (ROOT / '.github/workflows/static.yml').read_text()
        ignored = workflow.split('paths-ignore:')[1].split('workflow_dispatch:')[0]
        self.assertEqual({s.strip()[2:] for s in ignored.splitlines() if s.strip()}, GUIDES | TOOLS)
        self.assertFalse(any(name.startswith('src/') for name in TOOLS))

    @patch('preview_scope.subprocess.run')
    def test_preview_fallback(self, run):
        self.assertFalse(skip_preview(''))
        for status, paths, expected in [(0,b'TESTING.md\0audit_ui.py\0',True),
                                        (0,b'README.md\0src/style.css\0',False),
                                        (1,b'README.md\0',False),(0,b'unknown\0',False)]:
            run.return_value = CompletedProcess([], status, stdout=paths)
            self.assertEqual(skip_preview('a'*40), expected)
