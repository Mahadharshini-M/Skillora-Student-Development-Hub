import { useCallback, useEffect, useState } from 'react';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import Modal, { ConfirmDeleteModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { achievementsApi, extractApiError } from '../services/api';
import { isSafeHttpUrl } from '../utils/formatters';

const ACHIEVEMENT_CATEGORIES = [
  'Academic',
  'Hackathon',
  'Competition',
  'Leadership',
  'Certification',
  'Sports',
  'Extracurricular',
  'Other',
];

const ACHIEVEMENT_FILTERS = ['All', 'Academic', 'Events', 'Leadership'];

function achievementColorMeta(category) {
  const cat = String(category || '').toLowerCase();
  if (cat === 'academic' || cat === 'certification') {
    return { dot: 'purple-dot', iconBox: 'purple-achievement', icon: '★' };
  }
  if (cat === 'leadership') {
    return { dot: 'gold-dot', iconBox: 'gold-achievement', icon: '♙' };
  }
  if (cat === 'hackathon' || cat === 'competition') {
    return { dot: 'blue-dot', iconBox: 'blue-achievement', icon: '◈' };
  }
  return { dot: 'green-dot', iconBox: 'green-achievement', icon: '✦' };
}

export default function AchievementsPage() {
  const { saveUserAchievements, handleExpiredSessionIfNeeded, showToast } = useAuth();

  const [achievements, setAchievements] = useState([]);
  const [loadingAchievements, setLoadingAchievements] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Academic');
  const [achievementDate, setAchievementDate] = useState('');
  const [org, setOrg] = useState('');
  const [credentialUrl, setCredentialUrl] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete modal state
  const [deletingAch, setDeletingAch] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const syncAchievementsState = useCallback(
    (nextList) => {
      setAchievements(nextList);
      saveUserAchievements(nextList);
    },
    [saveUserAchievements]
  );

  // Fetch authenticated student's achievements from Express/MySQL on mount
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadingAchievements(true);
    setLoadError('');

    achievementsApi.getAchievements({ signal: controller.signal }).then((res) => {
      if (!active || res?.aborted) return;
      setLoadingAchievements(false);

      if (!res.ok) {
        handleExpiredSessionIfNeeded(res);
        setLoadError(extractApiError(res, 'Failed to load your achievements from server.'));
        return;
      }

      const loaded = Array.isArray(res.data?.achievements) ? res.data.achievements : [];
      syncAchievementsState(loaded);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [handleExpiredSessionIfNeeded, syncAchievementsState]);

  const openModal = (ach = null) => {
    if (ach) {
      setEditingId(ach.id);
      setTitle(ach.title || '');
      setCategory(ach.category || 'Academic');
      const rawDate = String(ach.achievement_date || '').trim();
      setAchievementDate(
        /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : new Date().toISOString().slice(0, 10)
      );
      setOrg(ach.issuing_organization || '');
      setCredentialUrl(ach.credential_url || '');
      setDescription(ach.description || '');
    } else {
      setEditingId(null);
      setTitle('');
      setCategory('Academic');
      setAchievementDate(new Date().toISOString().slice(0, 10));
      setOrg('');
      setCredentialUrl('');
      setDescription('');
    }
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (saving) return;
    setFormError('');

    const cleanTitle = title.trim();
    const cleanDate = achievementDate.trim();
    const cleanOrg = org.trim();
    const cleanUrl = credentialUrl.trim();
    const cleanDesc = description.trim();

    if (!cleanTitle || !category || !cleanDate) {
      setFormError('Please fill in Title, Category, and Date (*).');
      return;
    }
    if (cleanTitle.length > 150 || cleanOrg.length > 150) {
      setFormError('Title and Issuing Organization must not exceed 150 characters.');
      return;
    }
    if (cleanDesc.length > 2000) {
      setFormError('Description must not exceed 2000 characters.');
      return;
    }
    if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
      setFormError('Credential URL must start with http:// or https://.');
      return;
    }

    const payload = {
      title: cleanTitle,
      category,
      achievement_date: cleanDate,
      issuing_organization: cleanOrg,
      credential_url: cleanUrl,
      description: cleanDesc,
    };

    setSaving(true);
    const res = editingId
      ? await achievementsApi.updateAchievement(editingId, payload)
      : await achievementsApi.addAchievement(payload);
    setSaving(false);

    if (!res.ok || !res.data?.achievement) {
      handleExpiredSessionIfNeeded(res);
      setFormError(
        extractApiError(
          res,
          editingId ? 'Failed to update achievement.' : 'Failed to add achievement.'
        )
      );
      return;
    }

    const saved = res.data.achievement;
    const nextList = editingId
      ? achievements.map((a) => (String(a.id) === String(editingId) ? saved : a))
      : [saved, ...achievements];

    syncAchievementsState(nextList);
    setModalOpen(false);
    showToast(
      res.data.message ||
        (editingId ? 'Achievement updated successfully.' : 'Achievement added successfully.')
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingAch || deleting) return;
    setDeleting(true);

    const res = await achievementsApi.deleteAchievement(deletingAch.id);
    setDeleting(false);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      showToast(extractApiError(res, 'Failed to delete achievement.'));
      setDeletingAch(null);
      return;
    }

    syncAchievementsState(achievements.filter((a) => String(a.id) !== String(deletingAch.id)));
    setDeletingAch(null);
    showToast(res.data?.message || 'Achievement deleted successfully.');
  };

  const competitionsCount = achievements.filter((a) =>
    ['Hackathon', 'Competition', 'Sports'].includes(a.category)
  ).length;
  const leadershipCount = achievements.filter((a) => a.category === 'Leadership').length;
  const majorCount = achievements.filter((a) =>
    ['Academic', 'Hackathon', 'Competition', 'Leadership'].includes(a.category)
  ).length;

  const featured = achievements.length > 0 ? achievements[0] : null;

  const filtered = achievements.filter((a) => {
    if (activeFilter === 'All') return true;
    const cat = String(a.category || '').toLowerCase();
    if (activeFilter === 'Academic') return cat === 'academic' || cat === 'certification';
    if (activeFilter === 'Events') {
      return ['hackathon', 'competition', 'sports', 'extracurricular', 'other'].includes(cat);
    }
    if (activeFilter === 'Leadership') return cat === 'leadership';
    return true;
  });

  return (
    <DashboardSidebarLayout
      bodyClass="dashboard-page page-achievements"
      title="Achievements | Skillora"
      eyebrow="RECOGNITION & MILESTONES"
      heading="My Achievements"
      topbarAction={
        <a
          href="#add-achievement"
          className="view-profile-btn"
          id="addAchievementTopbarBtn"
          onClick={(e) => {
            e.preventDefault();
            if (!loadingAchievements) openModal(null);
          }}
        >
          + Add Achievement
        </a>
      }
    >
      {/* ACHIEVEMENT HERO */}
      <section className="achievement-hero">
        <div className="achievement-hero-content">
          <span className="achievement-label">★ YOUR JOURNEY</span>
          <h2>
            Small milestones.
            <span> Big progress.</span>
          </h2>
          <p>
            Showcase the moments that reflect your learning, participation, leadership and growth
            throughout your student journey.
          </p>
          <div className="achievement-tags">
            <span>Academic</span>
            <span>Hackathons</span>
            <span>Leadership</span>
            <span>Competitions</span>
          </div>
        </div>

        <div className="achievement-visual">
          <div className="trophy-circle">
            <span>★</span>
          </div>
          <div className="achievement-mini-card mini-one">
            <strong>1st</strong>
            <span>Class Rank</span>
          </div>
          <div className="achievement-mini-card mini-two">
            <strong>{String(achievements.length).padStart(2, '0')}+</strong>
            <span>Activities</span>
          </div>
          <div className="achievement-mini-card mini-three">
            <strong>2026</strong>
            <span>Active Year</span>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="achievement-stats">
        <div className="achievement-stat-card">
          <div className="achievement-stat-icon purple">★</div>
          <div>
            <strong id="achStatTotal">{String(achievements.length).padStart(2, '0')}</strong>
            <span>Total Achievements</span>
          </div>
        </div>

        <div className="achievement-stat-card">
          <div className="achievement-stat-icon gold">🏆</div>
          <div>
            <strong id="achStatMajor">{String(majorCount).padStart(2, '0')}</strong>
            <span>Major Recognitions</span>
          </div>
        </div>

        <div className="achievement-stat-card">
          <div className="achievement-stat-icon blue">◈</div>
          <div>
            <strong id="achStatCompetitions">{String(competitionsCount).padStart(2, '0')}</strong>
            <span>Competitions</span>
          </div>
        </div>

        <div className="achievement-stat-card">
          <div className="achievement-stat-icon green">♙</div>
          <div>
            <strong id="achStatLeadership">{String(leadershipCount).padStart(2, '0')}</strong>
            <span>Leadership Roles</span>
          </div>
        </div>
      </section>

      {/* FEATURED ACHIEVEMENT */}
      <section className="featured-achievement" id="featuredAchievementSection">
        <div className="featured-badge">★ FEATURED ACHIEVEMENT</div>
        <div className="featured-content">
          <div className="featured-icon">🏆</div>
          <div>
            <p className="featured-category" id="featuredAchCategory">
              {featured ? String(featured.category || 'ACHIEVEMENT').toUpperCase() : 'MILESTONES'}
            </p>
            <h2 id="featuredAchTitle">
              {featured ? featured.title : 'Your Next Milestone Starts Here'}
            </h2>
            <p id="featuredAchDesc">
              {featured
                ? featured.description || 'Recorded milestone in your student development journey.'
                : 'Add your academic honors, hackathon participations, leadership roles, and extracurricular awards.'}
            </p>
            <div className="featured-meta" id="featuredAchMeta">
              <span>📅 {featured ? featured.achievement_date : 'Ready to track'}</span>
              <span>
                ★ {featured ? featured.issuing_organization || featured.category : 'Skillora Hub'}
              </span>
            </div>
          </div>
        </div>

        <div className="featured-number">
          <strong id="featuredAchRank">{featured ? '#01' : '00'}</strong>
          <span id="featuredAchTag">{featured ? featured.category : 'Total'}</span>
        </div>
      </section>

      {/* ACHIEVEMENT COLLECTION */}
      <section className="achievement-section">
        <div className="achievement-section-header">
          <div>
            <p className="section-label">MILESTONE COLLECTION</p>
            <h2>Achievement Timeline</h2>
          </div>

          <div className="achievement-filter">
            {ACHIEVEMENT_FILTERS.map((label) => (
              <button
                type="button"
                key={label}
                className={activeFilter === label ? 'achievement-filter-active' : undefined}
                onClick={() => setActiveFilter(label)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="achievement-timeline" id="achievementTimeline">
          {loadingAchievements ? (
            <div className="ss-empty" role="status" aria-live="polite" style={{ marginLeft: 20 }}>
              <strong>Loading your achievements...</strong>
              Fetching your saved milestones from the server.
            </div>
          ) : loadError ? (
            <div className="ss-empty" role="alert" style={{ marginLeft: 20 }}>
              <strong>Unable to load achievements</strong>
              {loadError}
            </div>
          ) : achievements.length === 0 ? (
            <div className="ss-empty" style={{ marginLeft: 20 }}>
              <strong>No achievements added yet.</strong>
              Click &quot;+ Add Achievement&quot; to record your first milestone.
            </div>
          ) : filtered.length === 0 ? (
            <div className="ss-empty" style={{ marginLeft: 20 }}>
              <strong>No achievements match this filter.</strong>
              Try selecting &quot;All&quot; or adding an achievement in this category.
            </div>
          ) : (
            filtered.map((ach) => {
              const meta = achievementColorMeta(ach.category);
              const yearOrDate = String(ach.achievement_date || '').trim();
              const shortYear = /^\d{4}-\d{2}-\d{2}$/.test(yearOrDate)
                ? yearOrDate.slice(0, 4)
                : yearOrDate;
              const safeUrl = isSafeHttpUrl(ach.credential_url) ? ach.credential_url : '';

              return (
                <article className="achievement-item" key={ach.id}>
                  <div className={`timeline-dot ${meta.dot}`}>{meta.icon}</div>
                  <div className="achievement-date">
                    <strong>{shortYear || '2026'}</strong>
                    <span>{yearOrDate}</span>
                  </div>
                  <div className="achievement-card">
                    <div className={`achievement-card-icon ${meta.iconBox}`}>{meta.icon}</div>
                    <div className="achievement-card-content">
                      <span className="achievement-category">
                        {String(ach.category || '').toUpperCase()}
                      </span>
                      <h3>{ach.title}</h3>
                      <p>{ach.description || 'Verified student achievement milestone.'}</p>
                      <div className="achievement-card-footer">
                        <span>🏛️ {ach.issuing_organization || 'Skillora Milestone'}</span>
                        <span>📅 {ach.achievement_date}</span>
                      </div>
                      <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {safeUrl && (
                          <a
                            className="ss-btn secondary small"
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            🔗 Verify
                          </a>
                        )}
                        <button
                          type="button"
                          className="ss-btn secondary small"
                          onClick={() => openModal(ach)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="ss-btn danger small"
                          onClick={() => setDeletingAch(ach)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* GROWTH SNAPSHOT */}
      <section className="achievement-growth">
        <div className="growth-content">
          <p className="section-label">GROWTH SNAPSHOT</p>
          <h2>Experiences that build more than a resume.</h2>
          <p>
            Every competition, leadership role, technical event and academic milestone contributes
            to your overall professional journey.
          </p>
        </div>

        <div className="growth-items">
          <div className="growth-item">
            <strong id="achGrowthCompetitions">{String(competitionsCount).padStart(2, '0')}</strong>
            <span>Competitions</span>
          </div>
          <div className="growth-item">
            <strong id="achGrowthLeadership">{String(leadershipCount).padStart(2, '0')}</strong>
            <span>Leadership</span>
          </div>
          <div className="growth-item">
            <strong id="achGrowthActivities">{String(achievements.length).padStart(2, '0')}</strong>
            <span>Activities</span>
          </div>
        </div>
      </section>

      {/* ADD / EDIT ACHIEVEMENT MODAL */}
      <Modal
        isOpen={modalOpen}
        title={editingId ? 'Edit Achievement' : 'Add Achievement'}
        onClose={() => !saving && setModalOpen(false)}
      >
        <div className="ss-field">
          <label htmlFor="achTitle">Achievement Title *</label>
          <input
            id="achTitle"
            placeholder="e.g. Smart India Hackathon Finalist"
            maxLength={150}
            required
            disabled={saving}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="achCategory">Category *</label>
          <select
            id="achCategory"
            required
            disabled={saving}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {ACHIEVEMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="ss-field">
          <label htmlFor="achDate">Achievement Date *</label>
          <input
            id="achDate"
            type="date"
            required
            disabled={saving}
            value={achievementDate}
            onChange={(e) => setAchievementDate(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="achOrg">Issuing Organization (optional)</label>
          <input
            id="achOrg"
            placeholder="e.g. Ministry of Education, ACM, University"
            maxLength={150}
            disabled={saving}
            value={org}
            onChange={(e) => setOrg(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="achCredentialUrl">Credential / Verification URL (optional)</label>
          <input
            id="achCredentialUrl"
            type="url"
            placeholder="https://example.com/verify/..."
            disabled={saving}
            value={credentialUrl}
            onChange={(e) => setCredentialUrl(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="achDesc">Description</label>
          <textarea
            id="achDesc"
            rows={3}
            maxLength={2000}
            placeholder="Describe what you achieved, your role, or key outcomes"
            disabled={saving}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <p className="ss-form-message" aria-live="polite">{formError}</p>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="ss-btn"
            disabled={saving}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={handleSave}
          >
            {saving ? 'Saving...' : 'Save Achievement'}
          </button>
          <button
            type="button"
            className="ss-btn secondary"
            disabled={saving}
            onClick={() => setModalOpen(false)}
          >
            Cancel
          </button>
        </div>
      </Modal>

      {/* CONFIRM DELETE ACHIEVEMENT MODAL */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingAch)}
        title="Delete Achievement"
        itemName={deletingAch?.title || 'this achievement'}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeletingAch(null)}
      />
    </DashboardSidebarLayout>
  );
}
