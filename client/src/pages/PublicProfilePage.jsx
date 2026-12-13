import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import Avatar, { getInitials } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { FEATURED_STUDENTS } from '../data/mockData';
import {
  achievementsApi,
  certificatesApi,
  extractApiError,
  projectsApi,
  resolveBackendAssetUrl,
  skillsApi,
  studentsApi,
} from '../services/api';
import { isSafeHttpUrl } from '../utils/formatters';

function padStat(value) {
  return String(Number(value) || 0).padStart(2, '0');
}

export default function PublicProfilePage() {
  const [searchParams] = useSearchParams();
  const {
    user,
    authLoading,
    isAuthenticated,
    refreshProfile,
    handleExpiredSessionIfNeeded,
    showToast,
  } = useAuth();

  const studentSlug = searchParams.get('student');
  const rawStudentId = searchParams.get('studentId');

  const [profileState, setProfileState] = useState({
    loading: true,
    status: 'loading',
    isOwnPreview: false,
    isFeatured: false,
    featured: null,
    student: null,
    skills: [],
    projects: [],
    certificates: [],
    achievements: [],
    message: '',
  });

  const authRef = useRef({
    user,
    isAuthenticated,
    refreshProfile,
    handleExpiredSessionIfNeeded,
  });
  authRef.current = {
    user,
    isAuthenticated,
    refreshProfile,
    handleExpiredSessionIfNeeded,
  };

  const loadOwnerPreview = useCallback(async (signal) => {
    const handlers = authRef.current;

    // Fetch owner's authenticated portfolio records (never exposing resumes on public profile view)
    const [profileRes, skillsRes, projectsRes, certsRes, achRes] = await Promise.all([
      handlers.refreshProfile({ signal }),
      skillsApi.getSkills({ signal }),
      projectsApi.getProjects({ signal }),
      certificatesApi.getCertificates({ signal }),
      achievementsApi.getAchievements({ signal }),
    ]);

    if (signal?.aborted) return null;

    const responses = [profileRes, skillsRes, projectsRes, certsRes, achRes];
    if (responses.some((r) => r?.aborted)) return null;

    const unauthRes = responses.find((r) => r?.status === 401);
    if (unauthRes) {
      handlers.handleExpiredSessionIfNeeded(unauthRes);
      return {
        loading: false,
        status: 'error',
        isOwnPreview: false,
        isFeatured: false,
        featured: null,
        student: null,
        skills: [],
        projects: [],
        certificates: [],
        achievements: [],
        message: extractApiError(unauthRes, 'Please log in again to view your profile preview.'),
      };
    }

    const activeUser = profileRes.ok ? profileRes.profile : handlers.user;
    if (!activeUser) {
      return {
        loading: false,
        status: 'error',
        isOwnPreview: false,
        isFeatured: false,
        featured: null,
        student: null,
        skills: [],
        projects: [],
        certificates: [],
        achievements: [],
        message: profileRes.message || 'Could not load your profile details.',
      };
    }

    return {
      loading: false,
      status: 'ok',
      isOwnPreview: true,
      isFeatured: false,
      featured: null,
      student: {
        id: activeUser.id,
        name: activeUser.name || 'Student',
        department: activeUser.department || '',
        college: activeUser.college || '',
        bio: activeUser.bio || '',
        avatar_initials: activeUser.avatar_initials || getInitials(activeUser.name),
        profile_picture: resolveBackendAssetUrl(activeUser.profile_picture),
        is_public: activeUser.is_public !== false,
        graduation_year: activeUser.graduation_year || null,
      },
      skills: skillsRes.ok && Array.isArray(skillsRes.data?.skills) ? skillsRes.data.skills : [],
      projects:
        projectsRes.ok && Array.isArray(projectsRes.data?.projects) ? projectsRes.data.projects : [],
      certificates:
        certsRes.ok && Array.isArray(certsRes.data?.certificates)
          ? certsRes.data.certificates
          : [],
      achievements:
        achRes.ok && Array.isArray(achRes.data?.achievements) ? achRes.data.achievements : [],
      message: '',
    };
  }, []);

  const loadPublicProfile = useCallback(
    async (signal) => {
      // 1. Featured landing-page showcase links (?student=<slug>)
      if (studentSlug) {
        const featured = FEATURED_STUDENTS.find((s) => s.slug === studentSlug);
        if (!featured) {
          return {
            loading: false,
            status: 'not_found',
            isOwnPreview: false,
            isFeatured: false,
            featured: null,
            student: null,
            skills: [],
            projects: [],
            certificates: [],
            achievements: [],
            message: 'Student profile could not be found.',
          };
        }
        return {
          loading: false,
          status: 'ok',
          isOwnPreview: false,
          isFeatured: true,
          featured,
          student: null,
          skills: [],
          projects: [],
          certificates: [],
          achievements: [],
          message: '',
        };
      }

      const currentAuth = authRef.current;

      // 2. Explicit studentId query parameter (?studentId=<objectId>) -> call MongoDB public endpoint
      if (rawStudentId !== null && rawStudentId !== '') {
        if (!/^[a-fA-F0-9]{24}$/.test(String(rawStudentId).trim())) {
          return {
            loading: false,
            status: 'invalid',
            isOwnPreview: false,
            isFeatured: false,
            featured: null,
            student: null,
            skills: [],
            projects: [],
            certificates: [],
            achievements: [],
            message: 'The requested student ID is invalid.',
          };
        }

        const res = await studentsApi.getPublicProfile(rawStudentId, { signal });
        if (res?.aborted || signal?.aborted) return null;

        if (res.status === 403) {
          // If the owner is viewing their own private profile link, allow authenticated owner preview
          if (
            currentAuth.isAuthenticated &&
            currentAuth.user?.id &&
            String(currentAuth.user.id) === String(rawStudentId)
          ) {
            return loadOwnerPreview(signal);
          }

          return {
            loading: false,
            status: 'private',
            isOwnPreview: false,
            isFeatured: false,
            featured: null,
            student: null,
            skills: [],
            projects: [],
            certificates: [],
            achievements: [],
            message: res.data?.message || 'This student profile is private.',
          };
        }

        if (res.status === 404) {
          return {
            loading: false,
            status: 'not_found',
            isOwnPreview: false,
            isFeatured: false,
            featured: null,
            student: null,
            skills: [],
            projects: [],
            certificates: [],
            achievements: [],
            message: res.data?.message || 'Student profile could not be found.',
          };
        }

        if (!res.ok || !res.data?.student) {
          return {
            loading: false,
            status: 'error',
            isOwnPreview: false,
            isFeatured: false,
            featured: null,
            student: null,
            skills: [],
            projects: [],
            certificates: [],
            achievements: [],
            message: extractApiError(res, 'Could not load student profile from server.'),
          };
        }

        const st = res.data.student;
        const isOwn = Boolean(
          currentAuth.isAuthenticated &&
            currentAuth.user?.id &&
            String(currentAuth.user.id) === String(st.id)
        );

        return {
          loading: false,
          status: 'ok',
          isOwnPreview: isOwn,
          isFeatured: false,
          featured: null,
          student: {
            ...st,
            avatar_initials: st.avatar_initials || getInitials(st.name),
            profile_picture: resolveBackendAssetUrl(st.profile_picture),
            is_public: true,
          },
          skills: Array.isArray(res.data.skills) ? res.data.skills : [],
          projects: Array.isArray(res.data.projects) ? res.data.projects : [],
          certificates: Array.isArray(res.data.certificates) ? res.data.certificates : [],
          achievements: Array.isArray(res.data.achievements) ? res.data.achievements : [],
          message: '',
        };
      }

      // 3. No query params -> logged-in user's own profile preview, or empty directory prompt
      if (currentAuth.isAuthenticated && currentAuth.user?.id) {
        return loadOwnerPreview(signal);
      }

      return {
        loading: false,
        status: 'empty',
        isOwnPreview: false,
        isFeatured: false,
        featured: null,
        student: null,
        skills: [],
        projects: [],
        certificates: [],
        achievements: [],
        message:
          'Select a student from the Student Directory or log in to preview your own public profile.',
      };
    },
    [studentSlug, rawStudentId, loadOwnerPreview]
  );

  useEffect(() => {
    if (authLoading) return undefined;

    const controller = new AbortController();
    let active = true;

    setProfileState((prev) => ({
      ...prev,
      loading: true,
      status: 'loading',
      message: '',
    }));

    loadPublicProfile(controller.signal).then((nextState) => {
      if (!active || !nextState) return;
      setProfileState(nextState);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, isAuthenticated, user?.id, loadPublicProfile]);

  const handleRetry = () => {
    const controller = new AbortController();
    setProfileState((prev) => ({ ...prev, loading: true, status: 'loading', message: '' }));
    loadPublicProfile(controller.signal).then((nextState) => {
      if (nextState) setProfileState(nextState);
    });
  };

  const isLoading = profileState.loading || (authLoading && !studentSlug && !rawStudentId);
  const isUnavailable =
    profileState.status === 'invalid' ||
    profileState.status === 'not_found' ||
    profileState.status === 'private' ||
    profileState.status === 'empty' ||
    profileState.status === 'error';

  const unavailableHeadingMap = {
    invalid: 'Invalid Student Profile',
    not_found: 'Profile Not Found',
    private: 'Private Profile',
    empty: 'Student Portfolio Showcase',
    error: 'Unable to Load Profile',
  };

  const isFeaturedOnly = profileState.status === 'ok' && Boolean(profileState.isFeatured);
  const featured = isFeaturedOnly ? profileState.featured : null;
  const student =
    profileState.status === 'ok' && !isFeaturedOnly ? profileState.student : null;

  const displayName = isLoading
    ? 'Loading Profile...'
    : isUnavailable
      ? unavailableHeadingMap[profileState.status] || 'Profile Unavailable'
      : isFeaturedOnly
        ? featured.name
        : student.name || 'Student';

  const displayRole = isLoading
    ? 'Fetching portfolio details'
    : isUnavailable
      ? profileState.status === 'empty'
        ? 'Explore Community Portfolios'
        : 'Unavailable'
      : isFeaturedOnly
        ? featured.role
        : student.department
          ? `${student.department} Student`
          : 'Student';

  const displayCollege = isLoading
    ? '🎓 Skillora Student Directory'
    : isUnavailable
      ? '🔒 Skillora Privacy & Directory'
      : isFeaturedOnly
        ? `🎓 ${featured.college} · ${featured.location}`
        : `🎓 ${student.college || 'Skillora Academy'}`;

  const displayBio = isLoading
    ? 'Loading student portfolio...'
    : isUnavailable
      ? profileState.message
      : isFeaturedOnly
        ? `${featured.name} is a ${featured.role} at ${featured.college}. Featured skills include ${(featured.skills || []).join(', ')}.`
        : student.bio ||
          `${student.name} is exploring new skills and building projects on Skillora.`;

  const displayTags =
    isLoading || isUnavailable
      ? []
      : isFeaturedOnly
        ? [`Class of ${featured.year}`, featured.location, 'Featured Student']
        : [
            student.graduation_year ? `Class of ${student.graduation_year}` : null,
            student.department || 'Skillora Member',
            profileState.isOwnPreview && student.is_public === false
              ? 'Private Profile Preview'
              : 'Public Portfolio',
            !profileState.isOwnPreview ? 'Verified Student' : null,
          ].filter(Boolean);

  const handleShareProfile = (e) => {
    e.preventDefault();
    const shareUrl =
      !rawStudentId && !studentSlug && user?.id
        ? `${window.location.origin}/public-profile?studentId=${encodeURIComponent(user.id)}`
        : window.location.href;

    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => showToast('Public profile link copied!'))
        .catch(() => showToast('Share this URL from your address bar.'));
    } else {
      showToast('Share this URL from your address bar.');
    }
  };

  const skills = student ? profileState.skills : [];
  const projects = student ? profileState.projects : [];
  const certificates = student ? profileState.certificates : [];
  const achievements = student ? profileState.achievements : [];

  return (
    <DashboardSidebarLayout
      bodyClass={
        isFeaturedOnly
          ? 'dashboard-page page-public-profile featured-student-profile'
          : 'dashboard-page page-public-profile'
      }
      title={`${displayName} | Public Profile | Skillora`}
      eyebrow="PUBLIC PROFILE"
      heading={displayName}
      topbarAction={
        <Link to="/students" className="view-profile-btn">
          ← Student Directory
        </Link>
      }
    >
      {/* PROFILE COVER */}
      <section className="public-profile-cover">
        <div className="profile-cover-pattern" />
        <div className="public-profile-main">
          <div className="public-avatar" id="publicAvatar" style={{ overflow: 'visible' }}>
            {isLoading ? (
              '⏳'
            ) : isUnavailable ? (
              '🔒'
            ) : isFeaturedOnly ? (
              featured.initials
            ) : (
              <Avatar
                user={student}
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              />
            )}
            {!isLoading && !isUnavailable && <span className="profile-verified">✓</span>}
          </div>

          <div className="public-profile-info">
            <div className="public-name-row">
              <h2 id="publicName">{displayName}</h2>
              {!isLoading && !isUnavailable && (
                <span className="verified-label">✓ Verified Student</span>
              )}
            </div>
            <p className="public-role" id="publicRole">
              {displayRole}
            </p>
            <p className="public-college" id="publicCollege">
              {displayCollege}
            </p>
            {displayTags.length > 0 && (
              <div className="public-profile-tags" id="publicTags">
                {displayTags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            )}
          </div>

          {!isLoading && !isUnavailable && !isFeaturedOnly && (
            <div className="profile-actions">
              <a
                href="#share"
                className="profile-action-secondary"
                id="publicShareBtn"
                onClick={handleShareProfile}
              >
                ↗ Share Profile
              </a>
            </div>
          )}
        </div>
      </section>

      {isLoading ? (
        <section className="public-section" id="publicLoadingState" style={{ marginTop: 20 }}>
          <div className="public-section-heading">
            <div>
              <span>PORTFOLIO</span>
              <h2>Loading Student Profile...</h2>
            </div>
          </div>
          <p className="about-profile-text">Fetching public student profile details from Skillora.</p>
        </section>
      ) : isUnavailable ? (
        <section className="public-section" id="publicUnavailableState" style={{ marginTop: 20 }}>
          <div className="public-section-heading">
            <div>
              <span>DIRECTORY STATUS</span>
              <h2>{displayName}</h2>
            </div>
          </div>
          <p className="about-profile-text" id="publicBio">
            {displayBio}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
            <Link className="ss-btn secondary small" to="/students">
              ← Back to Student Directory
            </Link>
            {profileState.status === 'error' && (
              <button className="ss-btn small" type="button" onClick={handleRetry}>
                Retry
              </button>
            )}
            {!isAuthenticated && (
              <Link className="ss-btn small" to="/login">
                Log in
              </Link>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* PROFILE STATS */}
          <section className="public-profile-stats">
            <div className="public-stat">
              <strong id="statProjects">
                {isFeaturedOnly ? padStat(featured.projects) : padStat(projects.length)}
              </strong>
              <span>Projects</span>
            </div>
            <div className="public-stat">
              <strong id="statSkillsCount">
                {isFeaturedOnly ? padStat((featured.skills || []).length) : padStat(skills.length)}
              </strong>
              <span>Skills</span>
            </div>
            <div className="public-stat">
              <strong id="statCerts">
                {isFeaturedOnly ? '00' : padStat(certificates.length)}
              </strong>
              <span>Certificates</span>
            </div>
            <div className="public-stat">
              <strong id="statAchievements">
                {isFeaturedOnly ? padStat(featured.achievements) : padStat(achievements.length)}
              </strong>
              <span>Achievements</span>
            </div>
            <div className="public-stat">
              <strong>
                {!isFeaturedOnly && profileState.isOwnPreview && student.is_public === false
                  ? 'Private'
                  : 'Active'}
              </strong>
              <span>Status</span>
            </div>
          </section>

          {/* TWO COLUMN LAYOUT */}
          <div className="public-profile-layout">
            {/* LEFT */}
            <div className="public-profile-left">
              {/* ABOUT */}
              <section className="public-section">
                <div className="public-section-heading">
                  <div>
                    <span>INTRODUCTION</span>
                    <h2>About Me</h2>
                  </div>
                </div>
                <p className="about-profile-text" id="publicBio">
                  {displayBio}
                </p>
              </section>

              {/* SKILLS */}
              <section className="public-section">
                <div className="public-section-heading">
                  <div>
                    <span>TECHNICAL EXPERTISE</span>
                    <h2>Skills</h2>
                  </div>
                  {profileState.isOwnPreview && <Link to="/skills">View all →</Link>}
                </div>

                <div className="public-skill-list" id="publicSkillList">
                  {isFeaturedOnly ? (
                    (featured.skills || []).map((skillName) => (
                      <div className="public-skill" key={skillName}>
                        <div className="public-skill-header">
                          <span>{skillName}</span>
                        </div>
                      </div>
                    ))
                  ) : skills.length > 0 ? (
                    skills.slice(0, 8).map((skill) => {
                      const pct = Math.max(0, Math.min(100, Number(skill.progress || 0)));
                      return (
                        <div className="public-skill" key={skill.id}>
                          <div className="public-skill-header">
                            <span>{skill.name}</span>
                            <strong>{pct}%</strong>
                          </div>
                          <div className="public-progress">
                            <div style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="ss-empty">
                      <strong>No public skills listed yet.</strong>
                    </div>
                  )}
                </div>
              </section>

              {!isFeaturedOnly && (
                <>
                  {/* PROJECTS */}
                  <section className="public-section">
                    <div className="public-section-heading">
                      <div>
                        <span>SELECTED WORK</span>
                        <h2>Featured Projects</h2>
                      </div>
                      {profileState.isOwnPreview && <Link to="/projects">View all →</Link>}
                    </div>
                    <div className="public-project-grid" id="publicProjectList">
                      {projects.length > 0 ? (
                        projects.slice(0, 4).map((project) => {
                          const liveUrl = isSafeHttpUrl(project.project_url)
                            ? project.project_url
                            : '';
                          const repoUrl = isSafeHttpUrl(project.github_url)
                            ? project.github_url
                            : '';
                          const techTags = String(project.technologies || '')
                            .split(',')
                            .map((t) => t.trim())
                            .filter(Boolean);

                          return (
                            <article className="public-project-card" key={project.id}>
                              <div className="project-icon purple-project">📋</div>
                              <div className="public-project-content">
                                <span>{project.status || 'Project'}</span>
                                <h3>{project.title}</h3>
                                <p>{project.description || ''}</p>
                                <div className="project-tech">
                                  {techTags.map((tag) => (
                                    <span key={tag}>{tag}</span>
                                  ))}
                                </div>
                                {(liveUrl || repoUrl) && (
                                  <div
                                    style={{
                                      display: 'flex',
                                      gap: 12,
                                      marginTop: 8,
                                      fontSize: '0.8rem',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {liveUrl && (
                                      <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                                        Live Demo ↗
                                      </a>
                                    )}
                                    {repoUrl && (
                                      <a href={repoUrl} target="_blank" rel="noopener noreferrer">
                                        GitHub ↗
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            </article>
                          );
                        })
                      ) : (
                        <div className="ss-empty">
                          <strong>No public projects listed yet.</strong>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* CERTIFICATES */}
                  <section className="public-section">
                    <div className="public-section-heading">
                      <div>
                        <span>VERIFIED CREDENTIALS</span>
                        <h2>Certificates</h2>
                      </div>
                      {profileState.isOwnPreview && <Link to="/certificates">View all →</Link>}
                    </div>
                    <div className="public-certificate-list" id="publicCertList">
                      {certificates.length > 0 ? (
                        certificates.slice(0, 5).map((cert) => {
                          const verifyUrl = isSafeHttpUrl(cert.credential_url)
                            ? cert.credential_url
                            : '';
                          return (
                            <div className="public-certificate" key={cert.id}>
                              <div className="certificate-small-icon">🏅</div>
                              <div>
                                <h3>{cert.title}</h3>
                                <p>
                                  {cert.issuing_organization || 'Verified Issuer'} ·{' '}
                                  {cert.issue_date || ''}
                                </p>
                              </div>
                              {verifyUrl ? (
                                <a
                                  href={verifyUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--skl-primary)',
                                    fontWeight: 600,
                                    textDecoration: 'none',
                                  }}
                                >
                                  Verify ↗
                                </a>
                              ) : (
                                <span>✓ Verified</span>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="ss-empty">
                          <strong>No public certificates listed yet.</strong>
                        </div>
                      )}
                    </div>
                  </section>
                </>
              )}
            </div>

            {/* RIGHT */}
            {!isFeaturedOnly && (
              <aside className="public-profile-right">
                <section className="profile-side-card">
                  <span className="side-card-label">CAREER INTERESTS</span>
                  <h3>Areas I&apos;m Exploring</h3>
                  <div className="interest-list">
                    <span>Full Stack Development</span>
                    <span>Artificial Intelligence</span>
                    <span>Data Analytics</span>
                    <span>Cloud Computing</span>
                    <span>Cybersecurity</span>
                  </div>
                </section>

                <section className="profile-side-card">
                  <span className="side-card-label">RECENT ACHIEVEMENTS</span>
                  <h3>Achievements</h3>
                  <div id="publicAchievementList">
                    {achievements.length > 0 ? (
                      achievements.slice(0, 5).map((ach) => {
                        const verifyUrl = isSafeHttpUrl(ach.credential_url)
                          ? ach.credential_url
                          : '';
                        return (
                          <div
                            className="public-certificate"
                            key={ach.id}
                            style={{ marginBottom: 8 }}
                          >
                            <div className="certificate-small-icon">★</div>
                            <div>
                              <h3>{ach.title}</h3>
                              <p>
                                {ach.category}
                                {ach.issuing_organization ? ` · ${ach.issuing_organization}` : ''} ·{' '}
                                {ach.achievement_date || ''}
                              </p>
                            </div>
                            {verifyUrl ? (
                              <a
                                href={verifyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  fontSize: '0.75rem',
                                  color: 'var(--skl-primary)',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                }}
                              >
                                Verify ↗
                              </a>
                            ) : (
                              <span>★ Earned</span>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p style={{ color: 'var(--skl-muted)', fontSize: '0.85rem' }}>
                        No achievements added yet.
                      </p>
                    )}
                  </div>
                </section>

                <section className="profile-connect-card">
                  <div className="connect-icon">✦</div>
                  <h3>Let&apos;s Connect</h3>
                  <p>Explore skills, projects, credentials and achievements shared on Skillora.</p>
                  <div className="social-links">
                    <Link to="/students">Directory</Link>
                    <a href="#publicSkillList">Skills</a>
                    <a href="#publicProjectList">Projects</a>
                  </div>
                </section>
              </aside>
            )}
          </div>

          {/* PROFILE FOOTER */}
          <section className="public-profile-footer">
            <div>
              <strong id="publicFooterName">{displayName}</strong>
              <span id="publicFooterRole">
                {isFeaturedOnly
                  ? `${featured.role} · Class of ${featured.year}`
                  : student.department || 'Skillora Member'}
              </span>
            </div>
            {!isFeaturedOnly && profileState.isOwnPreview && (
              <div className="footer-profile-links">
                <Link to="/certificates">Certificates</Link>
                <Link to="/achievements">Achievements</Link>
                <Link to="/projects">Projects</Link>
              </div>
            )}
          </section>
        </>
      )}
    </DashboardSidebarLayout>
  );
}
