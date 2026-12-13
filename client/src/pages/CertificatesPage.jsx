import { useCallback, useEffect, useRef, useState } from 'react';
import DashboardSidebarLayout from '../layouts/DashboardSidebarLayout';
import Modal, { ConfirmDeleteModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { certificatesApi, extractApiError } from '../services/api';
import { isSafeHttpUrl } from '../utils/formatters';

const CERT_FILTERS = ['All', 'Courses', 'Events', 'Hackathons'];
const ALLOWED_EXTS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp'];
const MAX_CERT_BYTES = 5 * 1024 * 1024;

function getCertCategory(cert) {
  if (cert.category) return String(cert.category).toUpperCase();
  const text = `${cert.title || ''} ${cert.issuing_organization || ''}`.toLowerCase();
  if (text.includes('hackathon')) return 'HACKATHON';
  if (text.includes('workshop')) return 'WORKSHOP';
  if (text.includes('cloud')) return 'CLOUD';
  if (text.includes('security') || text.includes('nptel')) return 'NPTEL';
  return 'COURSE';
}

function isImagePath(filePath) {
  return /\.(png|jpe?g|webp)$/i.test(String(filePath || ''));
}

export default function CertificatesPage() {
  const { user, saveUserCertificates, handleExpiredSessionIfNeeded, showToast } = useAuth();

  const [certs, setCerts] = useState([]);
  const [loadingCerts, setLoadingCerts] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  // Authenticated Blob thumbnail URLs for uploaded image certificates
  const [thumbnailUrls, setThumbnailUrls] = useState({});
  const thumbnailUrlsRef = useRef({});

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState(null);
  const [title, setTitle] = useState('');
  const [issuer, setIssuer] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [credentialId, setCredentialId] = useState('');
  const [credentialUrl, setCredentialUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Preview & Delete modal state
  const [previewState, setPreviewState] = useState({
    cert: null,
    loading: false,
    url: '',
    isPdf: false,
    error: '',
    ownsBlobUrl: false,
  });
  const [deletingCert, setDeletingCert] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const syncCertsState = useCallback(
    (nextCerts) => {
      setCerts(nextCerts);
      saveUserCertificates(nextCerts);
    },
    [saveUserCertificates]
  );

  const revokeThumbnail = useCallback((certId) => {
    const existingUrl = thumbnailUrlsRef.current[certId];
    if (existingUrl) {
      URL.revokeObjectURL(existingUrl);
      delete thumbnailUrlsRef.current[certId];
      setThumbnailUrls({ ...thumbnailUrlsRef.current });
    }
  }, []);

  // Revoke all thumbnail Blob URLs cleanly on unmount
  useEffect(() => {
    return () => {
      Object.values(thumbnailUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
      thumbnailUrlsRef.current = {};
    };
  }, []);

  // Fetch student certificates from Express/MySQL on mount
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadingCerts(true);
    setLoadError('');

    certificatesApi.getCertificates({ signal: controller.signal }).then((res) => {
      if (!active || res?.aborted) return;
      setLoadingCerts(false);

      if (!res.ok) {
        handleExpiredSessionIfNeeded(res);
        setLoadError(extractApiError(res, 'Failed to load your certificates from server.'));
        return;
      }

      const loaded = Array.isArray(res.data?.certificates) ? res.data.certificates : [];
      syncCertsState(loaded);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [handleExpiredSessionIfNeeded, syncCertsState]);

  // Preload authenticated image thumbnails for uploaded image certificates
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const imageCertsToLoad = certs.filter(
      (c) =>
        c.has_file &&
        isImagePath(c.certificate_file) &&
        !thumbnailUrlsRef.current[c.id]
    );

    if (imageCertsToLoad.length === 0) return undefined;

    imageCertsToLoad.forEach(async (cert) => {
      const res = await certificatesApi.getCertificateFileBlob(cert.id, {
        signal: controller.signal,
      });
      if (!active || res?.aborted || !res.ok || !res.blob) return;

      const objectUrl = URL.createObjectURL(res.blob);
      thumbnailUrlsRef.current[cert.id] = objectUrl;
      setThumbnailUrls({ ...thumbnailUrlsRef.current });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [certs]);

  const openModal = (cert = null) => {
    if (cert) {
      setEditingCert(cert);
      setTitle(cert.title || '');
      setIssuer(cert.issuing_organization || '');
      setIssueDate(cert.issue_date || '');
      setCredentialId(cert.credential_id || '');
      setCredentialUrl(cert.credential_url || '');
      setSelectedFile(null);
      setFileName('');
    } else {
      setEditingCert(null);
      setTitle('');
      setIssuer('');
      setIssueDate(new Date().toISOString().slice(0, 10));
      setCredentialId('');
      setCredentialUrl('');
      setSelectedFile(null);
      setFileName('');
    }
    setFormError('');
    setModalOpen(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (file.size <= 0) {
      setFormError('Selected file is empty. Please choose a valid certificate document.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_CERT_BYTES) {
      setFormError('Certificate file size exceeds maximum allowed limit of 5 MB.');
      event.target.value = '';
      return;
    }

    const dotIdx = file.name.lastIndexOf('.');
    const ext = dotIdx !== -1 ? file.name.slice(dotIdx).toLowerCase() : '';
    if (!ALLOWED_EXTS.includes(ext)) {
      setFormError('Invalid file type. Only PDF, JPG, JPEG, PNG, and WebP certificate files are allowed.');
      event.target.value = '';
      return;
    }

    setFormError('');
    setSelectedFile(file);
    setFileName(file.name);
  };

  const handleSave = async () => {
    if (saving) return;
    setFormError('');

    const cleanTitle = title.trim();
    const cleanIssuer = issuer.trim();
    const cleanDate = issueDate.trim();
    const cleanCredId = credentialId.trim();
    const cleanCredUrl = credentialUrl.trim();

    if (!cleanTitle || !cleanIssuer || !cleanDate) {
      setFormError('Please fill in all required fields (*).');
      return;
    }
    if (cleanTitle.length > 150 || cleanIssuer.length > 150) {
      setFormError('Title and Issuing Organization must not exceed 150 characters.');
      return;
    }
    if (cleanDate.length > 50) {
      setFormError('Issue date must not exceed 50 characters.');
      return;
    }
    if (cleanCredId.length > 100) {
      setFormError('Credential ID must not exceed 100 characters.');
      return;
    }
    if (cleanCredUrl && !isSafeHttpUrl(cleanCredUrl)) {
      setFormError('Credential URL must start with http:// or https://.');
      return;
    }

    const payload = {
      title: cleanTitle,
      issuing_organization: cleanIssuer,
      issue_date: cleanDate,
      credential_id: cleanCredId,
      credential_url: cleanCredUrl,
      file: selectedFile,
    };

    setSaving(true);
    const res = editingCert
      ? await certificatesApi.updateCertificate(editingCert.id, payload)
      : await certificatesApi.addCertificate(payload);
    setSaving(false);

    if (!res.ok || !res.data?.certificate) {
      handleExpiredSessionIfNeeded(res);
      setFormError(
        extractApiError(
          res,
          editingCert ? 'Failed to update certificate.' : 'Failed to add certificate.'
        )
      );
      return;
    }

    const savedCert = res.data.certificate;
    if (editingCert && selectedFile) {
      revokeThumbnail(editingCert.id);
    }

    const nextCerts = editingCert
      ? certs.map((c) => (String(c.id) === String(editingCert.id) ? savedCert : c))
      : [savedCert, ...certs];

    syncCertsState(nextCerts);
    setModalOpen(false);
    showToast(
      res.data.message ||
        (editingCert ? 'Certificate updated successfully.' : 'Certificate added successfully.')
    );
  };

  const closePreviewModal = () => {
    if (previewState.ownsBlobUrl && previewState.url) {
      URL.revokeObjectURL(previewState.url);
    }
    setPreviewState({
      cert: null,
      loading: false,
      url: '',
      isPdf: false,
      error: '',
      ownsBlobUrl: false,
    });
  };

  const handleOpenPreview = async (cert) => {
    if (!cert.has_file) return;

    const cachedThumb = thumbnailUrlsRef.current[cert.id];
    if (cachedThumb) {
      setPreviewState({
        cert,
        loading: false,
        url: cachedThumb,
        isPdf: false,
        error: '',
        ownsBlobUrl: false,
      });
      return;
    }

    setPreviewState({
      cert,
      loading: true,
      url: '',
      isPdf: String(cert.certificate_file || '').toLowerCase().endsWith('.pdf'),
      error: '',
      ownsBlobUrl: false,
    });

    const res = await certificatesApi.getCertificateFileBlob(cert.id);
    if (!res.ok || !res.blob) {
      handleExpiredSessionIfNeeded(res);
      setPreviewState((prev) => ({
        ...prev,
        loading: false,
        error: extractApiError(res, 'Certificate file could not be loaded.'),
      }));
      return;
    }

    const objectUrl = URL.createObjectURL(res.blob);
    const pdfCheck =
      String(res.mimeType || '').includes('pdf') ||
      String(cert.certificate_file || '').toLowerCase().endsWith('.pdf');

    setPreviewState({
      cert,
      loading: false,
      url: objectUrl,
      isPdf: pdfCheck,
      error: '',
      ownsBlobUrl: true,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingCert || deleting) return;
    setDeleting(true);

    const res = await certificatesApi.deleteCertificate(deletingCert.id);
    setDeleting(false);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      showToast(extractApiError(res, 'Failed to delete certificate.'));
      setDeletingCert(null);
      return;
    }

    revokeThumbnail(deletingCert.id);
    syncCertsState(certs.filter((c) => String(c.id) !== String(deletingCert.id)));
    setDeletingCert(null);
    showToast(res.data?.message || 'Certificate deleted successfully.');
  };

  const courseCats = new Set(['COURSE', 'CLOUD', 'NPTEL']);
  const coursesCount = certs.filter((c) => courseCats.has(getCertCategory(c))).length;
  const eventsCount = Math.max(0, certs.length - coursesCount);

  const filtered = certs.filter((c) => {
    if (activeFilter === 'All') return true;
    const cat = getCertCategory(c).toLowerCase();
    if (activeFilter === 'Courses') return cat === 'course' || cat === 'cloud' || cat === 'nptel';
    if (activeFilter === 'Events') return cat === 'workshop' || cat === 'hackathon';
    if (activeFilter === 'Hackathons') return cat === 'hackathon';
    return true;
  });

  return (
    <DashboardSidebarLayout
      bodyClass="dashboard-page page-certificates"
      title="Certificates | Skillora"
      eyebrow="ACHIEVEMENT RECORD"
      heading="My Certificates"
      topbarAction={
        <a
          href="#add-certificate"
          className="view-profile-btn"
          id="addCertTopbarBtn"
          onClick={(e) => {
            e.preventDefault();
            if (!loadingCerts) openModal(null);
          }}
        >
          + Add Certificate
        </a>
      }
    >
      {/* HERO */}
      <section className="certificate-hero">
        <div className="certificate-hero-content">
          <span className="certificate-label">✦ YOUR CREDENTIALS</span>
          <h2>
            Every certificate tells a
            <span> story of learning.</span>
          </h2>
          <p>
            Keep your academic achievements, workshops, certifications and professional learning
            experiences organized in one place.
          </p>
          <div className="certificate-hero-tags">
            <span>Certifications</span>
            <span>Workshops</span>
            <span>Hackathons</span>
            <span>Courses</span>
          </div>
        </div>

        <div className="certificate-visual">
          <div className="certificate-paper">
            <div className="certificate-star">★</div>
            <small>CERTIFICATE</small>
            <strong>OF ACHIEVEMENT</strong>
            <div className="certificate-line" />
            <span id="certHeroName">{user?.name || 'Student'}</span>
          </div>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="certificate-stats">
        <div className="certificate-stat-card">
          <div className="certificate-stat-icon purple">▤</div>
          <div>
            <strong id="certStatTotal">{String(certs.length).padStart(2, '0')}</strong>
            <span>Total Certificates</span>
          </div>
        </div>

        <div className="certificate-stat-card">
          <div className="certificate-stat-icon green">✓</div>
          <div>
            <strong id="certStatVerified">{String(certs.length).padStart(2, '0')}</strong>
            <span>Verified</span>
          </div>
        </div>

        <div className="certificate-stat-card">
          <div className="certificate-stat-icon orange">◈</div>
          <div>
            <strong id="certStatCourses">{String(coursesCount).padStart(2, '0')}</strong>
            <span>Course Certificates</span>
          </div>
        </div>

        <div className="certificate-stat-card">
          <div className="certificate-stat-icon blue">★</div>
          <div>
            <strong id="certStatEvents">{String(eventsCount).padStart(2, '0')}</strong>
            <span>Events &amp; Hackathons</span>
          </div>
        </div>
      </section>

      {/* CERTIFICATE COLLECTION */}
      <section className="certificates-section">
        <div className="certificates-section-header">
          <div>
            <p className="section-label">MY CREDENTIALS</p>
            <h2>Certificate Collection</h2>
          </div>

          <div className="certificate-filter">
            {CERT_FILTERS.map((label) => (
              <button
                type="button"
                key={label}
                className={activeFilter === label ? 'certificate-filter-active' : undefined}
                onClick={() => setActiveFilter(label)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loadingCerts ? (
          <div className="ss-empty" role="status" aria-live="polite">
            <strong>Loading your certificates...</strong>
            Fetching your saved credentials from the server.
          </div>
        ) : loadError ? (
          <div className="ss-empty" role="alert">
            <strong>Unable to load certificates</strong>
            {loadError}
          </div>
        ) : (
          <>
            {certs.length === 0 && (
              <div className="ss-empty" style={{ marginBottom: 18 }}>
                <strong>No certificates added yet</strong>
                Click &ldquo;Add New Certificate&rdquo; below to store your first certification or credential.
              </div>
            )}

            <div className="certificate-grid" id="certificateGrid">
              {filtered.map((c) => {
                const category = getCertCategory(c);
                const hasPreviewFile = Boolean(c.has_file);
                const thumbSrc = thumbnailUrls[c.id] || '';
                const safeCredUrl = isSafeHttpUrl(c.credential_url) ? c.credential_url : '';

                return (
                  <article className="certificate-card" key={c.id}>
                    <div className="certificate-image-wrapper">
                      {thumbSrc ? (
                        <img src={thumbSrc} alt={c.title} />
                      ) : (
                        <div className="skl-cert-img-placeholder">📜</div>
                      )}
                      <span className="verified-badge">✓ Verified</span>
                      <div className="certificate-overlay">
                        {hasPreviewFile ? (
                          <a
                            href="#preview"
                            onClick={(e) => {
                              e.preventDefault();
                              handleOpenPreview(c);
                            }}
                          >
                            View Certificate ↗
                          </a>
                        ) : safeCredUrl ? (
                          <a href={safeCredUrl} target="_blank" rel="noopener noreferrer">
                            View Certificate ↗
                          </a>
                        ) : (
                          <span>✓ Verified</span>
                        )}
                      </div>
                    </div>

                    <div className="certificate-card-body">
                      <span className="certificate-type">{category}</span>
                      <h3>{c.title}</h3>
                      <p className="certificate-organization">{c.issuing_organization}</p>
                      <div className="certificate-details">
                        <span>📅 {c.issue_date || 'Completed'}</span>
                        <span>{c.credential_id ? `ID: ${c.credential_id}` : '✓ Verified'}</span>
                      </div>
                      <div className="skl-cert-actions" style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {hasPreviewFile && (
                          <button
                            type="button"
                            className="ss-btn secondary small"
                            onClick={() => handleOpenPreview(c)}
                          >
                            📄 View File
                          </button>
                        )}
                        {safeCredUrl && (
                          <a
                            className="ss-btn secondary small"
                            href={safeCredUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            🔗 Verify
                          </a>
                        )}
                        <button
                          type="button"
                          className="ss-btn secondary small"
                          onClick={() => openModal(c)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="ss-btn danger small"
                          onClick={() => setDeletingCert(c)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              <article
                className="add-certificate-card"
                id="addCertGridCard"
                style={{ cursor: 'pointer' }}
                onClick={() => openModal(null)}
              >
                <div className="add-certificate-icon">+</div>
                <h3>Add New Certificate</h3>
                <p>Add your next certification, workshop or achievement.</p>
                <a href="#add" onClick={(e) => e.preventDefault()}>Add Certificate</a>
              </article>
            </div>
          </>
        )}
      </section>

      {/* SUMMARY */}
      <section className="certificate-summary">
        <div className="summary-content">
          <span className="summary-small">CREDENTIAL SUMMARY</span>
          <h2>Building a stronger professional profile</h2>
          <p>
            Your certificates represent continuous learning across artificial intelligence, cloud
            computing, cybersecurity and emerging technologies.
          </p>
        </div>

        <div className="summary-stat">
          <strong id="certSummaryCount">{certs.length}</strong>
          <span>Learning Credentials</span>
        </div>
      </section>

      {/* ADD / EDIT CERTIFICATE MODAL */}
      <Modal
        isOpen={modalOpen}
        title={editingCert ? 'Edit Certificate' : 'Add Certificate'}
        onClose={() => !saving && setModalOpen(false)}
      >
        <div className="ss-field">
          <label htmlFor="certTitle">Certificate Title *</label>
          <input
            id="certTitle"
            placeholder="e.g. Generative AI Mastermind"
            maxLength={150}
            required
            disabled={saving}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="certIssuer">Issuing Organization *</label>
          <input
            id="certIssuer"
            placeholder="e.g. INTOPZ, Coursera, AWS"
            maxLength={150}
            required
            disabled={saving}
            value={issuer}
            onChange={(e) => setIssuer(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="certDate">Issue Date *</label>
          <input
            id="certDate"
            placeholder="e.g. 2026-08-13 or August 2026"
            maxLength={50}
            required
            disabled={saving}
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="certCredentialId">Credential ID (optional)</label>
          <input
            id="certCredentialId"
            placeholder="e.g. INTPZ-2026-9812"
            maxLength={100}
            disabled={saving}
            value={credentialId}
            onChange={(e) => setCredentialId(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="certCredentialUrl">Verification / Credential URL (optional)</label>
          <input
            id="certCredentialUrl"
            type="url"
            placeholder="https://example.com/verify/..."
            disabled={saving}
            value={credentialUrl}
            onChange={(e) => setCredentialUrl(e.target.value)}
          />
        </div>

        <div className="ss-field">
          <label htmlFor="certFileInput">Upload Certificate Document (PDF or Image, max 5 MB)</label>
          <input
            id="certFileInput"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            disabled={saving}
            onChange={handleFileChange}
          />
          {(fileName || editingCert?.has_file) && (
            <small style={{ color: 'var(--skl-muted)', marginTop: 4 }}>
              {fileName
                ? `Selected: ${fileName}`
                : 'Current document attached. Upload a new file to replace it, or leave blank to keep.'}
            </small>
          )}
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
            {saving ? 'Saving...' : 'Save Certificate'}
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

      {/* CERTIFICATE FILE PREVIEW MODAL */}
      <Modal
        isOpen={Boolean(previewState.cert)}
        title={previewState.cert ? `Certificate · ${previewState.cert.title}` : 'Certificate Preview'}
        onClose={closePreviewModal}
        maxWidth={720}
      >
        {previewState.cert && (
          <div style={{ textAlign: 'center' }}>
            {previewState.loading ? (
              <p style={{ color: 'var(--skl-muted)', padding: 24 }}>Loading certificate document...</p>
            ) : previewState.error ? (
              <div className="ss-empty" role="alert">
                <strong>Unable to preview certificate file</strong>
                {previewState.error}
              </div>
            ) : previewState.isPdf ? (
              <iframe
                src={previewState.url}
                title={previewState.cert.title}
                style={{ width: '100%', height: 460, border: '1px solid var(--skl-border)', borderRadius: 12 }}
              />
            ) : (
              <img
                src={previewState.url}
                alt={previewState.cert.title}
                style={{ maxWidth: '100%', maxHeight: 460, borderRadius: 12 }}
              />
            )}
          </div>
        )}
      </Modal>

      {/* CONFIRM DELETE CERTIFICATE MODAL */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingCert)}
        title="Delete Certificate"
        itemName={deletingCert?.title || 'this certificate'}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deleting && setDeletingCert(null)}
      />
    </DashboardSidebarLayout>
  );
}
