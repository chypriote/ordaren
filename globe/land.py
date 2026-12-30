"""Reads and writes the land of the world: the JSON files in base/land/. One place, road, village or path stands on each line."""
import json
from pathlib import Path

LAND = Path(__file__).resolve().parent.parent / 'base/land'


def read(name):
    return json.loads((LAND / f'{name}.json').read_text(encoding='utf-8'))


def write(name, rows):
    lines = ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) for row in rows)
    (LAND / f'{name}.json').write_text(f'[\n{lines}\n]\n', encoding='utf-8', newline='\n')
