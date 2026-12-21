/** True when the connection string points at a Neon host (*.neon.tech). */
export function isNeonUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'neon.tech' || host.endsWith('.neon.tech');
  } catch {
    return false;
  }
}
