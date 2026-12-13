import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { resumesApi } from '../services/api';
import { formatFileSize, formatResumeExt } from '../utils/formatters';

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

export default function ProfilePage() {
  const {
    user,
    refreshProfile,
    updateProfile,
    updateAvatar,
    saveUserResumes,
    handleExpiredSessionIfNeeded,
  } = useAuth();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [college, setCollege] = useState(user?.college || '');
  const [graduationYear, setGraduationYear] = useState(user?.graduation_year || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isPublic, setIsPublic] = useState(user?.is_public !== false);
  const [resumes, setResumes] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [message, setMessage] = useState({ text: '', success: false });

  const handlersRef = useRef({
    refreshProfile,
    saveUserResumes,
    handleExpiredSessionIfNeeded,
  });
  handlersRef.current = {
    refreshProfile,
    saveUserResumes,
    handleExpiredSessionIfNeeded,
  };

  const syncFormFields = (profile) => {
    if (!profile) return;
    setName(profile.name || '');
    setDepartment(profile.department || '');
    setCollege(profile.college || '');
    setGraduationYear(profile.graduation_year || '');
    setBio(profile.bio || '');
    setIsPublic(profile.is_public !== false);
  };

  // Load latest saved profile and resume summary from Express/MySQL whenever ProfilePage mounts
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const handlers = handlersRef.current;

    setLoadingProfile(true);
    Promise.all([
      handlers.refreshProfile({ signal: controller.signal }),
      resumesApi.getResumes({ signal: controller.signal }),
    ]).then(([profileRes, resumesRes]) => {
      if (!active || profileRes?.aborted || resumesRes?.aborted) return;
      setLoadingProfile(false);

      if (profileRes?.ok && profileRes.profile) {
        syncFormFields(profileRes.profile);
      } else if (profileRes?.message) {
        setMessage({ text: profileRes.message, success: false });
      }

      if (resumesRes?.ok) {
        const list = Array.isArray(resumesRes.data?.resumes) ? resumesRes.data.resumes : [];
        setResumes(list);
        handlers.saveUserResumes(list);
      } else if (resumesRes?.status === 401) {
        handlers.handleExpiredSessionIfNeeded(resumesRes);
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    syncFormFields(user);
  }, [user]);

  const primaryResume = resumes.find((r) => Boolean(r.is_primary)) || resumes[0] || null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || loadingProfile) return;
    setMessage({ text: '', success: false });

    const cleanName = name.trim();
    if (!cleanName || cleanName.length < 2 || cleanName.length > 120) {
      setMessage({ text: 'Full name must be between 2 and 120 characters.', success: false });
      return;
    }

    const gradRaw = String(graduationYear ?? '').trim();
    if (gradRaw) {
      const yearNum = Number(gradRaw);
      if (!Number.isInteger(yearNum) || yearNum < 1990 || yearNum > 2100) {
        setMessage({ text: 'Graduation year must be between 1990 and 2100.', success: false });
        return;
      }
    }

    setSubmitting(true);
    const res = await updateProfile({
      name: cleanName,
      department,
      college,
      graduation_year: gradRaw ? Number(gradRaw) : null,
      bio,
      is_public: isPublic,
    });
    setSubmitting(false);

    if (!res.ok) {
      setMessage({ text: res.message || 'Failed to update profile.', success: false });
      return;
    }

    if (res.profile) {
      syncFormFields(res.profile);
    }
    setMessage({ text: 'Profile saved successfully!', success: true });
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file || uploadingAvatar) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setMessage({ text: 'Only JPEG, PNG, WebP, or GIF image files are allowed.', success: false });
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setMessage({ text: 'Image file size exceeds maximum limit of 5 MB.', success: false });
      return;
    }

    setUploadingAvatar(true);
    setMessage({ text: '', success: false });
    const res = await updateAvatar(file);
    setUploadingAvatar(false);

    if (!res.ok) {
      setMessage({ text: res.message || 'Failed to upload profile picture.', success: false });
      return;
    }

    setMessage({ text: 'Profile picture updated successfully!', success: true });
  };

  const previewUser = {
    ...user,
    name: name.trim() || user?.name || 'Student',
  };

  return (
    <PublicLayout
      bodyClass="ss-page page-profile"
      title="My Profile | Skillora"
      showFooter={false}
      wrapContainer
      containerStyle={{ maxWidth: 800 }}
    >
      <div className="ss-page-head">
        <div>
          <p className="ss-eyebrow">Your information</p>
          <h1 className="ss-title">My Profile</h1>
          <p className="ss-subtitle">Keep your student details up to date.</p>
        </div>
        <Link className="ss-btn secondary" to="/dashboard">← Dashboard</Link>
      </div>

      <section className="ss-card">
        <div className="ss-profile-top">
          <div style={{ position: 'relative' }}>
            <div
              onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
              title="Click to upload profile picture"
              style={{ cursor: uploadingAvatar ? 'wait' : 'pointer' }}
            >
              <Avatar
                user={previewUser}
                className="ss-profile-avatar"
                style={{ overflow: 'hidden', position: 'relative' }}
              />
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h2 id="profileHeading" style={{ margin: 0, color: 'var(--skl-dark)' }}>
                  {name.trim() || 'Student profile'}
                </h2>
                <p id="profileEmailText" className="ss-subtitle" style={{ marginTop: 5 }}>
                  {loadingProfile
                    ? 'Loading your profile...'
                    : user?.email || 'Update your details below.'}
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="avatarFileInput"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  style={{ display: 'none' }}
                  onChange={handleAvatarChange}
                />
                <button
                  type="button"
                  className="ss-btn secondary small"
                  id="uploadAvatarBtn"
                  disabled={uploadingAvatar || loadingProfile}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingAvatar ? 'Uploading...' : '📷 Change Photo'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <form
          id="profileForm"
          className="ss-form"
          noValidate
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="ss-field">
            <label htmlFor="profileName">Full name</label>
            <input
              id="profileName"
              name="name"
              maxLength={120}
              required
              disabled={loadingProfile}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="profileEmail">Email address</label>
            <input
              id="profileEmail"
              name="email"
              type="email"
              readOnly
              value={user?.email || ''}
              style={{ background: '#f9fafb', cursor: 'not-allowed' }}
              title="Email address cannot be changed"
            />
          </div>

          <div className="ss-field">
            <label htmlFor="profileDepartment">Course / Department</label>
            <input
              id="profileDepartment"
              name="department"
              maxLength={100}
              placeholder="e.g. Computer Science"
              disabled={loadingProfile}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="profileCollege">College / Institution</label>
            <input
              id="profileCollege"
              name="college"
              maxLength={150}
              placeholder="e.g. Skillora Engineering College"
              disabled={loadingProfile}
              value={college}
              onChange={(e) => setCollege(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="profileGradYear">Graduation Year / Batch (optional)</label>
            <input
              id="profileGradYear"
              name="graduation_year"
              type="number"
              min={1990}
              max={2100}
              placeholder="e.g. 2027"
              disabled={loadingProfile}
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="profileBio">About me (optional)</label>
            <textarea
              id="profileBio"
              name="bio"
              rows={3}
              maxLength={500}
              placeholder="A short introduction about your learning goals"
              disabled={loadingProfile}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500, cursor: 'pointer' }}>
              <input
                type="checkbox"
                id="profileIsPublic"
                name="is_public"
                disabled={loadingProfile}
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                style={{ width: 'auto', margin: 0 }}
              />
              Show my profile in the public Student Directory
            </label>
          </div>

          <p
            className={`ss-form-message${message.success ? ' success' : ''}`}
            id="profileMessage"
            aria-live="polite"
          >
            {message.text}
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              className="ss-btn"
              type="submit"
              id="saveProfileBtn"
              disabled={submitting || loadingProfile}
            >
              {submitting ? 'Saving profile...' : 'Save profile'}
            </button>
            <Link className="ss-btn secondary" to="/resume">
              📄 Manage Resume
            </Link>
          </div>
        </form>
      </section>

      {/* RESUME STATUS */}
      <section className="ss-card" style={{ marginTop: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <p className="ss-eyebrow">Resume</p>
            <h2
              style={{ margin: 0, fontSize: '1.1rem', color: 'var(--skl-dark)' }}
              id="resumeStatusHeading"
            >
              {primaryResume
                ? primaryResume.is_primary
                  ? 'Primary resume available'
                  : 'Resume available'
                : 'No resume uploaded'}
            </h2>
            <p className="ss-subtitle" id="resumeStatusText" style={{ marginTop: 4 }}>
              {primaryResume
                ? `${primaryResume.file_name} · ${formatResumeExt(
                    primaryResume.file_name,
                    primaryResume.file_type
                  )} · ${formatFileSize(primaryResume.file_size)} · Uploaded ${
                    primaryResume.created_at
                      ? new Date(primaryResume.created_at).toLocaleDateString()
                      : 'Recently'
                  } · Private`
                : 'Your uploaded resumes are stored privately on your account and are never shown on your public profile.'}
            </p>
          </div>
          <Link className="ss-btn secondary small" to="/resume" id="resumeActionBtn">
            {primaryResume ? 'Manage Resumes →' : 'Upload Resume →'}
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
