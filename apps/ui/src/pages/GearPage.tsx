import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function GearPage() {
  const qc = useQueryClient();
  const locations = useQuery({ queryKey: ['locations'], queryFn: async () => (await api.get('/api/locations')).data });
  const gear = useQuery({ queryKey: ['gear'], queryFn: async () => (await api.get('/api/gear')).data });
  const [form, setForm] = useState({ category: 'OTHER', name: '', quantity: 1, condition: 'GOOD', locationId: '' });
  const [adjust, setAdjust] = useState({ id: '', delta: 0 });

  const create = useMutation({ mutationFn: async () => api.post('/api/gear', form), onSuccess: () => qc.invalidateQueries({ queryKey: ['gear'] }) });
  const adjustMut = useMutation({ mutationFn: async () => api.post(`/api/gear/${adjust.id}/adjust`, { delta: Number(adjust.delta) }), onSuccess: () => qc.invalidateQueries({ queryKey: ['gear'] }) });

  return <div className="space-y-4"><form className="card grid md:grid-cols-6 gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();create.mutate();}}><input className="input" placeholder="Name" onChange={(e)=>setForm((f)=>({...f,name:e.target.value}))}/><select className="input" onChange={(e)=>setForm((f)=>({...f,category:e.target.value}))}><option>OPTIC</option><option>SUPPRESSOR</option><option>HOLSTER</option><option>ARMOR</option><option>MAINTENANCE</option><option>OTHER</option></select><input type="number" className="input" onChange={(e)=>setForm((f)=>({...f,quantity:Number(e.target.value)}))}/><select className="input" onChange={(e)=>setForm((f)=>({...f,condition:e.target.value}))}><option>NEW</option><option>GOOD</option><option>WORN</option><option>NEEDS_SERVICE</option></select><select className="input" onChange={(e)=>setForm((f)=>({...f,locationId:e.target.value}))}><option>Location</option>{(locations.data??[]).map((l:any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select><button className="btn">Add gear</button></form>
  <form className="card grid md:grid-cols-3 gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();adjustMut.mutate();}}><select className="input" onChange={(e)=>setAdjust((a)=>({...a,id:e.target.value}))}><option>Gear item</option>{(gear.data??[]).map((g:any)=><option key={g.id} value={g.id}>{g.name}</option>)}</select><input type="number" className="input" placeholder="Delta" onChange={(e)=>setAdjust((a)=>({...a,delta:Number(e.target.value)}))}/><button className="btn">Adjust</button></form>
  <div className="card">{(gear.data??[]).map((g:any)=><div key={g.id}>{g.name} — qty {g.quantity} ({g.condition})</div>)}</div></div>;
}
