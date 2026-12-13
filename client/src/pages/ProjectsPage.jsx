import { useCallback, useEffect, useState } from 'react';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import Modal, { ConfirmDeleteModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { extractApiError, projectsApi } from '../services/api';
import { isSafeHttpUrl } from '../utils/formatters';

const PROJECT_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'completed', label: 'Completed' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'planned', label: 'Planned' },
];

const PROJECT_STATUSES = ['Completed', 'In Progress', 'Planned'];

function statusClass(status) {
  if (status === 'Completed') return 'completed';
  if (status === 'In Progress') return 'in-progress';
  return 'planned';
}

export default function ProjectsPage() {
  const { saveUserProjects, handleExpiredSessionIfNeeded, showToast } = useAuth();

  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [status, setStatus] = useState('Completed');
  const [projectUrl, setProjectUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete modal state
  const [deletingProject, setDeletingProject] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const syncProjectsState = useCallback(
    (nextProjects) => {
      setProjects(nextProjects);
      saveUserProjects(nextProjects);
    },
    [saveUserProjects]
  );

  // Load authenticated student's projects from Express/MySQL on mount
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadingProjects(true);
    setLoadError('');

    projectsApi.getProjects({ signal: controller.signal }).then((res) => {
      if (!active || res?.aborted) return;
      setLoadingProjects(false);

      if (!res.ok) {
        handleExpiredSessionIfNeeded(res);
        setLoadError(extractApiError(res, 'Failed to load your projects from server.'));
        return;
      }

      const loaded = Array.isArray(res.data?.projects) ? res.data.projects : [];
      syncProjectsState(loaded);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [handleExpiredSessionIfNeeded, syncProjectsState]);

  const openModal = (project = null) => {
    if (project) {
      setEditingId(project.id);
      setTitle(project.title || '');
      setDescription(project.description || '');
      setTechnologies(project.technologies || '');
      setStatus(project.status || 'Completed');
      setProjectUrl(project.project_url || '');
      setGithubUrl(project.github_url || '');
    } else {
      setEditingId(null);
      setTitle('');
      setDescription('');
      setTechnologies('');
      setStatus('Completed');
      setProjectUrl('');
      setGithubUrl('');
    }
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (saving) return;
    setFormError('');

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanTech = technologies.trim();
    const cleanDemo = projectUrl.trim();
    const cleanGit = githubUrl.trim();

    if (!cleanTitle || cleanTitle.length > 150) {
      setFormError('Project title must be between 1 and 150 characters.');
      return;
    }
    if (cleanDesc.length > 2000) {
      setFormError('Description must not exceed 2000 characters.');
      return;
    }
    if (cleanTech.length > 255) {
      setFormError('Technologies must not exceed 255 characters.');
      return;
    }
    if (cleanDemo && !isSafeHttpUrl(cleanDemo)) {
      setFormError('Live demo URL must start with http:// or https://.');
      return;
    }
    if (cleanGit && !isSafeHttpUrl(cleanGit)) {
      setFormError('GitHub URL must start with http:// or https://.');
      return;
    }

    const payload = {
      title: cleanTitle,
      description: cleanDesc,
      technologies: cleanTech,
      status,
      project_url: cleanDemo,
      github_url: cleanGit,
    };

    setSaving(true);
    const res = editingId
      ? await projectsApi.updateProject(editingId, payload)
      : await projectsApi.addProject(payload);
    setSaving(false);

    if (!res.ok || !res.data?.project) {
      handleExpiredSessionIfNeeded(res);
      setFormError(extractApiError(res, editingId ? 'Failed to update project.' : 'Failed to add project.'));
      return;
    }

    const savedProject = res.data.project;
    const nextProjects = editingId
      ? projects.map((p) => (String(p.id) === String(editingId) ? savedProject : p))
      : [savedProject, ...projects];

    syncProjectsState(nextProjects);
    setModalOpen(false);
    showToast(res.data.message || (editingId ? 'Project updated successfully.' : 'Project added successfully.'));
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject || deleting) return;
    setDeleting(true);

    const res = await projectsApi.deleteProject(deletingProject.id);
    setDeleting(false);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      showToast(extractApiError(res, 'Failed to delete project.'));
      setDeletingProject(null);
      return;
    }

    syncProjectsState(projects.filter((p) => String(p.id) !== String(deletingProject.id)));
    setDeletingProject(null);
    showToast(res.data?.message || 'Project deleted successfully.');
  };

  const filtered =
    activeFilter === 'all'
      ? projects
      : projects.filter((p) => statusClass(p.status) === activeFilter);

  return (
    <DashboardSidebarLayout
      bodyClass="dashboard-page page-projects"
      title="My Projects | Skillora"
      eyebrow=""
      heading="My Projects"
      topbarAction={
        <button
          type="button"
          className="ss-btn small"
          id="addProjectBtn"
          disabled={loadingProjects}
          onClick={() => openModal(null)}
        >
          ＋ Add Project
        </button>
      }
    >
      {/* FILTERS */}
      <div className="skl-filters">
        {PROJECT_FILTERS.map((f) => (
          <button
            type="button"
            key={f.key}
            className={`skl-filter-btn${activeFilter === f.key ? ' active' : ''}`}
            onClick={() => setActiveFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* PROJECTS GRID */}
      {loadingProjects ? (
        <div className="ss-empty" role="status" aria-live="polite">
          <strong>Loading your projects...</strong>
          Fetching your saved projects from the server.
        </div>
      ) : loadError ? (
        <div className="ss-empty" role="alert">
          <strong>Unable to load projects</strong>
          {loadError}
        </div>
      ) : projects.length === 0 ? (
        <div className="ss-empty" id="projectsEmpty">
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>📋</div>
          <strong>No projects yet</strong>
          Start adding your work — assignments, personal builds, hackathon submissions — anything you&apos;ve created.
          <p style={{ marginTop: 16 }}>
            <button type="button" className="ss-btn" onClick={() => openModal(null)}>
              ＋ Add Your First Project
            </button>
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="skl-projects-grid" id="projectsGrid">
          <p style={{ color: 'var(--skl-muted)', padding: 20 }}>No projects match this filter.</p>
        </div>
      ) : (
        <div className="skl-projects-grid" id="projectsGrid">
          {filtered.map((p) => {
            const tags = String(p.technologies || '')
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean);
            const demoHref = isSafeHttpUrl(p.project_url) ? p.project_url : '';
            const gitHref = isSafeHttpUrl(p.github_url) ? p.github_url : '';

            return (
              <div className="skl-project-card" key={p.id}>
                <div className="skl-project-card-top">
                  <h3>{p.title}</h3>
                  <span className={`skl-project-status ${statusClass(p.status)}`}>{p.status}</span>
                </div>
                <p>{p.description || ''}</p>
                <div className="skl-project-tags">
                  {tags.map((tag, idx) => (
                    <span className="skl-project-tag" key={`${tag}-${idx}`}>{tag}</span>
                  ))}
                </div>
                <div className="skl-project-actions">
                  {demoHref && (
                    <a
                      className="ss-btn secondary small"
                      href={demoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      🔗 Demo
                    </a>
                  )}
                  {gitHref && (
                    <a
                      className="ss-btn secondary small"
                      href={gitHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      📂 Code
                    </a>
                  )}
                  <button
                    type="button"
                    className="ss-btn secondary small"
                    onClick={() => openModal(p)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="ss-btn danger small"
                    onClick={() => setDeletingProject(p)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT PROJECT MODAL */}
      <Modal
        isOpen={modalOpen}
        title={editingId ? 'Edit Project' : 'Add Project'}
        onClose={() => !saving && setModalOpen(false)}
      >
        <div className="ss-field">
          <label htmlFor="projectTitle">Project title *</label>
          <input
            id="projectTitle"
            placeholder="e.g. E-Commerce Website"
            maxLength={150}
            required
            disabled={saving}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="projectDesc">Description</label>
          <textarea
            id="projectDesc"
            rows={3}
            maxLength={2000}
            placeholder="Brief description of what this project does"
            disabled={saving}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="projectTech">Technologies (comma separated)</label>
          <input
            id="projectTech"
            placeholder="e.g. HTML, CSS, JavaScript, React"
            maxLength={255}
            disabled={saving}
            value={technologies}
            onChange={(e) => setTechnologies(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="projectStatus">Status</label>
          <select
            id="projectStatus"
            disabled={saving}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {PROJECT_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        <div className="ss-field">
          <label htmlFor="projectLiveUrl">Live demo URL (optional)</label>
          <input
            id="projectLiveUrl"
            type="url"
            placeholder="https://example.com/demo"
            disabled={saving}
            value={projectUrl}
            onChange={(e) => setProjectUrl(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="projectGithubUrl">GitHub repository URL (optional)</label>
          <input
            id="projectGithubUrl"
            type="url"
            placeholder="https://github.com/username/project"
            disabled={saving}
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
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
            {saving ? 'Saving...' : 'Save Project'}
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

      {/* CONFIRM DELETE PROJECT MODAL */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingProject)}
        title="Delete Project"
        itemName={deletingProject?.title || 'this project'}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeletingProject(null)}
      />
    </DashboardSidebarLayout>
  );
}
