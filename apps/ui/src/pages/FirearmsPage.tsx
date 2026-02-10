import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function FirearmsPage() {
  const qc = useQueryClient();
  const locations = useQuery({ queryKey: ['locations'], queryFn: async () => (await api.get('/api/locations')).data });
  const firearms = useQuery({ queryKey: ['firearms'], queryFn: async () => (await api.get('/api/firearms')).data });
  const mags = useQuery({ queryKey: ['containers'], queryFn: async () => (await api.get('/api/containers')).data });
  const [form, setForm] = useState({ make: '', model: '', caliber: '', locationId: '' });
  const [assign, setAssign] = useState({ firearmId: '', containerId: '', role: 'ASSIGNED' });

  const create = useMutation({ mutationFn: async () => api.post('/api/firearms', form), onSuccess: () => qc.invalidateQueries({ queryKey: ['firearms'] }) });
  const assignMut = useMutation({ mutationFn: async () => api.post(`/api/firearms/${assign.firearmId}/assign-magazine`, { containerId: assign.containerId, role: assign.role }), onSuccess: () => qc.invalidateQueries({ queryKey: ['firearms'] }) });

  return <div className="space-y-4"><form className="card grid md:grid-cols-5 gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();create.mutate();}}><input className="input" placeholder="Make" onChange={(e)=>setForm((f)=>({...f,make:e.target.value}))}/><input className="input" placeholder="Model" onChange={(e)=>setForm((f)=>({...f,model:e.target.value}))}/><input className="input" placeholder="Caliber" onChange={(e)=>setForm((f)=>({...f,caliber:e.target.value}))}/><select className="input" onChange={(e)=>setForm((f)=>({...f,locationId:e.target.value}))}><option>Location</option>{(locations.data??[]).map((l:any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select><button className="btn">Add firearm</button></form>
  <form className="card grid md:grid-cols-4 gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();assignMut.mutate();}}><select className="input" onChange={(e)=>setAssign((a)=>({...a,firearmId:e.target.value}))}><option>Firearm</option>{(firearms.data??[]).map((f:any)=><option key={f.id} value={f.id}>{f.make} {f.model}</option>)}</select><select className="input" onChange={(e)=>setAssign((a)=>({...a,containerId:e.target.value}))}><option>Magazine</option>{(mags.data??[]).filter((c:any)=>c.type==='MAGAZINE').map((c:any)=><option key={c.id} value={c.id}>{c.label}</option>)}</select><select className="input" onChange={(e)=>setAssign((a)=>({...a,role:e.target.value}))}><option value="ASSIGNED">Assigned</option><option value="SPARE">Spare</option></select><button className="btn">Assign</button></form>
  <div className="card">{(firearms.data??[]).map((f:any)=><div key={f.id} className="border-b border-slate-800 py-2">{f.make} {f.model} ({f.caliber}) — mags: {f.magazines.length}</div>)}</div></div>;
}
