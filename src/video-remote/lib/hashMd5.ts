/** MD5 via expo-crypto (Hermes n’a pas le module Node « crypto »). */
export async function hashMd5Hex(texte: string): Promise<string> {
  const Crypto = require('expo-crypto') as {
    digestStringAsync: (alg: string, v: string) => Promise<string>;
    CryptoDigestAlgorithm: { MD5: string };
  };
  return (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, texte)).toLowerCase();
}
