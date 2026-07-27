import { useState } from 'react';
import Field from './Field';
import FileUploadField from './FileUploadField';
import { MAX_AADHAAR_FILES, MAX_SECURITY_RECEIPT_FILES } from '../utils/constants';
import {
  isValidName,
  isValidPhone,
  isValidEmail,
  isValidDate,
  isNonNegativeNumber
} from '../utils/validation';

const today = () => new Date().toISOString().slice(0, 10);

const emptyResident = () => ({
  name: '',
  phone: '',
  email: '',
  id_proof_number: '',
  address: ''
});

export default function TenantForm({ existingCount = 0, editingTenant = null, onSubmit, onCancel }) {
  const isEdit = !!editingTenant;
  const maxAllowed = Math.max(1, 3 - existingCount);

  const [residents, setResidents] = useState(
    isEdit
      ? [
          {
            name: editingTenant.name || '',
            phone: editingTenant.phone || '',
            email: editingTenant.email || '',
            id_proof_number: editingTenant.id_proof_number || '',
            address: editingTenant.address || ''
          }
        ]
      : [emptyResident()]
  );

  const [moveInDate, setMoveInDate] = useState(today());
  const [initialMeterReading, setInitialMeterReading] = useState('');
  const [files, setFiles] = useState({ aadhaar: [], security_receipt: [] });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateResident = (index, field, value) => {
    setResidents((list) => {
      const copy = [...list];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
    const key = `res_${index}_${field}`;
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const addResidentRow = () => {
    if (residents.length < maxAllowed) {
      setResidents((list) => [...list, emptyResident()]);
    }
  };

  const removeResidentRow = (index) => {
    if (residents.length > 1) {
      setResidents((list) => list.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const newErrors = {};

    // Validate resident fields
    residents.forEach((r, idx) => {
      const nameErr = isValidName(r.name);
      if (nameErr) newErrors[`res_${idx}_name`] = nameErr;

      const phoneErr = isValidPhone(r.phone);
      if (phoneErr) newErrors[`res_${idx}_phone`] = phoneErr;

      const emailErr = isValidEmail(r.email);
      if (emailErr) newErrors[`res_${idx}_email`] = emailErr;
    });

    if (!isEdit) {
      const dateErr = isValidDate(moveInDate);
      if (dateErr) newErrors.move_in_date = dateErr;

      const readingErr = isNonNegativeNumber(initialMeterReading, 'Starting meter reading');
      if (readingErr) newErrors.initial_meter_reading = readingErr;

      if (!files.aadhaar || files.aadhaar.length < 1) {
        newErrors.aadhaar = 'Please upload at least 1 Aadhaar card document';
      } else if (files.aadhaar.length > MAX_AADHAAR_FILES) {
        newErrors.aadhaar = `Maximum ${MAX_AADHAAR_FILES} Aadhaar cards allowed`;
      }

      if (files.security_receipt && files.security_receipt.length > MAX_SECURITY_RECEIPT_FILES) {
        newErrors.security_receipt = `Maximum ${MAX_SECURITY_RECEIPT_FILES} security receipt allowed`;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setSubmitError('Please fix the errors in the form.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await onSubmit(residents[0]);
      } else {
        const payload = {
          move_in_date: moveInDate,
          initial_meter_reading: Number(initialMeterReading),
          residents
        };
        await onSubmit(payload, files);
      }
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
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {isEdit ? (
        <div className="text-sm font-medium text-ink border-b border-ink/10 pb-2">
          Editing Resident Details
        </div>
      ) : (
        <div className="text-xs bg-brass-light/60 text-brass border border-brass/20 rounded-md px-3 py-2">
          You can add up to {maxAllowed} resident{maxAllowed > 1 ? 's' : ''} to this room ({existingCount} currently active).
        </div>
      )}

      {residents.map((r, idx) => (
        <div key={idx} className="bg-paper/50 border border-ink/10 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-brass">
              {isEdit ? 'Resident Information' : `Resident #${idx + 1}`}
            </h4>
            {!isEdit && residents.length > 1 && (
              <button
                type="button"
                onClick={() => removeResidentRow(idx)}
                className="text-xs text-rust hover:underline"
              >
                Remove
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Full Name" required error={errors[`res_${idx}_name`]}>
              <input
                className={`input ${errors[`res_${idx}_name`] ? 'input-error' : ''}`}
                value={r.name}
                onChange={(e) => updateResident(idx, 'name', e.target.value)}
                placeholder="Rajesh Kumar"
              />
            </Field>

            <Field label="Phone Number" required error={errors[`res_${idx}_phone`]}>
              <input
                className={`input ${errors[`res_${idx}_phone`] ? 'input-error' : ''}`}
                value={r.phone}
                onChange={(e) => updateResident(idx, 'phone', e.target.value)}
                placeholder="9876543210"
                inputMode="numeric"
                maxLength={10}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Email Address" error={errors[`res_${idx}_email`]}>
              <input
                type="email"
                className={`input ${errors[`res_${idx}_email`] ? 'input-error' : ''}`}
                value={r.email}
                onChange={(e) => updateResident(idx, 'email', e.target.value)}
                placeholder="rajesh@example.com"
              />
            </Field>

            <Field label="ID Proof Number (Aadhaar/PAN)">
              <input
                className="input"
                value={r.id_proof_number}
                onChange={(e) => updateResident(idx, 'id_proof_number', e.target.value)}
                placeholder="1234 5678 9012"
              />
            </Field>
          </div>

          <Field label="Home Address">
            <textarea
              className="input"
              rows={2}
              value={r.address}
              onChange={(e) => updateResident(idx, 'address', e.target.value)}
              placeholder="Permanent native address"
            />
          </Field>
        </div>
      ))}

      {!isEdit && residents.length < maxAllowed && (
        <button
          type="button"
          onClick={addResidentRow}
          className="w-full border border-dashed border-brass text-brass font-medium py-2 rounded-md hover:bg-brass-light/30 transition-colors text-sm"
        >
          + Add Another Resident (Max {maxAllowed})
        </button>
      )}

      {!isEdit && (
        <>
          <div className="h-px bg-ink/10 my-4" />

          <div className="grid grid-cols-2 gap-4">
            <Field label="Move-in Date" required error={errors.move_in_date}>
              <input
                className={`input ${errors.move_in_date ? 'input-error' : ''}`}
                type="date"
                value={moveInDate}
                onChange={(e) => {
                  setMoveInDate(e.target.value);
                  if (errors.move_in_date) setErrors((prev) => ({ ...prev, move_in_date: undefined }));
                }}
              />
            </Field>

            <Field label="Starting Meter Reading" required error={errors.initial_meter_reading}>
              <input
                className={`input font-mono ${errors.initial_meter_reading ? 'input-error' : ''}`}
                type="number"
                step="0.01"
                min="0"
                value={initialMeterReading}
                onChange={(e) => {
                  setInitialMeterReading(e.target.value);
                  if (errors.initial_meter_reading)
                    setErrors((prev) => ({ ...prev, initial_meter_reading: undefined }));
                }}
                placeholder="e.g. 1250"
              />
            </Field>
          </div>

          <div className="h-px bg-ink/10 my-4" />

          <div className="space-y-4">
            <FileUploadField
              label="Aadhaar Cards (Min 1, Max 3)"
              maxCount={MAX_AADHAAR_FILES}
              files={files.aadhaar}
              onChange={(list) => {
                setFiles((f) => ({ ...f, aadhaar: list }));
                if (errors.aadhaar) setErrors((prev) => ({ ...prev, aadhaar: undefined }));
              }}
              hint="Upload 1 to 3 Aadhaar card documents for the residents sharing this room."
            />
            {errors.aadhaar && <p className="field-error">{errors.aadhaar}</p>}

            <FileUploadField
              label="Security Money Receipt (Max 1)"
              maxCount={MAX_SECURITY_RECEIPT_FILES}
              files={files.security_receipt}
              onChange={(list) => {
                setFiles((f) => ({ ...f, security_receipt: list }));
                if (errors.security_receipt) setErrors((prev) => ({ ...prev, security_receipt: undefined }));
              }}
              hint="Upload deposit receipt."
            />
            {errors.security_receipt && <p className="field-error">{errors.security_receipt}</p>}
          </div>
        </>
      )}

      {submitError && <div className="text-sm text-rust bg-rust-light px-3 py-2 rounded-md">{submitError}</div>}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Allocate Resident(s)'}
        </button>
      </div>
    </form>
  );
}
