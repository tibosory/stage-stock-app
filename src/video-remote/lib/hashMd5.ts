export async function hashMd5Hex(texte: string): Promise<string> {
  try {
    const Crypto = require('expo-crypto') as {
      digestStringAsync: (alg: string, v: string) => Promise<string>;
      CryptoDigestAlgorithm: { MD5: string };
    };
    return (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, texte)).toLowerCase();
  } catch {
    const { createHash } = require('crypto') as typeof import('crypto');
    return createHash('md5').update(texte, 'utf8').digest('hex');
  }
}
