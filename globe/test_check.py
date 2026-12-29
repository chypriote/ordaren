"""The spots that Nico chose for a city stay among the best spots of check.py. Run: python globe/test_check.py"""
import unittest

import check

CHOSEN = {'Maigel': ((-93.4, 6.4), (-92.3, 5.8)),     # the start, and the spot of Nico
          'Vauquet': ((-107.0, 5.0), (-105.1, 4.7)),
          'Benarve': ((-76.0, 19.0), (-75.3, 17.2))}


class Site(unittest.TestCase):
    def test_spots_of_nico(self):
        land = check.Land(check.Globe())
        for name, (start, chosen) in CHOSEN.items():
            with self.subTest(name):
                spots = land.site(start, [])[1]
                self.assertEqual(len(spots), check.SPOTS)
                self.assertLess(min(check.km(point, chosen) for point, _, _ in spots), 25)


if __name__ == '__main__':
    unittest.main()
