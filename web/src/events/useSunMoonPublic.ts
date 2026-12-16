import { useEffect,useState } from 'react';
import { supabase } from '../lib/supabase';
import type { SunMoonPublic } from './data';
import { sunMoonAccountEventConfigured } from './sunMoonBuild';

export function useSunMoonPublic(open=true) {
  const enabled = open && sunMoonAccountEventConfigured;
  const [state,setState]=useState<SunMoonPublic|null>(null);
  useEffect(()=>{
    if(!enabled||!supabase)return;
    const client=supabase;
    let active=true;
    async function load() {
      try {
        const {data,error}=await client.rpc('sun_moon_public',undefined,{get:true});
        if(!active||error)return;
        setState(data && ['upcoming','earning','spend','closed'].includes(data.phase) &&
          typeof data.solveMarks==='number' && typeof data.loginSteps==='number' && typeof data.cost==='number'?data:null);
      } catch { /* optional on old database */ }
    }
    void load();
    const timer=window.setInterval(()=>void load(),60_000);
    return ()=>{active=false;clearInterval(timer);};
  },[enabled]);
  return enabled?state:null;
}
