import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ARTNET_DMX, MODELE_PT_RZ120, PORT_ARTNET, PORT_LAN_PANASONIC, PORT_PJLINK, UTILISATEUR_LAN_DEFAUT, modeleEstRz120 } from './adapters/pt-rz120/constantes';
import { LAN, parserGreetingNtcontrol, parserQpw, parserQsh, parserReponseLan, trameLan } from './adapters/pt-rz120/commandesLan';
import { PJ, parserAvmt, parserGreetingPjlink, parserPjlink, parserPowrStatut } from './adapters/pt-rz120/pjlink';
import { encoderArtDmx } from './adapters/pt-rz120/artnet';
import { envoyerUdp, nativeVideoDisponible, relacherVideo, sessionTcp } from './adapters/nativeVideo';
import { hashMd5Hex } from './lib/hashMd5';
import { V } from './copy';

export type PuissanceConfirmee = 'inconnu' | 'veille' | 'marche' | 'preparation';
export type VoletConfirme = 'inconnu' | 'ouvert' | 'ferme';
export type ModeSession = 'idle' | 'maquette' | 'rz120';

type Ctx = {
  mode: ModeSession;
  host: string;
  portLan: number;
  native: boolean;
  modeleConfirme: string | null;
  puissance: PuissanceConfirmee;
  volet: VoletConfirme;
  source: string | null;
  erreur: string | null;
  ouvrirMaquette: () => void;
  connecter: (host: string, portLan?: number, motDePasse?: string) => Promise<boolean>;
  fermer: () => void;
  commanderPuissance: (on: boolean) => Promise<void>;
  commanderVolet: (ferme: boolean) => Promise<void>;
  commanderSource: (code: string) => Promise<void>;
  commanderOptiqueLan: (axe: 'H' | 'V' | 'F' | 'Z' | 'HOME', sens?: '+' | '-') => Promise<void>;
  commanderGeometrie: (code: string) => Promise<void>;
  commanderPreset: (code: string) => Promise<void>;
  envoyerArtNet: (canaux: Parameters<typeof encoderArtDmx>[0]['canaux']) => Promise<void>;
  rafraichirEtat: () => Promise<void>;
};

const CtxR = createContext<Ctx | null>(null);

export function VideoProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ModeSession>('idle');
  const [host, setHost] = useState('');
  const [portLan, setPortLan] = useState(PORT_LAN_PANASONIC);
  const [motDePasse, setMotDePasse] = useState('');
  const [modeleConfirme, setModeleConfirme] = useState<string | null>(null);
  const [puissance, setPuissance] = useState<PuissanceConfirmee>('inconnu');
  const [volet, setVolet] = useState<VoletConfirme>('inconnu');
  const [source, setSource] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const native = nativeVideoDisponible();

  const resetEtat = () => {
    setModeleConfirme(null);
    setPuissance('inconnu');
    setVolet('inconnu');
    setSource(null);
  };

  const envoyerLan = useCallback(
    async (cmd: string, h = host, p = portLan, pass = motDePasse) => {
      const { reply } = await sessionTcp(h, p, async greeting => {
        const nt = parserGreetingNtcontrol(greeting);
        let hash: string | undefined;
        if (nt?.mode === 1) {
          if (!nt.alea) throw new Error('NTCONTROL 1 sans aléa');
          hash = await hashMd5Hex(`${UTILISATEUR_LAN_DEFAUT}:${pass}:${nt.alea}`);
        }
        return trameLan(cmd, hash);
      });
      return parserReponseLan(reply);
    },
    [host, motDePasse, portLan]
  );

  const envoyerPjlink = useCallback(
    async (trame: string, h = host) => {
      const { greeting, reply } = await sessionTcp(h, PORT_PJLINK, g => {
        const auth = parserGreetingPjlink(g);
        if (auth?.auth) throw new Error('PJLink protégé — mot de passe web requis (non géré ici).');
        return trame;
      });
      return parserPjlink(reply);
    },
    [host]
  );

  const connecter = useCallback(
    async (ip: string, port = PORT_LAN_PANASONIC, pass = '') => {
      setErreur(null);
      resetEtat();
      let nom = '';
      try {
        const inf = await envoyerPjlink(PJ.queryInf2, ip);
        nom = inf?.ok ? inf.data : '';
      } catch (e) {
        setErreur(e instanceof Error ? e.message : String(e));
      }
      if (nom && !modeleEstRz120(nom)) {
        setErreur(V.refuseModele);
        setMode('idle');
        return false;
      }
      if (nom) setModeleConfirme(nom.replace(/\s+/g, ' ').trim() || MODELE_PT_RZ120);
      setHost(ip.trim());
      setPortLan(port);
      setMotDePasse(pass);
      let vu = false;
      try {
        const powr = await envoyerPjlink(PJ.queryPowr, ip);
        if (powr?.ok) {
          const st = parserPowrStatut(powr.data);
          if (st) {
            setPuissance(st);
            vu = true;
          }
        }
        const av = await envoyerPjlink(PJ.queryAvmt, ip);
        if (av?.ok) {
          const vo = parserAvmt(av.data);
          if (vo) {
            setVolet(vo);
            vu = true;
          }
        }
      } catch {
        /* LAN ci-dessous */
      }
      try {
        const qpw = await envoyerLan(LAN.queryPuissance, ip, port, pass);
        if (qpw.ok) {
          const st = parserQpw(qpw.corps);
          if (st) {
            setPuissance(st);
            vu = true;
          }
        }
      } catch {
        /* PJLink déjà tenté */
      }
      if (!vu && !nom) {
        setMode('idle');
        setErreur(V.inconnu);
        return false;
      }
      setMode('rz120');
      return true;
    },
    [envoyerLan, envoyerPjlink]
  );

  const rafraichirEtat = useCallback(async () => {
    if (mode !== 'rz120') return;
    const powr = await envoyerPjlink(PJ.queryPowr);
    if (powr?.ok) {
      const st = parserPowrStatut(powr.data);
      if (st) setPuissance(st);
    }
    const av = await envoyerPjlink(PJ.queryAvmt);
    if (av?.ok) {
      const vo = parserAvmt(av.data);
      if (vo) setVolet(vo);
    }
    const qin = await envoyerLan(LAN.querySource);
    if (qin.ok) setSource(qin.corps);
    const qsh = await envoyerLan(LAN.queryVolet);
    if (qsh.ok) {
      const vo = parserQsh(qsh.corps);
      if (vo) setVolet(vo);
    }
  }, [envoyerLan, envoyerPjlink, mode]);

  const commanderPuissance = useCallback(
    async (on: boolean) => {
      if (mode !== 'rz120') return;
      await envoyerLan(on ? LAN.puissanceOn : LAN.puissanceOff);
      await envoyerPjlink(on ? PJ.powrOn : PJ.powrOff);
      setPuissance('inconnu');
      await rafraichirEtat();
    },
    [envoyerLan, envoyerPjlink, mode, rafraichirEtat]
  );

  const commanderVolet = useCallback(
    async (ferme: boolean) => {
      if (mode !== 'rz120') return;
      await envoyerLan(ferme ? LAN.voletFerme : LAN.voletOuvert);
      await envoyerPjlink(ferme ? PJ.avmtFerme : PJ.avmtOuvert);
      setVolet('inconnu');
      await rafraichirEtat();
    },
    [envoyerLan, envoyerPjlink, mode, rafraichirEtat]
  );

  const commanderSource = useCallback(
    async (code: string) => {
      if (mode !== 'rz120') return;
      await envoyerLan(LAN.source(code));
      setSource(null);
      await rafraichirEtat();
    },
    [envoyerLan, mode, rafraichirEtat]
  );

  const commanderOptiqueLan = useCallback(
    async (axe: 'H' | 'V' | 'F' | 'Z' | 'HOME', sens: '+' | '-' = '+') => {
      if (mode !== 'rz120') return;
      if (axe === 'HOME') await envoyerLan(LAN.lensHome);
      else if (axe === 'H') await envoyerLan(LAN.lensH(sens, 'normal'));
      else if (axe === 'V') await envoyerLan(LAN.lensV(sens, 'normal'));
      else if (axe === 'F') await envoyerLan(LAN.lensFocus(sens, 'normal'));
      else await envoyerLan(LAN.lensZoom(sens, 'normal'));
    },
    [envoyerLan, mode]
  );

  const commanderGeometrie = useCallback(
    async (code: string) => {
      if (mode !== 'rz120') return;
      await envoyerLan(LAN.geometrie(code));
    },
    [envoyerLan, mode]
  );

  const commanderPreset = useCallback(
    async (code: string) => {
      if (mode !== 'rz120') return;
      await envoyerLan(LAN.presetImage(code));
    },
    [envoyerLan, mode]
  );

  const envoyerArtNetFn = useCallback(
    async (canaux: Parameters<typeof encoderArtDmx>[0]['canaux']) => {
      if (mode !== 'rz120') return;
      const pkt = encoderArtDmx({ universe: 0, start: 1, canaux });
      await envoyerUdp(host, PORT_ARTNET, pkt);
    },
    [host, mode]
  );

  const value = useMemo<Ctx>(
    () => ({
      mode,
      host,
      portLan,
      native,
      modeleConfirme,
      puissance,
      volet,
      source,
      erreur,
      ouvrirMaquette: () => {
        resetEtat();
        setMode('maquette');
        setErreur(null);
      },
      connecter,
      fermer: () => {
        relacherVideo();
        setMode('idle');
        resetEtat();
      },
      commanderPuissance,
      commanderVolet,
      commanderSource,
      commanderOptiqueLan,
      commanderGeometrie,
      commanderPreset,
      envoyerArtNet: envoyerArtNetFn,
      rafraichirEtat,
    }),
    [
      commanderGeometrie,
      commanderOptiqueLan,
      commanderPreset,
      commanderPuissance,
      commanderSource,
      commanderVolet,
      connecter,
      envoyerArtNetFn,
      erreur,
      host,
      mode,
      modeleConfirme,
      native,
      portLan,
      puissance,
      rafraichirEtat,
      source,
      volet,
    ]
  );

  return <CtxR.Provider value={value}>{children}</CtxR.Provider>;
}

export function useVideo() {
  const c = useContext(CtxR);
  if (!c) throw new Error('useVideo hors VideoProvider');
  return c;
}

export { ARTNET_DMX };
