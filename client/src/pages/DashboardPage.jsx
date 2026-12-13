import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import {
  achievementsApi,
  certificatesApi,
  extractApiError,
  missionsApi,
  projectsApi,
  resumesApi,
  skillsApi,
} from '../services/api';
import { formatFileSize, formatResumeExt } from '../utils/formatters';

export default function DashboardPage() {
  const {
    user,
    refreshProfile,
    handleExpiredSessionIfNeeded,
    saveUserSkills,
    saveUserProjects,
    saveUserCertificates,
    saveUserAchievements,
    saveUserResumes,
    saveUserMissions,
    showToast,
  } = useAuth();

  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [missions, setMissions] = useState([]);

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [missionInput, setMissionInput] = useState('');
  const [missionError, setMissionError] = useState('');
  const [addingMission, setAddingMission] = useState(false);
  const [pendingMissionIds, setPendingMissionIds] = useState({});

  // Keep latest AuthContext callbacks in a ref so fetching never re-triggers useEffect when user updates
  const syncHandlersRef = useRef({
    refreshProfile,
    handleExpiredSessionIfNeeded,
    saveUserSkills,
    saveUserProjects,
    saveUserCertificates,
    saveUserAchievements,
    saveUserResumes,
    saveUserMissions,
  });
  syncHandlersRef.current = {
    refreshProfile,
    handleExpiredSessionIfNeeded,
    saveUserSkills,
    saveUserProjects,
    saveUserCertificates,
    saveUserAchievements,
    saveUserResumes,
    saveUserMissions,
  };

  const loadDashboardData = useCallback(async (signal) => {
    const handlers = syncHandlersRef.current;

    const [
      profileRes,
      skillsRes,
      projectsRes,
      certsRes,
      achRes,
      resumesRes,
      missionsRes,
    ] = await Promise.all([
      handlers.refreshProfile({ signal }),
      skillsApi.getSkills({ signal }),
      projectsApi.getProjects({ signal }),
      certificatesApi.getCertificates({ signal }),
      achievementsApi.getAchievements({ signal }),
      resumesApi.getResumes({ signal }),
      missionsApi.getMissions({ signal }),
    ]);

    if (signal?.aborted) {
      return { aborted: true };
    }

    const allResponses = [
      profileRes,
      skillsRes,
      projectsRes,
      certsRes,
      achRes,
      resumesRes,
      missionsRes,
    ];
    if (allResponses.some((r) => r?.aborted)) {
      return { aborted: true };
    }

    const unauthorized = allResponses.find((r) => r?.status === 401);
    if (unauthorized) {
      handlers.handleExpiredSessionIfNeeded(unauthorized);
      return {
        aborted: false,
        error: extractApiError(unauthorized, 'Session expired. Please log in again.'),
      };
    }

    const failedSections = [];

    if (skillsRes.ok) {
      const nextSkills = Array.isArray(skillsRes.data?.skills) ? skillsRes.data.skills : [];
      setSkills(nextSkills);
      handlers.saveUserSkills(nextSkills);
    } else {
      failedSections.push('skills');
    }

    if (projectsRes.ok) {
      const nextProjects = Array.isArray(projectsRes.data?.projects) ? projectsRes.data.projects : [];
      setProjects(nextProjects);
      handlers.saveUserProjects(nextProjects);
    } else {
      failedSections.push('projects');
    }

    if (certsRes.ok) {
      const nextCerts = Array.isArray(certsRes.data?.certificates) ? certsRes.data.certificates : [];
      setCertificates(nextCerts);
      handlers.saveUserCertificates(nextCerts);
    } else {
      failedSections.push('certificates');
    }

    if (achRes.ok) {
      const nextAch = Array.isArray(achRes.data?.achievements) ? achRes.data.achievements : [];
      setAchievements(nextAch);
      handlers.saveUserAchievements(nextAch);
    } else {
      failedSections.push('achievements');
    }

    if (resumesRes.ok) {
      const nextResumes = Array.isArray(resumesRes.data?.resumes) ? resumesRes.data.resumes : [];
      setResumes(nextResumes);
      handlers.saveUserResumes(nextResumes);
    } else {
      failedSections.push('resumes');
    }

    if (missionsRes.ok) {
      const nextMissions = Array.isArray(missionsRes.data?.missions) ? missionsRes.data.missions : [];
      setMissions(nextMissions);
      handlers.saveUserMissions(nextMissions);
    } else {
      failedSections.push('missions');
    }

    if (!profileRes.ok) {
      failedSections.unshift('profile');
    }

    if (failedSections.length === 7) {
      const firstFailed = allResponses.find((r) => !r.ok);
      return {
        aborted: false,
        error: extractApiError(firstFailed, 'Could not load dashboard data from server.'),
      };
    }

    if (failedSections.length > 0) {
      return {
        aborted: false,
        error: `Some sections could not be loaded (${failedSections.join(', ')}). Click Refresh to retry.`,
      };
    }

    return { aborted: false, error: '' };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadingDashboard(true);
    setLoadError('');

    loadDashboardData(controller.signal).then((result) => {
      if (!active || result?.aborted) return;
      setLoadingDashboard(false);
      setLoadError(result?.error || '');
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadDashboardData]);

  const handleRefreshDashboard = async () => {
    if (loadingDashboard) return;
    setLoadingDashboard(true);
    setLoadError('');
    const result = await loadDashboardData();
    setLoadingDashboard(false);
    setLoadError(result?.error || '');
    if (!result?.error) {
      showToast('Dashboard refreshed.');
    }
  };

  // Student identity details
  const firstName = (user?.name || 'Student').trim().split(/\s+/)[0] || 'Student';
  const profileDetails = [
    user?.department || '',
    user?.college || '',
    user?.graduation_year ? `Class of ${user.graduation_year}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  // Real skill progress formula (0 when empty to avoid division by zero)
  const avgProgress = skills.length
    ? Math.round(
        skills.reduce(
          (sum, s) => sum + Math.max(0, Math.min(100, Number(s.progress || 0))),
          0
        ) / skills.length
      )
    : 0;

  // Real project breakdown using MySQL ENUM statuses
  const completedProjects = projects.filter((p) => p.status === 'Completed').length;
  const ongoingProjects = projects.filter((p) => p.status === 'In Progress').length;
  const plannedProjects = projects.filter((p) => p.status === 'Planned').length;

  // Real mission completion calculations
  const totalMissions = missions.length;
  const completedMissions = missions.filter((m) => Boolean(m.is_completed)).length;
  const remainingMissions = Math.max(0, totalMissions - completedMissions);
  const missionCompletionPct = totalMissions
    ? Math.round((completedMissions / totalMissions) * 100)
    : 0;

  // Achievement breakdown by category
  const achievementCategories = achievements.reduce((acc, ach) => {
    const cat = ach.category || 'Other';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});
  const categoryEntries = Object.entries(achievementCategories);
  const topCategory = categoryEntries.length
    ? [...categoryEntries].sort((a, b) => b[1] - a[1])[0][0]
    : null;

  // Resume status (strictly from student's MySQL resume records)
  const primaryResume = resumes.find((r) => Boolean(r.is_primary)) || resumes[0] || null;

  const setMissionPending = (id, isPending) => {
    setPendingMissionIds((prev) => {
      if (isPending) {
        return { ...prev, [id]: true };
      }
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handleAddMission = async (event) => {
    event.preventDefault();
    if (addingMission) return;

    const title = missionInput.trim();
    if (!title) {
      setMissionError('Please enter a mission title.');
      return;
    }
    if (title.length > 150) {
      setMissionError('Mission title must be 150 characters or fewer.');
      return;
    }

    setMissionError('');
    setAddingMission(true);
    const res = await missionsApi.addMission({ title, is_completed: false });
    setAddingMission(false);

    if (!res.ok || !res.data?.mission) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(res, 'Could not add weekly mission.');
      setMissionError(errMsg);
      showToast(errMsg);
      return;
    }

    const nextMissions = [...missions, res.data.mission];
    setMissions(nextMissions);
    saveUserMissions(nextMissions);
    setMissionInput('');
    showToast(res.data.message || 'Weekly mission added.');
  };

  const handleToggleMission = async (mission) => {
    if (!mission || pendingMissionIds[mission.id]) return;

    const nextCompleted = !mission.is_completed;
    setMissionError('');
    setMissionPending(mission.id, true);

    const res = await missionsApi.updateMission(mission.id, { is_completed: nextCompleted });
    setMissionPending(mission.id, false);

    if (!res.ok || !res.data?.mission) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(res, 'Could not update weekly mission.');
      setMissionError(errMsg);
      showToast(errMsg);
      return;
    }

    const updatedMission = res.data.mission;
    const nextMissions = missions.map((m) =>
      String(m.id) === String(mission.id) ? updatedMission : m
    );
    setMissions(nextMissions);
    saveUserMissions(nextMissions);
    showToast(updatedMission.is_completed ? 'Mission completed. Great job!' : 'Mission moved back to pending.');
  };

  const handleDeleteMission = async (id) => {
    if (!id || pendingMissionIds[id]) return;

    setMissionError('');
    setMissionPending(id, true);

    const res = await missionsApi.deleteMission(id);
    setMissionPending(id, false);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(res, 'Could not delete weekly mission.');
      setMissionError(errMsg);
      showToast(errMsg);
      return;
    }

    const nextMissions = missions.filter((m) => String(m.id) !== String(id));
    setMissions(nextMissions);
    saveUserMissions(nextMissions);
    showToast(res.data?.message || 'Mission deleted.');
  };

  return (
    <PublicLayout
      bodyClass="ss-page page-dashboard"
      title="Dashboard | Skillora"
      showFooter={false}
      wrapContainer
    >
      <div className="ss-page-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Avatar
            user={user}
            className="ss-profile-avatar"
            style={{ width: 54, height: 54, fontSize: '1.15rem', overflow: 'hidden' }}
          />
          <div>
            <p className="ss-eyebrow">Your learning space</p>
            <h1 className="ss-title">
              Welcome back, <span id="dashboardName">{firstName}</span> 👋
            </h1>
            <p className="ss-subtitle" id="dashboardProfileMeta">
              {profileDetails || 'Every small step moves you forward. Keep going!'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="ss-btn secondary"
            type="button"
            id="refreshDashboardBtn"
            disabled={loadingDashboard}
            onClick={handleRefreshDashboard}
          >
            {loadingDashboard ? 'Syncing...' : '↻ Refresh'}
          </button>
          <Link className="ss-btn secondary" to="/profile">My Profile</Link>
          <Link className="ss-btn" to="/skills">＋ Add a skill</Link>
        </div>
      </div>

      {/* LOADING INDICATOR */}
      {loadingDashboard && (
        <section className="ss-card" id="dashboardLoadingState" style={{ marginBottom: 20 }}>
          <p className="ss-subtitle" style={{ margin: 0 }}>
            Syncing your skills, projects, certificates, achievements, resume, and weekly missions...
          </p>
        </section>
      )}

      {/* LOAD ERROR WITH RETRY */}
      {!loadingDashboard && loadError && (
        <section
          className="ss-card"
          id="dashboardErrorState"
          style={{ marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}
        >
          <p className="ss-form-message" style={{ margin: 0 }} aria-live="polite">
            {loadError}
          </p>
          <button className="ss-btn small" type="button" onClick={handleRefreshDashboard}>
            Retry
          </button>
        </section>
      )}

      {/* STATS */}
      <section className="ss-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))' }}>
        <article className="ss-stat">
          <div className="ss-stat-label">Skills Tracked</div>
          <div className="ss-stat-value" id="statSkills">{skills.length}</div>
          <div className="ss-stat-note" style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 4 }}>
            {skills.length > 0 ? `${avgProgress}% avg proficiency` : 'Keep building your toolkit'}
          </div>
        </article>

        <article className="ss-stat">
          <div className="ss-stat-label">Average Progress</div>
          <div className="ss-stat-value" id="statProgress">{avgProgress}%</div>
          <div className="ss-progress" style={{ marginTop: 8 }}>
            <span id="averageProgressBar" style={{ width: `${avgProgress}%` }} />
          </div>
        </article>

        <article className="ss-stat">
          <div className="ss-stat-label">Projects Built</div>
          <div className="ss-stat-value" id="statDashboardProjects">{projects.length}</div>
          <div className="ss-stat-note" style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 4 }}>
            {projects.length > 0
              ? `${completedProjects} completed · ${ongoingProjects} ongoing${plannedProjects > 0 ? ` · ${plannedProjects} planned` : ''}`
              : 'Portfolio showcase'}
          </div>
        </article>

        <article className="ss-stat">
          <div className="ss-stat-label">Certificates</div>
          <div className="ss-stat-value" id="statDashboardCerts">{certificates.length}</div>
          <div className="ss-stat-note" style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 4 }}>
            {certificates.length > 0
              ? `Latest: ${certificates[0].title}`
              : 'Verified credentials'}
          </div>
        </article>

        <article className="ss-stat">
          <div className="ss-stat-label">Missions Completed</div>
          <div className="ss-stat-value" id="statGoals">
            {completedMissions}/{totalMissions}
          </div>
          <div className="ss-progress" style={{ marginTop: 8 }}>
            <span id="missionStatProgressBar" style={{ width: `${missionCompletionPct}%` }} />
          </div>
          <div className="ss-stat-note" style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 4 }}>
            {totalMissions > 0
              ? `${missionCompletionPct}% complete · ${remainingMissions} remaining`
              : 'Small wins count'}
          </div>
        </article>

        <article className="ss-stat">
          <div className="ss-stat-label">Achievements Earned</div>
          <div className="ss-stat-value" id="statDashboardAchievements">{achievements.length}</div>
          <div
            className="ss-stat-note"
            id="statDashboardAchNote"
            style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 4 }}
          >
            {topCategory ? `Top: ${topCategory}` : 'Milestones & recognition'}
          </div>
        </article>
      </section>

      {/* QUICK ACTIONS */}
      <section className="ss-card" style={{ marginBottom: 20, padding: '20px 24px' }}>
        <p className="ss-eyebrow">Quick actions</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
          <Link className="ss-btn secondary small" to="/projects">📋 My Projects</Link>
          <Link className="ss-btn secondary small" to="/certificates">🏅 Certificates</Link>
          <Link className="ss-btn secondary small" to="/achievements">⭐ Achievements</Link>
          <Link className="ss-btn secondary small" to="/resume">📄 Resume</Link>
          <Link className="ss-btn secondary small" to="/students">👥 Directory</Link>
        </div>
      </section>

      {/* SKILLS + WEEKLY MISSIONS */}
      <section className="ss-two-col">
        <article className="ss-card">
          <div className="ss-section-head" style={{ margin: '0 0 14px' }}>
            <div>
              <p className="ss-eyebrow">Your growth</p>
              <h2>Skill progress</h2>
            </div>
            <Link
              to="/skills"
              style={{
                color: 'var(--skl-primary)',
                fontWeight: 600,
                fontSize: '0.85rem',
                textDecoration: 'none',
              }}
            >
              Manage →
            </Link>
          </div>

          {skills.length > 0 ? (
            <div id="dashboardSkills" className="ss-skill-list">
              {skills.slice(0, 4).map((skill) => {
                const pct = Math.max(0, Math.min(100, Number(skill.progress || 0)));
                return (
                  <div className="ss-skill-card" key={skill.id}>
                    <div className="ss-skill-top">
                      <div>
                        <h3 className="ss-skill-name">{skill.name}</h3>
                        <div className="ss-skill-meta">
                          {skill.category} · <strong>{skill.proficiency_level || 'Beginner'}</strong>
                        </div>
                      </div>
                      <span className="ss-pill">{pct}%</span>
                    </div>
                    <div className="ss-progress">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div id="dashboardSkillsEmpty" className="ss-empty">
              <strong>{loadingDashboard ? 'Loading skills...' : 'Your first skill is waiting.'}</strong>
              {loadingDashboard
                ? 'Fetching your tracked skills.'
                : 'Add a skill to see your progress here.'}
              {!loadingDashboard && (
                <p style={{ marginTop: 15 }}>
                  <Link className="ss-btn small" to="/skills">Add a skill</Link>
                </p>
              )}
            </div>
          )}
        </article>

        <article className="ss-card">
          <div className="ss-section-head" style={{ margin: '0 0 8px' }}>
            <div>
              <p className="ss-eyebrow">Plan your week</p>
              <h2 style={{ margin: 0 }}>Weekly missions</h2>
            </div>
            <span className="ss-pill" id="missionProgressPill">
              {completedMissions}/{totalMissions} · {missionCompletionPct}%
            </span>
          </div>
          <p className="ss-subtitle" style={{ marginBottom: 10 }}>
            {totalMissions > 0
              ? `${completedMissions} completed · ${remainingMissions} remaining (${missionCompletionPct}% done)`
              : 'Pick a few small tasks you can finish this week.'}
          </p>

          {totalMissions > 0 && (
            <div className="ss-progress" style={{ marginBottom: 14 }}>
              <span id="missionCardProgressBar" style={{ width: `${missionCompletionPct}%` }} />
            </div>
          )}

          <form id="goalForm" className="ss-inline-form" onSubmit={handleAddMission}>
            <input
              id="goalInput"
              name="goal"
              maxLength={150}
              placeholder="e.g. Practise JavaScript for 20 min"
              required
              disabled={addingMission}
              aria-label="New weekly mission"
              value={missionInput}
              onChange={(e) => {
                setMissionInput(e.target.value);
                if (missionError) setMissionError('');
              }}
            />
            <button className="ss-btn small" type="submit" disabled={addingMission}>
              {addingMission ? 'Adding...' : 'Add'}
            </button>
          </form>

          {missionError && (
            <p className="ss-form-message" id="missionFormError" style={{ marginTop: 8 }} aria-live="polite">
              {missionError}
            </p>
          )}

          {missions.length > 0 ? (
            <div id="goalList" className="ss-goal-list">
              {missions.map((mission) => {
                const isBusy = Boolean(pendingMissionIds[mission.id]);
                return (
                  <div
                    className={`ss-goal${mission.is_completed ? ' done' : ''}`}
                    key={mission.id}
                    data-mission-id={mission.id}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(mission.is_completed)}
                      disabled={isBusy}
                      onChange={() => handleToggleMission(mission)}
                      aria-label={`Mark ${mission.title} complete`}
                    />
                    <div className="ss-goal-text">
                      {mission.title}
                      <small>
                        {mission.is_completed ? 'Completed — nice work!' : 'One small step at a time'}
                      </small>
                    </div>
                    <button
                      className="ss-btn danger small"
                      type="button"
                      disabled={isBusy}
                      aria-label={`Delete ${mission.title}`}
                      onClick={() => handleDeleteMission(mission.id)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div id="goalsEmpty" className="ss-empty" style={{ marginTop: 12 }}>
              <strong>{loadingDashboard ? 'Loading missions...' : 'No missions yet'}</strong>
              {loadingDashboard
                ? 'Fetching your weekly goals.'
                : 'Add one small goal to get started.'}
            </div>
          )}
        </article>
      </section>

      {/* RECENT PROJECTS + CERTIFICATES */}
      <section className="ss-two-col" style={{ marginTop: 20 }}>
        <article className="ss-card">
          <div className="ss-section-head" style={{ margin: '0 0 14px' }}>
            <div>
              <p className="ss-eyebrow">Portfolio</p>
              <h2>Recent projects</h2>
            </div>
            <Link
              to="/projects"
              style={{
                color: 'var(--skl-primary)',
                fontWeight: 600,
                fontSize: '0.85rem',
                textDecoration: 'none',
              }}
            >
              Manage →
            </Link>
          </div>

          {projects.length > 0 ? (
            <div id="dashboardProjects" className="ss-skill-list">
              {projects.slice(0, 3).map((project) => (
                <div className="ss-skill-card" key={project.id}>
                  <div className="ss-skill-top">
                    <div>
                      <h3 className="ss-skill-name">{project.title}</h3>
                      <div className="ss-skill-meta">
                        {project.technologies || 'No stack listed'}
                      </div>
                    </div>
                    <span className="ss-pill">{project.status || 'In Progress'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div id="dashboardProjectsEmpty" className="ss-empty">
              <strong>No projects recorded yet.</strong>
              Add a project to showcase what you are building.
              <p style={{ marginTop: 15 }}>
                <Link className="ss-btn small" to="/projects">Add a project</Link>
              </p>
            </div>
          )}
        </article>

        <article className="ss-card">
          <div className="ss-section-head" style={{ margin: '0 0 14px' }}>
            <div>
              <p className="ss-eyebrow">Credentials</p>
              <h2>Recent certificates</h2>
            </div>
            <Link
              to="/certificates"
              style={{
                color: 'var(--skl-primary)',
                fontWeight: 600,
                fontSize: '0.85rem',
                textDecoration: 'none',
              }}
            >
              Manage →
            </Link>
          </div>

          {certificates.length > 0 ? (
            <div id="dashboardCertificates" className="ss-skill-list">
              {certificates.slice(0, 3).map((cert) => (
                <div className="ss-skill-card" key={cert.id}>
                  <div className="ss-skill-top">
                    <div>
                      <h3 className="ss-skill-name">{cert.title}</h3>
                      <div className="ss-skill-meta">
                        {cert.issuing_organization}
                        {cert.issue_date ? ` · ${cert.issue_date}` : ''}
                      </div>
                    </div>
                    {cert.has_file && <span className="ss-pill">File attached</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div id="dashboardCertificatesEmpty" className="ss-empty">
              <strong>No certificates added yet.</strong>
              Save your course, workshop, and hackathon certificates here.
              <p style={{ marginTop: 15 }}>
                <Link className="ss-btn small" to="/certificates">Add a certificate</Link>
              </p>
            </div>
          )}
        </article>
      </section>

      {/* RECENT ACHIEVEMENTS & CATEGORY BREAKDOWN */}
      <section className="ss-card" style={{ marginTop: 20 }}>
        <div className="ss-section-head" style={{ margin: '0 0 14px' }}>
          <div>
            <p className="ss-eyebrow">Milestones &amp; Recognition</p>
            <h2>Recent achievements</h2>
          </div>
          <Link
            to="/achievements"
            style={{
              color: 'var(--skl-primary)',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none',
            }}
          >
            Manage →
          </Link>
        </div>

        {categoryEntries.length > 0 && (
          <div
            id="dashboardAchievementCategories"
            style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}
          >
            {categoryEntries.map(([cat, count]) => (
              <span className="ss-pill" key={cat}>
                {cat} · {count}
              </span>
            ))}
          </div>
        )}

        {achievements.length > 0 ? (
          <div id="dashboardAchievements" className="ss-skill-list">
            {achievements.slice(0, 4).map((ach) => (
              <div className="ss-skill-card" key={ach.id}>
                <div className="ss-skill-top">
                  <div>
                    <h3 className="ss-skill-name">{ach.title}</h3>
                    <div className="ss-skill-meta">
                      {ach.category} · {ach.achievement_date || ''}
                      {ach.issuing_organization ? (
                        <>
                          {' '}
                          · <strong>{ach.issuing_organization}</strong>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <span className="ss-pill">{ach.category}</span>
                </div>
                {ach.description && (
                  <p style={{ margin: '8px 0 0', fontSize: '0.84rem', color: 'var(--skl-muted)' }}>
                    {ach.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div id="dashboardAchievementsEmpty" className="ss-empty">
            <strong>No achievements recorded yet.</strong>
            Add your academic awards, hackathons, leadership roles, or milestones.
            <p style={{ marginTop: 15 }}>
              <Link className="ss-btn small" to="/achievements">Add an achievement</Link>
            </p>
          </div>
        )}
      </section>

      {/* PRIMARY RESUME STATUS */}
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
            <p className="ss-eyebrow">Career Documents</p>
            <h2
              style={{ margin: 0, fontSize: '1.1rem', color: 'var(--skl-dark)' }}
              id="dashboardResumeHeading"
            >
              {primaryResume
                ? primaryResume.is_primary
                  ? `Primary resume: ${primaryResume.file_name}`
                  : `Latest resume: ${primaryResume.file_name}`
                : 'No primary resume uploaded'}
            </h2>
            <p className="ss-subtitle" id="dashboardResumeText" style={{ marginTop: 4 }}>
              {primaryResume
                ? `${primaryResume.is_primary ? '★ Primary' : 'Stored'} · ${formatResumeExt(
                    primaryResume.file_name,
                    primaryResume.file_type
                  )} · ${formatFileSize(primaryResume.file_size)} · Uploaded ${
                    primaryResume.created_at
                      ? new Date(primaryResume.created_at).toLocaleDateString()
                      : 'Recently'
                  }${resumes.length > 1 ? ` · ${resumes.length} total resumes` : ''}`
                : 'Upload a PDF, DOC, or DOCX resume to keep your career profile ready.'}
            </p>
          </div>
          <Link className="ss-btn secondary small" to="/resume" id="dashboardResumeBtn">
            {primaryResume ? 'Manage Resumes →' : 'Upload Resume →'}
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
