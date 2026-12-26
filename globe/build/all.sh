python3 step1.py 4096 10 > s4.log 2>&1 && python3 final.py rivers > r.log 2>&1 && (python3 places.py > pl.log 2>&1 &) ; 
A=""; for y in 1 2 0 3; do for x in 0 1 2 3 4 5 6 7; do A="$A $x,$y"; done; done
python3 final.py t $A > t.log 2>&1; echo END >> t.log
