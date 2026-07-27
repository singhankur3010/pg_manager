import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { RoomAPI, TenantAPI, BillAPI } from '../api/api';
import Modal from '../components/Modal';
import TenantForm from '../components/TenantForm';
import BillForm from '../components/BillForm';
import BillHistoryTable from '../components/BillHistoryTable';
import DocumentList from '../components/DocumentList';

export default function RoomDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddTenantForm, setShowAddTenantForm] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null); // tenant object or null
  const [showBillForm, setShowBillForm] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    load();
  }, [id]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await RoomAPI.getById(id);
      setRoom(res.data.data);
    } catch (err) {
      setNotice('Could not load this room.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTenants = async (payload, files) => {
    await TenantAPI.add({ ...payload, room_id: room.id }, files);
    setShowAddTenantForm(false);
    setNotice('Resident(s) allocated to the room.');
    load();
  };

  const handleEditTenant = async (updatedFields) => {
    await TenantAPI.update(editingTenant.id, updatedFields);
    setEditingTenant(null);
    setNotice('Resident details updated.');
    load();
  };

  const handleCheckoutResident = async (tenant) => {
    if (
      !confirm(
        `Remove ${tenant.name} from room ${room.room_number}? Their historical records and bill history will be kept.`
      )
    )
      return;
    await TenantAPI.checkout(tenant.id);
    setNotice(`${tenant.name} removed from room.`);
    load();
  };

  const handleAddReading = async ({ reading_date, current_reading }) => {
    await BillAPI.addReading({ room_id: room.id, reading_date, current_reading });
    setShowBillForm(false);
    setNotice('Electricity bill generated.');
    load();
  };

  if (loading) return <div className="max-w-4xl mx-auto px-5 py-10 text-slate">Loading room…</div>;
  if (!room) return <div className="max-w-4xl mx-auto px-5 py-10 text-rust">Room not found.</div>;

  const activeTenants = room.active_tenants || (room.current_tenant ? [room.current_tenant] : []);
  const isOccupied = activeTenants.length > 0;

  const lastReading = isOccupied
    ? room.bills?.find((b) => activeTenants.some((t) => t.id === b.tenant_id))?.current_reading ??
      activeTenants[0]?.initial_meter_reading
    : null;

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-8 py-8">
      <button
        onClick={() => navigate('/')}
        className="text-sm text-slate hover:text-ink mb-6 inline-flex items-center gap-1"
      >
        ← Back to directory
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4 mb-2">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-brass font-semibold mb-1">
            {room.floor}
          </div>
          <h1 className="font-display text-4xl text-ink">Room {room.room_number}</h1>
        </div>
        <span
          className={`text-xs font-mono uppercase tracking-wider px-3 py-1 rounded-sm self-start ${
            isOccupied ? 'bg-brass-light text-brass' : 'bg-moss-light text-moss'
          }`}
        >
          {isOccupied ? `Occupied (${activeTenants.length}/3)` : 'Vacant'}
        </span>
      </div>

      <div className="text-sm text-slate font-mono mb-6">
        Monthly Rent: ₹{room.rent} · Electricity Rate: ₹{room.rate_per_unit}/unit
      </div>

      {notice && (
        <div className="bg-moss-light text-moss rounded-md px-4 py-2 text-sm mb-6">{notice}</div>
      )}

      {/* Residents Management Card */}
      <div className="plate p-5 mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg text-ink">Room Residents</h2>
            <p className="text-xs text-slate">Up to 3 residents can share this room</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to={`/room/${room.id}/history`}
              className="text-xs text-slate hover:text-ink underline"
            >
              View history
            </Link>
            {activeTenants.length < 3 && (
              <button onClick={() => setShowAddTenantForm(true)} className="btn-primary !py-1.5 !px-3 text-xs">
                + Add Resident
              </button>
            )}
          </div>
        </div>

        {activeTenants.length > 0 ? (
          <div className="space-y-4">
            {activeTenants.map((tenant, idx) => (
              <div
                key={tenant.id}
                className="bg-paper/60 border border-ink/10 rounded-lg p-4 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider bg-brass-light text-brass px-2 py-0.5 rounded-sm mr-2">
                      Resident {idx + 1}
                    </span>
                    <span className="font-semibold text-ink text-base">{tenant.name}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditingTenant(tenant)}
                      className="btn-ghost !px-2.5 !py-1 text-xs"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleCheckoutResident(tenant)}
                      className="btn-danger !px-2.5 !py-1 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-xs mb-3">
                  <InfoRow label="Phone" value={tenant.phone} mono />
                  <InfoRow label="Email" value={tenant.email || '—'} />
                  <InfoRow label="ID proof" value={tenant.id_proof_number || '—'} />
                  <InfoRow label="Move-in date" value={tenant.move_in_date} mono />
                </div>

                {tenant.address && (
                  <div className="text-xs text-slate mb-3">
                    <span className="font-medium text-ink/70">Address: </span>
                    {tenant.address}
                  </div>
                )}

                {tenant.documents && tenant.documents.length > 0 && (
                  <div>
                    <div className="text-[11px] uppercase tracking-wide text-slate mb-1">
                      Documents
                    </div>
                    <DocumentList documents={tenant.documents} />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 border border-dashed border-ink/15 rounded-lg">
            <p className="text-sm text-slate italic mb-3">No residents currently allocated to this room.</p>
            <button onClick={() => setShowAddTenantForm(true)} className="btn-primary">
              Allocate Resident(s)
            </button>
          </div>
        )}
      </div>

      {/* Electricity billing */}
      <div className="plate p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg text-ink">Electricity Billing</h2>
          <span className="text-xs text-slate font-mono">Rate: ₹{room.rate_per_unit}/unit</span>
        </div>

        {isOccupied ? (
          <button onClick={() => setShowBillForm(true)} className="btn-accent mb-5">
            Enter meter reading
          </button>
        ) : (
          <p className="text-sm text-slate italic mb-5">Allocate a resident before recording meter readings.</p>
        )}

        <BillHistoryTable bills={room.bills} />
      </div>

      {showAddTenantForm && (
        <Modal
          title={`Allocate Resident(s) to Room ${room.room_number}`}
          onClose={() => setShowAddTenantForm(false)}
        >
          <TenantForm
            existingCount={activeTenants.length}
            onSubmit={handleAddTenants}
            onCancel={() => setShowAddTenantForm(false)}
          />
        </Modal>
      )}

      {editingTenant && (
        <Modal
          title={`Edit Resident: ${editingTenant.name}`}
          onClose={() => setEditingTenant(null)}
        >
          <TenantForm
            editingTenant={editingTenant}
            onSubmit={handleEditTenant}
            onCancel={() => setEditingTenant(null)}
          />
        </Modal>
      )}

      {showBillForm && isOccupied && (
        <Modal title="Enter meter reading" onClose={() => setShowBillForm(false)}>
          <BillForm
            lastReading={Number(lastReading)}
            ratePerUnit={Number(room.rate_per_unit)}
            onSubmit={handleAddReading}
            onCancel={() => setShowBillForm(false)}
          />
        </Modal>
      )}
    </div>
  );
}

function InfoRow({ label, value, mono }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-slate">{label}</div>
      <div className={`text-ink ${mono ? 'font-mono' : ''}`}>{value}</div>
    </div>
  );
}
