const { withAppBuildGradle } = require('@expo/config-plugins');

const MARQUEUR = 'CATTRACK_RELEASE_STORE_FILE';

const PREAMBULE = `
// Signature release : clé hors dépôt. Noms seuls, aucune valeur. Voir .env.signing.example.
def cattrackReleaseStore = System.getenv("CATTRACK_RELEASE_STORE_FILE")
def cattrackReleaseStorePassword = System.getenv("CATTRACK_RELEASE_STORE_PASSWORD")
def cattrackReleaseKeyAlias = System.getenv("CATTRACK_RELEASE_KEY_ALIAS")
def cattrackReleaseKeyPassword = System.getenv("CATTRACK_RELEASE_KEY_PASSWORD")
def cattrackReleaseManquants = []
if (!cattrackReleaseStore) cattrackReleaseManquants << "CATTRACK_RELEASE_STORE_FILE"
if (!cattrackReleaseStorePassword) cattrackReleaseManquants << "CATTRACK_RELEASE_STORE_PASSWORD"
if (!cattrackReleaseKeyAlias) cattrackReleaseManquants << "CATTRACK_RELEASE_KEY_ALIAS"
if (!cattrackReleaseKeyPassword) cattrackReleaseManquants << "CATTRACK_RELEASE_KEY_PASSWORD"
def cattrackReleaseFichier = null
if (cattrackReleaseStore) {
    def candidat = new File(cattrackReleaseStore)
    if (!candidat.isFile()) {
        cattrackReleaseManquants << "CATTRACK_RELEASE_STORE_FILE (fichier absent)"
    } else {
        cattrackReleaseFichier = candidat
    }
}
def cattrackReleasePret = cattrackReleaseManquants.isEmpty()
def cattrackTachesDemandees = gradle.startParameter.taskNames.collect { it.toLowerCase() }
if (cattrackTachesDemandees.any { it.contains("release") } && !cattrackReleasePret) {
    throw new GradleException(
        "Compilation release arrêtée. Clé de production incomplète : " +
        cattrackReleaseManquants.join(", ") +
        ". Le certificat Android Debug n'est pas utilisé. Aucun mot de passe n'est affiché."
    )
}

`;

const BLOC_RELEASE_SIGNING = `        release {
            if (cattrackReleasePret) {
                storeFile cattrackReleaseFichier
                storePassword cattrackReleaseStorePassword
                keyAlias cattrackReleaseKeyAlias
                keyPassword cattrackReleaseKeyPassword
            }
        }
`;

const GARDE = `
gradle.taskGraph.whenReady { graph ->
    def lanceRelease = graph.allTasks.any { it.name.contains("Release") }
    if (!lanceRelease) {
        return
    }
    def signature = android.buildTypes.release.signingConfig
    if (!cattrackReleasePret || signature == null || signature.name != "release") {
        def detail = cattrackReleaseManquants.isEmpty()
            ? "la signature release n'est pas la clé de production"
            : cattrackReleaseManquants.join(", ")
        throw new GradleException(
            "Compilation release arrêtée. Clé de production incomplète : " + detail +
            ". Le certificat Android Debug n'est pas utilisé. Aucun mot de passe n'est affiché."
        )
    }
}
`;

/** Réapplique la signature release après un prebuild Expo, qui régénère android/. */
function appliquerSignatureRelease(contents) {
  const crlf = contents.includes('\r\n');
  const texte = contents.replace(/\r\n/g, '\n');
  if (texte.includes(MARQUEUR)) return contents;
  const resultat = appliquerSignatureReleaseLf(texte);
  return crlf ? resultat.replace(/\n/g, '\r\n') : resultat;
}

function appliquerSignatureReleaseLf(contents) {
  const ancreAndroid = 'android {\n';
  const ancreDebug = `            keyPassword 'android'\n        }\n    }\n    buildTypes {`;
  const ancreRelease = `        release {\n            // Caution! In production, you need to generate your own keystore file.\n            // see https://reactnative.dev/docs/signed-apk-android.\n            signingConfig signingConfigs.debug`;
  if (!contents.includes(ancreAndroid) || !contents.includes(ancreDebug) || !contents.includes(ancreRelease)) {
    throw new Error(
      "Bloc release introuvable. La signature debug n'a pas été retirée automatiquement.",
    );
  }
  let suivant = contents.replace(ancreAndroid, `${PREAMBULE}android {\n`);
  suivant = suivant.replace(
    ancreDebug,
    `            keyPassword 'android'\n        }\n${BLOC_RELEASE_SIGNING}    }\n    buildTypes {`,
  );
  suivant = suivant.replace(
    ancreRelease,
    `        release {\n            // Clé de production uniquement. Jamais signingConfigs.debug.\n            if (cattrackReleasePret) {\n                signingConfig signingConfigs.release\n            }`,
  );
  if (suivant.includes('signingConfig signingConfigs.debug') && suivant.includes('Jamais signingConfigs.debug') === false) {
    throw new Error('La signature debug est encore branchée sur la release.');
  }
  if (!suivant.includes('gradle.taskGraph.whenReady')) {
    suivant += GARDE;
  }
  return suivant;
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language && cfg.modResults.language !== 'groovy') {
      throw new Error('android/app/build.gradle doit rester en Groovy pour la signature release.');
    }
    cfg.modResults.contents = appliquerSignatureRelease(cfg.modResults.contents);
    return cfg;
  });
}

withReleaseSigning.appliquerSignatureRelease = appliquerSignatureRelease;
module.exports = withReleaseSigning;
