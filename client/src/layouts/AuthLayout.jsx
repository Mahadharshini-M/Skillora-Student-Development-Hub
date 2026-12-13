import Toast from '../components/Toast';
import InteractiveBackground from '../components/InteractiveBackground';
import useBodyClass from '../hooks/useBodyClass';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function AuthLayout({
  children,
  bodyClass = 'page-login',
  title = 'Skillora',
  leftHeading,
  leftDescription,
  features = [],
}) {
  useBodyClass(bodyClass);
  useDocumentTitle(title);

  return (
    <>
      <InteractiveBackground bodyClass={bodyClass} />
      <div className="skl-auth-page">
        <div className="skl-auth-left">
          <div className="skl-auth-left-logo">
            <img src="/assets/images/skillora-icon.svg" alt="Skillora" style={{ width: 38, height: 38 }} />
            <span
              className="skl-wordmark"
              style={{
                color: 'var(--skl-dark)',
                WebkitTextFillColor: 'var(--skl-dark)',
                fontSize: '1.4rem',
              }}
            >
              Skillora
            </span>
          </div>
          <h2>{leftHeading}</h2>
          <p>{leftDescription}</p>
          <ul className="skl-auth-features">
            {features.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="skl-auth-right">{children}</div>
      </div>
      <Toast />
    </>
  );
}
