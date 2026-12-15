const API_BASE = '/api';

async function request(path, { method = 'GET', body = null, token = null, isFormData = false } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== null) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== null ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  // Room & auth
  createRoom: (payload) => request('/rooms', { method: 'POST', body: payload }),
  hostAuth: (roomCode, hostPasscode) =>
    request(`/rooms/${roomCode}/host-auth`, { method: 'POST', body: { hostPasscode } }),
  getPublicRoom: (roomCode) => request(`/rooms/${roomCode}/public`),
  joinRoom: (roomCode, payload) => request(`/rooms/${roomCode}/join`, { method: 'POST', body: payload }),
  getRoomState: (roomCode, token = null) => request(`/rooms/${roomCode}/state`, { token }),
  getQrCode: (roomCode) =>
    request(`/rooms/${roomCode}/qr?origin=${encodeURIComponent(window.location.origin)}`),

  // Host Participants & Photos
  addParticipant: (roomCode, token, formData) =>
    request(`/host/${roomCode}/participants`, { method: 'POST', token, body: formData, isFormData: true }),
  bulkUploadPhotos: (roomCode, token, formData) =>
    request(`/host/${roomCode}/participants/bulk-photos`, {
      method: 'POST',
      token,
      body: formData,
      isFormData: true,
    }),
  replaceParticipantPhoto: (roomCode, token, id, formData) =>
    request(`/host/${roomCode}/participants/${id}/photo`, {
      method: 'POST',
      token,
      body: formData,
      isFormData: true,
    }),
  updateParticipant: (roomCode, token, id, payload) =>
    request(`/host/${roomCode}/participants/${id}`, { method: 'PATCH', token, body: payload }),
  deleteParticipant: (roomCode, token, id) =>
    request(`/host/${roomCode}/participants/${id}`, { method: 'DELETE', token }),
  resetCheckin: (roomCode, token, id) =>
    request(`/host/${roomCode}/participants/${id}/reset-checkin`, { method: 'POST', token }),

  // Host Secret Santa Assignments
  saveAssignments: (roomCode, token, pairs) =>
    request(`/host/${roomCode}/assignments`, { method: 'POST', token, body: { pairs } }),
  importAssignmentsCsv: (roomCode, token, csvText) =>
    request(`/host/${roomCode}/assignments/import-csv`, { method: 'POST', token, body: { csvText } }),

  // Host Facts, Clues, Envelopes
  addFact: (roomCode, token, payload) =>
    request(`/host/${roomCode}/facts`, { method: 'POST', token, body: payload }),
  updateFact: (roomCode, token, id, payload) =>
    request(`/host/${roomCode}/facts/${id}`, { method: 'PATCH', token, body: payload }),
  deleteFact: (roomCode, token, id) =>
    request(`/host/${roomCode}/facts/${id}`, { method: 'DELETE', token }),

  addClue: (roomCode, token, payload) =>
    request(`/host/${roomCode}/clues`, { method: 'POST', token, body: payload }),
  updateClue: (roomCode, token, id, payload) =>
    request(`/host/${roomCode}/clues/${id}`, { method: 'PATCH', token, body: payload }),
  deleteClue: (roomCode, token, id) =>
    request(`/host/${roomCode}/clues/${id}`, { method: 'DELETE', token }),

  addEnvelope: (roomCode, token, payload) =>
    request(`/host/${roomCode}/envelopes`, { method: 'POST', token, body: payload }),
  deleteEnvelope: (roomCode, token, id) =>
    request(`/host/${roomCode}/envelopes/${id}`, { method: 'DELETE', token }),
  awardBonus: (roomCode, token, payload) =>
    request(`/host/${roomCode}/award-bonus`, { method: 'POST', token, body: payload }),

  // Host Control
  control: (roomCode, token, action, payload = {}) =>
    request(`/host/${roomCode}/control`, { method: 'POST', token, body: { action, payload } }),

  // Player Submissions
  submitFactGuess: (roomCode, token, payload) =>
    request(`/player/${roomCode}/submit-fact-guess`, { method: 'POST', token, body: payload }),
  submitClueAnswer: (roomCode, token, payload) =>
    request(`/player/${roomCode}/submit-clue-answer`, { method: 'POST', token, body: payload }),
  submitSuspectBoard: (roomCode, token, predictions) =>
    request(`/player/${roomCode}/submit-suspect-board`, { method: 'POST', token, body: { predictions } }),
};
