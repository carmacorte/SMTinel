import unittest
from tools.inject_quality_governance import inject, START, END
class LauncherTest(unittest.TestCase):
    def test_add_and_repeat(self):
        original='<html><body><script>const officialFPY=42;</script></body></html>'
        result=inject(original)
        self.assertEqual(inject(result),result)
        self.assertEqual(result[:result.index(START)]+result[result.index(END)+len(END)+1:],original)
        self.assertIn('modules/quality-governance/index.html',result)
    def test_bad_markers(self):
        for value in [START,END,END+START,START+START+END]:
            with self.assertRaises(ValueError): inject(value+'</body>')
