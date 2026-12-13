import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  FEATURED_STUDENTS,
  MOCK_ACHIEVEMENTS,
  MOCK_CERTIFICATES,
  MOCK_MISSIONS,
  MOCK_PROJECTS,
  MOCK_RESUMES,
  MOCK_SKILLS,
  MOCK_STUDENT,
} from '../data/mockData';
import { getInitials } from '../components/Avatar';
import {
  authApi,
  clearAuthToken,
  extractApiError,
  getAuthToken,
  profileApi,
  resolveBackendAssetUrl,
  setAuthToken,
} from '../services/api';

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  users: 'skillora_react_mock_users',
  sessionUser: 'skillora_react_session_user',
  missionsPrefix: 'skillora_react_missions_',
  skillsPrefix: 'skillora_react_skills_',
  projectsPrefix: 'skillora_react_projects_',
  certificatesPrefix: 'skillora_react_certs_',
  achievementsPrefix: 'skillora_react_achievements_',
  resumesPrefix: 'skillora_react_resumes_',
};

function readStorage(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveStorage(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Storage quota exceeded.' };
  }
}

function sanitizeUser(student) {
  if (!student) return null;
  const { password: _omitted, ...safeFields } = student;
  return {
    ...safeFields,
    email: String(safeFields.email || '').toLowerCase(),
    department: safeFields.department || '',
    college: safeFields.college || '',
    bio: safeFields.bio || '',
    avatar_initials: safeFields.avatar_initials || getInitials(safeFields.name),
    profile_picture: resolveBackendAssetUrl(safeFields.profile_picture),
    is_public: safeFields.is_public !== undefined ? Boolean(safeFields.is_public) : true,
    graduation_year: safeFields.graduation_year || null,
  };
}

function sanitizePublicStudent(student) {
  if (!student) return null;
  return {
    id: student.id,
    name: student.name || 'Student',
    department: student.department || '',
    college: student.college || '',
    bio: student.bio || '',
    avatar_initials: student.avatar_initials || getInitials(student.name),
    profile_picture: resolveBackendAssetUrl(student.profile_picture),
    is_public: student.is_public !== false,
    graduation_year: student.graduation_year || null,
  };
}

function getRegisteredUsers() {
  const stored = readStorage(window.localStorage, STORAGE_KEYS.users, null);
  if (Array.isArray(stored) && stored.length > 0) {
    // Strip any legacy password field if present from pre-integration cache
    return stored.map((u) => sanitizeUser(u));
  }
  const seeded = [sanitizeUser(MOCK_STUDENT)];
  saveStorage(window.localStorage, STORAGE_KEYS.users, seeded);
  return seeded;
}

function upsertPublicDirectoryCache(safeStudent) {
  if (!safeStudent) return;
  const current = getRegisteredUsers();
  const exists = current.some(
    (u) =>
      String(u.id) === String(safeStudent.id) ||
      String(u.email || '').toLowerCase() === String(safeStudent.email || '').toLowerCase()
  );
  const next = exists
    ? current.map((u) =>
        String(u.id) === String(safeStudent.id) ||
        String(u.email || '').toLowerCase() === String(safeStudent.email || '').toLowerCase()
          ? sanitizeUser({ ...u, ...safeStudent })
          : u
      )
    : [...current, sanitizeUser(safeStudent)];
  saveStorage(window.localStorage, STORAGE_KEYS.users, next);
}

function getUserDataKey(prefix, email) {
  return `${prefix}${String(email || 'guest').toLowerCase()}`;
}

function initializeEmptyCollectionsIfNeeded(email) {
  const prefixes = [
    STORAGE_KEYS.skillsPrefix,
    STORAGE_KEYS.projectsPrefix,
    STORAGE_KEYS.certificatesPrefix,
    STORAGE_KEYS.achievementsPrefix,
    STORAGE_KEYS.resumesPrefix,
    STORAGE_KEYS.missionsPrefix,
  ];
  prefixes.forEach((prefix) => {
    const key = getUserDataKey(prefix, email);
    if (!window.localStorage.getItem(key)) {
      saveStorage(window.localStorage, key, []);
    }
  });
}

function readCollectionsForEmail(email) {
  const cleanEmail = String(email || MOCK_STUDENT.email).toLowerCase();
  const isDemoUser = cleanEmail === MOCK_STUDENT.email.toLowerCase();

  const skills = readStorage(
    window.localStorage,
    getUserDataKey(STORAGE_KEYS.skillsPrefix, cleanEmail),
    isDemoUser ? MOCK_SKILLS : []
  );
  const projects = readStorage(
    window.localStorage,
    getUserDataKey(STORAGE_KEYS.projectsPrefix, cleanEmail),
    isDemoUser ? MOCK_PROJECTS : []
  );
  const certificates = readStorage(
    window.localStorage,
    getUserDataKey(STORAGE_KEYS.certificatesPrefix, cleanEmail),
    isDemoUser ? MOCK_CERTIFICATES : []
  );
  const achievements = readStorage(
    window.localStorage,
    getUserDataKey(STORAGE_KEYS.achievementsPrefix, cleanEmail),
    isDemoUser ? MOCK_ACHIEVEMENTS : []
  );
  const resumes = readStorage(
    window.localStorage,
    getUserDataKey(STORAGE_KEYS.resumesPrefix, cleanEmail),
    isDemoUser ? MOCK_RESUMES : []
  );
  const missions = readStorage(
    window.localStorage,
    getUserDataKey(STORAGE_KEYS.missionsPrefix, cleanEmail),
    isDemoUser ? MOCK_MISSIONS : []
  );

  return { skills, projects, certificates, achievements, resumes, missions };
}

/**
 * AuthContext — Stage 1 Express JWT Authentication Integration.
 * Uses real /api/auth/* endpoints with JWT stored in sessionStorage.
 * Other dashboard modules retain per-student storage helpers until Stage 2+ integration.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(() => {
    const existingToken = getAuthToken();
    if (!existingToken) return null;
    return sanitizeUser(readStorage(window.sessionStorage, STORAGE_KEYS.sessionUser, null));
  });
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()));
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    setToastVisible(true);
    window.clearTimeout(window.__skilloraToastTimer);
    window.__skilloraToastTimer = window.setTimeout(() => {
      setToastVisible(false);
    }, 2600);
  }, []);

  const persistSession = useCallback((student, nextToken) => {
    const safe = sanitizeUser(student);
    if (nextToken !== undefined) {
      setToken(nextToken || '');
      if (nextToken) {
        setAuthToken(nextToken);
      } else {
        clearAuthToken();
      }
    }

    setUser(safe);
    if (safe) {
      saveStorage(window.sessionStorage, STORAGE_KEYS.sessionUser, safe);
    } else {
      window.sessionStorage.removeItem(STORAGE_KEYS.sessionUser);
    }
    return safe;
  }, []);

  const clearSessionState = useCallback(() => {
    clearAuthToken();
    setToken('');
    setUser(null);
    window.sessionStorage.removeItem(STORAGE_KEYS.sessionUser);
  }, []);

  const handleExpiredSessionIfNeeded = useCallback(
    (res) => {
      if (res?.status === 401) {
        clearSessionState();
        showToast(
          res.data?.expired
            ? 'Your session has expired. Please log in again.'
            : 'Session is invalid. Please log in again.'
        );
        return true;
      }
      return false;
    },
    [clearSessionState, showToast]
  );

  // Verify any existing JWT session on initial mount / page refresh
  useEffect(() => {
    const storedToken = getAuthToken();
    if (!storedToken) {
      clearSessionState();
      setAuthLoading(false);
      return undefined;
    }

    let cancelled = false;
    setAuthLoading(true);

    authApi.getMe(storedToken).then((res) => {
      if (cancelled) return;

      if (res.ok && res.data?.user) {
        const freshUser = persistSession(res.data.user, storedToken);
        upsertPublicDirectoryCache(freshUser);
        setAuthLoading(false);
        return;
      }

      clearSessionState();
      setAuthLoading(false);

      if (res.status === 401) {
        showToast(
          res.data?.expired
            ? 'Your session has expired. Please log in again.'
            : 'Session is invalid. Please log in again.'
        );
      } else {
        showToast(extractApiError(res, 'Could not verify your session. Please log in again.'));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [clearSessionState, persistSession, showToast]);

  const register = useCallback(
    async ({ name, email, department, college, password }) => {
      const payload = {
        name: String(name || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        password,
      };

      const cleanDept = String(department || '').trim();
      if (cleanDept) payload.department = cleanDept;

      const cleanCollege = String(college || '').trim();
      if (cleanCollege) payload.college = cleanCollege;

      const res = await authApi.register(payload);
      if (!res.ok || !res.data?.token || !res.data?.user) {
        return {
          ok: false,
          status: res.status,
          message: extractApiError(res, 'Registration failed. Please check your details and try again.'),
        };
      }

      const safeUser = persistSession(res.data.user, res.data.token);
      initializeEmptyCollectionsIfNeeded(safeUser.email);
      upsertPublicDirectoryCache(safeUser);
      showToast(res.data.message || 'Account created successfully!');
      return { ok: true, user: safeUser };
    },
    [persistSession, showToast]
  );

  const login = useCallback(
    async ({ email, password }) => {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const res = await authApi.login({ email: cleanEmail, password });

      if (!res.ok || !res.data?.token || !res.data?.user) {
        return {
          ok: false,
          status: res.status,
          message: extractApiError(res, 'Invalid email or password. Please try again.'),
        };
      }

      const safeUser = persistSession(res.data.user, res.data.token);
      initializeEmptyCollectionsIfNeeded(safeUser.email);
      upsertPublicDirectoryCache(safeUser);
      showToast(`Welcome back, ${safeUser.name}!`);
      return { ok: true, user: safeUser };
    },
    [persistSession, showToast]
  );

  const logout = useCallback(() => {
    const activeToken = token || getAuthToken();
    clearSessionState();
    if (activeToken) {
      authApi.logout(activeToken);
    }
    showToast('Logged out successfully.');
  }, [token, clearSessionState, showToast]);

  const refreshProfile = useCallback(
    async ({ signal } = {}) => {
      const activeToken = token || getAuthToken();
      if (!activeToken) {
        return { ok: false, status: 401, message: 'No active student session found.' };
      }

      const res = await profileApi.getProfile({ signal });
      if (res.aborted) {
        return { ok: false, aborted: true };
      }

      if (!res.ok || !res.data?.profile) {
        handleExpiredSessionIfNeeded(res);
        return {
          ok: false,
          status: res.status,
          message: extractApiError(res, 'Failed to load profile from server.'),
        };
      }

      const safe = persistSession(res.data.profile);
      upsertPublicDirectoryCache(safe);
      return { ok: true, profile: safe };
    },
    [token, persistSession, handleExpiredSessionIfNeeded]
  );

  const updateProfile = useCallback(
    async ({ name, department, college, graduation_year, bio, is_public }) => {
      const activeToken = token || getAuthToken();
      if (!activeToken || !user?.email) {
        return { ok: false, status: 401, message: 'No active student session found.' };
      }

      const payload = {
        name: String(name || '').trim(),
        department: String(department ?? '').trim(),
        college: String(college ?? '').trim(),
        graduation_year:
          graduation_year !== undefined && graduation_year !== null && String(graduation_year).trim() !== ''
            ? Number(graduation_year)
            : null,
        bio: String(bio ?? '').trim(),
        is_public: is_public !== undefined ? Boolean(is_public) : true,
      };

      const res = await profileApi.updateProfile(payload);
      if (!res.ok || !res.data?.profile) {
        handleExpiredSessionIfNeeded(res);
        return {
          ok: false,
          status: res.status,
          message: extractApiError(res, 'Failed to update profile.'),
        };
      }

      const safe = persistSession(res.data.profile);
      upsertPublicDirectoryCache(safe);
      showToast(res.data.message || 'Profile updated successfully.');
      return { ok: true, profile: safe };
    },
    [token, user, persistSession, handleExpiredSessionIfNeeded, showToast]
  );

  const updateAvatar = useCallback(
    async (file) => {
      const activeToken = token || getAuthToken();
      if (!activeToken || !user?.email) {
        return { ok: false, status: 401, message: 'No active student session found.' };
      }
      if (!file) {
        return { ok: false, status: 400, message: 'Please choose an image file.' };
      }

      const res = await profileApi.uploadAvatar(file);
      if (!res.ok || !res.data?.profile) {
        handleExpiredSessionIfNeeded(res);
        return {
          ok: false,
          status: res.status,
          message: extractApiError(res, 'Failed to upload profile picture.'),
        };
      }

      const safe = persistSession(res.data.profile);
      upsertPublicDirectoryCache(safe);
      showToast(res.data.message || 'Profile picture updated.');
      return { ok: true, profile: safe };
    },
    [token, user, persistSession, handleExpiredSessionIfNeeded, showToast]
  );

  const getDashboardCollections = useCallback(() => {
    return readCollectionsForEmail(user?.email || MOCK_STUDENT.email);
  }, [user]);

  const getDirectoryStudents = useCallback(() => {
    const users = getRegisteredUsers();
    return users
      .filter((u) => u && u.is_public !== false)
      .map((u) => {
        const publicStudent = sanitizePublicStudent(u);
        const { skills, projects, achievements } = readCollectionsForEmail(u.email);
        return {
          ...publicStudent,
          skills: skills.map((s) => s.name).filter(Boolean),
          skills_count: skills.length,
          projects_count: projects.length,
          achievements_count: achievements.length,
        };
      });
  }, []);

  const getPublicStudentProfile = useCallback(({ studentId, studentSlug }) => {
    const users = getRegisteredUsers();

    if (studentSlug) {
      if (studentSlug === 'ananya-krishnan') {
        const ananya =
          users.find(
            (u) => String(u.email || '').toLowerCase() === MOCK_STUDENT.email.toLowerCase()
          ) || sanitizeUser(MOCK_STUDENT);
        if (ananya.is_public === false) {
          return { status: 'private', message: 'This student profile is private.' };
        }
        const { skills, projects, certificates, achievements } = readCollectionsForEmail(ananya.email);
        return {
          status: 'ok',
          isFeatured: false,
          student: sanitizePublicStudent(ananya),
          skills,
          projects,
          certificates,
          achievements,
        };
      }

      const featured = FEATURED_STUDENTS.find((s) => s.slug === studentSlug);
      if (!featured) {
        return { status: 'not_found', message: 'Student profile could not be found.' };
      }
      return { status: 'ok', isFeatured: true, featured };
    }

    if (studentId !== null && studentId !== undefined && studentId !== '') {
      if (!/^[1-9]\d*$/.test(String(studentId))) {
        return { status: 'invalid', message: 'The requested student ID is invalid.' };
      }
      const matched = users.find((u) => String(u.id) === String(studentId));
      if (!matched) {
        return { status: 'not_found', message: 'Student profile could not be found.' };
      }
      if (matched.is_public === false) {
        return { status: 'private', message: 'This student profile is private.' };
      }
      const { skills, projects, certificates, achievements } = readCollectionsForEmail(matched.email);
      return {
        status: 'ok',
        isFeatured: false,
        student: sanitizePublicStudent(matched),
        skills,
        projects,
        certificates,
        achievements,
      };
    }

    return { status: 'empty' };
  }, []);

  const saveUserCollection = useCallback(
    (prefix, items) => {
      if (!user?.email) return { ok: false, error: 'No active student session.' };
      return saveStorage(window.localStorage, getUserDataKey(prefix, user.email), items);
    },
    [user]
  );

  const saveUserMissions = useCallback(
    (missions) => saveUserCollection(STORAGE_KEYS.missionsPrefix, missions),
    [saveUserCollection]
  );
  const saveUserSkills = useCallback(
    (skills) => saveUserCollection(STORAGE_KEYS.skillsPrefix, skills),
    [saveUserCollection]
  );
  const saveUserProjects = useCallback(
    (projects) => saveUserCollection(STORAGE_KEYS.projectsPrefix, projects),
    [saveUserCollection]
  );
  const saveUserCertificates = useCallback(
    (certificates) => saveUserCollection(STORAGE_KEYS.certificatesPrefix, certificates),
    [saveUserCollection]
  );
  const saveUserAchievements = useCallback(
    (achievements) => saveUserCollection(STORAGE_KEYS.achievementsPrefix, achievements),
    [saveUserCollection]
  );
  const saveUserResumes = useCallback(
    (resumes) => saveUserCollection(STORAGE_KEYS.resumesPrefix, resumes),
    [saveUserCollection]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authLoading,
        isAuthenticated: Boolean(user && token),
        register,
        login,
        logout,
        refreshProfile,
        updateProfile,
        updateAvatar,
        handleExpiredSessionIfNeeded,
        getDashboardCollections,
        getDirectoryStudents,
        getPublicStudentProfile,
        saveUserMissions,
        saveUserSkills,
        saveUserProjects,
        saveUserCertificates,
        saveUserAchievements,
        saveUserResumes,
        toastMessage,
        toastVisible,
        showToast,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
