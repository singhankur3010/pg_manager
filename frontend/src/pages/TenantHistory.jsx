import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { RoomAPI, TenantAPI } from '../api/api';

export default function TenantHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [roomRes, historyRes] = await Promise.all([
          RoomAPI.getById(id),
          TenantAPI.getRoomHistory(id)
        ]);
        setRoom(roomRes.data.data);
        setTenants(historyRes.data.data);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div className="max-w-4xl mx-auto px-5 py-10 text-slate">Loading history…</div>;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-8">
      <button onClick={() => navigate(`/room/${id}`)} className="text-sm text-slate hover:text-ink mb-6 inline-flex items-center gap-1">
        ← Back to room {room?.room_number}
      </button>

      <div className="mb-6">
        <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">{room?.floor}</div>
        <h1 className="font-display text-3xl text-ink">Resident history — Room {room?.room_number}</h1>
        <p className="text-slate mt-2 text-sm">Every resident who has lived here, most recent first.</p>
      </div>

      {tenants.length === 0 ? (
        <div className="text-sm text-slate italic border border-dashed border-ink/15 rounded-md px-4 py-6 text-center">
          No residents recorded for this room yet.
        </div>
      ) : (
        <div className="space-y-3">
          {tenants.map((t) => (
            <div key={t.id} className="plate p-4 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink">{t.name}</span>
                  {t.is_active && (
                    <span className="text-[10px] uppercase font-mono tracking-wide bg-brass-light text-brass px-2 py-0.5 rounded-sm">
                      Current
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate font-mono mt-0.5">{t.phone}</div>
              </div>
              <div className="text-right text-xs text-slate font-mono">
                <div>In: {t.move_in_date}</div>
                <div>Out: {t.move_out_date || '—'}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
