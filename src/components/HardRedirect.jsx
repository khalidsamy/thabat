import { useEffect } from 'react';

/**
 * Full-page redirect.
 *
 * Arriving at /dashboard through react-router's <Navigate> from the auth
 * screens left the app shell rendered but empty (no error, no requests), so a
 * returning user or a freshly signed-in user saw a blank page until a manual
 * reload. A document-level navigation always mounts the dashboard correctly,
 * so the auth hand-off uses one instead of an in-app route change.
 */
const HardRedirect = ({ to }) => {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return null;
};

export default HardRedirect;
