import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import * as Network from 'expo-network';
import { creerClientYamaha, P, type YamahaClient } from './adapters/yamaha-dm7/client';
import { PORT_OSC_DM7 } from './adapters/yamaha-dm7/adresses';
import {
  decrireReseauNatif,
  ecouterWifiPerdu,
  nativeUdpDisponible,
  ouvrirUdp,
  poserOrientationMix,
  relacherDoubleReseau,
  tenirDoubleReseau,
  type UdpSession,
} from './adapters/nativeUdp';
import { dcaInitiaux, mixInitiaux, voiesInitiales } from './etatInitial';
import { creerDebounce } from './lib/debounce';
import { peutEnvoyerCommandes } from './lib/fileCommandes';
import { snapshotDepuisNetInfo, type SnapshotReseau } from './lib/reseau';
import type { ConsoleMemorisee, DcaLocal, MixLocal, OscEtatAudio, SessionAudio, VoieLocale } from './types';

const RESEAU_VIDE: SnapshotReseau = {
  internet: 'inconnu',
  wifiLocal: 'inconnu',
  typeTransport: 'inconnu',
  ssid: null,
  ipTerminal: null,
  vpn: false,
  wifiSocketLie: false,
  cellulaireTenu: false,
};

const OSC_IDLE: OscEtatAudio = { phase: 'idle', erreur: null, paquetsRecus: 0, dernierEnvoi: null };
const SESSION_IDLE: SessionAudio = { mode: 'idle', host: '', port: PORT_OSC_DM7, label: '', openedAt: null };

type Ctx = {
  session: SessionAudio;
  reseau: SnapshotReseau;
  osc: OscEtatAudio;
  nativeUdp: boolean;
  voies: VoieLocale[];
  mixs: MixLocal[];
  dcas: DcaLocal[];
  busMonitor: number;
  voieSel: number;
  consoles: ConsoleMemorisee[];
  ouvrirMaquette: (host: string) => void;
  connecterDm7: (host: string, port?: number) => Promise<void>;
  annulerConnexion: () => void;
  fermerSession: () => void;
  memoriser: (c: ConsoleMemorisee) => void;
  setBusMonitor: (n: number) => void;
  commanderFaderVoie: (n: number, entier: number) => void;
  commanderOnVoie: (n: number, on: boolean) => void;
  commanderPanVoie: (n: number, pan: number) => void;
  commanderHaVoie: (n: number, entier: number) => void;
  commanderFaderMix: (n: number, entier: number) => void;
  commanderOnMix: (n: number, on: boolean) => void;
  commanderDepart: (voie: number, mix: number, entier: number) => void;
  commanderDepartOn: (voie: number, mix: number, on: boolean) => void;
  commanderDepartPre: (voie: number, mix: number, pre: boolean) => void;
  commanderDepartPan: (voie: number, mix: number, pan: number) => void;
  commanderFaderDca: (n: number, entier: number) => void;
  commanderOnDca: (n: number, on: boolean) => void;
  commanderPeqOn: (voie: number, on: boolean) => void;
  commanderPeqBande: (voie: number, bande: number, kind: 'freq' | 'gain' | 'q', entier: number) => void;
  commanderPeqShelf: (voie: number, shelf: 'hi' | 'lo', on: boolean) => void;
  commanderPeqBypass: (voie: number, bande: number, on: boolean) => void;
  commanderCueVoie: (n: number, on: boolean) => void;
  commanderScene: (numero: number) => Promise<void>;
  commanderScenePas: (dir: 1 | -1) => Promise<void>;
  setVoieSel: (n: number) => void;
};

const AudioCtx = createContext<Ctx | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionAudio>(SESSION_IDLE);
  const [reseau, setReseau] = useState<SnapshotReseau>(RESEAU_VIDE);
  const [osc, setOsc] = useState<OscEtatAudio>(OSC_IDLE);
  const [voies, setVoies] = useState<VoieLocale[]>(voiesInitiales);
  const [mixs, setMixs] = useState<MixLocal[]>(mixInitiaux);
  const [dcas, setDcas] = useState<DcaLocal[]>(dcaInitiaux);
  const [busMonitor, setBusMonitor] = useState(1);
  const [voieSel, setVoieSel] = useState(1);
  const [consoles, setConsoles] = useState<ConsoleMemorisee[]>([]);
  const [nativeUdp] = useState(() => nativeUdpDisponible());

  const udpRef = useRef<UdpSession | null>(null);
  const clientRef = useRef<YamahaClient | null>(null);
  const sessionRef = useRef(session);
  const oscRef = useRef(osc);
  sessionRef.current = session;
  oscRef.current = osc;

  const peutEnvoyer = useCallback(() => {
    return peutEnvoyerCommandes(sessionRef.current.mode, oscRef.current.phase);
  }, []);

  const debFader = useRef(
    creerDebounce<{ n: number; v: number }>(40, ({ n, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.inchFader, n, v).catch(() => undefined);
    })
  );
  const debPan = useRef(
    creerDebounce<{ n: number; v: number }>(40, ({ n, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.inchPan, n, v).catch(() => undefined);
    })
  );
  const debHa = useRef(
    creerDebounce<{ n: number; v: number }>(40, ({ n, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.inchHa, n, v).catch(() => undefined);
    })
  );
  const debMix = useRef(
    creerDebounce<{ n: number; v: number }>(40, ({ n, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.mixFader, n, v).catch(() => undefined);
    })
  );
  const debDca = useRef(
    creerDebounce<{ n: number; v: number }>(40, ({ n, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.dcaFader, n, v).catch(() => undefined);
    })
  );
  const debDep = useRef(
    creerDebounce<{ voie: number; mix: number; v: number }>(40, ({ voie, mix, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.inchToMixLevel, voie, v, mix).catch(() => undefined);
    })
  );
  const debDepPan = useRef(
    creerDebounce<{ voie: number; mix: number; v: number }>(40, ({ voie, mix, v }) => {
      if (!peutEnvoyer()) return;
      void clientRef.current?.setInt(P.inchToMixPan, voie, v, mix).catch(() => undefined);
    })
  );
  const debPeq = useRef(
    creerDebounce<{ voie: number; bande: number; kind: 'freq' | 'gain' | 'q'; v: number }>(40, p => {
      if (!peutEnvoyer()) return;
      const id = p.kind === 'freq' ? P.inchPeqFreq : p.kind === 'gain' ? P.inchPeqGain : P.inchPeqQ;
      void clientRef.current?.setInt(id, p.voie, p.v, p.bande).catch(() => undefined);
    })
  );

  const annulerDebounces = useCallback(() => {
    debFader.current.cancel();
    debPan.current.cancel();
    debHa.current.cancel();
    debMix.current.cancel();
    debDca.current.cancel();
    debDep.current.cancel();
    debDepPan.current.cancel();
    debPeq.current.cancel();
  }, []);

  const fermerUdp = useCallback(() => {
    clientRef.current = null;
    udpRef.current?.fermer();
    udpRef.current = null;
  }, []);

  useEffect(() => {
    let live = true;
    let ip: string | null = null;
    tenirDoubleReseau();
    const apply = (state: Parameters<typeof snapshotDepuisNetInfo>[0]) => {
      if (live) setReseau(snapshotDepuisNetInfo(state, ip, decrireReseauNatif()));
    };
    void NetInfo.fetch().then(apply);
    void Network.getIpAddressAsync()
      .then(v => {
        ip = v || null;
        return NetInfo.fetch();
      })
      .then(apply)
      .catch(() => undefined);
    const unsub = NetInfo.addEventListener(s => apply(s));
    const unsubWifi = ecouterWifiPerdu(() => {
      if (sessionRef.current.mode !== 'dm7') return;
      annulerDebounces();
      fermerUdp();
      setOsc(s => ({
        ...s,
        phase: 'perdu',
        erreur: 'Wi‑Fi de régie perdu. Aucune commande n’a été renvoyée.',
      }));
      setSession(s => ({ ...s, mode: 'idle' }));
    });
    return () => {
      live = false;
      unsub();
      unsubWifi();
      relacherDoubleReseau();
      annulerDebounces();
      poserOrientationMix('portrait');
      fermerUdp();
    };
  }, [annulerDebounces, fermerUdp]);

  const fermerSession = useCallback(() => {
    annulerDebounces();
    fermerUdp();
    poserOrientationMix('portrait');
    setOsc(OSC_IDLE);
    setSession(SESSION_IDLE);
    setVoies(voiesInitiales());
    setMixs(mixInitiaux());
    setDcas(dcaInitiaux());
  }, [annulerDebounces, fermerUdp]);

  const ouvrirMaquette = useCallback((host: string) => {
    fermerUdp();
    setOsc(OSC_IDLE);
    setSession({ mode: 'maquette', host, port: PORT_OSC_DM7, label: host, openedAt: Date.now() });
  }, [fermerUdp]);

  const connecterDm7 = useCallback(
    async (host: string, port = PORT_OSC_DM7) => {
      annulerDebounces();
      fermerUdp();
      setOsc({ phase: 'connexion', erreur: null, paquetsRecus: 0, dernierEnvoi: null });
      try {
        const udp = await ouvrirUdp({
          onPacket() {
            setOsc(s => ({
              ...s,
              phase: s.phase === 'perdu' || s.phase === 'erreur' ? s.phase : 'pret',
              paquetsRecus: s.paquetsRecus + 1,
            }));
          },
          onClosed() {
            if (sessionRef.current.mode !== 'dm7') return;
            annulerDebounces();
            setOsc(s => ({ ...s, phase: 'perdu', erreur: s.erreur ?? Aperte() }));
            setSession(s => ({ ...s, mode: 'idle' }));
            clientRef.current = null;
            udpRef.current = null;
          },
        });
        udpRef.current = udp;
        clientRef.current = creerClientYamaha(udp, host, port, () => {
          setOsc(s => ({ ...s, dernierEnvoi: Date.now() }));
        });
        setSession({ mode: 'dm7', host, port, label: `Yamaha DM7 · ${host}`, openedAt: Date.now() });
        setOsc({
          phase: 'ouvert',
          erreur: null,
          paquetsRecus: 0,
          dernierEnvoi: null,
        });
      } catch (e) {
        fermerUdp();
        setSession(SESSION_IDLE);
        setOsc({
          phase: 'erreur',
          erreur: e instanceof Error ? e.message : 'Ouverture UDP impossible.',
          paquetsRecus: 0,
          dernierEnvoi: null,
        });
        throw e;
      }
    },
    [annulerDebounces, fermerUdp]
  );

  const annulerConnexion = useCallback(() => {
    annulerDebounces();
    fermerUdp();
    setOsc(OSC_IDLE);
    setSession(SESSION_IDLE);
  }, [annulerDebounces, fermerUdp]);

  const commanderFaderVoie = useCallback((n: number, entier: number) => {
    setVoies(list => list.map(v => (v.n === n ? { ...v, fader: entier } : v)));
    if (peutEnvoyer()) debFader.current.push({ n, v: entier });
  }, [peutEnvoyer]);

  const commanderOnVoie = useCallback((n: number, on: boolean) => {
    setVoies(list => list.map(v => (v.n === n ? { ...v, on } : v)));
    if (peutEnvoyer()) void clientRef.current?.setInt(P.inchOn, n, on ? 1 : 0).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderPanVoie = useCallback((n: number, pan: number) => {
    setVoies(list => list.map(v => (v.n === n ? { ...v, pan } : v)));
    if (peutEnvoyer()) debPan.current.push({ n, v: pan });
  }, [peutEnvoyer]);

  const commanderHaVoie = useCallback((n: number, entier: number) => {
    setVoies(list => list.map(v => (v.n === n ? { ...v, ha: entier } : v)));
    if (peutEnvoyer()) debHa.current.push({ n, v: entier });
  }, [peutEnvoyer]);

  const commanderFaderMix = useCallback((n: number, entier: number) => {
    setMixs(list => list.map(v => (v.n === n ? { ...v, fader: entier } : v)));
    if (peutEnvoyer()) debMix.current.push({ n, v: entier });
  }, [peutEnvoyer]);

  const commanderOnMix = useCallback((n: number, on: boolean) => {
    setMixs(list => list.map(v => (v.n === n ? { ...v, on } : v)));
    if (peutEnvoyer()) void clientRef.current?.setInt(P.mixOn, n, on ? 1 : 0).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderDepart = useCallback((voie: number, mix: number, entier: number) => {
    if (peutEnvoyer()) debDep.current.push({ voie, mix, v: entier });
  }, [peutEnvoyer]);

  const commanderDepartOn = useCallback((voie: number, mix: number, on: boolean) => {
    if (peutEnvoyer()) void clientRef.current?.setInt(P.inchToMixOn, voie, on ? 1 : 0, mix).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderDepartPre = useCallback((voie: number, mix: number, pre: boolean) => {
    if (peutEnvoyer()) void clientRef.current?.setInt(P.inchToMixPrePost, voie, pre ? 1 : 0, mix).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderDepartPan = useCallback((voie: number, mix: number, pan: number) => {
    if (peutEnvoyer()) debDepPan.current.push({ voie, mix, v: pan });
  }, [peutEnvoyer]);

  const commanderFaderDca = useCallback((n: number, entier: number) => {
    setDcas(list => list.map(v => (v.n === n ? { ...v, fader: entier } : v)));
    if (peutEnvoyer()) debDca.current.push({ n, v: entier });
  }, [peutEnvoyer]);

  const commanderOnDca = useCallback((n: number, on: boolean) => {
    setDcas(list => list.map(v => (v.n === n ? { ...v, on } : v)));
    if (peutEnvoyer()) void clientRef.current?.setInt(P.dcaOn, n, on ? 1 : 0).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderCueVoie = useCallback((n: number, on: boolean) => {
    setVoies(list => list.map(v => (v.n === n ? { ...v, cue: on } : v)));
    if (peutEnvoyer()) void clientRef.current?.setInt(P.inchCue, n, on ? 1 : 0).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderPeqOn = useCallback((voie: number, on: boolean) => {
    if (peutEnvoyer()) void clientRef.current?.setInt(P.inchPeqOn, voie, on ? 1 : 0).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderPeqShelf = useCallback((voie: number, shelf: 'hi' | 'lo', on: boolean) => {
    if (!peutEnvoyer()) return;
    const id = shelf === 'hi' ? P.inchPeqHighShelf : P.inchPeqLowShelf;
    void clientRef.current?.setInt(id, voie, on ? 1 : 0).catch(() => undefined);
  }, [peutEnvoyer]);

  const commanderPeqBypass = useCallback((voie: number, bande: number, on: boolean) => {
    if (peutEnvoyer()) {
      void clientRef.current?.setInt(P.inchPeqBypass, voie, on ? 1 : 0, bande).catch(() => undefined);
    }
  }, [peutEnvoyer]);

  const commanderPeqBande = useCallback(
    (voie: number, bande: number, kind: 'freq' | 'gain' | 'q', entier: number) => {
      if (peutEnvoyer()) debPeq.current.push({ voie, bande, kind, v: entier });
    },
    [peutEnvoyer]
  );

  const commanderScene = useCallback(async (numero: number) => {
    if (!peutEnvoyer()) return;
    await clientRef.current?.rappelScene('scene_a', numero);
  }, [peutEnvoyer]);

  const commanderScenePas = useCallback(async (dir: 1 | -1) => {
    if (!peutEnvoyer()) return;
    await clientRef.current?.event(dir > 0 ? 'RecallInc' : 'RecallDec');
  }, [peutEnvoyer]);

  const value = useMemo<Ctx>(
    () => ({
      session,
      reseau,
      osc,
      nativeUdp,
      voies,
      mixs,
      dcas,
      busMonitor,
      voieSel,
      consoles,
      ouvrirMaquette,
      connecterDm7,
      annulerConnexion,
      fermerSession,
      memoriser: c => setConsoles(list => [c, ...list.filter(x => x.host !== c.host)].slice(0, 8)),
      setBusMonitor,
      setVoieSel,
      commanderFaderVoie,
      commanderOnVoie,
      commanderPanVoie,
      commanderHaVoie,
      commanderFaderMix,
      commanderOnMix,
      commanderDepart,
      commanderDepartOn,
      commanderDepartPre,
      commanderDepartPan,
      commanderFaderDca,
      commanderOnDca,
      commanderPeqOn,
      commanderPeqBande,
      commanderPeqShelf,
      commanderPeqBypass,
      commanderCueVoie,
      commanderScene,
      commanderScenePas,
    }),
    [
      session,
      reseau,
      osc,
      nativeUdp,
      voies,
      mixs,
      dcas,
      busMonitor,
      voieSel,
      consoles,
      ouvrirMaquette,
      connecterDm7,
      annulerConnexion,
      fermerSession,
      commanderFaderVoie,
      commanderOnVoie,
      commanderPanVoie,
      commanderHaVoie,
      commanderFaderMix,
      commanderOnMix,
      commanderDepart,
      commanderDepartOn,
      commanderDepartPre,
      commanderDepartPan,
      commanderFaderDca,
      commanderOnDca,
      commanderPeqOn,
      commanderPeqBande,
      commanderPeqShelf,
      commanderPeqBypass,
      commanderCueVoie,
      commanderScene,
      commanderScenePas,
    ]
  );

  return <AudioCtx.Provider value={value}>{children}</AudioCtx.Provider>;
}

function Aperte(): string {
  return 'Liaison UDP fermée. Aucune commande n’a été renvoyée.';
}

export function useAudio() {
  const ctx = useContext(AudioCtx);
  if (!ctx) throw new Error('useAudio hors AudioProvider');
  return ctx;
}
