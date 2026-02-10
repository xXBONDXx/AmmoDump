import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function ContainersPage() {
  const qc = useQueryClient();
  const locations = useQuery({ queryKey: ['locations'], queryFn: async () => (await api.get('/api/locations')).data });
  const containers = useQuery({ queryKey: ['containers'], queryFn: async () => (await api.get('/api/containers')).data });
  const [form, setForm] = useState({ type: 'BOX', label: '', locationId: '', capacity: '' });
  const create = useMutation({ mutationFn: async () => api.post('/api/containers', { ...form, capacity: form.capacity ? Number(form.capacity) : undefined }), onSuccess: () => qc.invalidateQueries({ queryKey: ['containers'] }) });

  const submit = (e: FormEvent) => { e.preventDefault(); create.mutate(); };
  return <div className="space-y-4"><form onSubmit={submit} className="card grid md:grid-cols-5 gap-2">
    <select className="input" onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}><option value="AMMO_CAN">Ammo can</option><option value="BOX">Box</option><option value="MAGAZINE">Magazine</option><option value="LOOSE">Loose</option></select>
    <input className="input" placeholder="Label" onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
    <select className="input" onChange={(e) => setForm((f) => ({ ...f, locationId: e.target.value }))}><option>Select location</option>{(locations.data ?? []).map((l: any)=><option key={l.id} value={l.id}>{l.name}</option>)}</select>
    <input className="input" type="number" placeholder="Capacity (mags only)" onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} />
    <button className="btn">Create</button>
  </form><div className="card">{(containers.data??[]).map((c:any)=><div key={c.id}>{c.label} — {c.type}</div>)}</div></div>;
}
