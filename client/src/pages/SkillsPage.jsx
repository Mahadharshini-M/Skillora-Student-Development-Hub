import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';
import { extractApiError, skillsApi } from '../services/api';

const SKILL_CATEGORIES = [
  'Programming',
  'Web Development',
  'AI & ML',
  'Database',
  'Cloud Computing',
  'Cybersecurity',
  'Communication',
  'Design',
  'Soft Skill',
  'Language',
  'Other',
];

const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const PROGRESS_OPTIONS = [
  { value: 10, label: 'Just started · 10%' },
  { value: 25, label: 'Beginner · 25%' },
  { value: 50, label: 'Practising · 50%' },
  { value: 75, label: 'Confident · 75%' },
  { value: 100, label: 'Completed · 100%' },
];

function getProgressLabel(progress) {
  const value = Number(progress);
  if (value === 100) return 'Completed 🎉';
  if (value < 30) return 'Getting started';
  if (value < 70) return 'In progress';
  return 'Nearly there';
}

export default function SkillsPage() {
  const { saveUserSkills, handleExpiredSessionIfNeeded, showToast } = useAuth();

  const [skills, setSkills] = useState([]);
  const [loadingSkills, setLoadingSkills] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Track last server-confirmed progress per skill to avoid duplicate slider PUT calls
  const savedProgressRef = useRef({});

  // Add skill form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Programming');
  const [proficiency, setProficiency] = useState('Beginner');
  const [progress, setProgress] = useState(50);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState({ text: '', success: false });

  // Edit modal state
  const [editingSkill, setEditingSkill] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Programming');
  const [editProficiency, setEditProficiency] = useState('Beginner');
  const [editProgress, setEditProgress] = useState(50);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation modal state
  const [deletingSkill, setDeletingSkill] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const syncSkillsState = useCallback(
    (nextSkills) => {
      const progressMap = {};
      nextSkills.forEach((s) => {
        progressMap[s.id] = Number(s.progress || 0);
      });
      savedProgressRef.current = progressMap;
      setSkills(nextSkills);
      saveUserSkills(nextSkills);
    },
    [saveUserSkills]
  );

  // Fetch authenticated student's skills from MySQL on mount
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadingSkills(true);
    setLoadError('');

    skillsApi.getSkills({ signal: controller.signal }).then((res) => {
      if (!active || res?.aborted) return;
      setLoadingSkills(false);

      if (!res.ok) {
        handleExpiredSessionIfNeeded(res);
        const errMsg = extractApiError(res, 'Failed to load your skills from server.');
        setLoadError(errMsg);
        return;
      }

      const loaded = Array.isArray(res.data?.skills) ? res.data.skills : [];
      syncSkillsState(loaded);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [handleExpiredSessionIfNeeded, syncSkillsState]);

  const handleAddSkill = async (event) => {
    event.preventDefault();
    if (adding) return;
    setMessage({ text: '', success: false });

    const cleanName = name.trim();
    if (!cleanName || cleanName.length > 120) {
      setMessage({ text: 'Enter a valid skill name (1–120 characters).', success: false });
      return;
    }

    const duplicate = skills.some(
      (s) => String(s.name || '').trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setMessage({
        text: `A skill named "${cleanName}" already exists in your matrix.`,
        success: false,
      });
      return;
    }

    setAdding(true);
    const res = await skillsApi.addSkill({
      name: cleanName,
      category,
      proficiency_level: proficiency,
      progress: Number(progress),
    });
    setAdding(false);

    if (!res.ok || !res.data?.skill) {
      handleExpiredSessionIfNeeded(res);
      setMessage({
        text: extractApiError(res, 'Failed to add skill.'),
        success: false,
      });
      return;
    }

    syncSkillsState([res.data.skill, ...skills]);
    setName('');
    setCategory('Programming');
    setProficiency('Beginner');
    setProgress(50);
    setMessage({ text: res.data.message || 'Skill added successfully!', success: true });
    showToast(res.data.message || 'Skill added successfully.');
  };

  const handleSliderChange = (skillId, value) => {
    const numeric = Math.max(0, Math.min(100, Number(value)));
    setSkills((prev) =>
      prev.map((s) => (String(s.id) === String(skillId) ? { ...s, progress: numeric } : s))
    );
  };

  const commitSliderProgress = async (skillId, value) => {
    const numeric = Math.max(0, Math.min(100, Number(value)));
    const previous = savedProgressRef.current[skillId];
    if (previous === numeric) return;

    const res = await skillsApi.updateSkill(skillId, { progress: numeric });
    if (!res.ok || !res.data?.skill) {
      handleExpiredSessionIfNeeded(res);
      // Roll back slider UI to last persisted server value on error
      setSkills((prev) =>
        prev.map((s) =>
          String(s.id) === String(skillId) ? { ...s, progress: previous ?? 0 } : s
        )
      );
      showToast(extractApiError(res, 'Could not save skill progress.'));
      return;
    }

    const nextSkills = skills.map((s) =>
      String(s.id) === String(skillId) ? res.data.skill : s
    );
    syncSkillsState(nextSkills);
    showToast('Progress saved.');
  };

  const openEditModal = (skill) => {
    setEditingSkill(skill);
    setEditName(skill.name || '');
    setEditCategory(skill.category || 'Programming');
    setEditProficiency(skill.proficiency_level || 'Beginner');
    setEditProgress(Number(skill.progress || 0));
    setEditError('');
  };

  const handleSaveEdit = async () => {
    if (!editingSkill || savingEdit) return;
    const cleanName = editName.trim();
    if (!cleanName || cleanName.length > 120) {
      setEditError('Skill name must be between 1 and 120 characters.');
      return;
    }

    const duplicate = skills.some(
      (s) =>
        String(s.id) !== String(editingSkill.id) &&
        String(s.name || '').trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (duplicate) {
      setEditError(`Another skill named "${cleanName}" already exists in your skills matrix.`);
      return;
    }

    setSavingEdit(true);
    setEditError('');
    const res = await skillsApi.updateSkill(editingSkill.id, {
      name: cleanName,
      category: editCategory,
      proficiency_level: editProficiency,
      progress: Math.max(0, Math.min(100, Number(editProgress))),
    });
    setSavingEdit(false);

    if (!res.ok || !res.data?.skill) {
      handleExpiredSessionIfNeeded(res);
      setEditError(extractApiError(res, 'Failed to update skill.'));
      return;
    }

    const nextSkills = skills.map((s) =>
      String(s.id) === String(editingSkill.id) ? res.data.skill : s
    );
    syncSkillsState(nextSkills);
    setEditingSkill(null);
    showToast(res.data.message || 'Skill updated successfully.');
  };

  const handleConfirmDelete = async () => {
    if (!deletingSkill || deleting) return;
    setDeleting(true);

    const res = await skillsApi.deleteSkill(deletingSkill.id);
    setDeleting(false);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      showToast(extractApiError(res, 'Failed to delete skill.'));
      setDeletingSkill(null);
      return;
    }

    const nextSkills = skills.filter((s) => String(s.id) !== String(deletingSkill.id));
    syncSkillsState(nextSkills);
    setDeletingSkill(null);
    showToast(res.data?.message || 'Skill deleted successfully.');
  };

  return (
    <PublicLayout
      bodyClass="ss-page page-skills"
      title="My Skills | Skillora"
      showFooter={false}
      wrapContainer
    >
      <div className="ss-page-head">
        <div>
          <p className="ss-eyebrow">Learn by doing</p>
          <h1 className="ss-title">My Skills</h1>
          <p className="ss-subtitle">Add skills, update your progress, and celebrate improvement.</p>
        </div>
        <Link className="ss-btn secondary" to="/dashboard">← Dashboard</Link>
      </div>

      {/* ADD SKILL CARD */}
      <section className="ss-card" style={{ marginBottom: 20 }}>
        <p className="ss-eyebrow">Add something you&apos;re learning</p>
        <h2 style={{ margin: '0 0 15px' }}>Add a skill</h2>
        <form
          id="skillForm"
          className="ss-form"
          noValidate
          onSubmit={handleAddSkill}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr)) auto',
            alignItems: 'end',
            gap: 12,
            marginTop: 0,
          }}
        >
          <div className="ss-field">
            <label htmlFor="skillName">Skill name</label>
            <input
              id="skillName"
              name="name"
              placeholder="e.g. JavaScript"
              maxLength={120}
              required
              disabled={adding}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="skillCategory">Category</label>
            <select
              id="skillCategory"
              name="category"
              disabled={adding}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="ss-field">
            <label htmlFor="skillProficiency">Proficiency level</label>
            <select
              id="skillProficiency"
              name="proficiency_level"
              disabled={adding}
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value)}
            >
              {PROFICIENCY_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>

          <div className="ss-field">
            <label htmlFor="skillProgress">Starting progress</label>
            <select
              id="skillProgress"
              name="progress"
              disabled={adding}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
            >
              {PROGRESS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <button
            className="ss-btn"
            type="submit"
            id="addSkillBtn"
            disabled={adding}
            style={{ whiteSpace: 'nowrap' }}
          >
            {adding ? 'Adding...' : '＋ Add skill'}
          </button>
        </form>

        <p
          className={`ss-form-message${message.success ? ' success' : ''}`}
          id="skillMessage"
          aria-live="polite"
        >
          {message.text}
        </p>
      </section>

      {/* SKILLS LIST */}
      <div className="ss-section-head">
        <div>
          <p className="ss-eyebrow">Your personal tracker</p>
          <h2>Skills in progress</h2>
        </div>
        <span className="ss-pill" id="skillCount">
          {skills.length} skill{skills.length === 1 ? '' : 's'}
        </span>
      </div>

      {loadingSkills ? (
        <div className="ss-empty" role="status" aria-live="polite">
          <strong>Loading your skills...</strong>
          Fetching your saved skills matrix from the server.
        </div>
      ) : loadError ? (
        <div className="ss-empty" role="alert">
          <strong>Unable to load skills</strong>
          {loadError}
        </div>
      ) : skills.length > 0 ? (
        <div id="skillsList" className="ss-skill-list">
          {skills.map((skill) => {
            const pct = Math.max(0, Math.min(100, Number(skill.progress || 0)));
            return (
              <article className="ss-skill-card" key={skill.id}>
                <div className="ss-skill-top">
                  <div>
                    <h3 className="ss-skill-name">{skill.name}</h3>
                    <div className="ss-skill-meta">
                      {skill.category} · <strong>{skill.proficiency_level || 'Beginner'}</strong> · {pct}% complete
                    </div>
                  </div>
                  <div className="ss-skill-actions">
                    <button
                      className="ss-btn secondary small"
                      type="button"
                      onClick={() => openEditModal(skill)}
                    >
                      Edit
                    </button>
                    <button
                      className="ss-btn danger small"
                      type="button"
                      onClick={() => setDeletingSkill(skill)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="ss-progress" aria-label={`${pct}% progress`}>
                  <span style={{ width: `${pct}%` }} />
                </div>

                <div className="ss-skill-bottom">
                  <label style={{ flex: 1, fontSize: 13, fontWeight: 700 }} htmlFor={`progress-${skill.id}`}>
                    Update progress{' '}
                    <input
                      id={`progress-${skill.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={pct}
                      aria-label={`Update ${skill.name} progress`}
                      onChange={(e) => handleSliderChange(skill.id, e.target.value)}
                      onMouseUp={(e) => commitSliderProgress(skill.id, e.currentTarget.value)}
                      onTouchEnd={(e) => commitSliderProgress(skill.id, e.currentTarget.value)}
                      onKeyUp={(e) => {
                        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
                          commitSliderProgress(skill.id, e.currentTarget.value);
                        }
                      }}
                    />
                  </label>
                  <span className="ss-pill">{getProgressLabel(pct)}</span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div id="skillsEmpty" className="ss-empty">
          <strong>No skills added yet</strong>
          Start with one skill you want to improve.
        </div>
      )}

      {/* EDIT SKILL MODAL */}
      {editingSkill && (
        <div
          className="skl-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="editSkillModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingEdit) setEditingSkill(null);
          }}
        >
          <div className="skl-modal">
            <div className="skl-modal-header">
              <h3 id="editSkillModalTitle">Edit Skill</h3>
              <button
                type="button"
                className="skl-modal-close"
                aria-label="Close"
                disabled={savingEdit}
                onClick={() => setEditingSkill(null)}
              >
                ✕
              </button>
            </div>
            <div className="skl-modal-body">
              <div className="ss-field">
                <label htmlFor="editSkillName">Skill name *</label>
                <input
                  id="editSkillName"
                  maxLength={120}
                  disabled={savingEdit}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="ss-field">
                <label htmlFor="editSkillCategory">Category</label>
                <select
                  id="editSkillCategory"
                  disabled={savingEdit}
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                >
                  {SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="ss-field">
                <label htmlFor="editSkillProficiency">Proficiency level</label>
                <select
                  id="editSkillProficiency"
                  disabled={savingEdit}
                  value={editProficiency}
                  onChange={(e) => setEditProficiency(e.target.value)}
                >
                  {PROFICIENCY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>
              <div className="ss-field">
                <label htmlFor="editSkillProgress">Progress: {editProgress}%</label>
                <input
                  id="editSkillProgress"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  disabled={savingEdit}
                  value={editProgress}
                  onChange={(e) => setEditProgress(Number(e.target.value))}
                />
              </div>
              <p className="ss-form-message" aria-live="polite">{editError}</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="ss-btn"
                  disabled={savingEdit}
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={handleSaveEdit}
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="ss-btn secondary"
                  disabled={savingEdit}
                  onClick={() => setEditingSkill(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE SKILL MODAL */}
      {deletingSkill && (
        <div
          className="skl-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeletingSkill(null);
          }}
        >
          <div className="skl-modal" style={{ maxWidth: 400 }}>
            <div className="skl-modal-header">
              <h3>Delete Skill</h3>
              <button
                type="button"
                className="skl-modal-close"
                aria-label="Close"
                disabled={deleting}
                onClick={() => setDeletingSkill(null)}
              >
                ✕
              </button>
            </div>
            <div className="skl-modal-body" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🗑️</div>
              <p style={{ color: 'var(--skl-muted)', fontSize: '0.95rem' }}>
                Are you sure you want to delete <strong>{deletingSkill.name}</strong> from your skills matrix?
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="ss-btn danger"
                  disabled={deleting}
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={handleConfirmDelete}
                >
                  {deleting ? 'Deleting...' : 'Yes, delete'}
                </button>
                <button
                  type="button"
                  className="ss-btn secondary"
                  disabled={deleting}
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => setDeletingSkill(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
