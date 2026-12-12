export type HomeTileTemplate = {
  key: string;
  labelKey: string;
  route: string;
  accent: string;
  tint: string;
};

/** Tuiles Stock et le reste (hors outils / Accueil Pro). */
export const STAFF_STOCK_TILES: HomeTileTemplate[] = [
  { key: 'stock', labelKey: 'stock.title', route: 'WorkspaceStock', accent: '#EF4444', tint: 'rgba(239,68,68,0.12)' },
  {
    key: 'conso',
    labelKey: 'consumables.title',
    route: 'WorkspaceConsommable',
    accent: '#F59E0B',
    tint: 'rgba(245,158,11,0.12)',
  },
  { key: 'pret', labelKey: 'home.tile.loanHub', route: 'WorkspacePret', accent: '#EAB308', tint: 'rgba(234,179,8,0.12)' },
  {
    key: 'ctrl',
    labelKey: 'home.tile.inspectionHub',
    route: 'WorkspaceControle',
    accent: '#10B981',
    tint: 'rgba(16,185,129,0.12)',
  },
  {
    key: 'res',
    labelKey: 'home.tile.network',
    route: 'WorkspaceReseau',
    accent: '#06B6D4',
    tint: 'rgba(6,182,212,0.12)',
  },
  { key: 'param', labelKey: 'tab.settings', route: 'WorkspaceParams', accent: '#3B82F6', tint: 'rgba(59,130,246,0.12)' },
  { key: 'alerte', labelKey: 'tab.alerts', route: 'WorkspaceAlertes', accent: '#8B5CF6', tint: 'rgba(139,92,246,0.12)' },
  {
    key: 'io',
    labelKey: 'tab.importExport',
    route: 'WorkspaceImportExport',
    accent: '#EC4899',
    tint: 'rgba(236,72,153,0.12)',
  },
  {
    key: 'print',
    labelKey: 'home.tile.print',
    route: 'WorkspaceImpression',
    accent: '#06B6D4',
    tint: 'rgba(6,182,212,0.12)',
  },
  { key: 'ia', labelKey: 'home.tile.aiFull', route: 'WorkspaceAssistant', accent: '#8B5CF6', tint: 'rgba(139,92,246,0.12)' },
  {
    key: 'notice',
    labelKey: 'tab.notice',
    route: 'WorkspaceNotice',
    accent: '#EC4899',
    tint: 'rgba(236,72,153,0.12)',
  },
];
