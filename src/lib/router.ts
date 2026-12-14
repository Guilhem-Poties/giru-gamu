import { useEffect, useState } from 'react';

/**
 * Hash routing (`#/party/room`) so the app runs from any static host without
 * rewrite rules, and so a QR code can point straight at `#/join/ABCD`.
 */
function read(): string {
  const path = window.location.hash.replace(/^#/, '');
  return path.startsWith('/') ? path : '/' + path;
}

export function useRoute(): { path: string; segments: string[] } {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const onChange = () => setPath(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return { path, segments: path.split('/').filter(Boolean) };
}

export function navigate(path: string, { replace = false } = {}): void {
  const url = `${window.location.pathname}${window.location.search}#${path}`;
  if (replace) {
    window.history.replaceState(null, '', url);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    window.location.hash = path;
  }
}

/** The full URL that opens the join screen for a room, used in the QR code. */
export function joinUrl(code: string): string {
  return `${window.location.origin}${window.location.pathname}#/join/${code}`;
}

/** What to tell people to type: host + path, without protocol or trailing slash. */
export function siteLabel(): string {
  return `${window.location.host}${window.location.pathname}`.replace(/\/(index\.html)?$/, '');
}
