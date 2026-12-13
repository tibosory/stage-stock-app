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
import {
  createNativeTcpTransport,
  decrireReseauNatif,
  ecouterWifiPerdu,
  nativeTcpDisponible,
  relacherDoubleReseau,
  tenirDoubleReseau,
} from './adapters/eos/nativeTcpTransport';
import {
  clampNiveau,
  estToucheEos,
  nomOscParametre,
  patchDepuisOutParam,
  texteCommandeOsc,
  type ToucheEos,
} from './adapters/eos/commandesEos';
import { creerDebounce } from './debounce';
import { creerFileVide, peutEnvoyerCommandes, viderFileSurPerteLiaison } from './fileCommandes';
import { restaurerOrientationApp } from './orientationFocus';
import { diffSubscribe, FILTRES_OSC_FOCUS, nomsOscASubscribe } from './subscribeCible';
import type { CommandeRemote } from './fileCommandes';
import { snapshotDepuisNetInfo } from './lireReseau';
import type {
  ConsoleAutorisee,
  OscEtat,
  OscPhase,
  ParametreProjecteur,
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
  vpn: false,
  wifiSocketLie: false,
  cellulaireTenu: false,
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
  selectionVerrouillee: boolean;
  file: CommandeRemote[];
  consolesAutorisees: ConsoleAutorisee[];
  ouvrirMaquette: (host: string, label?: string) => void;
  connecterEos: (host: string, port?: number) => Promise<void>;
  annulerConnexion: () => void;
  fermerSession: () => void;
  setSelectionId: (id: string | null) => void;
  setSelectionVerrouillee: (v: boolean) => void;
  memoriserConsole: (c: ConsoleAutorisee) => void;
  appliquerApercu: (id: string, patch: Partial<Projecteur>) => void;
  commanderIntensite: (id: string, niveau: number) => void;
  commanderParametre: (id: string, param: ParametreProjecteur, niveau: number) => void;
  commanderCouleur: (id: string, hue: number, saturation: number) => void;
  commanderPanTilt: (id: string, pan: number, tilt: number) => void;
  commanderExtinction: (id: string) => void;
  commanderGroupe: (groupeId: string) => void;
  commanderCue: (memoireId: string) => void;
  commanderTouche: (nom: ToucheEos) => void;
  commanderRoue: (delta: number) => void;
  commanderSelectionCanal: (canal: number) => void;
  ligneCommande: string;
};

const RemoteContext = createContext<Ctx | null>(null);

export function RemoteProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionRemote>(SESSION_IDLE);
  const [catalogue, setCatalogue] = useState<CatalogueMaquette>(() => catalogueMaquette());
  const [selectionId, setSelectionIdState] = useState<string | null>(null);
  const [selectionVerrouillee, setSelectionVerrouillee] = useState(false);
  const [file, setFile] = useState<CommandeRemote[]>(() => creerFileVide());
  const [consolesAutorisees, setConsolesAutorisees] = useState<ConsoleAutorisee[]>([]);
  const [reseau, setReseau] = useState<SnapshotReseau>(RESEAU_VIDE);
  const [osc, setOsc] = useState<OscEtat>(OSC_IDLE);
  const [ligneCommande, setLigneCommande] = useState('');
  const clientRef = useRef<EosClient | null>(null);
  const catalogueRef = useRef(catalogue);
  const sessionRef = useRef(session);
  const oscRef = useRef(osc);
  const selectionIdRef = useRef(selectionId);
  const verrouRef = useRef(selectionVerrouillee);
  const subscribedRef = useRef<string[]>([]);
  catalogueRef.current = catalogue;
  sessionRef.current = session;
  oscRef.current = osc;
  selectionIdRef.current = selectionId;
  verrouRef.current = selectionVerrouillee;
  const [nativeTcp] = useState(() => nativeTcpDisponible());

  const debIntens = useRef(
    creerDebounce<{ canal: number; niveau: number }>(40, v => {
      void clientRef.current?.setIntensite(v.canal, v.niveau).catch(() => undefined);
    })
  );
  const debParam = useRef(
    creerDebounce<{ canal: number; nomOsc: string; niveau: number }>(40, v => {
      void clientRef.current?.setParametre(v.canal, v.nomOsc, v.niveau).catch(() => undefined);
    })
  );
  const debCouleur = useRef(
    creerDebounce<{ canal: number; hue: number; saturation: number }>(40, v => {
      const c = clientRef.current;
      if (!c) return;
      void c
        .selectionnerCanal(v.canal)
        .then(() => c.setCouleurHs(v.hue, v.saturation))
        .catch(() => undefined);
    })
  );
  const debPt = useRef(
    creerDebounce<{ canal: number; pan: number; tilt: number }>(40, v => {
      const c = clientRef.current;
      if (!c) return;
      void c.setParametre(v.canal, 'pan', v.pan).catch(() => undefined);
      void c.setParametre(v.canal, 'tilt', v.tilt).catch(() => undefined);
    })
  );

  const annulerDebounces = useCallback(() => {
    debIntens.current.cancel();
    debParam.current.cancel();
    debCouleur.current.cancel();
    debPt.current.cancel();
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
      if (sessionRef.current.mode !== 'eos') return;
      annulerDebounces();
      clientRef.current?.fermer();
      clientRef.current = null;
      setFile(viderFileSurPerteLiaison);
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
      restaurerOrientationApp();
      clientRef.current?.fermer();
      clientRef.current = null;
    };
  }, [annulerDebounces]);

  const setSelectionId = useCallback((id: string | null) => {
    if (verrouRef.current && id != null && id !== selectionIdRef.current) return;
    setSelectionIdState(id);
  }, []);

  const fermerSession = useCallback(() => {
    annulerDebounces();
    clientRef.current?.fermer();
    clientRef.current = null;
    subscribedRef.current = [];
    setSelectionVerrouillee(false);
    setFile(viderFileSurPerteLiaison);
    setSelectionId(null);
    setSession(SESSION_IDLE);
    setOsc(OSC_IDLE);
    setLigneCommande('');
    setCatalogue(catalogueMaquette());
  }, [annulerDebounces, setSelectionId]);

  const ouvrirMaquette = useCallback((host: string, label?: string) => {
    annulerDebounces();
    clientRef.current?.fermer();
    clientRef.current = null;
    setCatalogue(catalogueMaquette());
    setFile(creerFileVide());
    setSelectionVerrouillee(false);
    subscribedRef.current = [];
    setSelectionId(null);
    setOsc(OSC_IDLE);
    setLigneCommande('');
    setSession({
      mode: 'maquette',
      host,
      port: 3037,
      label: label?.trim() || host,
      openedAt: Date.now(),
    });
  }, [annulerDebounces]);

  const annulerConnexion = useCallback(() => {
    fermerSession();
  }, [fermerSession]);

  const connecterEos = useCallback(async (host: string, port = 3037) => {
    annulerDebounces();
    clientRef.current?.fermer();
    clientRef.current = null;
    setFile(creerFileVide());
    setSelectionVerrouillee(false);
    subscribedRef.current = [];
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
    client.setOnRetour(msg => {
      const cmd = texteCommandeOsc(msg.address, msg.args);
      if (cmd != null) {
        setLigneCommande(cmd);
        return;
      }
      const patch = patchDepuisOutParam(msg.address, msg.args);
      const id = selectionIdRef.current;
      if (!patch || !id) return;
      setCatalogue(prev => ({
        ...prev,
        projecteurs: prev.projecteurs.map(p => (p.id === id ? { ...p, ...patch } : p)),
      }));
    });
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
      const groupes = await client.lireGroupes();
      const memoires = await client.lireCues(1);
      await client.appliquerFiltres(FILTRES_OSC_FOCUS).catch(() => undefined);
      if (clientRef.current !== client) return;
      setCatalogue(catalogueDepuisEos(info, projecteurs, groupes, memoires));
      setOsc(s => ({ ...s, phase: 'pret', erreur: null }));
      setSession({
        mode: 'eos',
        host,
        port,
        label: `Eos ${host}`,
        openedAt: Date.now(),
      });
      const natif = decrireReseauNatif();
      if (natif) {
        setReseau(prev => ({
          ...prev,
          vpn: natif.vpn,
          wifiSocketLie: natif.boundSocketToWifi,
          cellulaireTenu: natif.cellularHeld,
          wifiLocal: natif.wifiHeld ? 'ok' : prev.wifiLocal,
        }));
      }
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
  }, [annulerDebounces]);

  useEffect(() => {
    if (session.mode !== 'eos') return;
    const t = setInterval(() => {
      const c = clientRef.current;
      if (!c) return;
      void c.ping().catch(() => {
        annulerDebounces();
        c.fermer();
        clientRef.current = null;
        setFile(viderFileSurPerteLiaison);
        setOsc(s => ({ ...s, phase: 'perdu', erreur: 'Liaison OSC perdue. Aucune commande n’a été renvoyée.' }));
        setSession(s => ({ ...s, mode: 'idle' }));
      });
    }, 5000);
    return () => clearInterval(t);
  }, [annulerDebounces, session.mode]);

  useEffect(() => {
    if (session.mode !== 'eos' || osc.phase !== 'pret' || !selectionId) return;
    const p = catalogueRef.current.projecteurs.find(x => x.id === selectionId);
    if (!p) return;
    const c = clientRef.current;
    if (!c) return;
    void c.selectionnerCanal(p.canal).catch(() => undefined);
    const voulu = nomsOscASubscribe(p.parametres);
    const { activer, couper } = diffSubscribe(subscribedRef.current, voulu);
    subscribedRef.current = voulu;
    void (async () => {
      if (couper.length) await c.souscrireParams(couper, 0);
      if (activer.length) await c.souscrireParams(activer, 1);
    })().catch(() => undefined);
  }, [osc.phase, selectionId, session.mode]);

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

  const live = useCallback(() => {
    return (
      peutEnvoyerCommandes(sessionRef.current.mode, oscRef.current.phase) && Boolean(clientRef.current)
    );
  }, []);

  const commanderIntensite = useCallback(
    (id: string, niveau: number) => {
      const n = clampNiveau(niveau);
      appliquerApercu(id, { intensite: n });
      if (!live()) return;
      const p = catalogueRef.current.projecteurs.find(x => x.id === id);
      if (!p) return;
      debIntens.current.push({ canal: p.canal, niveau: n });
    },
    [appliquerApercu, live]
  );

  const commanderParametre = useCallback(
    (id: string, param: ParametreProjecteur, niveau: number) => {
      const n = clampNiveau(niveau);
      const patch: Partial<Projecteur> =
        param === 'zoom'
          ? { zoom: n }
          : param === 'focus'
            ? { focusOptique: n }
            : param === 'iris'
              ? { iris: n }
              : param === 'pan'
                ? { pan: n }
                : param === 'tilt'
                  ? { tilt: n }
                  : param === 'intensite'
                    ? { intensite: n }
                    : {};
      if (Object.keys(patch).length) appliquerApercu(id, patch);
      if (!live()) return;
      const p = catalogueRef.current.projecteurs.find(x => x.id === id);
      const nomOsc = nomOscParametre(param);
      if (!p || !nomOsc) return;
      debParam.current.push({ canal: p.canal, nomOsc, niveau: n });
    },
    [appliquerApercu, live]
  );

  const commanderCouleur = useCallback(
    (id: string, hue: number, saturation: number) => {
      appliquerApercu(id, { hue, saturation });
      if (!live()) return;
      const p = catalogueRef.current.projecteurs.find(x => x.id === id);
      if (!p) return;
      debCouleur.current.push({ canal: p.canal, hue, saturation });
    },
    [appliquerApercu, live]
  );

  const commanderPanTilt = useCallback(
    (id: string, pan: number, tilt: number) => {
      appliquerApercu(id, { pan: clampNiveau(pan), tilt: clampNiveau(tilt) });
      if (!live()) return;
      const p = catalogueRef.current.projecteurs.find(x => x.id === id);
      if (!p) return;
      debPt.current.push({ canal: p.canal, pan: clampNiveau(pan), tilt: clampNiveau(tilt) });
    },
    [appliquerApercu, live]
  );

  const commanderExtinction = useCallback(
    (id: string) => {
      appliquerApercu(id, { intensite: 0 });
      if (!live()) return;
      const p = catalogueRef.current.projecteurs.find(x => x.id === id);
      if (!p) return;
      void clientRef.current?.extinctionCanal(p.canal).catch(() => undefined);
    },
    [appliquerApercu, live]
  );

  const commanderGroupe = useCallback(
    (groupeId: string) => {
      if (verrouRef.current) return;
      const g = catalogueRef.current.groupes.find(x => x.id === groupeId);
      if (!g) return;
      const premier = catalogueRef.current.projecteurs.find(p => p.canal === g.canaux[0]);
      if (premier) setSelectionId(premier.id);
      if (!live()) return;
      void clientRef.current?.selectionnerGroupe(g.numero).catch(() => undefined);
    },
    [live, setSelectionId]
  );

  const commanderCue = useCallback((memoireId: string) => {
    if (!live()) return;
    const m = catalogueRef.current.memoires.find(x => x.id === memoireId);
    if (!m) return;
    void clientRef.current?.declencherCue(m.liste, m.numero).catch(() => undefined);
  }, [live]);

  const commanderTouche = useCallback(
    (nom: ToucheEos) => {
      if (!estToucheEos(nom) || !live()) return;
      void clientRef.current?.touche(nom).catch(() => undefined);
    },
    [live]
  );

  const commanderRoue = useCallback(
    (delta: number) => {
      if (!live()) return;
      void clientRef.current?.roue(delta).catch(() => undefined);
    },
    [live]
  );

  const commanderSelectionCanal = useCallback(
    (canal: number) => {
      const p = catalogueRef.current.projecteurs.find(x => x.canal === canal);
      if (p && !verrouRef.current) setSelectionId(p.id);
      if (!live()) return;
      void clientRef.current?.selectionnerCanal(canal).catch(() => undefined);
    },
    [live, setSelectionId]
  );

  const value = useMemo<Ctx>(
    () => ({
      session,
      catalogue,
      reseau,
      osc,
      nativeTcp,
      selectionId,
      selectionVerrouillee,
      file,
      consolesAutorisees,
      ouvrirMaquette,
      connecterEos,
      annulerConnexion,
      fermerSession,
      setSelectionId,
      setSelectionVerrouillee,
      memoriserConsole,
      appliquerApercu,
      commanderIntensite,
      commanderParametre,
      commanderCouleur,
      commanderPanTilt,
      commanderExtinction,
      commanderGroupe,
      commanderCue,
      commanderTouche,
      commanderRoue,
      commanderSelectionCanal,
      ligneCommande,
    }),
    [
      session,
      catalogue,
      reseau,
      osc,
      nativeTcp,
      selectionId,
      selectionVerrouillee,
      file,
      consolesAutorisees,
      ouvrirMaquette,
      connecterEos,
      annulerConnexion,
      fermerSession,
      setSelectionVerrouillee,
      memoriserConsole,
      appliquerApercu,
      commanderIntensite,
      commanderParametre,
      commanderCouleur,
      commanderPanTilt,
      commanderExtinction,
      commanderGroupe,
      commanderCue,
      commanderTouche,
      commanderRoue,
      commanderSelectionCanal,
      ligneCommande,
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
