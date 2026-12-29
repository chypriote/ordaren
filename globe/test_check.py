"""The score of a city spot stays true to the cities that it was tuned on. Run: python globe/test_check.py"""
import unittest

import check

# cities that Nico moved: the spot before, and the spot that Nico accepted
MOVED = {'Benarve': ((-76.0, 19.0), (-75.33, 17.23)), 'Vauquet': ((-107.0, 5.0), (-105.13, 4.79)),
         'Luscet': ((-86.0, 22.5), (-85.32, 22.5)), 'Maigel': ((-93.4, 6.4), (-92.27, 5.8)),
         'Labrig': ((-164.65, -9.58), (-163.7, -11.38)), 'Mezzau': ((103.4, 12.0), (102.55, 13.26)),
         'Ridouce': ((-155.85, -6.62), (-154.45, -6.44)), 'Ferrun': ((-16.45, -12.61), (-17.75, -13.42)),
         'Lirost': ((41.48, 25.0), (41.89, 23.92)), 'Bonripos': ((-2.25, -17.85), (-3.19, -19.56)),
         'Malfan': ((-17.47, 7.44), (-17.78, 7.35)), 'Tendelo': ((-16.28, -1.43), (-15.78, -2.96)),
         'Bomola': ((-12.25, 14.62), (-12.38, 14.53)), 'Tagnova': ((1.663, 18.203), (2.1, 18.1)),
         'Galzot': ((93.75, 5.25), (93.29, 5.34))}
# cities that stay where the globe has them
STAYS = ('Solvano Campouvre Bandur Zommar Girest Caldrun Ruvalda Bevvig Quires Foscar Coflens Narmay Valmor '
         'Graddon Selmarc Bostre Ulonda Lumera Madrel Porzate').split()


class Site(unittest.TestCase):
    def test_cities(self):
        g = check.Globe()
        land = check.Land(g)
        for name in [*MOVED, *STAYS]:
            start, chosen = MOVED.get(name) or (g.at(name), g.at(name))
            with self.subTest(name):
                spots = land.site(start, check.other_towns(g, start, name))[1]
                self.assertLess(min(check.km(point, chosen) for point, _, _ in spots), 25)


if __name__ == '__main__':
    unittest.main()
