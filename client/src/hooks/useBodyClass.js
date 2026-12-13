import { useEffect } from 'react';

/**
 * Applies route-specific body classes expected by style.css and skillora.css
 * (for example, "ss-page page-home" or "dashboard-page page-projects").
 */
export default function useBodyClass(classNames) {
  useEffect(() => {
    const classes = String(classNames || '')
      .split(/\s+/)
      .filter(Boolean);

    classes.forEach((cls) => document.body.classList.add(cls));

    return () => {
      classes.forEach((cls) => document.body.classList.remove(cls));
    };
  }, [classNames]);
}
