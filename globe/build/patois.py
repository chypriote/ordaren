# Names on the page. Map files keep the first spelling (Bonavo) as the key; the list comes from the thread that makes the names.
import re,json,os
P='/mnt/project-files/names/places-names.json'
M={k:v for k,v in json.load(open(P)).items() if k!=v}
rx=re.compile(r'\b('+'|'.join(M)+r')\b')
R=re.compile(r'\b[Tt]he road (?=Orshon|'+'|'.join(v for k,v in M.items() if k.endswith('shon'))+r')')  # "shon" already means road
def say(t): return R.sub('',rx.sub(lambda m:M[m[1]],t))
