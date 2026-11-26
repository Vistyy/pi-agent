import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

CHECK = Path(__file__).with_name('check-pr-body.py')


class PrBodyCheckTests(unittest.TestCase):
    def test_rejects_local_evidence_paths(self):
        for path in ['/Users/author/work/results.json', '/home/author/results.json',
                     '/tmp/probe.json', 'docs/tmp/verify/run/', '../docs/tmp/run.json',
                     'file:///Users/author/screenshot.png', r'C:\Users\author\results.json']:
            with self.subTest(path=path):
                result = subprocess.run([sys.executable, str(CHECK)], input=f'Evidence: `{path}`',
                                        capture_output=True, text=True)
                self.assertEqual(result.returncode, 1)
                self.assertIn('Line 1:', result.stderr)

    def test_accepts_source_paths_and_reviewer_entry_points(self):
        body = 'Changed `src/api/Mapper.cs`. Test `/v1/members/me` at http://localhost:3000.\n'
        body += 'CI: https://dev.azure.com/team/project/_build/results?buildId=123\n'
        result = subprocess.run([sys.executable, str(CHECK)], input=body, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0)

    def test_rejects_verification_noise_from_past_bodies(self):
        for line in ['- All 591 worker unit tests and 126 worker component tests passed locally and in the PR pipeline.',
                     'Unit tests: 457 passed. Component tests: 57 passed, with one existing skip.',
                     '- CSharpier and `git diff --check` passed.',
                     '- All five new regression cases failed before the implementation and pass afterward.',
                     '- All three new regression cases failed against the original implementation and passed after the change.',
                     'Remote build and SonarCloud results are pending.',
                     'Run the standard PR pipelines through DEV deployment and their existing functional test suites.',
                     'Run the API unit and component test projects.']:
            with self.subTest(line=line):
                result = subprocess.run([sys.executable, str(CHECK)], input=line, capture_output=True, text=True)
                self.assertEqual(result.returncode, 1)
                self.assertIn('Line 1:', result.stderr)

    def test_accepts_behavior_evidence_and_qa_notes(self):
        body = ('In DEV, a new-membership order completed and its Communications API call went through the internal APIM hostname.\n'
                'Regression tests invoke both registered clients with different internal and external URLs.\n'
                'Missing internal configuration fails the existing options validation.\n'
                'In SIT, sign up with a card and confirm the member receives a PIN.\n'
                'The ticket reported 1 failed / 24 passed / 26 skipped functional scenarios in the DLQ run.\n')
        result = subprocess.run([sys.executable, str(CHECK)], input=body, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_reads_the_body_file(self):
        with tempfile.TemporaryDirectory() as directory:
            file = Path(directory) / 'body.md'
            file.write_text('Evidence: `docs/tmp/private.json`', encoding='utf-8')
            result = subprocess.run([sys.executable, str(CHECK), str(file)], capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)


if __name__ == '__main__':
    unittest.main()
