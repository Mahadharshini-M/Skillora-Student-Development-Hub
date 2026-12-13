import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { ConfirmDeleteModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { extractApiError, resumesApi } from '../services/api';
import { formatFileSize, formatResumeExt } from '../utils/formatters';

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export default function ResumePage() {
  const { saveUserResumes, handleExpiredSessionIfNeeded, showToast } = useAuth();

  const [resumes, setResumes] = useState([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showUploadBox, setShowUploadBox] = useState(false);
  const [replacingId, setReplacingId] = useState(null);
  const [setAsPrimary, setSetAsPrimary] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [listMessage, setListMessage] = useState({ text: '', success: false });
  const [uploading, setUploading] = useState(false);
  const [uploadingPct, setUploadingPct] = useState(0);
  const [settingPrimaryId, setSettingPrimaryId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [previewLoadingId, setPreviewLoadingId] = useState(null);
  const [previewState, setPreviewState] = useState({ title: '', url: '', resumeId: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef(null);
  const uploadSectionRef = useRef(null);
  const previewSectionRef = useRef(null);
  const previewUrlRef = useRef('');

  const syncResumesState = useCallback(
    (nextList) => {
      setResumes(nextList);
      saveUserResumes(nextList);
    },
    [saveUserResumes]
  );

  const revokeActivePreviewUrl = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = '';
    }
  }, []);

  // Revoke any generated Blob URL cleanly when component unmounts
  useEffect(() => {
    return () => {
      revokeActivePreviewUrl();
    };
  }, [revokeActivePreviewUrl]);

  const fetchResumesFromServer = useCallback(
    async (signal) => {
      const res = await resumesApi.getResumes(signal ? { signal } : {});
      if (res?.aborted) return res;

      if (!res.ok) {
        handleExpiredSessionIfNeeded(res);
        return res;
      }

      const list = Array.isArray(res.data?.resumes) ? res.data.resumes : [];
      syncResumesState(list);
      if (list.length === 0) {
        setShowUploadBox(true);
      }
      return res;
    },
    [handleExpiredSessionIfNeeded, syncResumesState]
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoadingResumes(true);
    setLoadError('');

    fetchResumesFromServer(controller.signal).then((res) => {
      if (!active || res?.aborted) return;
      setLoadingResumes(false);

      if (!res.ok) {
        setLoadError(extractApiError(res, 'Could not load your resumes from the server.'));
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [fetchResumesFromServer]);

  const replacingResume = replacingId
    ? resumes.find((r) => String(r.id) === String(replacingId)) || null
    : null;

  const handleRetryLoad = async () => {
    if (loadingResumes) return;
    setLoadingResumes(true);
    setLoadError('');
    const res = await fetchResumesFromServer();
    setLoadingResumes(false);
    if (!res.ok && !res?.aborted) {
      setLoadError(extractApiError(res, 'Could not load your resumes from the server.'));
    }
  };

  const handleClosePreview = useCallback(() => {
    revokeActivePreviewUrl();
    setPreviewState({ title: '', url: '', resumeId: null });
  }, [revokeActivePreviewUrl]);

  const handleSelectedFile = async (file) => {
    if (!file || uploading) return;
    setUploadError('');
    setListMessage({ text: '', success: false });

    const lowerName = String(file.name || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
      setUploadError('Invalid file type. Only PDF, DOC, and DOCX resume files are allowed.');
      return;
    }

    if (file.size <= 0) {
      setUploadError('Selected file is empty. Please choose a valid resume.');
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setUploadError('Resume file size must be 5 MB or less.');
      return;
    }

    const targetReplace = replacingResume;
    const makePrimary = targetReplace
      ? Boolean(targetReplace.is_primary) || setAsPrimary
      : setAsPrimary || resumes.length === 0;

    setUploading(true);
    setUploadingPct(50);

    // Upload the new file first so replacement never destroys the old resume if upload fails
    const uploadRes = await resumesApi.uploadResume(file, makePrimary);
    if (!uploadRes.ok || !uploadRes.data?.resume) {
      handleExpiredSessionIfNeeded(uploadRes);
      setUploading(false);
      setUploadingPct(0);
      const errMsg = extractApiError(uploadRes, 'Could not upload resume. Please try again.');
      setUploadError(errMsg);
      showToast(errMsg, 'error');
      return;
    }

    const uploadedResume = uploadRes.data.resume;
    let replaceCleanupWarning = '';

    if (targetReplace) {
      setUploadingPct(85);
      if (previewState.resumeId && String(previewState.resumeId) === String(targetReplace.id)) {
        handleClosePreview();
      }

      const deleteOldRes = await resumesApi.deleteResume(targetReplace.id);
      if (!deleteOldRes.ok) {
        handleExpiredSessionIfNeeded(deleteOldRes);
        replaceCleanupWarning =
          ' (New resume uploaded, but the previous file could not be removed automatically.)';
      }
    }

    setUploadingPct(100);
    const listRes = await resumesApi.getResumes();
    if (listRes.ok && Array.isArray(listRes.data?.resumes)) {
      syncResumesState(listRes.data.resumes);
    } else if (targetReplace) {
      const nextList = resumes.map((item) => {
        if (String(item.id) === String(targetReplace.id)) return uploadedResume;
        return makePrimary ? { ...item, is_primary: false } : item;
      });
      syncResumesState(nextList);
    } else {
      const base = makePrimary
        ? resumes.map((item) => ({ ...item, is_primary: false }))
        : [...resumes];
      syncResumesState([uploadedResume, ...base]);
    }

    setReplacingId(null);
    setShowUploadBox(false);
    setUploading(false);
    window.setTimeout(() => setUploadingPct(0), 220);

    const successText = targetReplace
      ? `Replaced resume with ${uploadedResume.file_name || file.name}.${replaceCleanupWarning}`
      : 'Resume uploaded successfully!';
    setListMessage({ text: successText, success: !replaceCleanupWarning });
    showToast(successText);
  };

  const openAddUpload = () => {
    setReplacingId(null);
    setUploadError('');
    setShowUploadBox(true);
    uploadSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const openReplaceUpload = (resume) => {
    setReplacingId(resume.id);
    setSetAsPrimary(Boolean(resume.is_primary));
    setUploadError('');
    setShowUploadBox(true);
    uploadSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSetPrimary = async (id) => {
    if (settingPrimaryId) return;
    setSettingPrimaryId(id);
    setListMessage({ text: '', success: false });

    const res = await resumesApi.setPrimaryResume(id);
    setSettingPrimaryId(null);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(res, 'Failed to update primary resume.');
      setListMessage({ text: errMsg, success: false });
      showToast(errMsg, 'error');
      return;
    }

    const nextList = resumes.map((item) => ({
      ...item,
      is_primary: String(item.id) === String(id),
    }));
    syncResumesState(nextList);
    setListMessage({ text: res.data?.message || 'Primary resume updated.', success: true });
    showToast(res.data?.message || 'Primary resume updated.');
  };

  const handlePreview = async (resume) => {
    if (!resume || previewLoadingId) return;
    setPreviewLoadingId(resume.id);
    setListMessage({ text: '', success: false });

    const res = await resumesApi.getResumeFileBlob(resume.id, { download: false });
    setPreviewLoadingId(null);

    if (!res.ok || !res.blob) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(
        res,
        'The requested resume file is unavailable on the server.'
      );
      setListMessage({ text: errMsg, success: false });
      showToast(errMsg, 'error');
      return;
    }

    revokeActivePreviewUrl();
    const url = URL.createObjectURL(res.blob);
    previewUrlRef.current = url;
    setPreviewState({
      title: `Preview · ${resume.file_name}`,
      url,
      resumeId: resume.id,
    });
    window.setTimeout(() => {
      previewSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleDownload = async (resume) => {
    if (!resume || downloadingId) return;
    setDownloadingId(resume.id);
    setListMessage({ text: '', success: false });

    const res = await resumesApi.getResumeFileBlob(resume.id, { download: true });
    setDownloadingId(null);

    if (!res.ok || !res.blob) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(
        res,
        'The requested resume file could not be downloaded from the server.'
      );
      setListMessage({ text: errMsg, success: false });
      showToast(errMsg, 'error');
      return;
    }

    const url = URL.createObjectURL(res.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = resume.file_name || 'resume.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloading ${resume.file_name}`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    const targetId = deleteTarget.id;

    setDeleting(true);
    setListMessage({ text: '', success: false });

    const res = await resumesApi.deleteResume(targetId);
    setDeleting(false);

    if (!res.ok) {
      handleExpiredSessionIfNeeded(res);
      const errMsg = extractApiError(res, 'Failed to delete resume.');
      setDeleteTarget(null);
      setListMessage({ text: errMsg, success: false });
      showToast(errMsg, 'error');
      return;
    }

    if (previewState.resumeId && String(previewState.resumeId) === String(targetId)) {
      handleClosePreview();
    }
    if (replacingId && String(replacingId) === String(targetId)) {
      setReplacingId(null);
    }

    // Re-fetch so MySQL auto-promotion of the newest remaining primary resume reflects accurately
    const listRes = await resumesApi.getResumes();
    let remaining;
    if (listRes.ok && Array.isArray(listRes.data?.resumes)) {
      remaining = listRes.data.resumes;
    } else {
      remaining = resumes.filter((item) => String(item.id) !== String(targetId));
    }

    syncResumesState(remaining);
    if (remaining.length === 0) {
      setShowUploadBox(true);
    }

    setDeleteTarget(null);
    const successText = res.data?.message || 'Resume deleted successfully.';
    setListMessage({ text: successText, success: true });
    showToast(successText);
  };

  return (
    <PublicLayout
      bodyClass="ss-page page-resume"
      title="My Resume | Skillora"
      showFooter={false}
      wrapContainer
      containerStyle={{ maxWidth: 800 }}
    >
      <div className="ss-page-head">
        <div>
          <p className="ss-eyebrow">Career Documents</p>
          <h1 className="ss-title">My Resume</h1>
          <p className="ss-subtitle">Upload, preview and manage your resume securely.</p>
        </div>
        <Link className="ss-btn secondary" to="/profile">← My Profile</Link>
      </div>

      {/* LOADING STATE */}
      {loadingResumes && (
        <section className="ss-card" id="resumeLoadingState" style={{ marginBottom: 20 }}>
          <p className="ss-subtitle" style={{ margin: 0 }}>Loading your saved resumes...</p>
        </section>
      )}

      {/* INITIAL LOAD ERROR */}
      {!loadingResumes && loadError && (
        <section className="ss-card" id="resumeLoadError" style={{ marginBottom: 20 }}>
          <p className="ss-form-message" style={{ marginBottom: 12 }} aria-live="polite">
            {loadError}
          </p>
          <button className="ss-btn small" type="button" onClick={handleRetryLoad}>
            Retry
          </button>
        </section>
      )}

      {/* UPLOAD / REPLACE AREA */}
      {!loadingResumes && !loadError && showUploadBox && (
        <section className="ss-card" id="uploadSection" ref={uploadSectionRef}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 6,
            }}
          >
            <div>
              <p className="ss-eyebrow">{replacingResume ? 'Replace resume' : 'Upload your resume'}</p>
              <h2 style={{ margin: 0, color: 'var(--skl-dark)' }}>
                {replacingResume ? `Replace ${replacingResume.file_name}` : 'Add your resume'}
              </h2>
            </div>
            {resumes.length > 0 && (
              <button
                className="ss-btn secondary small"
                type="button"
                id="hideUploadBtn"
                disabled={uploading}
                onClick={() => {
                  setShowUploadBox(false);
                  setReplacingId(null);
                  setUploadError('');
                }}
              >
                ✕ Cancel
              </button>
            )}
          </div>

          <p className="ss-subtitle" style={{ marginBottom: 20 }}>
            PDF, DOC, or DOCX · Maximum 5 MB · Stored securely on your private account.
          </p>

          <div
            className={`skl-resume-upload${isDragging ? ' dragover' : ''}`}
            id="dropZone"
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (uploading) return;
              const droppedFile = e.dataTransfer.files && e.dataTransfer.files[0];
              if (droppedFile) handleSelectedFile(droppedFile);
            }}
          >
            <div className="skl-resume-upload-icon">📄</div>
            <h3>
              {replacingResume
                ? `Drop a replacement file for ${replacingResume.file_name}`
                : 'Drag & drop your resume here'}
            </h3>
            <p>or click to browse PDF, DOC, or DOCX files</p>
            <input
              ref={fileInputRef}
              type="file"
              id="resumeFileInput"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              style={{ display: 'none' }}
              disabled={uploading}
              onChange={(e) => {
                const picked = e.target.files && e.target.files[0];
                if (picked) handleSelectedFile(picked);
                e.target.value = '';
              }}
            />
            <button
              className="ss-btn"
              type="button"
              id="browseBtn"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? 'Uploading...' : 'Browse Files'}
            </button>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 14,
              fontSize: '0.86rem',
              color: 'var(--skl-muted)',
              cursor: uploading ? 'not-allowed' : 'pointer',
            }}
          >
            <input
              type="checkbox"
              id="setAsPrimaryCheckbox"
              checked={setAsPrimary}
              disabled={uploading}
              onChange={(e) => setSetAsPrimary(e.target.checked)}
            />
            Set uploaded resume as my primary resume
          </label>

          {uploadError && (
            <p className="ss-form-message" id="uploadError" style={{ marginTop: 12 }} aria-live="polite">
              {uploadError}
            </p>
          )}

          {uploadingPct > 0 && (
            <div id="uploadProgress" style={{ marginTop: 16 }}>
              <div className="ss-progress">
                <span id="uploadProgressBar" style={{ width: `${uploadingPct}%` }} />
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--skl-muted)', marginTop: 6 }}>
                Uploading securely...
              </p>
            </div>
          )}
        </section>
      )}

      {/* RESUME LIST */}
      {!loadingResumes && !loadError && resumes.length > 0 && (
        <section
          className="ss-card"
          id="resumeInfoSection"
          style={{ marginTop: showUploadBox ? 20 : 0 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 14,
            }}
          >
            <div>
              <p className="ss-eyebrow">Your resumes</p>
              <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--skl-dark)' }}>
                Uploaded Career Documents (<span id="resumeTotalCount">{resumes.length}</span>)
              </h2>
            </div>
            <button
              className="ss-btn small"
              type="button"
              id="showUploadBtn"
              disabled={uploading}
              onClick={openAddUpload}
            >
              ＋ Upload Resume
            </button>
          </div>

          <div id="resumeList" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {resumes.map((resume) => {
              const ext = formatResumeExt(resume.file_name, resume.file_type);
              const isPdf = ext === 'PDF';
              const dateStr = resume.created_at
                ? new Date(resume.created_at).toLocaleDateString()
                : 'Uploaded';
              const isBusy =
                uploading ||
                deleting ||
                String(previewLoadingId) === String(resume.id) ||
                String(downloadingId) === String(resume.id) ||
                String(settingPrimaryId) === String(resume.id);

              return (
                <div className="skl-resume-info" key={resume.id} data-resume-id={resume.id}>
                  <div className="skl-resume-file-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h3>{resume.file_name}</h3>
                      {resume.is_primary && <span className="ss-pill">★ Primary</span>}
                    </div>
                    <span>
                      {ext} · {formatFileSize(resume.file_size)} · Uploaded {dateStr}
                    </span>
                  </div>

                  <div className="skl-resume-actions">
                    {isPdf && (
                      <button
                        className="ss-btn small"
                        type="button"
                        disabled={isBusy}
                        onClick={() => handlePreview(resume)}
                      >
                        {String(previewLoadingId) === String(resume.id)
                          ? 'Loading...'
                          : '👁 Preview'}
                      </button>
                    )}
                    <button
                      className="ss-btn secondary small"
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDownload(resume)}
                    >
                      {String(downloadingId) === String(resume.id)
                        ? 'Downloading...'
                        : '⬇ Download'}
                    </button>
                    <button
                      className="ss-btn secondary small"
                      type="button"
                      disabled={isBusy}
                      onClick={() => openReplaceUpload(resume)}
                    >
                      ↻ Replace
                    </button>
                    {!resume.is_primary && (
                      <button
                        className="ss-btn secondary small"
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSetPrimary(resume.id)}
                      >
                        {String(settingPrimaryId) === String(resume.id)
                          ? 'Updating...'
                          : '★ Set Primary'}
                      </button>
                    )}
                    <button
                      className="ss-btn danger small"
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(resume)}
                    >
                      🗑 Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {listMessage.text && (
            <p
              className={`ss-form-message${listMessage.success ? ' success' : ''}`}
              id="resumeListMsg"
              style={{ marginTop: 10 }}
              aria-live="polite"
            >
              {listMessage.text}
            </p>
          )}
        </section>
      )}

      {/* PDF PREVIEW */}
      {previewState.url && (
        <section className="ss-card" id="previewSection" ref={previewSectionRef} style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--skl-dark)' }} id="previewTitle">
              {previewState.title}
            </h2>
            <button
              className="ss-btn secondary small"
              type="button"
              id="closePreviewBtn"
              onClick={handleClosePreview}
            >
              ✕ Close
            </button>
          </div>
          <iframe
            id="resumePreviewFrame"
            className="skl-resume-preview"
            title="Resume preview"
            src={previewState.url}
          />
        </section>
      )}

      {/* PRIVACY NOTE */}
      <div
        className="ss-card"
        style={{
          marginTop: 20,
          background: 'var(--skl-softer)',
          borderColor: 'rgba(108,60,225,0.1)',
        }}
      >
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--skl-muted)' }}>
          🔒 <strong style={{ color: 'var(--skl-dark)' }}>Privacy:</strong>{' '}
          Your uploaded resumes are stored privately on your account and are never exposed on public
          profiles or accessible to other students.
        </p>
      </div>

      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Resume"
        itemName={deleteTarget?.file_name || ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
      />
    </PublicLayout>
  );
}
