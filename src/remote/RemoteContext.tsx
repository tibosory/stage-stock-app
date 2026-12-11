import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import * as Network from 'expo-network';
import { catalogueMaquette } from './adapters/stub/catalog';
import type { CatalogueMaquette } from './adapters/types';
import { creerFileVide, viderFileSurPerteLiaison } from './fileCommandes';
import type { CommandeRemote } from './fileCommandes';
import { snapshotDepuisNetInfo } from './lireReseau';
import type { ConsoleAutorisee, Projecteur, SessionRemote, SnapshotReseau } from './types';

const RESEAU_VIDE: SnapshotReseau = {
  internet: 'inconnu',
  wifiLocal: 'inconnu',
  typeTransport: 'inconnu',
  ssid: null,
  ipTerminal: null,
};

type Ctx = {
  session: SessionRemote;
  catalogue: CatalogueMaquette;
  reseau: SnapshotReseau;
  selectionId: string | null;
  file: CommandeRemote[];
  consolesAutorisees: ConsoleAutorisee[];
  ouvrirMaquette: (host: string, label?: string) => void;
  fermerSession: () => void;
  setSelectionId: (id: string | null) => void;
  memoriserConsole: (c: ConsoleAutorisee) => void;
  appliquerApercu: (id: string, patch: Partial<Projecteur>) => void;
};

const RemoteContext = createContext<Ctx | null>(null);

const SESSION_IDLE: SessionRemote = { mode: 'idle', host: '', label: '', openedAt: null };

export function RemoteProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionRemote>(SESSION_IDLE);
  const [catalogue, setCatalogue] = useState<CatalogueMaquette>(() => catalogueMaquette());
  const [selectionId, setSelectionId] = useState<string | null>(null);
  const [file, setFile] = useState<CommandeRemote[]>(() => creerFileVide());
  const [consolesAutorisees, setConsolesAutorisees] = useState<ConsoleAutorisee[]>([]);
  const [reseau, setReseau] = useState<SnapshotReseau>(RESEAU_VIDE);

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
    };
  }, []);

  const ouvrirMaquette = useCallback((host: string, label?: string) => {
    setCatalogue(catalogueMaquette());
    setFile(creerFileVide());
    setSelectionId(null);
    setSession({
      mode: 'maquette',
      host,
      label: label?.trim() || `Maquette ${host}`,
      openedAt: Date.now(),
    });
  }, []);

  const fermerSession = useCallback(() => {
    setFile(viderFileSurPerteLiaison);
    setSelectionId(null);
    setSession(SESSION_IDLE);
    setCatalogue(catalogueMaquette());
  }, []);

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
      selectionId,
      file,
      consolesAutorisees,
      ouvrirMaquette,
      fermerSession,
      setSelectionId,
      memoriserConsole,
      appliquerApercu,
    }),
    [
      session,
      catalogue,
      reseau,
      selectionId,
      file,
      consolesAutorisees,
      ouvrirMaquette,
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

