import { S, career, heat, run, pilot } from './lib.ts';
for (const [t,r] of [[4,0],[4,14],[4,7],[0,2]]) for (const before of [170,60,25]) { const c = career(t,r,{wet:false,distance:1,team:t===4&&r===7?3:0}); const h:any = heat(c), L=h.road.L;
 run(h,{until:(h:any)=>h.you.s>L-before}); const t0=h.clock,dn=h.you.dnf; h.you.box=1; let stop=0,sLap=0,msgs=new Set<string>(); while(!h.finished&&h.clock<t0+400&&!stop){h.step(1/60,pilot(h,0.95)); msgs.add(h.flag); if(h.you.lane===2){stop=h.clock;sLap=h.you.s/L;}}
 console.log(S.venue(c),'laps',h.target/L,'ask',before,'dnf',dn,h.you.dnf,'box',h.you.box,'stopped after',stop?(stop-t0).toFixed(1):'never','lap',sLap.toFixed(2),[...msgs].filter(m=>/pit|Pit|damaged/.test(m)).join(' | ')); }
