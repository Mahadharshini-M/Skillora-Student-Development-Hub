import { useAuth } from '../context/AuthContext';

export default function Toast() {
  const { toastMessage, toastVisible } = useAuth();

  return (
    <div
      className={`ss-toast${toastVisible ? ' show' : ''}`}
      id="ssToast"
      role="status"
      aria-live="polite"
    >
      {toastMessage}
    </div>
  );
}
