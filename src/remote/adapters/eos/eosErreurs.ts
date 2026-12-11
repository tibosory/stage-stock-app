export function messageErreurOsc(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const m = raw.toLowerCase();
  if (m.includes('native') || m.includes('expo go') || m.includes('compilation')) {
    return 'Le connecteur TCP n’est pas dans cette compilation. Il faut l’application CatTrack installée (pas Expo Go).';
  }
  if (m.includes('econnrefused') || m.includes('refus') || m.includes('connection refused')) {
    return 'La console refuse la connexion (port 3037). Vérifiez Third Party OSC sur l’interface lumière.';
  }
  if (m.includes('etimedout') || m.includes('timeout') || m.includes('timed out')) {
    return 'Pas de réponse OSC. Vérifiez l’adresse IP et le Wi‑Fi de régie.';
  }
  if (m.includes('enotfound') || m.includes('network is unreachable') || m.includes('ehostunreach')) {
    return 'La console est injoignable sur ce réseau.';
  }
  if (m.includes('slip') || m.includes('illisible') || m.includes('osc')) {
    return 'Réponse de la console illisible.';
  }
  if (m.includes('abort') || m.includes('annul')) {
    return 'Connexion annulée.';
  }
  return raw || 'La liaison OSC a échoué.';
}
