import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Toast from '../components/Toast';
import InteractiveBackground from '../components/InteractiveBackground';
import useBodyClass from '../hooks/useBodyClass';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function PublicLayout({
  children,
  bodyClass = 'ss-page',
  title = 'Skillora | Learn • Practice • Grow',
  showFooter = true,
  wrapContainer = false,
  containerStyle = undefined,
}) {
  useBodyClass(bodyClass);
  useDocumentTitle(title);

  return (
    <>
      <InteractiveBackground bodyClass={bodyClass} />
      <Navbar />
      {wrapContainer ? (
        <main className="ss-main">
          <div className="ss-container" style={containerStyle}>{children}</div>
        </main>
      ) : (
        children
      )}
      {showFooter && <Footer variant="public" />}
      <Toast />
    </>
  );
}
