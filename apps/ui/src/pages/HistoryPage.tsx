import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function HistoryPage() {
  const history = useQuery({ queryKey: ['history'], queryFn: async () => (await api.get('/api/history')).data });
  return <div className="card">{(history.data??[]).map((e:any)=><details key={e.id} className="border-b border-slate-800 py-2"><summary>{new Date(e.createdAt).toLocaleString()} — {e.type}</summary><div>{e.lines.map((l:any)=><div key={l.id}>{l.entityType} Δrounds:{l.deltaRounds ?? '-'} Δqty:{l.deltaQty ?? '-'}</div>)}</div></details>)}</div>;
}
