import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function MagazinesPage() {
  const data = useQuery({ queryKey: ['containers'], queryFn: async () => (await api.get('/api/containers')).data });
  const firearms = useQuery({ queryKey: ['firearms'], queryFn: async () => (await api.get('/api/firearms')).data });
  const mags = (data.data ?? []).filter((c: any) => c.type === 'MAGAZINE');

  return <div className="card">{mags.map((mag: any) => {
    const assignment = (firearms.data ?? []).flatMap((f: any) => f.magazines.map((m: any) => ({ ...m, firearm: f }))).find((m: any) => m.containerId === mag.id);
    const loaded = (mag.balances ?? []).map((b: any) => `${b.ammoType.name} (${b.quantity})`).join(', ') || 'Empty';
    return <div key={mag.id} className="border-b border-slate-800 py-2">{mag.label} | cap: {mag.capacity ?? '-'} | load: {loaded} | assigned: {assignment ? `${assignment.firearm.make} ${assignment.firearm.model} (${assignment.role})` : 'none'}</div>;
  })}</div>;
}
