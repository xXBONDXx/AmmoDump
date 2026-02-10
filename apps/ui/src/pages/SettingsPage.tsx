import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function SettingsPage() {
  const qc = useQueryClient();
  const calibers = useQuery({ queryKey: ['calibers'], queryFn: async () => (await api.get('/api/calibers')).data });
  const ammoTypes = useQuery({ queryKey: ['ammo-types'], queryFn: async () => (await api.get('/api/ammo-types')).data });
  const locations = useQuery({ queryKey: ['locations'], queryFn: async () => (await api.get('/api/locations')).data });
  const [caliberName, setCaliberName] = useState('');
  const [locationName, setLocationName] = useState('');
  const [ammo, setAmmo] = useState({ caliberId: '', name: '' });
  const [paths, setPaths] = useState({ destinationPath: './backup.db', sourcePath: './backup.db' });

  const addCaliber = useMutation({ mutationFn: () => api.post('/api/calibers', { name: caliberName }), onSuccess: () => qc.invalidateQueries({ queryKey: ['calibers'] }) });
  const addLocation = useMutation({ mutationFn: () => api.post('/api/locations', { name: locationName }), onSuccess: () => qc.invalidateQueries({ queryKey: ['locations'] }) });
  const addAmmoType = useMutation({ mutationFn: () => api.post('/api/ammo-types', ammo), onSuccess: () => qc.invalidateQueries({ queryKey: ['ammo-types'] }) });
  const exportDb = useMutation({ mutationFn: () => api.post('/api/db/export', { destinationPath: paths.destinationPath }) });
  const importDb = useMutation({ mutationFn: () => api.post('/api/db/import', { sourcePath: paths.sourcePath }) });

  return <div className="space-y-4"><form className="card flex gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();addCaliber.mutate();}}><input className="input" placeholder="New caliber" onChange={(e)=>setCaliberName(e.target.value)}/><button className="btn">Add caliber</button></form>
  <form className="card flex gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();addLocation.mutate();}}><input className="input" placeholder="New location" onChange={(e)=>setLocationName(e.target.value)}/><button className="btn">Add location</button></form>
  <form className="card flex gap-2" onSubmit={(e: FormEvent)=>{e.preventDefault();addAmmoType.mutate();}}><select className="input" onChange={(e)=>setAmmo((a)=>({...a,caliberId:e.target.value}))}><option>Caliber</option>{(calibers.data??[]).map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}</select><input className="input" placeholder="Ammo type" onChange={(e)=>setAmmo((a)=>({...a,name:e.target.value}))}/><button className="btn">Add ammo type</button></form>
  <div className="card flex gap-2 items-center"><input className="input" value={paths.destinationPath} onChange={(e)=>setPaths((p)=>({...p,destinationPath:e.target.value}))}/><button className="btn" onClick={()=>exportDb.mutate()}>Export DB</button></div>
  <div className="card flex gap-2 items-center"><input className="input" value={paths.sourcePath} onChange={(e)=>setPaths((p)=>({...p,sourcePath:e.target.value}))}/><button className="btn" onClick={()=>importDb.mutate()}>Import DB</button></div>
  <div className="card"><h3 className="font-semibold">Current catalog</h3><p>Calibers: {(calibers.data??[]).length}</p><p>Ammo types: {(ammoTypes.data??[]).length}</p><p>Locations: {(locations.data??[]).length}</p></div></div>;
}
