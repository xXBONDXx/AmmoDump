import { FormEvent, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

export function AmmunitionPage() {
  const qc = useQueryClient();
  const balances = useQuery({ queryKey: ['balances'], queryFn: async () => (await api.get('/api/ammo/balances')).data });
  const ammoTypes = useQuery({ queryKey: ['ammo-types'], queryFn: async () => (await api.get('/api/ammo-types')).data });
  const containers = useQuery({ queryKey: ['containers'], queryFn: async () => (await api.get('/api/containers')).data });
  const [form, setForm] = useState({ action: 'add', containerId: '', destinationContainerId: '', ammoTypeId: '', quantity: 0 });

  const mutation = useMutation({
    mutationFn: async () => {
      if (form.action === 'add') return api.post('/api/ammo/add', { containerId: form.containerId, ammoTypeId: form.ammoTypeId, quantity: Number(form.quantity) });
      if (form.action === 'remove') return api.post('/api/ammo/remove', { containerId: form.containerId, ammoTypeId: form.ammoTypeId, quantity: Number(form.quantity) });
      return api.post('/api/ammo/move', { sourceContainerId: form.containerId, destinationContainerId: form.destinationContainerId, ammoTypeId: form.ammoTypeId, quantity: Number(form.quantity) });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['balances'] });
      await qc.invalidateQueries({ queryKey: ['history'] });
    },
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <div className="space-y-4">
      <form className="card grid md:grid-cols-5 gap-2" onSubmit={onSubmit}>
        <select className="input" onChange={(e) => setForm((f) => ({ ...f, action: e.target.value }))}>
          <option value="add">Add</option><option value="remove">Remove</option><option value="move">Move</option>
        </select>
        <select className="input" onChange={(e) => setForm((f) => ({ ...f, containerId: e.target.value }))}>
          <option>Source/Container</option>
          {(containers.data ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        {form.action === 'move' && <select className="input" onChange={(e) => setForm((f) => ({ ...f, destinationContainerId: e.target.value }))}><option>Destination</option>{(containers.data ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>}
        <select className="input" onChange={(e) => setForm((f) => ({ ...f, ammoTypeId: e.target.value }))}>
          <option>Ammo type</option>
          {(ammoTypes.data ?? []).map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <input type="number" className="input" placeholder="Qty" onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))} />
        <button className="btn">Submit</button>
      </form>
      <div className="card overflow-auto">
        <table className="w-full text-sm">
          <thead><tr><th>Container</th><th>Type</th><th>Ammo Type</th><th>Qty</th><th>Location</th></tr></thead>
          <tbody>
            {(balances.data?.rows ?? []).map((row: any) => (
              <tr key={row.id}><td>{row.container.label}</td><td>{row.container.type}</td><td>{row.ammoType.name}</td><td>{row.quantity}</td><td>{row.container.location.name}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
