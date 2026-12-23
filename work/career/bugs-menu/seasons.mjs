import {G,race,rng,strip,routes} from './logic.mjs';
const {S,R}=G; const bad={}; const note=(k,v)=>{(bad[k]??=[]).push(v)};
const kart=S.kartTeams.map(t=>t.name);
function pages(c,where){
  const p={home:()=>S.seasonEnd(c)?G.RS.season(c,-1):G.weekend(c,routes,'',''),cal:()=>G.calendar(c,routes),con0:()=>G.contract(c,0,''),con2:()=>G.contract(c,2,''),con3:()=>G.contract(c,3,''),rec:()=>G.recognition(c),stat:()=>G.statistics(c),riv0:()=>G.D.rivals(c,0),riv1:()=>G.D.rivals(c,1),acc:()=>G.D.accolades(c),hist:()=>G.D.career(c,G.ST.allRaces(c)),rnd:()=>G.RD.upgrades(c,'a1',''),fac:()=>G.RD.factory(c),news:()=>G.P.news(c,routes),mar:()=>G.M.market(c,-1,G.M.firstSort()),int:()=>G.P.interest(c),dri:()=>G.ST.drivers(c),cons:()=>G.ST.constructors(c),rounds:()=>G.ST.seasonResults(c)};
  if(c.history.length){p.res=()=>G.RS.results(c,c.history.at(-1));p.pod=()=>G.RS.podium(c,c.history.at(-1));}
  for(const [n,f] of Object.entries(p)){ let h; try{h=f()}catch(e){note('THROW '+n+' '+e.message,where);continue}
    const t=strip(h); if(/undefined|NaN|Infinity/.test(h)) note('undefined/NaN in '+n,where+' '+(t.match(/.{30}(undefined|NaN).{20}/)?.[0]??'attr'));
    if(c.tier>0&&!['hist'].includes(n)&&kart.some(k=>t.includes(k))) note('kart name in '+n,where+' '+t.match(new RegExp('.{40}('+kart.join('|')+').{10}'))?.[0]);
    if(c.tier===0&&n!=='home'&&/Harbour|Veloce|Nordwerk|Ember|Lynx/.test(t)) note('formula name in kart '+n,where+' '+t.match(/.{40}(Harbour|Veloce|Nordwerk|Ember|Lynx).{10}/)?.[0]); }
}
const tiers=new Set();
for(let seed=1;seed<=+(process.argv[2]??12);seed++){ const rnd=rng(seed*977+3), c=S.start('Test Driver','India',seed%5,1); c.seed=seed*1313;
  for(let y=0;y<9;y++){ pages(c,`s${seed} y${c.season} t${c.tier} r0`);
    while(!S.seasonEnd(c)){ const lic=c.licence; race(c,rnd,{win:seed%3===0?0:12,mateSecond:seed%2===0,hits:seed%4===0?1:0,pen:seed%4===0?5:0});
      if(c.rival.id===undefined) note('rival undefined',`s${seed} y${c.season} t${c.tier} r${c.round}`);
      if(new Set(c.seats).size!==c.seats.length) note('duplicate driver','s'+seed);
      if([c.cash,c.rp,c.trust,c.rep,c.bond,c.xp].some(v=>!Number.isFinite(v)||v<0)) note('bad number','s'+seed);
      if(c.jobs.length>S.slots(c)) note('jobs over slots',`s${seed} t${c.tier} r${c.round} ${c.jobs.length}/${S.slots(c)}`);
      const x=S.techFor(c).find(t=>S.techState(c,t)==='ready'); if(x) S.research(c,x.id);
      if(rnd()<.35||S.seasonEnd(c)) pages(c,`s${seed} y${c.season} t${c.tier} r${c.round}`); c.inbox=[]; }
    tiers.add(c.tier); const st=R.statistics(c), a=c.archive.at(-1), sum=c.history.filter(r=>r.season===c.season).reduce((q,r)=>q+r.points,0);
    if(a.points!==sum) note('season points: standings vs sum of rounds',`s${seed} t${c.tier} ${a.points} vs ${sum}`);
    const tot=c.archive.reduce((q,r)=>q+r.points,0); if(tot!==st.points) note('career points: history vs statistics',`s${seed} t${c.tier} ${tot} vs ${st.points}`);
    const off=S.offers(c); if(off.length<2) note('few offers','s'+seed); const old={team:c.team,tier:c.tier}; const nt=S.nextTier(c);
    const pick=off[Math.floor(rnd()*off.length)]; S.contract(c,pick); if(c.team!==pick||c.tier!==nt) note('contract refused','');
    if(new Set(c.seats).size!==22) note('duplicate after shuffle','s'+seed);
  } }
console.log('tiers played',[...tiers]); for(const [k,v] of Object.entries(bad)) console.log(v.length,k,'|',v.slice(0,3).join(' || '));
