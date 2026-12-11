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
import { catalogueMaquette } from './adapters/stub/catalog';
import type { CatalogueMaquette } from './adapters/types';
import { catalogueDepuisEos } from './adapters/eos/eosAdapter';
import { EosClient } from './adapters/eos/eosClient';
import { messageErreurOsc } from './adapters/eos/eosErreurs';
import { createNativeTcpTransport, nativeTcpDisponible } from './adapters/eos/nativeTcpTransport';
import { creerFileVide, viderFileSurPerteLiaison } from './fileCommandes';
import type { CommandeRemote } from './fileCommandes';
import { snapshotDepuisNetInfo } from './lireReseau';
import type {
  ConsoleAutorisee,
  OscEtat,
  OscPhase,
  Projecteur,
  SessionRemote,
  SnapshotReseau,
} from './types';

const RESEAU_VIDE: SnapshotReseau = {
  internet: 'inconnu',
  wifiLocal: 'inconnu',
  typeTransport: 'inconnu',
  ssid: null,
  ipTerminal: null,
};

const OSC_IDLE: OscEtat = {
  phase: 'idle',
  erreur: null,
  patchFaits: 0,
  patchTotal: 0,
  versionEos: null,
  userOsc: null,
};

const SESSION_IDLE: SessionRemote = { mode: 'idle', host: '', port: 3037, label: '', openedAt: null };

type Ctx = {
  session: SessionRemote;
  catalogue: CatalogueMaquette;
  reseau: SnapshotReseau;
  osc: OscEtat;
  nativeTcp: boolean;
  selectionId: string | null;
  file: CommandeRemote[];
  consolesAutorisees: ConsoleAutorisee[];
  ouvrirMaquette: (host: string, label?: string) => void;
  connecterEos: (host: string, port?: number) => Promise<void>;
  annulerConnexion: () => void;
  fermerSession: () => void;
  setSelectionId: (id: string | null) => void;
  memoriserConsole: (c: ConsoleAutorisee) => void;
  appliquerApercu: (id: string, patch: Partial<Projecteur>) => void;
};

const RemoteContext = createContext<Ctx | null>(null);

export function RemoteProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionRemote>(SESSION_IDLE);
  const [catalogue, setCatalogue] = useState<CatalogueMaquette>(() => catalogueMaquette());
  const [selectionId, setSelectionId] = useState<string | null>(null);
  const [file, setFile] = useState<CommandeRemote[]>(() => creerFileVide());
  const [consolesAutorisees, setConsolesAutorisees] = useState<ConsoleAutorisee[]>([]);
  const [reseau, setReseau] = useState<SnapshotReseau>(RESEAU_VIDE);
  const [osc, setOsc] = useState<OscEtat>(OSC_IDLE);
  const clientRef = useRef<EosClient | null>(null);
  const [nativeTcp] = useState(() => nativeTcpDisponible());

  useEffect(() => {
    let live = true;
    let ip: string | null = null;
    const apply = (state: Parameters<typeof snapshotDepuisNetInfo>[0]) => {
      if (live) setReseau(snapshotDepuisNetInfo(state, ip));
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
    return () => {
      live = false;
      unsub();
      clientRef.current?.fermer();
      clientRef.current = null;
    };
  }, []);

  const fermerSession = useCallback(() => {
    clientRef.current?.fermer();
    clientRef.current = null;
    setFile(viderFileSurPerteLiaison);
    setSelectionId(null);
    setSession(SESSION_IDLE);
    setOsc(OSC_IDLE);
    setCatalogue(catalogueMaquette());
  }, []);

  const ouvrirMaquette = useCallback((host: string, label?: string) => {
    clientRef.current?.fermer();
    clientRef.current = null;
    setCatalogue(catalogueMaquette());
    setFile(creerFileVide());
    setSelectionId(null);
    setOsc(OSC_IDLE);
    setSession({
      mode: 'maquette',
      host,
      port: 3037,
      label: label?.trim() || `Maquette ${host}`,
      openedAt: Date.now(),
    });
  }, []);

  const annulerConnexion = useCallback(() => {
    fermerSession();
  }, [fermerSession]);

  const connecterEos = useCallback(async (host: string, port = 3037) => {
    clientRef.current?.fermer();
    clientRef.current = null;
    setFile(creerFileVide());
    setSelectionId(null);
    setOsc({ ...OSC_IDLE, phase: 'connexion' });
    setSession({
      mode: 'idle',
      host,
      port,
      label: host,
      openedAt: null,
    });
    const client = new EosClient(createNativeTcpTransport());
    clientRef.current = client;
    try {
      setOsc(s => ({ ...s, phase: 'ping' }));
      const info = await client.ouvrir(host, port);
      setOsc(s => ({
        ...s,
        phase: 'patch',
        versionEos: info.versionEos,
        userOsc: info.userOsc,
        patchFaits: 0,
        patchTotal: 0,
      }));
      const projecteurs = await client.lirePatch((faits, total) => {
        setOsc(s => ({ ...s, patchFaits: faits, patchTotal: total }));
      });
      if (clientRef.current !== client) return;
      setCatalogue(catalogueDepuisEos(info, projecteurs));
      setOsc(s => ({ ...s, phase: 'pret', erreur: null }));
      setSession({
        mode: 'eos',
        host,
        port,
        label: `Eos ${host}`,
        openedAt: Date.now(),
      });
    } catch (e) {
      if (clientRef.current !== client) return;
      client.fermer();
      clientRef.current = null;
      setOsc({
        ...OSC_IDLE,
        phase: 'erreur',
        erreur: messageErreurOsc(e),
      });
      setSession(s => ({ ...s, mode: 'idle', openedAt: null }));
      throw e;
    }
  }, []);

  useEffect(() => {
    if (session.mode !== 'eos') return;
    const t = setInterval(() => {
      const c = clientRef.current;
      if (!c) return;
      void c.ping().catch(() => {
        c.fermer();
        clientRef.current = null;
        setFile(viderFileSurPerteLiaison);
        setOsc(s => ({ ...s, phase: 'perdu', erreur: 'Liaison OSC perdue. Aucune commande n’a été renvoyée.' }));
        setSession(s => ({ ...s, mode: 'idle' }));
      });
    }, 5000);
    return () => clearInterval(t);
  }, [session.mode]);

  const memoriserConsole = useCallback((c: ConsoleAutorisee) => {
    setConsolesAutorisees(prev => {
      const rest = prev.filter(x => x.host !== c.host);
      return [{ host: c.host, label: c.label || c.host }, ...rest].slice(0, 8);
    });
  }, []);

  const appliquerApercu = useCallback((id: string, patch: Partial<Projecteur>) => {
    setCatalogue(prev => ({
      ...prev,
      projecteurs: prev.projecteurs.map(p => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      session,
      catalogue,
      reseau,
      osc,
      nativeTcp,
      selectionId,
      file,
      consolesAutorisees,
      ouvrirMaquette,
      connecterEos,
      annulerConnexion,
      fermerSession,
      setSelectionId,
      memoriserConsole,
      appliquerApercu,
    }),
    [
      session,
      catalogue,
      reseau,
      osc,
      nativeTcp,
      selectionId,
      file,
      consolesAutorisees,
      ouvrirMaquette,
      connecterEos,
      annulerConnexion,
      fermerSession,
      memoriserConsole,
      appliquerApercu,
    ]
  );

  return <RemoteContext.Provider value={value}>{children}</RemoteContext.Provider>;
}

export function useRemote(): Ctx {
  const v = useContext(RemoteContext);
  if (!v) throw new Error('useRemote hors de RemoteProvider');
  return v;
}

export function phaseOscLabel(phase: OscPhase): string {
  if (phase === 'connexion' || phase === 'ping') return 'Connexion OSC…';
  if (phase === 'patch') return 'Lecture du patch…';
  if (phase === 'pret') return 'OSC vivant (ping)';
  if (phase === 'perdu') return 'Liaison OSC perdue';
  if (phase === 'erreur') return 'Échec de liaison';
  return 'Pas de liaison OSC';
}
