import { useState } from 'react';
import Field from './Field';
import { FLOOR_OPTIONS } from '../utils/constants';
import { isValidRoomNumber, isPositiveNumber, validateForm } from '../utils/validation';

const VALIDATORS = {
  room_number: [isValidRoomNumber],
  floor: [(v) => (v ? '' : 'Floor is required')],
  rent: [(v) => isPositiveNumber(v, 'Rent')],
  rate_per_unit: [(v) => isPositiveNumber(v, 'Electricity rate')]
};

export default function RoomForm({ room, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    room_number: room?.room_number || '',
    floor: room?.floor || FLOOR_OPTIONS[0],
    rent: room?.rent ?? '',
    rate_per_unit: room?.rate_per_unit ?? ''
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    const fieldErrors = validateForm(form, VALIDATORS);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        rent: Number(form.rent),
        rate_per_unit: Number(form.rate_per_unit)
      });
    } catch (err) {
      const apiErrors = err?.response?.data?.errors;
      if (apiErrors) {
        setErrors(apiErrors);
        setSubmitError('Please fix the highlighted fields.');
      } else {
        setSubmitError(err?.response?.data?.message || 'Something went wrong. Please try again.');
      }
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {room && (
        <div className="text-xs bg-paper border border-ink/10 text-slate px-3 py-2 rounded-md">
          Room Number and Floor are <strong>read-only</strong> to preserve historical billing and tenant records.
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Field label="Room number" required error={errors.room_number}>
          <input
            className={`input font-mono ${errors.room_number ? 'input-error' : ''} ${room ? 'bg-paper cursor-not-allowed text-slate' : ''}`}
            value={form.room_number}
            onChange={update('room_number')}
            disabled={!!room}
            readOnly={!!room}
            placeholder="e.g. 314"
          />
        </Field>
        <Field label="Floor" required error={errors.floor}>
          {room ? (
            <input
              className="input bg-paper cursor-not-allowed text-slate"
              value={form.floor}
              disabled
              readOnly
            />
          ) : (
            <select className={`input ${errors.floor ? 'input-error' : ''}`} value={form.floor} onChange={update('floor')}>
              {FLOOR_OPTIONS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
              {!FLOOR_OPTIONS.includes(form.floor) && <option value={form.floor}>{form.floor}</option>}
            </select>
          )}
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Monthly rent (₹)" required error={errors.rent}>
          <input
            className={`input font-mono ${errors.rent ? 'input-error' : ''}`}
            type="number"
            min="1"
            step="1"
            value={form.rent}
            onChange={update('rent')}
            placeholder="e.g. 7000"
          />
        </Field>
        <Field label="Electricity rate (₹/unit)" required error={errors.rate_per_unit}>
          <input
            className={`input font-mono ${errors.rate_per_unit ? 'input-error' : ''}`}
            type="number"
            min="0.01"
            step="0.01"
            value={form.rate_per_unit}
            onChange={update('rate_per_unit')}
            placeholder="e.g. 8"
          />
        </Field>
      </div>

      {submitError && <div className="text-sm text-rust">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : room ? 'Save changes' : 'Create room'}
        </button>
      </div>
    </form>
  );
}
