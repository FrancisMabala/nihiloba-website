import unittest

from scripts.select_frontend_ci import RISK_SOURCE, select_scope


class FrontendCISelectionTests(unittest.TestCase):
    def test_documentation_only(self):
        self.assertEqual(select_scope([("M", "docs/guide.md")]), "docs")
        self.assertEqual(select_scope([("M", "docs/guide.md")], False), "full")

    def test_scoped_presentation_paths(self):
        self.assertEqual(select_scope([("M", "app/components/shida/meda-luggage-facts.tsx")]), "focused")
        self.assertEqual(select_scope([("M", "app/components/shida/services-today.css")]), "focused")
        self.assertEqual(select_scope([("M", "app/lib/wenze-copy.ts")]), "focused")

    def test_unknown_or_risky_changes_get_full_validation(self):
        for changes in ([], [("M", "app/services/shida/auth.ts")],
                        [("M", "app/components/button.css")],
                        [("M", "app/components/shida/meda-navigation.tsx")],
                        [("M", "app/components/shida/meda-identity-gate.tsx")],
                        [("M", "app/components/shida/meda-listing-form.tsx")],
                        [("M", "app/components/shida/candidate-profile-space.tsx")],
                        [("M", "app/components/shida/meda-marketplace.tsx")],
                        [("M", "app/components/shida/meda-participation.tsx")],
                        [("M", "app/components/shida/job-search-space.tsx")],
                        [("M", "app/components/shida/meda-luggage-facts.tsx"),
                         ("M", "app/components/shida/restaurant-daily.tsx")],
                        [("M", "app/components/button.css"), ("M", "app/page.tsx")],
                        [("D", "docs/guide.md")], [("M", ".github/workflows/validation.yml")]):
            with self.subTest(changes=changes):
                self.assertEqual(select_scope(changes), "full")

    def test_private_and_mutation_source_markers(self):
        for source in ("fetch('/api/private')", "useSession()", "method: 'DELETE'", "localStorage.getItem('token')"):
            with self.subTest(source=source):
                self.assertIsNotNone(RISK_SOURCE.search(source))
