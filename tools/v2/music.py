from snd import *
CH={'Dm':[38,50,57,62,65],'F':[41,53,57,60,65],'C':[36,48,55,60,64],'Gm':[43,50,55,58,62],'Bb':[34,46,53,58,62],'Am':[33,45,52,57,60],'A':[33,45,52,57,61]}
def battle(name,bpm=116,tr=0,hot=False):
    u=60/bpm/3; bar=12*u
    A1='5:3 7:2 8:1 7:3 5:3 | 4:2 5:1 7:3 5:6 | 8:3 10:2 8:1 7:3 8:3 | 7:2 5:1 4:3 5:6'; A2='5:3 7:2 8:1 10:3 12:3~ | 11:2 10:1 8:3 10:6 | 8:2 7:1 5:2 7:1 8:3 7:3 | 5:2 4:1 3:3 5:6'
    Bm='10:6 9:3 8:3 | 10:9 -:3 | 8:6 7:3 5:3 | 7:9 -:3 | 8:3 10:3 12:6~ | 11:3 10:3 8:6 | 7:3 8:3 7:3 5:3 | 5:10 -:2'
    form=[('I',['Dm']*4),('A',['Dm','Dm','F','Dm','Dm','C','Gm','Dm']),('B',['Bb','F','C','Dm','Bb','C','Gm','Dm']),('D',['Dm','Dm','C','C']),('A+',['Dm','Dm','F','Dm','Bb','C','Gm','Dm'])]
    if hot: form=[('I',['Dm','Dm']),('B',['Bb','F','C','Dm','Bb','C','Gm','Dm']),('D',['Dm','C']),('A+',['Dm','Dm','F','C','Bb','C','Gm','Dm']),('A+',['Dm','Bb','F','C','Gm','Bb','A','Dm'])]
    nb=sum(len(c) for _,c in form); mx=Mix(nb*bar); t=0
    for sec,ch in form:
        full=sec in('B','A+')
        for i,c in enumerate(ch):
            r=CH[c]; tb=t+i*bar
            # 북: 자진모리
            for k,(p,v) in enumerate([(0,1),(3,.35),(5,.5),(6,.8),(9,.45),(11,.55)]): mx.add(buk(v,62 if p in(0,6) else 78,p==0),tb+p*u,.95 if sec!='I' or i>0 else .7,(-.1,.12)[k%2],.28)
            if hot or full:
                for p in(0,2,3,6,8,9): mx.add(buk(.5,98),tb+p*u,.5,.35,.3)
            for p,v in [(2,.5),(3,.9),(5,.6),(8,.5),(9,.9),(10,.45),(11,.6)]: mx.add(tak(v),tb+p*u,.42,-.35,.25)
            if full:
                for p,v in [(0,1),(3,.5),(5,.6),(6,.8),(8,.5),(9,.5),(11,.6)]: mx.add(kkw(v),tb+p*u,.30,.45,.3)
            if i%4==0: mx.add(jing(1),tb,.8 if full else .5,-.2,.5)
            # 거문고 바탕 + 가야금 물결
            for p in(0,3,5,6,9,11): pl(mx,r[1]+tr-(12 if p==0 else 0),tb+p*u,.50,1.2,-.25,.2,bright=.35,decay=.993,pos=.1)
            if sec!='I' or i>1:
                for p,q in enumerate([2,3,4,3,2,3,4,3,2,4,3,2]): pl(mx,r[q]+tr+12,tb+p*u,.20 if p%3 else .28,1.1,.3,.35,bright=.7)
            # 현악
            for p in((0,1,2,3,5,6,7,8,9,11) if full or hot else (0,3,5,6,9,11)): mx.add(strings([r[1]+tr,r[2]+tr],u*.55,1,.012,2600),tb+p*u,1.15 if p%3==0 else .8,0,.25)
            if sec!='I': mx.add(strings([r[2]+tr,r[3]+tr,r[4]+tr],bar*.95,1,.3,1500 if not full else 2400),tb,1.5 if full else 1.05,0,.4)
            if full: 
                for p,l in((0,5),(6,3),(9,3)): mx.add(horns(r[2]+tr,l*u*.95),tb+p*u,.9,-.15,.4)
        if sec=='I': line(mx,'-:24 5:9 -:3 7:3 8:9' if not hot else '-:12 8:3 10:9',t,u,taepyeongso,.55,.15,.5,tr)
        if sec=='A': line(mx,A1+' '+A2,t,u,daegeum,1.15,.1,.45,tr+12-12)
        if sec=='B': line(mx,Bm,t,u,taepyeongso,.66,.12,.5,tr); line(mx,Bm,t,u,haegeum,.55,-.2,.5,tr-0)
        if sec=='D': line(mx,'-:3 3:3 5:6 | 4:3 5:3 7:6 | -:3 5:3 7:6 | 8:3 10:3 8:6' if len(ch)==4 else '-:3 5:3 7:6 | 8:3 10:3 8:6',t,u,haegeum,.75,0,.5,tr)
        if sec=='A+': line(mx,A1+' '+A2,t,u,taepyeongso,.58,.12,.5,tr); line(mx,A1+' '+A2,t,u,daegeum,.8,-.1,.5,tr)
        t+=len(ch)*bar
    save(name,mx.out(2.2,4600))
def title():
    u=60/63/2; bar=12*u; ch=['Dm','Dm','Bb','C','Dm','F','Gm','Dm','Bb','F','C','Dm','Gm','Bb','C','Dm']; mx=Mix(len(ch)*bar)
    for i,c in enumerate(ch):
        r=CH[c]; tb=i*bar
        for p,q in enumerate([1,2,3,4,3,2,3,4,3,4,3,2]): 
            if not(i%4==3 and p>7): pl(mx,r[q]+(12 if q<3 else 0),tb+p*u+rng.rand()*.012,.34 if p%3 else .44,3,.25-(p%5)*.08,.5,bright=.5)
        pl(mx,r[0]+12,tb,.55,3.5,-.2,.4,bright=.25,pos=.1); mx.add(strings([r[1],r[2],r[3]],bar,1,1.3,1000+i*55),tb,1.0+i*.05,0,.6)
        if i>=8: mx.add(strings([r[3]+12,r[4]+12],bar,1,1.5,2200),tb,.65,0,.6)
        for p,v in((0,.8),(8,.3),(9,.45)): mx.add(buk(v,55,p==0),tb+p*u,.55 if i>3 else .3,0,.55)
        if i%4==0: mx.add(jing(.8),tb,.6,-.3,.7)
    line(mx,'-:24 | 5:3 7:1 8:5~ 7:1 5:2 | 4:2 5:1 7:3~ 5:6 | 8:3 10:3 8:2 7:1 8:3 | 7:2 5:1 4:3 5:6 | 7:3 8:1 10:5~ 8:3 | 7:2 5:1 4:2 3:1 5:6',0,u,daegeum,.9,.05,.65)
    line(mx,'10:6 9:2 8:4 | 10:3 12:6~ 10:3 | 9:3 8:3 7:2 8:4 | 7:2 5:1 4:3 5:6 | 7:3 8:3 10:6~ | 8:2 7:1 5:3 7:6 | 8:3 7:3 5:2 4:1 3:3 | 5:10 -:2',8*bar,u,haegeum,.78,-.12,.65); line(mx,'10:6 9:2 8:4 | 10:3 12:6~ 10:3 | 9:3 8:3 7:2 8:4 | 7:2 5:1 4:3 5:6 | 7:3 8:3 10:6~ | 8:2 7:1 5:3 7:6 | 8:3 7:3 5:2 4:1 3:3 | 5:10 -:2',8*bar,u,daegeum,.6,.2,.65)
    save('title',mx.out(3.2,3800,drive=1.1))
def story():
    u=60/76/2; bar=8*u; ch=['Dm','Gm','C','F','Bb','Gm','Am','Dm']*2; mx=Mix(len(ch)*bar); pat=[[1,3,4,3],[1,3,2,4]]
    for i,c in enumerate(ch):
        r=CH[c]; tb=i*bar
        for p,q in zip((0,2,3,5,6,7),(1,3,4,2,3,4)): pl(mx,r[q]+12,tb+p*u+rng.rand()*.015,.36,2.6,.2-(p%3)*.2,.45,bright=.45,vib=.12 if p==3 else 0)
        pl(mx,r[0]+12,tb,.42,2.8,-.25,.35,bright=.22,pos=.1); mx.add(strings([r[1],r[2],r[3]],bar,1,1,900),tb,.7,0,.5)
        if i>=8:
            for p,v in((0,.5),(3,.2),(6,.3)): mx.add(buk(v,70),tb+p*u,.35,0,.4)
            mx.add(rim(.4),tb+4*u,.3,-.3,.4)
    line(mx,'-:8 | -:4 5:2 7:2 | 8:3 7:1 5:4 | -:8 | -:2 5:2 4:1 3:3 | 2:2 3:1 5:5~ | 4:3 3:1 2:4 | 0:6 -:2 | 5:3 7:1 8:4 | 7:2 5:1 4:5 | 8:3 10:1 8:4 | 7:6 -:2 | 5:2 7:2 8:4~ | 7:2 5:2 4:4 | 3:3 4:1 3:4 | 5:6 -:2',0,u,daegeum,.5,.08,.6); save('story',mx.out(2.8,3400,drive=.95),'96k')
def sad():
    u=60/54/2; bar=8*u; ch=['Dm','Bb','Gm','Dm','F','C','Gm','Dm','Bb','F','Gm','A','Dm','Bb','C','Dm']; mx=Mix(len(ch)*bar)
    for i,c in enumerate(ch):
        r=CH[c]; tb=i*bar; mx.add(strings([r[1],r[2],r[3]],bar,1,1.5,850+(i>7)*600),tb,1.15,0,.7)
        for p,q in((0,1),(3,3),(4,2),(6,4)): pl(mx,r[q]+(0 if q<2 else 12),tb+p*u,.34,3.4,-.15+(p%3)*.2,.6,bright=.3,vib=.2)
        if i>7: mx.add(strings([r[4]+12],bar,1,1.6,2000),tb,.5,0,.7)
        if i%8==0: mx.add(jing(.6),tb,.45,0,.8)
    line(mx,'-:8 | 5:3 4:1 3:4 | 2:2 3:1 5:5~ | 4:2 3:1 3:5 | 7:3 8:1 7:4~ | 5:2 4:2 3:4 | 2:3 3:1 2:2 1:2 | 0:7 -:1 | 10:4 8:1 7:3 | 8:3 7:1 5:4~ | 7:2 5:1 4:5 | 3:7 -:1 | 5:3 7:1 8:4 | 10:3 8:1 7:4~ | 5:2 4:1 2:2 3:3 | 5:7 -:1',0,u,haegeum,.85,0,.75); save('sad',mx.out(3.6,3200,drive=.95),'96k')
def tense():
    u=60/88/3; bar=12*u; ch=['Dm','Dm','Bb','Dm','Gm','Dm','Bb','A']*2; mx=Mix(len(ch)*bar)
    for i,c in enumerate(ch):
        r=CH[c]; tb=i*bar; mx.add(strings([r[0]+12,r[1]],bar,1,.8,700),tb,1.5,0,.5); mx.add(strings([r[3]+12,r[3]+13 if i%4==3 else r[4]+12],bar,1,.9,2600,trem=11),tb,.42+.02*i,0,.6)
        for p in(0,2,3,6,8,11): pl(mx,r[1]-(12 if p in(0,6) else 0),tb+p*u,.52,1.3,-.2,.3,bright=.3,decay=.992,pos=.08)
        for p,v in((0,1),(2,.6),(8,.35)): mx.add(buk(v,52,p==0),tb+p*u,.75,0,.5)
        if i%2: mx.add(rim(.7),tb+9*u,.4,.4,.6); mx.add(rim(.5),tb+10*u,.4,.4,.6)
        if i%4==2: mx.add(jing(.5)[::-1][-int(SR*2.2):]*.7,tb+bar-2.2,.6,.3,.6)
    line(mx,'-:24 | 5:6 4:3 3:3 | 2:10 -:2 | -:12 | 7:6 5:3 4:3 | 5:4 4:2 3:6 | 3:10 -:2 | -:12 | 5:3 7:3 8:6~ | 7:3 5:3 7:6 | 8:4 7:2 5:6 | 4:3 5:3 4:3 2:3 | 3:6 5:6~ | 4:6 3:3 2:3 | 3:10 -:2',0,u,haegeum,.72,.1,.7); save('tense',mx.out(3,3000),'96k')
def land():
    u=60/100/3; bar=12*u; ch=['Dm','Dm','F','C','Dm','Gm','C','Dm','Bb','C','F','Dm','Gm','Bb','C','Dm','Dm','F','Gm','Dm','Bb','C','Dm','Dm']; mx=Mix(len(ch)*bar)
    for i,c in enumerate(ch):
        r=CH[c]; tb=i*bar; 
        for p,v in((0,1),(2,.4),(3,.7),(6,.9),(8,.5),(9,.7),(11,.4)): mx.add(buk(v,60 if p in(0,6) else 84,p==0),tb+p*u,.95,(p%3-1)*.15,.32)
        for p,v in((0,.9),(3,.6),(4,.4),(6,.8),(9,.6),(10,.5),(11,.5)): mx.add(tak(v),tb+p*u,.40,-.4,.3)
        for p,v in((0,1),(4,.5),(6,.8),(9,.5),(10,.5)): 
            if i>=8: mx.add(kkw(v),tb+p*u,.26,.4,.35)
        if i%2==0: mx.add(jing(.9),tb,.6,-.15,.5)
        for p in(0,3,6,9): mx.add(strings([r[1],r[2]],u*1.4,1,.02,2000),tb+p*u,1.2,0,.3); pl(mx,r[1]-12,tb+p*u,.5,1.3,-.2,.2,bright=.3,decay=.993,pos=.1)
        mx.add(strings([r[2],r[3],r[4]],bar*.95,1,.4,1600),tb,1.0,0,.4)
        if i>=8:
            for p,l in((0,6),(6,6)): mx.add(horns(r[2],l*u*.9),tb+p*u,.8,.1,.4)
    m='5:3 5:2 7:1 8:3 7:3 | 8:2 7:1 5:3 7:6 | 8:3 10:3 8:2 7:1 5:3 | 4:3 5:2 7:1 5:6 | 7:3 8:2 7:1 5:3 4:3 | 2:3 3:3 5:6~ | 4:2 5:1 7:3 8:2 7:1 4:3 | 5:10 -:2'
    line(mx,m,0,u,daegeum,1.0,.1,.5); line(mx,'10:6 8:3 7:3 | 9:3 8:3 7:6 | 8:3 7:3 5:3 8:3 | 7:10 -:2 | 7:3 8:3 10:6~ | 12:3 10:3 8:3 10:3 | 9:2 8:1 7:3 8:3 9:3 | 10:10 -:2',8*bar,u,taepyeongso,.6,.1,.5); line(mx,m,16*bar,u,taepyeongso,.55,.1,.5); save('land',mx.out(2.3,4200))
def jingles():
    mx=Mix(7.5); u=.15
    for p,v in((0,1),(2,.5),(3,.7),(5,.5),(6,1),(8,.5),(9,.7),(10,.6),(11,.8),(12,1.2)): mx.add(buk(v,62,p in(0,12)),p*u,.95,0,.4); mx.add(kkw(v),p*u,.3,.3,.4)
    mx.add(jing(1.2),12*u,1,0,.6); line(mx,'5:2 7:1 8:3 7:2 8:1 10:3 12:10~',0,u,taepyeongso,.75,0,.5)
    for a,c in((0,'Dm'),(6,'C'),(12,'Dm')): mx.add(strings([x+(0) for x in CH[c][1:]],(6 if a<12 else 14)*u,1,.05,3000),a*u,2.2,0,.5); mx.add(horns(CH[c][2],(5 if a<12 else 14)*u),a*u,1.3,0,.5)
    save('win',mx.out(2.6,4500,loop=False))
    mx=Mix(7); u=.3; mx.add(jing(1),0,.9,0,.7); line(mx,'5:3~ 4:1 3:2 2:2 0:8',0,u,haegeum,1.1,0,.7)
    for a,c in((0,'Dm'),(4,'Gm'),(8,'Dm')): mx.add(strings(CH[c][1:4],(4 if a<8 else 9)*u,1,.4,1000),a*u,1.6,0,.6); mx.add(buk(.8,50,1),a*u,.8,0,.5)
    save('lose',mx.out(3.2,3200,loop=False),'96k')
def ending():
    u=60/66/2; bar=12*u; ch=['Bb','C','Dm','Dm','Bb','C','F','F','Gm','Am','Bb','C','Gm','C','Dm','Dm']; mx=Mix(len(ch)*bar)
    for i,c in enumerate(ch):
        r=CH[c]; tb=i*bar; 
        for p,q in enumerate([1,2,3,4,3,4,3,4,3,2,3,4]): pl(mx,r[q]+12,tb+p*u+rng.rand()*.012,.32,3,.25-(p%5)*.1,.5,bright=.5)
        mx.add(strings(r[1:5],bar,1,1,1300+i*80),tb,1.5,0,.6); mx.add(strings([r[3]+12],bar,1,1.2,2600),tb,.6,0,.6); pl(mx,r[0]+12,tb,.55,3.5,-.2,.4,bright=.25,pos=.1)
        if i>3:
            for p,v in((0,.9),(3,.3),(6,.6),(9,.3),(11,.4)): mx.add(buk(v,58,p==0),tb+p*u,.55,0,.5)
        if i>7: mx.add(horns(r[2],bar*.9),tb,.9,0,.5)
        if i%4==0: mx.add(jing(.8),tb,.5,0,.7)
    line(mx,'7:4 8:2 10:6~ | 9:4 8:2 7:6 | 8:3 10:3 8:3 7:3 | 5:10 -:2 | 7:4 8:2 10:6 | 12:4~ 11:2 9:6 | 10:3 8:3 7:3 8:3 | 6:10 -:2 | 10:4 12:2 13:6~ | 12:4 10:2 8:6 | 10:6 12:6 | 13:4 12:2 9:6 | 12:4 10:2 8:3 7:3 | 9:4 8:2 7:6~ | 5:12 | -:12',0,u,daegeum,.75,.1,.6); line(mx,'10:4 12:2 13:6~ | 12:4 10:2 8:6 | 10:6 12:6 | 13:4 12:2 9:6 | 12:4 10:2 8:3 7:3 | 9:4 8:2 7:6~ | 5:12 | -:12',8*bar,u,haegeum,.75,-.15,.6); save('ending',mx.out(3.2,4000,drive=1.1))
W=sys.argv[1:] or ['battle','boss','title','story','sad','tense','land','jingles','ending']
for w in W: {'battle':lambda:battle('battle'),'boss':lambda:battle('boss',132,0,True),'title':title,'story':story,'sad':sad,'tense':tense,'land':land,'jingles':jingles,'ending':ending}[w]()
