const G=require('../src/engine.js'),A=require('assert');
const sc=(...c)=>G.score(c).total;
A.equal(sc(1,2,3,4,1,2,3,4),0);A.equal(sc(8,8,1,2,8,8,3,4),0-10+10);A.equal(sc(7,7,7,0,7,7,7,1),-15+1);A.equal(sc(9,9,9,9,9,9,9,9),-20);A.equal(sc(-5,-5,0,0,-5,-5,0,0),-30-10);A.equal(sc(-5,1,2,3,-5,4,5,6),-10+21);A.equal(sc(12,1,2,3,-5,4,5,6),28);A.equal(sc(-5,-5,1,2,-5,-5,3,4),-30+10);
const wins={easy:0,hard:0},tot={easy:0,hard:0};let turns=[],N=1500,hs=[];
for(let k=0;k<N;k++){let S=G.lobby('S'+k,'a','A');S.seats=[{k:'gma',name:'x',ai:'easy'},{k:'gpa',name:'y',ai:'hard'}];if(k%2)S.seats.reverse();S=G.start(S);let n=0;
 while(S.phase!=='done'){ if(S.phase==='holeend'){S=G.settle(S);continue;} const T=G.act(S,S.turn,G.think(S,S.turn)); A(T,JSON.stringify(G.think(S,S.turn))+S.need); 
  const cnt=T.deck.length+T.disc.length+T.hands.length*8+(T.held?1:0);A.equal(cnt,108); A(G.valid(T)); S=T; A(++n<9000,'endless'); }
 turns.push(n);const t=S.seats.map((_,i)=>G.total(S,i));S.seats.forEach((s,i)=>{tot[s.ai]+=t[i];if(t[i]<t[1-i])wins[s.ai]++;});}
console.log('hard wins',(wins.hard/N*100).toFixed(1)+'%','avg/9 holes easy',(tot.easy/N).toFixed(1),'hard',(tot.hard/N).toFixed(1),'steps',turns.reduce((a,b)=>a+b)/N,'max',Math.max(...turns));
// 6 players incl. merge convergence under random delivery/duplication
let bad=0;for(let k=0;k<150;k++){const r=G.rng(k+5);let base=G.lobby('M'+k,'mom','Mom');base.seats=[{k:'mom',name:'Mom',ai:null},{k:'anthony',name:'A',ai:null},{k:'heidi',name:'H',ai:null},{k:'gpa',name:'G',ai:'hard'}];base=G.start(base);
 const ph=[0,1,2].map(()=>G.clone(base)),net=[];let it=0;
 while(it++<60000&&!ph.every(p=>p.phase==='done')){const i=Math.floor(r()*3),S=ph[i];let T=null;
  if(S.phase==='tee')T=G.act(S,i,{t:'flip',p:Math.floor(r()*8)});else if(S.phase==='holeend')T=G.act(S,i,{t:'ready'});else if(S.phase==='play'&&(S.turn===i||S.turn===3)){T=G.act(S,S.turn,G.think(S,S.turn));}
  if(T){ph[i]=T;} net.push([(i+1)%3,G.clone(ph[i])],[(i+2)%3,G.clone(ph[i])]);
  while(net.length>4){const j=Math.floor(r()*net.length),[to,m]=net.splice(j,1)[0];if(r()<.25)continue;ph[to]=G.merge(ph[to],m);}}
 const o=ph.map(p=>JSON.stringify(p.scores));if(!(ph.every(p=>p.phase==='done')&&o[0]===o[1]&&o[1]===o[2])){bad++;if(bad<3)console.log(ph.map(p=>[p.hole,p.phase,p.n,p.turn]));}}
console.log('3-phone lossy network games that failed to agree:',bad,'/150');
