import { createClient } from '@supabase/supabase-js'
import { CIRCUITS } from '../world/circuits'
import { carById } from '../car/cars'
import './standings.css'

const db = createClient('https://zzrhwvaxmcdplbdmrkgm.supabase.co', 'sb_publishable_HhZ1r79HV3n9OruEvWmSMQ_ZPR0CxP4', {
  auth: { detectSessionInUrl: false, storageKey: 'apex.driver.v1' }
})
let driver = ''
db.auth.onAuthStateChange((_,session) => {
  driver = session?.user.app_metadata.driver || ''
})
export async function publishLap(track:string,vehicle:string,seconds:number,notify:(text:string)=>void){
  if(!driver)return
  try {
    const {error,data}=await db.rpc('post_lap',{track,vehicle,elapsed:Math.round(seconds*1000)})
    if(error)throw error
    if(data)notify('Weekly best posted · '+driver)
  }catch{notify('Lap upload failed · Check connection or lap time')}
}

type Row = {pos:number,handle:string,car:string,ms:number,mine:boolean}
function clock(ms:number){
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
export function standings(track:string,account=false){
  if(document.querySelector('.ax-rank'))return
  const dialog=document.createElement('dialog')
  dialog.className='ax-rank'
  dialog.innerHTML=`<header><strong>APEX <i>/</i> CIRCUIT</strong><button data-close aria-label="Close">✕</button></header>
    <div class="rank-layout">
    <aside><small>DRIVER ACCOUNT</small><div data-profile></div></aside>
    <section><h2>Leaderboard</h2>
      <div class="rank-filter"><select aria-label="Circuit">${CIRCUITS.map(c=>`<option value="${c.id}">${c.short}</option>`).join('')}</select>
      <button aria-pressed="true">Weekly</button><button aria-pressed="false">All time</button></div>
      <p data-info></p>
      <div class="rank-table"><table><thead><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Lap time</th></tr></thead><tbody></tbody></table>
      <p role="status"></p></div>
    </section></div>`
  document.body.append(dialog)
  const get=(s:string)=>dialog.querySelector<HTMLElement>(s)!
  dialog.onclose=()=>dialog.remove()
  dialog.onkeydown=e=>e.stopPropagation()
  get('[data-close]').onclick=()=>dialog.close()
  const circuit=dialog.querySelector('select')!
  circuit.value=track
  const tabs=dialog.querySelectorAll<HTMLButtonElement>('.rank-filter button')
  let weekly=true,request=0
  async function refresh(){
    const id=++request
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(weekly===(i===0))))
    get('[data-info]').textContent=weekly?'Best lap per driver · Resets Monday at 00:00 UTC':'Best lap per driver · All weeks'
    const body=get('tbody'),status=get('[role=status]')
    body.replaceChildren()
    status.textContent='Loading times…'
    const {data,error}=await db.rpc('standings',{track:circuit.value,weekly})
    if(id!==request)return
    if(error){status.textContent='Standings offline. Select a period to retry.';return}
    status.textContent=data.length?'':'No times yet. Set the first clean lap.'
    for(const row of data as Row[]){
      const tr=document.createElement('tr')
      if(row.mine)tr.className='mine'
      for(const text of [String(row.pos).padStart(2,'0'),row.handle+(row.mine?' · YOU':''),carById(row.car)?.name??row.car,clock(row.ms)]){
        const td=document.createElement('td')
        td.textContent=text
        tr.append(td)
      }
      body.append(tr)
    }
    get('.rank-table').scrollTop=0
  }
  tabs.forEach((b,i)=>b.onclick=()=>{weekly=i===0;void refresh()})
  circuit.onchange=()=>void refresh()
  function profile(create:boolean){
    const area=get('[data-profile]')
    if(driver){
      area.innerHTML='<h3></h3><p>Your fastest clean timed laps post automatically. Local records stay on this device.</p><button>Sign out</button><p role="alert"></p>'
      get('h3').textContent=driver
      get('aside button').onclick=async()=>{
        const {error}=await db.auth.signOut({scope:'local'})
        if(error){get('[role=alert]').textContent='Could not sign out. Retry.';return}
        profile(false);void refresh()
      }
      return
    }
    area.innerHTML=`<h3>${create?'New driver':'Sign in'}</h3>
      <form><label>Public driver name<input name="driver" required autocomplete="username" autocapitalize="none" pattern="[A-Za-z0-9_]{3,20}" maxlength="20" placeholder="3–20 letters, digits or _"></label>
      <label>Password<input name="password" type="password" required minlength="10" maxlength="72" autocomplete="${create?'new':'current'}-password" placeholder="10+ characters"></label>
      <p role="alert"></p><button class="primary">${create?'Create account':'Sign in'}</button></form>
      <button data-switch>${create?'Already registered? Sign in':'Create account'}</button>
      <p>${create?'Names are lowercase and public. Save your password. There is no email recovery.':'Sign in to post clean timed laps. Guests can drive and keep local records.'}</p>`
    get('[data-switch]').onclick=()=>profile(!create)
    const form=dialog.querySelector('form')!
    form.onsubmit=async e=>{
      e.preventDefault()
      const fields=new FormData(form)
      const name=String(fields.get('driver')).toLowerCase(),password=String(fields.get('password'))
      const msg=get('[role=alert]')
      msg.textContent=''
      const buttons=area.querySelectorAll('button')
      buttons.forEach(b=>b.disabled=true)
      try{
        if(create){
          const {data,error}=await db.functions.invoke('register',{body:{driver:name,password}})
          if(error)throw error
          if(data.message){msg.textContent=data.message;return}
        }
        const {data,error}=await db.auth.signInWithPassword({email:name+'@drivers.apex.invalid',password})
        if(error||!data.user?.app_metadata.driver){
          msg.textContent=create?'Account created. Please sign in.':'Check your driver name and password, then try again.'
          return
        }
        profile(false);void refresh()
      }catch{msg.textContent='Connection failed. Try again.'}
      finally{buttons.forEach(b=>b.disabled=false)}
    }
  }
  profile(false)
  dialog.showModal()
  if(account)dialog.querySelector('input')?.focus()
  void refresh()
}