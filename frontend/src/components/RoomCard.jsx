import { useNavigate } from 'react-router-dom';

export default function RoomCard({ room }) {
  const navigate = useNavigate();
  if (!room) return null;

  const activeTenants = Array.isArray(room.active_tenants)
    ? room.active_tenants.filter(Boolean)
    : room.current_tenant
    ? [room.current_tenant]
    : [];

  const occupied = room.status === 'occupied' || activeTenants.length > 0;
  const names = activeTenants.map((t) => t?.name || '').filter(Boolean).join(', ');
  const phones = activeTenants.map((t) => t?.phone || '').filter(Boolean).join(', ');

  return (
    <button
      onClick={() => navigate(`/room/${room.id}`)}
      className="plate w-full text-left p-4 pt-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-brass hover:border-brass/40 transition-colors"
    >
      <div className="flex items-start justify-between">
        <div className="font-display text-2xl font-600 text-ink tracking-wide">
          {room.room_number}
        </div>
        <span
          className={`tag-hook text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-sm ${
            occupied ? 'bg-brass-light text-brass' : 'bg-moss-light text-moss'
          }`}
        >
          {occupied ? `In Use (${activeTenants.length})` : 'Vacant'}
        </span>
      </div>

      <div className="mt-2 text-xs font-mono text-slate">₹{room.rent} / month</div>

      <div className="mt-3 h-px bg-ink/10" />

      <div className="mt-3 min-h-[2.25rem]">
        {occupied && names ? (
          <div>
            <div className="text-sm font-medium text-ink truncate">{names}</div>
            <div className="text-xs text-slate font-mono truncate">{phones}</div>
          </div>
        ) : (
          <div className="text-xs text-slate italic">No resident allocated</div>
        )}
      </div>
    </button>
  );
}
