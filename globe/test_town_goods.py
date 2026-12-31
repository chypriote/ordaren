import csv, unittest
import town_goods, town_numbers as t


class Goods(unittest.TestCase):
    """the list in base/first-day/ says what town_goods.py says, and each grain has its home"""
    @classmethod
    def setUpClass(cls):
        cls.rows = {r['place']: r for r in town_goods.goods(town_goods.c.Globe())}

    def test_list_is_current(self):
        with open(t.LISTS / 'goods-of-places.csv', encoding='utf-8') as f:
            self.assertEqual({r['place']: r for r in csv.DictReader(f)}, {n: {k: str(v) for k, v in r.items()} for n, r in self.rows.items()})

    def test_each_grain_has_its_home(self):
        for place, grain in (('Solvano', 'orzina'), ('Galzot', 'debru'), ('Valmor', 'cacino')):
            r = self.rows[place]
            self.assertEqual(max(town_goods.GRAINS, key=r.get), grain, place)
            self.assertEqual(r[f'wants_{grain}'], 10, place)


if __name__ == '__main__':
    unittest.main()
