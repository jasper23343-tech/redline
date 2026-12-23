import { CARS, carStats, type Car } from '../car/cars';
import { paintLabel, badge, PRIVATEER, teamById, teamsFor, TEAMS } from '../game/Teams';

const brand=(car:Car)=>car.name.startsWith('Mercedes')?'Mercedes':car.name.split(' ')[0];
const makes=[...new Set(CARS.map(brand))].sort();
const hex=(n:number)=>'#'+n.toString(16).padStart(6,'0');
/** monochrome make logo (public/assets/brands, Simple Icons, CC0), drawn in the row's text colour.
 * Absolute: a url() inside a custom property resolves against the stylesheet that uses it. */
const logo=(make:string)=>make==='Apex'?'<i aria-hidden="true">A/</i>':`<i class="logo" style="--logo:url('${new URL((import.meta.env?.BASE_URL ?? '/')+'assets/brands/'+make.toLowerCase()+'.svg',document.baseURI).href}')"></i>`;
export function hangarMenu(car:Car,byTeam:boolean,title:string,action:string,loading:boolean,pick:string){
  const team=teamById(pick);
  const stats=carStats(car.spec), models=CARS.filter(c=>brand(c)===brand(car));
  const rows=byTeam? TEAMS.filter(t=>!t.id.startsWith('edition-')).map(t=>{
    const c=CARS.find(x=>x.id===t.car)!;
    return `<button data-nav data-id="entry-${t.id}" data-entry="${t.id}" class="${pick===t.id?'on':''}">
    <i style="background:${hex(t.chip)}"></i><span>${t.name}<small>${c.name}</small></span>
    ${badge(t)?`<img src="${badge(t)}" alt="">`:`<em>${t.short}</em>`}</button>`;
  }):makes.map(make=>{
    const cs=CARS.filter(c=>brand(c)===make), active=make===brand(car);
    return `<button data-nav data-id="make-${cs[0].id}" data-car="${active?car.id:cs[0].id}" class="${active?'on':''}">
    ${logo(make)}<span>${make}</span><em>${String(cs.length).padStart(2,'0')}</em></button>`;
  });
  const options=teamsFor(car.id);
  const replicas=options.filter(t=>paintLabel(t.id)!=='Custom');
  const custom=[{id:PRIVATEER,name:'Original',colors:{primary:0x232933,base:car.model.paint}},...options.filter(t=>!replicas.includes(t))];
  const swatches=(list:typeof custom)=>list.map(t=>{
    const label=t.name+' · '+paintLabel(t.id);
    return `<button data-nav data-id="skin-${t.id}" data-skin="${t.id}" title="${label}" aria-label="${label}" aria-pressed="${pick===t.id}" style="--base:${hex(t.colors.base)};--stripe:${hex(t.colors.primary)}"></button>`;
  }).join('');
  return `<section class="hangar">
    <aside>
      <header><small><b>Apex /</b> Circuit</small><h1>Hangar</h1></header>
      <nav>${['Brands','Teams'].map((n,i)=>`<button data-nav data-id="filter-${i}" data-browse="${i}" aria-pressed="${byTeam===!!i}">${n}</button>`).join('')}</nav>
      <div class="makes">${rows.join('')}</div>
      <button data-nav data-id="picker-back" data-picker-back><i aria-hidden="true">‹</i> Back</button>
    </aside>
    <article>
      <header><small>${title.replace(/\s*\/\s*/g,'<i>/</i>')}<i>/</i>GT3</small><h2>${car.name}</h2>
        <div class="models">${models.length>1?models.map(c=>`<button data-nav data-id="car:${c.id}" data-car="${c.id}" aria-pressed="${c===car}">${c.name}</button>`).join(''):car.layout}</div>
      </header>
      <div class="turntable" data-orbit><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 9A8.5 8.5 0 0 0 5 7.5M4 15a8.5 8.5 0 0 0 15 1.5M5 3v4.5h4.5M19 21v-4.5h-4.5"/></svg>Drag to rotate</span></div>
      <div class="paint">
        <b>${team?.name??'Original'}${team?' / #'+team.numbers[0]:''}</b>
        <small>Livery</small>${swatches([...replicas,...custom])}
        <em>${paintLabel(pick)}</em>
      </div>
      <footer><div class="values">${[['Power',Math.round(stats.kw),'kW'],['Weight',stats.kg.toLocaleString('en-US'),'kg'],['Downforce',(stats.downforce/1000).toFixed(1),'kN'],['Top speed',Math.round(stats.topKmh),'km/h']].map(([label,value,u])=>`<div><small>${label}</small><strong>${value}</strong> <em>${u}</em></div>`).join('')}</div>
      <button data-nav data-id="confirm" data-confirm class="ax-cta" ${loading?'disabled':''}>${loading?'Loading…':action}<svg viewBox="0 0 44 20" aria-hidden="true"><path d="M0 10h42M33 1.5l9 8.5-9 8.5"/></svg></button></footer>
    </article>
  </section>`;
}
