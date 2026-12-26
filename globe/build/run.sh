python3 step1.py 4096 5 > s4.log 2>&1 && python3 final.py rivers > riv.log 2>&1 && python3 places.py > pl.log 2>&1 && python3 people.py > ppl.log 2>&1
rm -f raw/*.png
for y in 0 1 2 3; do python3 final.py t 0,$y 1,$y 2,$y 3,$y 4,$y 5,$y 6,$y 7,$y > t$y.log 2>&1 & done; wait
python3 pack.py data pics > pk.log 2>&1; echo END >> pk.log
