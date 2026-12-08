const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function registerUser(payload) {
  return apiRequest('/api/v1/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function loginUser(credentials) {
  return apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: credentials,
  });
}

export function createAdmin(payload, token) {
  return apiRequest('/api/v1/auth/admin', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function getDoctors(token) {
  return apiRequest('/api/v1/doctors', { token });
}

export function createDoctor(payload, token) {
  return apiRequest('/api/v1/doctors', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function toggleDoctorAvailability(doctorId, token) {
  return apiRequest(`/api/v1/doctors/${doctorId}`, {
    method: 'PATCH',
    token,
  });
}

export function getMyAppointments(token) {
  return apiRequest('/api/v1/appointments/my', { token });
}

export function getAllAppointments(token) {
  return apiRequest('/api/v1/appointments', { token });
}

export function bookAppointment(payload, token) {
  return apiRequest('/api/v1/appointments', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function cancelAppointment(appointmentId, token) {
  return apiRequest(`/api/v1/appointments/${appointmentId}/cancel`, {
    method: 'PATCH',
    token,
  });
}

export function updateAppointmentStatus(appointmentId, status, token) {
  return apiRequest(`/api/v1/appointments/${appointmentId}/status`, {
    method: 'PATCH',
    body: { status },
    token,
  });
}
