# Makes puzzles.json for the shared crossword from puzzles.txt (each checked against a checksum taken from the original file), Girl Dinner
# (their public repository) and the family's Princess Bride puzzle. All but the last are CC BY 4.0: credit is shown in the game, changed clues are marked.
import json,re,sys
OWN={ # clues rewritten for playing with the whole family: puzzle -> {answer: clue}
 'Speak Up!':{'INTENSE':'Extremely strong, as emotions'}, 'Two by Two':{'LIGHTEN':'Make less heavy'}, "I'm Alright":{'AKON':'Senegalese-American singer of "Lonely"'},
 'Garden Party':{'DJOKOVIC':'Serbian tennis great Novak'}, 'Girl Dinner':{'LEASH':'Dog walker’s need'} }
def words(R):
    H,W=len(R),len(R[0]); b=lambda r,c:r<0 or c<0 or r>=H or c>=W or R[r][c]=='#'; A,D=[],[]
    for r in range(H):
        for c in range(W):
            if b(r,c): continue
            if b(r,c-1) and not b(r,c+1): e=c; s=''; 
            else: s=None
            if s is not None:
                while not b(r,e): s+=R[r][e]; e+=1
                A.append(s)
            if b(r-1,c) and not b(r+1,c):
                e=r; s=''
                while not b(e,c): s+=R[e][c]; e+=1
                D.append(s)
    return A,D
def add(out,id,title,by,url,R,a,d,own={}):
    assert len({len(x) for x in R})==1,(title,[len(x) for x in R]); A,D=words(R); assert (len(A),len(D))==(len(a),len(d)),(title,len(A),len(a),len(D),len(d)); n=0
    for L,W in ((a,A),(d,D)):
        for i,w in enumerate(W):
            if w in own: L[i]=own[w]; n+=1
    assert n==len(own),(title,n); out.append(dict(id=id,t=title,by=by,url=url,own=n,g=R,a=a,d=d)); return A,D
if __name__=='__main__':
    out=[]
    j=json.load(open('princess.json',encoding='utf-8')); add(out,'princess',j['t'],'Anthony','',j['g'],j['a'],j['d'])
    for block in re.split(r'^=== ',open('puzzles.txt',encoding='utf-8').read(),flags=re.M)[1:]:
        head,rest=block.rstrip('\n').split('\n',1); url,h=head.split(' '); x=5381
        for ch in rest: x=((x*33)^ord(ch))&0xffffffff
        assert x==int(h),('checksum',rest[:30],x,h); L=rest.split('\n'); k=L.index('--'); A,D=add(out,re.sub(r'[^a-z]','',L[0].lower()),L[0],L[1],url,L[2].split('/'),L[3:k],L[k+1:],OWN.get(L[0],{}))
        if len(sys.argv)>1:
            for w,c in list(zip(A,L[3:k]))+list(zip(D,L[k+1:])): print(L[0][:8],'|',w,'|',c[:90])
    j=json.load(open('girldinner.json',encoding='utf-8')); add(out,'girldinner',j['t'],j['by'],'https://crosswordnexus.com/blog/',j['g'],j['a'],j['d'],OWN[j['t']])
    json.dump(out,open('puzzles.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    print([(p['t'],len(p['g'][0]),len(p['g']),p['own']) for p in out])
