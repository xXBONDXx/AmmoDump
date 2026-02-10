import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function DashboardPage() {
  const balances = useQuery({ queryKey: ['balances'], queryFn: async () => (await api.get('/api/ammo/balances')).data });
  const history = useQuery({ queryKey: ['history'], queryFn: async () => (await api.get('/api/history')).data });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="card">
        <h2 className="font-semibold mb-2">Total rounds by caliber</h2>
        {Object.entries(balances.data?.totalsByCaliber ?? {}).map(([caliber, qty]) => (
          <div key={caliber} className="flex justify-between">
            <span>{caliber}</span>
            <span>{qty as number}</span>
          </div>
        ))}
      </div>
      <div className="card">
        <h2 className="font-semibold mb-2">Reserve vs Ready</h2>
        <p>Reserve: {balances.data?.reserve ?? 0}</p>
        <p>Ready (mags): {balances.data?.ready ?? 0}</p>
      </div>
      <div className="card md:col-span-2">
        <h2 className="font-semibold mb-2">Recent activity</h2>
        {(history.data ?? []).slice(0, 20).map((event: any) => (
          <div key={event.id} className="border-b border-slate-800 py-1 text-sm">
            {new Date(event.createdAt).toLocaleString()} — {event.type}
          </div>
        ))}
      </div>
    </div>
  );
}
