# Version 61: new inns where a way between two beds grew too long. Run it once in globe/build, on the files of version 60: python3 v61.py
# Nico accepted them (2027-01-01). A busy road can have an inn with no water near. An inn within 60 km of a crossroad stands on it.
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent));import land

INNS=[(-35.46,-17.19),(88.70,-3.98),(-40.52,20.65),(-131.92,15.21),(123.74,9.31),(15.32,-8.96),(117.90,28.73),(140.10,-7.73),
      (176.77,-9.91),(3.60,-19.70),(-14.66,-16.00),(-127.00,16.79),(35.12,-0.39),(167.98,-24.10),(-137.48,4.55),(84.49,12.09),(38.74,-20.11)]
INN=0

land.write('villages',land.read('villages')+[[round(x*20),round(y*20),INN] for x,y in INNS])
