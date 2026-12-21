import { createClient } from 'npm:@supabase/supabase-js@2'
const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey, authorization, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}
Deno.serve(async req=>{
  if(req.method==='OPTIONS') return new Response('ok',{headers})
  const reply=(message:string)=>Response.json({message},{headers})
  if(req.method!=='POST') return new Response(null,{status:405,headers})
  const {driver,password}=await req.json().catch(()=>null)??{}
  if(typeof driver!=='string'||!/^[a-z0-9_]{3,20}$/.test(driver)||typeof password!=='string'||password.length<10||new TextEncoder().encode(password).length>72)
    return reply('Use 3–20 letters, numbers or underscores and a password of 10–72 bytes.')
  const admin=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
  const ip=req.headers.get('cf-connecting-ip')??req.headers.get('x-forwarded-for')?.split(',')[0]??'unknown'
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+new Date().toISOString().slice(0,10)))
  const {data,error}=await admin.rpc('allow_signup',{client_key:Array.from(new Uint8Array(digest)).join('-')})
  if(error)return reply('Registration unavailable. Try later.')
  if(!data)return reply('Too many attempts. Try again in an hour.')
  // Handles only. The reserved address is an internal Auth identifier, never a delivery target.
  const result=await admin.auth.admin.createUser({email:driver+'@drivers.apex.invalid',password,email_confirm:true,app_metadata:{driver}})
  if(result.error)return reply(result.error.code==='email_exists'?'Driver name taken.':'Could not create driver. Try a different name or password.')
  return reply('')
})