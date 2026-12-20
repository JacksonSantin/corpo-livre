import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { Settings } from '../types';

export const isNative = Capacitor.isNativePlatform();

export async function initNative(theme: 'dark' | 'light' = 'dark'): Promise<void> {
  if (!isNative) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#0c0f0a' : '#f4f6ef' });
  } catch {
    // StatusBar pode não estar disponível em alguns aparelhos.
  }
  try {
    await SplashScreen.hide();
  } catch {
    // ignora
  }
}

export async function applyStatusBarTheme(theme: 'dark' | 'light'): Promise<void> {
  if (!isNative) return;
  try {
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#0c0f0a' : '#f4f6ef' });
  } catch {
    // ignora
  }
}

export function onBackButton(handler: () => boolean): () => void {
  if (!isNative) return () => undefined;
  let remove: (() => void) | undefined;
  App.addListener('backButton', () => {
    const handled = handler();
    if (!handled) App.exitApp();
  }).then((listener) => {
    remove = () => listener.remove();
  });
  return () => remove?.();
}

export async function hapticTap(enabled: boolean, style: 'light' | 'medium' | 'heavy' = 'light'): Promise<void> {
  if (!enabled) return;
  if (isNative) {
    try {
      const map = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy };
      await Haptics.impact({ style: map[style] });
    } catch {
      // ignora
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(style === 'heavy' ? 40 : 15);
    } catch {
      // ignora
    }
  }
}

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

function tone(ctx: AudioContext, freq: number, start: number, duration: number, volume = 0.07, type: OscillatorType = 'sine') {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.03);
}

export function playCue(kind: 'tick' | 'go' | 'rest' | 'done' | 'tap', enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    if (kind === 'tick') tone(ctx, 660, 0, 0.08, 0.045);
    else if (kind === 'go') {
      tone(ctx, 680, 0, 0.12, 0.07);
      tone(ctx, 920, 0.12, 0.16, 0.07);
    } else if (kind === 'rest') {
      tone(ctx, 520, 0, 0.14, 0.055);
      tone(ctx, 390, 0.15, 0.2, 0.05);
    } else if (kind === 'done') {
      tone(ctx, 523, 0, 0.14, 0.07);
      tone(ctx, 659, 0.12, 0.14, 0.07);
      tone(ctx, 784, 0.24, 0.22, 0.075);
      tone(ctx, 1046, 0.38, 0.3, 0.07);
    } else if (kind === 'tap') tone(ctx, 760, 0, 0.06, 0.04);
  } catch {
    // ignora
  }
}

export const REMINDER_NOTIFICATION_ID = 1001;

export async function syncReminder(settings: Settings): Promise<'scheduled' | 'denied' | 'unsupported' | 'off'> {
  if (!isNative) return 'unsupported';
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_NOTIFICATION_ID }] });
    if (!settings.remindersEnabled) return 'off';
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return 'denied';
    const [hour, minute] = settings.reminderTime.split(':').map((n) => Number(n) || 0);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_NOTIFICATION_ID,
          title: 'Hora de treinar 💪',
          body: 'Seu treino de hoje no Corpo Livre está esperando por você.',
          schedule: { on: { hour, minute }, allowWhileIdle: true },
          smallIcon: 'ic_stat_icon',
          iconColor: '#C8F53C',
        },
      ],
    });
    return 'scheduled';
  } catch {
    return 'unsupported';
  }
}
