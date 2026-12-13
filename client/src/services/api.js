/**
 * Centralized REST API client for Skillora Express Backend.
 */

export const API_BASE_URL = (
  import.meta.env?.VITE_API_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const TOKEN_STORAGE_KEY = 'skillora_auth_token';

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch (_) {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch (_) {
    // Ignore storage access errors in restricted contexts
  }
}

export function clearAuthToken() {
  setAuthToken('');
}

export function resolveBackendAssetUrl(filePath) {
  if (!filePath) return null;
  const raw = String(filePath).trim();
  if (!raw) return null;
  if (/^(https?:\/\/|data:|blob:)/i.test(raw)) return raw;
  if (raw.startsWith('/uploads/')) return `${API_ORIGIN}${raw}`;
  if (raw.startsWith('uploads/')) return `${API_ORIGIN}/${raw}`;
  return raw;
}

export function extractApiError(res, fallbackMessage = 'Request failed. Please try again.') {
  const data = res?.data;
  if (data && Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors[0].message || fallbackMessage;
  }
  if (res?.status === 503) {
    return 'Database service is temporarily unavailable. Please verify MySQL is running.';
  }
  if (res?.status === 429) {
    return (data && data.message) || 'Too many requests. Please wait a moment and try again.';
  }
  return (data && data.message) || fallbackMessage;
}

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body = null, token = undefined, signal = undefined } = options;
  const activeToken = token !== undefined ? token : getAuthToken();

  const headers = {};
  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== null && body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const fetchConfig = {
    method,
    headers,
    signal,
  };

  if (body !== null && body !== undefined) {
    fetchConfig.body = isFormData ? body : JSON.stringify(body);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, fetchConfig);
    const data = await response.json().catch(() => ({}));
    return {
      ok: response.ok,
      status: response.status,
      data,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        aborted: true,
        data: { success: false, message: 'Request cancelled.' },
      };
    }
    return {
      ok: false,
      status: 0,
      data: {
        success: false,
        message: 'Cannot connect to Skillora server. Please verify the backend is running on http://localhost:5000.',
      },
    };
  }
}

export const authApi = {
  register(payload) {
    return apiRequest('/auth/register', { method: 'POST', body: payload, token: '' });
  },
  login(payload) {
    return apiRequest('/auth/login', { method: 'POST', body: payload, token: '' });
  },
  getMe(token) {
    return apiRequest('/auth/me', { method: 'GET', token });
  },
  logout(token) {
    return apiRequest('/auth/logout', { method: 'POST', token });
  },
};

export const profileApi = {
  getProfile(options = {}) {
    return apiRequest('/profile', { method: 'GET', ...options });
  },
  updateProfile(payload) {
    return apiRequest('/profile', { method: 'PUT', body: payload });
  },
  uploadAvatar(file) {
    const formData = new FormData();
    formData.append('avatar', file);
    return apiRequest('/profile/avatar', { method: 'POST', body: formData });
  },
};

export const skillsApi = {
  getSkills(options = {}) {
    return apiRequest('/skills', { method: 'GET', ...options });
  },
  addSkill(payload) {
    return apiRequest('/skills', { method: 'POST', body: payload });
  },
  updateSkill(id, payload) {
    return apiRequest(`/skills/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
  },
  deleteSkill(id) {
    return apiRequest(`/skills/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export const projectsApi = {
  getProjects(options = {}) {
    return apiRequest('/projects', { method: 'GET', ...options });
  },
  addProject(payload) {
    return apiRequest('/projects', { method: 'POST', body: payload });
  },
  updateProject(id, payload) {
    return apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
  },
  deleteProject(id) {
    return apiRequest(`/projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

function buildCertificatePayload(data) {
  const fields = {
    title: data.title,
    issuing_organization: data.issuing_organization,
    issue_date: data.issue_date,
    credential_id: data.credential_id ?? '',
    credential_url: data.credential_url ?? '',
  };

  if (typeof File !== 'undefined' && data.file instanceof File) {
    const formData = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      formData.append(key, value ?? '');
    });
    formData.append('certificate_file', data.file);
    return formData;
  }

  return fields;
}

async function fetchAuthenticatedBlob(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const fallbackMessage = options.fallbackMessage || 'Requested file could not be loaded.';
  const networkMessage =
    options.networkMessage || 'Cannot connect to Skillora server while fetching the file.';

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers,
      signal: options.signal,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      return {
        ok: false,
        status: response.status,
        data: errData,
        message: errData.message || fallbackMessage,
      };
    }

    const blob = await response.blob();
    return {
      ok: true,
      status: response.status,
      blob,
      mimeType: blob.type || response.headers.get('content-type') || 'application/octet-stream',
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      return { ok: false, status: 0, aborted: true, message: 'Request cancelled.' };
    }
    return {
      ok: false,
      status: 0,
      message: networkMessage,
    };
  }
}

export const certificatesApi = {
  getCertificates(options = {}) {
    return apiRequest('/certificates', { method: 'GET', ...options });
  },
  addCertificate(payload) {
    return apiRequest('/certificates', { method: 'POST', body: buildCertificatePayload(payload) });
  },
  updateCertificate(id, payload) {
    return apiRequest(`/certificates/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: buildCertificatePayload(payload),
    });
  },
  deleteCertificate(id) {
    return apiRequest(`/certificates/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  getCertificateFileBlob(id, options = {}) {
    return fetchAuthenticatedBlob(`/certificates/${encodeURIComponent(id)}/file`, {
      signal: options.signal,
      fallbackMessage: 'Certificate file could not be loaded.',
      networkMessage: 'Cannot connect to Skillora server while fetching certificate file.',
    });
  },
};

export const achievementsApi = {
  getAchievements(options = {}) {
    return apiRequest('/achievements', { method: 'GET', ...options });
  },
  addAchievement(payload) {
    return apiRequest('/achievements', { method: 'POST', body: payload });
  },
  updateAchievement(id, payload) {
    return apiRequest(`/achievements/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
  },
  deleteAchievement(id) {
    return apiRequest(`/achievements/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export const resumesApi = {
  getResumes(options = {}) {
    return apiRequest('/resumes', { method: 'GET', ...options });
  },
  uploadResume(file, isPrimary = true) {
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('is_primary', isPrimary ? 'true' : 'false');
    return apiRequest('/resumes', { method: 'POST', body: formData });
  },
  setPrimaryResume(id) {
    return apiRequest(`/resumes/${encodeURIComponent(id)}/primary`, { method: 'PUT' });
  },
  deleteResume(id) {
    return apiRequest(`/resumes/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  getResumeFileBlob(id, { download = false, signal } = {}) {
    const suffix = download ? '?download=1' : '';
    return fetchAuthenticatedBlob(`/resumes/${encodeURIComponent(id)}/file${suffix}`, {
      signal,
      fallbackMessage: 'The requested resume file was not found on the server.',
      networkMessage: 'Cannot connect to Skillora server while fetching resume file.',
    });
  },
};

export const missionsApi = {
  getMissions(options = {}) {
    return apiRequest('/missions', { method: 'GET', ...options });
  },
  addMission(payload) {
    return apiRequest('/missions', { method: 'POST', body: payload });
  },
  updateMission(id, payload) {
    return apiRequest(`/missions/${encodeURIComponent(id)}`, { method: 'PUT', body: payload });
  },
  deleteMission(id) {
    return apiRequest(`/missions/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

export const studentsApi = {
  getDirectory({
    search = '',
    department = '',
    skill = '',
    graduation_year = '',
    page = 1,
    limit = 6,
    signal,
  } = {}) {
    const params = new URLSearchParams();
    const cleanSearch = String(search || '').trim();
    const cleanDept = String(department || '').trim();
    const cleanSkill = String(skill || '').trim();

    if (cleanSearch) params.set('search', cleanSearch);
    if (cleanDept) params.set('department', cleanDept);
    if (cleanSkill) params.set('skill', cleanSkill);
    if (graduation_year) params.set('graduation_year', String(graduation_year));
    if (page) params.set('page', String(page));
    if (limit) params.set('limit', String(limit));

    const queryString = params.toString();
    return apiRequest(`/students${queryString ? `?${queryString}` : ''}`, {
      method: 'GET',
      token: '',
      signal,
    });
  },
  getPublicProfile(studentId, options = {}) {
    return apiRequest(`/students/${encodeURIComponent(studentId)}`, {
      method: 'GET',
      token: '',
      ...options,
    });
  },
};
