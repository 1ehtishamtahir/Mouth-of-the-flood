from pathlib import Path
import csv,json
root=Path(__file__).resolve().parent.parent/'data'
def save(file,head,rows):
 with (root/(file+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(head.split('|'));w.writerows(rows)
weights={'Base':[20,20,15,15,8,8,5,4,3,2],'Equal':[25]*4,'Play':[55,15,15,15],'AI':[15,55,15,15],'Execution':[15,15,55,15],'Solo':[12,12,18,10,5,35,2,2,2,2]}
rows=[]
for x in (root/'concepts.txt').read_text().splitlines():
 *a,d=x.split('|');s=list(map(int,d));assert len(s)==10
 rows.append(a+s+[round(sum(k*v for k,v in zip(w,s))/10,2)for w in weights.values()])
rows.sort(key=lambda x:-x[18])
save('Concepts','Title|Genre|Player action|AI role|Reveal|Variation|Comparator|Risk|Play|AI|Execution|Code|Originality|Feasibility|Visual audio|Replay|Demo|Sponsor|Base|Equal|Play-heavy|AI-heavy|Exec-heavy|Solo-heavy',rows)
for i,w in enumerate(weights):print(w,[(r[0],r[18+i])for r in sorted(rows,key=lambda r:-r[18+i])[:4]])
print([(r[0],r[18])for r in rows[:10]])
for n,h in [('games','Title|Mechanic|Source|Inference'),('winners','Title|Event|Placement|Source|Evidence|Inference'),('intel','Topic|Source|Observation|Action')]:
 save(n,h,json.loads((root/(n+'.json')).read_text()))
