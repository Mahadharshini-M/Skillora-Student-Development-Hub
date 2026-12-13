import { useEffect } from 'react';

/**
 * Updates the browser tab title for the active route.
 */
export default function useDocumentTitle(title) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }
  }, [title]);
}
