export default function Modal({ isOpen, title, onClose, maxWidth, children }) {
  if (!isOpen) return null;

  return (
    <div
      className="skl-modal-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="skl-modal" style={maxWidth ? { maxWidth } : undefined}>
        <div className="skl-modal-header">
          <h3>{title}</h3>
          <button
            type="button"
            className="skl-modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="skl-modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({
  isOpen,
  title,
  itemName,
  onConfirm,
  onCancel,
  onClose,
  loading = false,
}) {
  const handleClose = () => {
    if (loading) return;
    if (onCancel) onCancel();
    else if (onClose) onClose();
  };

  return (
    <Modal isOpen={isOpen} title={title} onClose={handleClose} maxWidth={400}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🗑️</div>
        <p style={{ color: 'var(--skl-muted)', fontSize: '0.95rem' }}>
          Are you sure you want to delete <strong>{itemName}</strong>? This cannot be undone.
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <button
            type="button"
            className="ss-btn danger"
            disabled={loading}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={onConfirm}
          >
            {loading ? 'Deleting...' : 'Yes, delete'}
          </button>
          <button
            type="button"
            className="ss-btn secondary"
            disabled={loading}
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={handleClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
}
