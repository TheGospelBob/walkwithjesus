# Rebuilds data/bible/gospels.<id>.json from a full KJV JSON ({Book:{ch:{v:text}}})
# and the scrollmapper BSB.json. Usage: python3 tools/build_gospels.py KJV_bible.json BSB.json data/bible
import json,sys,re
kjv_path,bsb_path,out=sys.argv[1:4]
G=["Matthew","Mark","Luke","John"]
exp={"Matthew":[25,23,17,25,48,34,29,34,38,42,30,50,58,36,39,28,27,35,30,34,46,46,39,51,46,75,66,20],
"Mark":[45,28,35,41,43,56,37,38,50,52,33,44,37,72,47,20],
"Luke":[80,52,38,44,39,49,50,56,62,42,54,59,35,35,32,31,37,43,48,47,38,71,56,53],
"John":[51,25,36,54,47,71,53,59,41,42,57,50,38,31,27,33,26,40,42,31,25]}
k=json.load(open(kjv_path,encoding="utf-8"))
b=json.load(open(bsb_path,encoding="utf-8"))
bb={x["name"]:{str(c["chapter"]):{str(v["verse"]):v["text"] for v in c["verses"]} for c in x["chapters"]} for x in b["books"]}
def norm(s): return re.sub(r"\s+"," ",s).strip()
meta={
 "kjv":dict(id="kjv",name="King James Version",abbr="KJV",year=1611,license="Public Domain",
   notice="Scripture quotations from the King James Version (public domain)."),
 "bsb":dict(id="bsb",name="Berean Standard Bible",abbr="BSB",year=2022,license="Public Domain",
   notice="The Holy Bible, Berean Standard Bible, BSB is produced in cooperation with Bible Hub, Discovery Bible, OpenBible.info, and the Berean Bible Translation Committee. This text of God's Word has been dedicated to the public domain."),
}
for tid,src in (("kjv",k),("bsb",bb)):
    books={}
    for g in G:
        books[g]={}
        for ci,n in enumerate(exp[g],1):
            ch=src[g].get(str(ci),{})
            books[g][str(ci)]={str(v):norm(ch.get(str(v),"")) for v in range(1,n+1)}
        extra=[(c,v) for c in src[g] for v in src[g][c] if int(c)>len(exp[g]) or int(v)>exp[g][int(c)-1]]
        empty=[f"{c}:{v}" for c,cc in books[g].items() for v,t in cc.items() if not t]
        print(tid,g,"verses",sum(len(c) for c in books[g].values()),"empty",empty,"extra",extra)
    doc=dict(meta[tid],books=books)
    json.dump(doc,open(f"{out}/gospels.{tid}.json","w",encoding="utf-8"),ensure_ascii=False,separators=(",",":"))
print(repr(bb["Matthew"]["5"]["3"]), repr(bb["John"]["3"]["16"]))
