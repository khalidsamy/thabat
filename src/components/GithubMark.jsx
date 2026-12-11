import React from 'react';

/**
 * The GitHub mark, inline. lucide-react dropped its brand icons, and one small
 * path is cheaper than a dependency for a single credit link.
 */
const GithubMark = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-2.92-.88-2.92-2.53 0-.72.26-1.31.68-1.77-.07-.17-.29-.85.06-1.77 0 0 .54-.17 1.77.68a5.9 5.9 0 0 1 1.61-.22c.55 0 1.1.07 1.61.22 1.23-.85 1.77-.68 1.77-.68.35.92.13 1.6.06 1.77.42.46.68 1.05.68 1.77 0 1.66-1.15 2.33-2.93 2.53.3.26.56.76.56 1.54 0 1.11-.01 2.01-.01 2.28 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
);

export default GithubMark;
