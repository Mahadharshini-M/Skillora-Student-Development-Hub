import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import { getInitials } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { extractApiError, resolveBackendAssetUrl, studentsApi } from '../services/api';

const AVATAR_COLORS = [
  'purple-avatar',
  'blue-avatar',
  'orange-avatar',
  'green-avatar',
  'pink-avatar',
  'violet-avatar',
];

const FILTER_OPTIONS = [
  'All Students',
  'Computer Science',
  'Information Technology',
  'AI & Data Science',
  '2027 Batch',
];

const PAGE_SIZE = 6;

export default function StudentsPage() {
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All Students');
  const [currentPage, setCurrentPage] = useState(1);

  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 });
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalDepartments: 0,
    totalSkills: 0,
    totalProjects: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const abortControllerRef = useRef(null);

  // Debounce search input slightly to avoid redundant API requests while typing
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const fetchDirectory = useCallback(
    async ({ searchVal, filterVal, pageVal }) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setLoadError('');

      const filterLower = String(filterVal || '').trim().toLowerCase();
      const queryParams = {
        search: searchVal,
        page: pageVal,
        limit: PAGE_SIZE,
        signal: controller.signal,
      };

      if (filterLower === '2027 batch') {
        queryParams.graduation_year = 2027;
      } else if (filterLower && filterLower !== 'all' && filterLower !== 'all students') {
        queryParams.department = filterVal;
      }

      const res = await studentsApi.getDirectory(queryParams);
      if (res?.aborted || controller.signal.aborted) return;

      setLoading(false);

      if (!res.ok) {
        setLoadError(extractApiError(res, 'Could not load student directory right now.'));
        setStudents([]);
        return;
      }

      const list = Array.isArray(res.data?.students) ? res.data.students : [];
      const formatted = list.map((st, idx) => ({
        key: `user-${st.id}`,
        id: st.id,
        name: st.name || 'Student',
        initials: st.avatar_initials || getInitials(st.name),
        profile_picture: resolveBackendAssetUrl(st.profile_picture),
        color: AVATAR_COLORS[(Number(st.id) || idx) % AVATAR_COLORS.length],
        department: st.department || 'Skillora Member',
        role: st.department ? `${st.department} Student` : 'Student',
        college: st.college || 'Skillora Academy',
        year: st.graduation_year ? String(st.graduation_year) : '',
        skills: Array.isArray(st.skills) ? st.skills : [],
        skillsCount: Number(st.skills_count || 0),
        projectsCount: Number(st.projects_count || 0),
        achievementsCount: Number(st.achievements_count || 0),
        profileUrl: `/public-profile?studentId=${encodeURIComponent(st.id)}`,
      }));

      setStudents(formatted);
      if (res.data?.pagination) {
        setPagination({
          page: Number(res.data.pagination.page || 1),
          limit: Number(res.data.pagination.limit || PAGE_SIZE),
          total: Number(res.data.pagination.total || 0),
          totalPages: Math.max(1, Number(res.data.pagination.totalPages || 1)),
        });
      }
      if (res.data?.stats) {
        setStats({
          totalStudents: Number(res.data.stats.totalStudents || 0),
          totalDepartments: Number(res.data.stats.totalDepartments || 0),
          totalSkills: Number(res.data.stats.totalSkills || 0),
          totalProjects: Number(res.data.stats.totalProjects || 0),
        });
      }
    },
    []
  );

  useEffect(() => {
    fetchDirectory({
      searchVal: debouncedSearch,
      filterVal: activeFilter,
      pageVal: currentPage,
    });

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [debouncedSearch, activeFilter, currentPage, fetchDirectory]);

  const handleFilterClick = (label) => {
    setActiveFilter(label);
    setCurrentPage(1);
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    setDebouncedSearch(clean);
    setCurrentPage(1);
    fetchDirectory({
      searchVal: clean,
      filterVal: activeFilter,
      pageVal: 1,
    });
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setActiveFilter('All Students');
    setCurrentPage(1);
  };

  const handleRetry = () => {
    fetchDirectory({
      searchVal: searchQuery.trim(),
      filterVal: activeFilter,
      pageVal: currentPage,
    });
  };

  const ownProfilePath =
    isAuthenticated && user?.id
      ? `/public-profile?studentId=${encodeURIComponent(user.id)}`
      : '/public-profile';

  const totalMatches = pagination.total;
  const totalPages = Math.max(1, pagination.totalPages);
  const safePage = Math.min(currentPage, totalPages);

  return (
    <DashboardSidebarLayout
      bodyClass="dashboard-page page-students"
      title="Student Directory | Skillora"
      eyebrow="EXPLORE STUDENTS"
      heading="Student Directory"
      topbarAction={
        <Link to={ownProfilePath} className="view-profile-btn">
          View My Profile ↗
        </Link>
      }
    >
      {/* HERO */}
      <section className="student-directory-hero">
        <div className="directory-hero-content">
          <span className="directory-label">STUDENT COMMUNITY</span>
          <h2>Discover talented students.</h2>
          <p>Explore students, skills, projects and achievements across the Skillora community.</p>
          <div className="directory-tags">
            <span>💻 Skills</span>
            <span>🚀 Projects</span>
            <span>🏆 Achievements</span>
            <span>🤝 Connect</span>
          </div>
        </div>
        <div className="directory-hero-visual">
          <div className="community-circle">
            <div className="community-avatar avatar-one">AK</div>
            <div className="community-avatar avatar-two">PS</div>
            <div className="community-avatar avatar-three">RK</div>
            <div className="community-avatar avatar-four">SN</div>
            <div className="community-center">👥</div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="directory-stats">
        <div className="directory-stat-card">
          <div className="directory-stat-icon purple">👥</div>
          <div>
            <strong id="directoryStatStudents">{String(stats.totalStudents).padStart(2, '0')}</strong>
            <span>Public Students</span>
          </div>
        </div>
        <div className="directory-stat-card">
          <div className="directory-stat-icon blue">🎓</div>
          <div>
            <strong id="directoryStatDepts">{String(stats.totalDepartments).padStart(2, '0')}</strong>
            <span>Departments</span>
          </div>
        </div>
        <div className="directory-stat-card">
          <div className="directory-stat-icon orange">✦</div>
          <div>
            <strong id="directoryStatSkills">{String(stats.totalSkills)}</strong>
            <span>Skills Listed</span>
          </div>
        </div>
        <div className="directory-stat-card">
          <div className="directory-stat-icon green">🚀</div>
          <div>
            <strong id="directoryStatProjects">{String(stats.totalProjects)}</strong>
            <span>Projects Listed</span>
          </div>
        </div>
      </section>

      {/* SEARCH & FILTERS */}
      <section className="student-search-section">
        <div className="search-heading">
          <div>
            <span className="section-eyebrow">FIND YOUR COMMUNITY</span>
            <h2>Explore Students</h2>
          </div>
          <p>Search and discover students based on their interests and skills.</p>
        </div>

        <form className="student-search-box" onSubmit={handleSearchSubmit}>
          <span className="search-icon">🔍</span>
          <input
            type="text"
            id="directorySearchInput"
            placeholder="Search by student name, skill or department..."
            maxLength={120}
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <button type="submit" id="directorySearchBtn" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </button>
        </form>

        <div className="student-filters">
          {FILTER_OPTIONS.map((label) => (
            <button
              key={label}
              type="button"
              className={`filter-button${activeFilter === label ? ' active' : ''}`}
              onClick={() => handleFilterClick(label)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* STUDENT CARDS */}
      <section className="student-directory-section">
        <div className="directory-section-header">
          <div>
            <span className="section-eyebrow">STUDENT NETWORK</span>
            <h2>Featured Students</h2>
          </div>
          <span className="result-count" id="directoryResultCount">
            {loading
              ? 'Loading students...'
              : `Showing ${students.length} of ${totalMatches} student${totalMatches === 1 ? '' : 's'}`}
          </span>
        </div>

        <div className="student-card-grid" id="studentCardGrid">
          {loading ? (
            <div className="ss-empty" id="directoryLoadingState" style={{ gridColumn: '1 / -1' }}>
              <strong>Loading student directory...</strong>
              Fetching public student profiles from Skillora.
            </div>
          ) : loadError ? (
            <div className="ss-empty" id="directoryErrorState" style={{ gridColumn: '1 / -1' }}>
              <strong>Unable to load students right now.</strong>
              {loadError}
              <p style={{ marginTop: 14 }}>
                <button type="button" className="ss-btn secondary small" onClick={handleRetry}>
                  Retry
                </button>
              </p>
            </div>
          ) : students.length === 0 ? (
            <div className="ss-empty" id="directoryEmptyState" style={{ gridColumn: '1 / -1' }}>
              <strong>No students found.</strong>
              {debouncedSearch || activeFilter !== 'All Students'
                ? 'Try clearing your search or choosing a different filter.'
                : 'No public student profiles are available yet.'}
              {(debouncedSearch || activeFilter !== 'All Students') && (
                <p style={{ marginTop: 14 }}>
                  <button
                    type="button"
                    className="ss-btn secondary small"
                    onClick={handleClearFilters}
                  >
                    Clear Search &amp; Filters
                  </button>
                </p>
              )}
            </div>
          ) : (
            students.map((s) => (
              <article className="student-card" key={s.key} data-student-id={s.id}>
                <div className="student-card-top">
                  <div className={`student-avatar ${s.color}`} style={{ overflow: 'hidden' }}>
                    {s.profile_picture ? (
                      <img
                        src={s.profile_picture}
                        alt={s.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          borderRadius: 'inherit',
                          display: 'block',
                        }}
                      />
                    ) : (
                      s.initials
                    )}
                  </div>
                  <span className="verified-badge">✓ Verified</span>
                </div>

                <div className="student-card-body">
                  <h3>{s.name}</h3>
                  <p className="student-role">{s.role}</p>
                  <p className="student-college">🎓 {s.college}</p>
                  <div className="student-info-row">
                    <span>{s.year ? `📅 ${s.year}` : '◎ Public'}</span>
                    <span>
                      ✦ {s.skillsCount} Skill{s.skillsCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="student-skills">
                    {s.skills.length > 0 ? (
                      s.skills.slice(0, 4).map((skillName) => <span key={skillName}>{skillName}</span>)
                    ) : (
                      <span>Skillora Member</span>
                    )}
                  </div>
                  <div className="student-card-stats">
                    <div>
                      <strong>{String(s.projectsCount).padStart(2, '0')}</strong>
                      <span>Projects</span>
                    </div>
                    <div>
                      <strong>{String(s.achievementsCount).padStart(2, '0')}</strong>
                      <span>Achievements</span>
                    </div>
                  </div>
                  <Link to={s.profileUrl} className="student-view-btn">
                    View Profile <span>↗</span>
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>

        {!loading && !loadError && totalPages > 1 && (
          <div
            id="directoryPagination"
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 12,
              marginTop: 24,
            }}
          >
            <button
              className="ss-btn secondary small"
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              ← Previous
            </button>
            <span style={{ fontSize: '0.88rem', color: 'var(--skl-muted)' }}>
              Page {safePage} of {totalPages}
            </span>
            <button
              className="ss-btn secondary small"
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next →
            </button>
          </div>
        )}
      </section>

      {/* COMMUNITY CTA */}
      <section className="community-highlight">
        <div className="community-highlight-content">
          <span className="section-eyebrow">BUILD YOUR PRESENCE</span>
          <h2>Your skills deserve to be discovered.</h2>
          <p>
            Keep your profile updated with your latest skills, projects, certificates and achievements
            to build a strong professional presence.
          </p>
          <Link to={isAuthenticated ? '/profile' : '/register'} className="community-profile-btn">
            {isAuthenticated ? 'Complete My Profile →' : 'Create Student Account →'}
          </Link>
        </div>
        <div className="community-highlight-visual">
          <div className="floating-card card-one">✦ Skills</div>
          <div className="floating-card card-two">🚀 Projects</div>
          <div className="floating-card card-three">🏆 Achievements</div>
        </div>
      </section>
    </DashboardSidebarLayout>
  );
}
