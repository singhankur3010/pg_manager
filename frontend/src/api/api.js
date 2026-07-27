import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE });

export const RoomAPI = {
  getAll: () => api.get('/rooms'),
  getById: (id) => api.get(`/rooms/${id}`),
  create: (payload) => api.post('/rooms', payload),
  update: (id, payload) => api.put(`/rooms/${id}`, payload),
  remove: (id) => api.delete(`/rooms/${id}`)
};

export const TenantAPI = {
  // payload: plain fields object or { room_id, move_in_date, initial_meter_reading, residents: [...] }
  add: (payload, files) => {
    const formData = buildTenantFormData(payload, files);
    return api.post('/tenants', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  update: (id, payload) => api.put(`/tenants/${id}`, payload),
  addDocuments: (tenantId, files) => {
    const formData = new FormData();
    (files.aadhaar || []).forEach((f) => formData.append('aadhaar', f));
    (files.security_receipt || []).forEach((f) => formData.append('security_receipt', f));
    return api.post(`/tenants/${tenantId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  checkout: (id, move_out_date) => api.post(`/tenants/${id}/checkout`, { move_out_date }),
  getById: (id) => api.get(`/tenants/${id}`),
  getRoomHistory: (roomId) => api.get(`/tenants/room/${roomId}/history`)
};

export const BillAPI = {
  addReading: (payload) => api.post('/bills', payload),
  getByRoom: (roomId) => api.get(`/bills/room/${roomId}`),
  getByTenant: (tenantId) => api.get(`/bills/tenant/${tenantId}`),
  getMeterSheet: (month) => api.get('/bills/meter-sheet', { params: month ? { month } : {} })
};

export const DocumentAPI = {
  viewUrl: (id) => `${API_BASE}/documents/${id}/view`,
  downloadUrl: (id) => `${API_BASE}/documents/${id}/download`
};

function buildTenantFormData(payload, files = {}) {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (typeof value === 'object' && !(value instanceof File)) {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, value);
      }
    }
  });
  (files.aadhaar || []).forEach((f) => formData.append('aadhaar', f));
  (files.security_receipt || []).forEach((f) => formData.append('security_receipt', f));
  return formData;
}

export default api;
