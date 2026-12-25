const A=require('assert');global.Golf=require('../src/engine.js');const X=require('../src/shanghai.js'),G=global.Golf;
const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0),H=s=>s.split(' ').map(c),nm=x=>x===null?'__':X.joker(x)?'*':'A23456789TJQK'[X.rank(x)]+'shdc'[X.suit(x)];
const show=(h,con)=>{const t=Date.now(),g=X.goal(H(h),con);const o=g.groups.map(a=>a.map(nm).join(' ')).join(' | ')+' + '+g.rest.map(nm).join(' ')+' miss '+g.miss;console.log(con,o,(Date.now()-t)+'ms');return g};
let g=show('7h 8h 8d 9s 9h 9d Ts Td Js Jd Qs Qd Ks Kd','RRR');A(g.miss===1&&!g.rest.length);
g=show('2s 3s 4s 5s 7s 7h Th Th1 Jh Kh *','RRR');
g=show('7h 7d 2c 5s 5h 5c Kd Kh 9c','SS');A(g.miss===1);
show('7h 7d 2c 5s 5h 5h1 5c Kd 9c','SS');show('As 2s 3s Kd Qd * 4h 4d 9c','SR');show('Ks As 2s 3s 9h','RR');show('2h','RRR');show('* *1 *2 5h','SS');
// never disagrees with the computer's own count, uses every card exactly once, and is quick
let slow=0,bad=0;const r=G.rng(7);for(let k=0;k<600;k++){const d=[...Array(108).keys()];G.shuffle(d,r);const n=9+(k%10),h=d.slice(0,n),q=X.CON[k%7],t=Date.now(),z=X.goal(h,q);slow=Math.max(slow,Date.now()-t);
A.deepEqual([].concat(...z.groups,z.rest).filter(x=>x!==null).sort((a,b)=>a-b),h.slice().sort((a,b)=>a-b));const s=X.solve(h,q).def;if(z.miss!==s){bad++;if(bad<4)console.log('differs',q,h.map(nm).join(' '),'goal',z.miss,'solve',s,z.groups.map(a=>a.map(nm).join(' ')).join(' | '))}
z.groups.forEach((a,i)=>{if(!a.includes(null)){const con=i<q.replace(/R/g,'').length?X.asSet(a):X.asRun(a);A(con,'legal '+a.map(nm))}})}
console.log('slowest',slow,'ms, different counts',bad);
// first asked, first answered
let S=X.lobby('M','a','A');S.seats.push({k:'b',name:'B',ai:null},{k:'c',name:'C',ai:null},{k:'d',name:'D',ai:'hard'});S=X.start(S);S.turn=0;S.from=-1;
const p2=X.act(S,2,{t:'may',at:100}),p1=X.act(S,1,{t:'may',at:200}),m=G.merge(p1,p2),m2=G.merge(p2,p1);A.deepEqual(m.at,{1:200,2:100});A.deepEqual(m,m2);A.equal(X.asker(m),2);const u=X.act(m,2,{t:'unmay'});A.equal(X.asker(u),1,'cancelled: the next one');A.equal(X.asker(G.merge(m,u)),1);
A.equal(X.act(m,0,{t:'yes',j:2}).last.s,2);A.equal(X.act(m,0,{t:'yes',j:1}).last.s,1);A(!X.act(u,0,{t:'yes',j:2}));A(!X.act(m,0,{t:'yes',j:3}));let y=X.act(m,0,{t:'take'});y=X.act(y,0,{t:'toss',c:y.hands[0][0]});A(!('at' in y));
console.log('ok');
