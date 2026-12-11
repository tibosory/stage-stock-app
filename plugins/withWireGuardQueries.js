const { withAndroidManifest } = require('@expo/config-plugins');

/** Restaure le plugin référencé par app.json (fichier absent du dépôt). Visibilité vers l’app WireGuard. */
function withWireGuardQueries(config) {
  return withAndroidManifest(config, cfg => {
    const manifest = cfg.modResults.manifest;
    if (!manifest.queries) manifest.queries = [{}];
    const q = manifest.queries[0];
    if (!q.package) q.package = [];
    const name = 'com.wireguard.android';
    if (!q.package.some(p => p.$ && p.$['android:name'] === name)) {
      q.package.push({ $: { 'android:name': name } });
    }
    return cfg;
  });
}

module.exports = withWireGuardQueries;
