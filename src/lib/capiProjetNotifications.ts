import * as Notifications from 'expo-notifications';
import {
  SchedulableTriggerInputTypes,
  type TimeIntervalTriggerInput,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { setHours, startOfDay } from 'date-fns';
import { loadNotificationPrefs } from './notificationPrefs';
import {
  ensureTrayAndroidChannels,
  trayScheduledNotificationContentExtras,
  TRAY_CHANNEL_PRETS,
} from './systemNotificationSetup';
import { loadProjetPersonnel } from './accueilProProjet';
import { niveauEcheance } from './accueilProProjet.utils';
import {
  filterProjetNotificationsForPerson,
  listCapiProjetNotifications,
} from '../db/capiProjetNotificationDb';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { listAppUsersAll } from '../db/userDb';
import type { AppUser } from '../types';

async function currentUser(): Promise<AppUser | null> {
  const users = await listAppUsersAll();
  const id = await AsyncStorage.getItem('stagestock_session_user_id');
  if (id) {
    const u = users.find((x) => x.id === id);
    if (u) return u;
  }
  return users[0] ?? null;
}

function secondsUntil(date: Date, now = Date.now()): number | null {
  const diff = Math.floor((date.getTime() - now) / 1000);
  if (diff < 60) return null;
  return diff;
}

function androidTrigger(seconds: number): TimeIntervalTriggerInput {
  return {
    type: SchedulableTriggerInputTypes.TIME_INTERVAL,
    seconds,
    ...(Platform.OS === 'android' ? { channelId: TRAY_CHANNEL_PRETS } : {}),
  };
}

/** Rappels locaux : réunion 1 h avant, échéances le matin, commentaires filtrés. */
export async function rescheduleCapiProjetReminders(): Promise<void> {
  await ensureTrayAndroidChannels();
  const prefs = await loadNotificationPrefs();
  if (!prefs.pushCapiProjet) return;

  const pending = await Notifications.getAllScheduledNotificationsAsync();
  for (const p of pending) {
    const data = p.content.data as { kind?: string } | undefined;
    if (data?.kind === 'capi_projet') {
      await Notifications.cancelScheduledNotificationAsync(p.identifier);
    }
  }

  const user = await currentUser();
  const projet = await loadProjetPersonnel(user);
  if (projet.reason !== 'ok') return;

  const extras = trayScheduledNotificationContentExtras();
  const now = Date.now();

  for (const r of projet.reunions) {
    if (r.statut === 'TERMINEE') continue;
    const start = new Date(r.dateHeure);
    if (Number.isNaN(start.getTime())) continue;
    const remind = new Date(start.getTime() - 60 * 60 * 1000);
    const seconds = secondsUntil(remind, now);
    if (seconds == null) continue;
    const heure = r.heure || start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    await Notifications.scheduleNotificationAsync({
      content: {
        ...extras,
        title: 'Réunion — dans 1 heure',
        body: `${r.titre}${r.lieu ? ` · ${r.lieu}` : ''} · ${heure}`,
        data: { kind: 'capi_projet', reunionId: r.capiRef },
      },
      trigger: androidTrigger(seconds),
    });
  }

  const echeances = projet.taches.filter((t) => niveauEcheance(t.dateEcheance) != null);
  const comments = filterProjetNotificationsForPerson(
    await listCapiProjetNotifications(),
    new Set(projet.taches.map((t) => t.capiRef)),
    new Set(projet.taches.map((t) => t.tableauNom)),
  );

  if (!echeances.length && !comments.length) return;

  const when = setHours(startOfDay(new Date()), 9);
  if (when.getTime() <= now) when.setDate(when.getDate() + 1);
  const seconds = Math.max(60, Math.floor((when.getTime() - now) / 1000));

  const previewTaches = echeances.slice(0, 3).map((t) => `• ${t.titre}`).join('\n');
  const extraT = echeances.length > 3 ? `\n… +${echeances.length - 3} tâche(s)` : '';
  const previewCom = comments.slice(0, 2).map((c) => `• ${c.carteTitre || c.tableauNom}`).join('\n');
  const bodyParts = [previewTaches + extraT, previewCom].filter((s) => s.trim());

  await Notifications.scheduleNotificationAsync({
    content: {
      ...extras,
      title: 'Gestion de projet — à suivre',
      body: bodyParts.join('\n') || `${echeances.length + comments.length} point(s)`,
      data: { kind: 'capi_projet', count: echeances.length + comments.length },
    },
    trigger: androidTrigger(seconds),
  });
}
