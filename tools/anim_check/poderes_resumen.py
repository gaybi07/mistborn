# Resumen de poderes_check.gd por poder: saltos de pose (un hueso a más de 2,2 veces sus vecinos, fuera de los primeros
# 4 cuadros; los de al lado del reinicio del bucle son la entrada al gesto), codo mínimo, mano más cerca del torso y
# más atrás de la espalda. Marca CODO < 25°, MANO DENTRO < 9 cm y MANO ATRÁS > 20 cm (mirar en hojas: armar un tiro o
# abrir los brazos va atrás de verdad).
import sys,re,collections
rows=collections.defaultdict(list)
for l in open(sys.argv[1],encoding="utf8",errors="ignore"):
    m=re.match(r"(\S+) (\d+) ([\d.]+)s (\S+)\s+(.*)\| max=([\d.]+)",l)
    if not m: continue
    d={k:float(v) for k,v in re.findall(r"(\w+)=([-\d.]+)",m.group(5))}
    rows[m.group(1)].append((int(m.group(2)),m.group(4),float(m.group(6)),d))
for tag,r in rows.items():
    issues=[]
    # saltos: un hueso a más del doble que sus vecinos (y > 1.5 m/s), fuera de los primeros 4 cuadros
    for i,(k,st,mx,d) in enumerate(r):
        nb=[x[2] for x in r[max(0,i-3):i]+r[i+1:i+4]]
        med=sorted(nb)[len(nb)//2] if nb else 0
        if k>3 and mx>1.5 and mx>2.2*med:
            top=max([b for b in ["head","hl","hr","fl","fr","hips"] if b in d],key=lambda b:d[b])
            issues.append(f"salto k={k} {top} {mx:.1f}/{med:.1f}")
    el=min(min(x[3]["codol"],x[3]["codor"]) for x in r)
    ins=min(min(x[3]["dentrol"],x[3]["dentror"]) for x in r)
    beh=max(max(x[3]["atrasl"],x[3]["atrasr"]) for x in r)
    flag=[]
    if el<25: flag.append(f"CODO {el:.0f}°")
    if ins<0.09: flag.append(f"MANO DENTRO {ins:.2f}")
    if beh>0.2: flag.append(f"MANO ATRÁS {beh:.2f}")
    print(f"{tag[:42]:42s} codo min {el:3.0f}° mano-torso {ins:.2f} atrás {beh:+.2f} {' '.join(flag)} | {'; '.join(issues[:6])}")
