import { createHash } from 'crypto';

/** MD5 « user:password:alea » — notice LAN protect mode. Node (tests). */
export function hashNtcontrolNode(user: string, password: string, alea: string): string {
  return createHash('md5').update(`${user}:${password}:${alea}`, 'utf8').digest('hex');
}
