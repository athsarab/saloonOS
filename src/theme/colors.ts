export type ThemeColors = {
  background: string; backgroundSecondary: string; surface: string; surfaceRaised: string; surfaceMuted: string;
  text: string; textMuted: string; textSubtle: string;
  border: string; borderStrong: string; divider: string;
  primary: string; primarySoft: string; primaryDeep: string; onPrimary: string; onDanger: string;
  success: string; successSoft: string; warning: string; warningSoft: string; onInfo: string;
  danger: string; dangerSoft: string; info: string; infoSoft: string;
  input: string; inputPlaceholder: string; navigation: string; navigationActive: string;
  dialog: string; disabled: string; focus: string; overlay: string;
  glassSurface: string; glassSurfaceStrong: string; glassBorder: string; glassHighlight: string;
  ambientTop: string; ambientBottom: string; ambientOrb: string; blurTint: 'light' | 'dark';
  /** @deprecated Alias of `warning`, kept for screens that used it for pending/attention copy. */
  accent: string;
};

const light = {
  background: '#F4F2EE', backgroundSecondary: '#ECE9E2', surface: 'rgba(255, 255, 255, 0.78)', surfaceRaised: 'rgba(255, 255, 255, 0.90)', surfaceMuted: 'rgba(239, 236, 230, 0.72)',
  text: '#14131A', textMuted: '#5E5B6E', textSubtle: '#8B879B',
  border: 'rgba(20, 19, 26, 0.08)', borderStrong: 'rgba(20, 19, 26, 0.14)', divider: 'rgba(20, 19, 26, 0.07)',
  primary: '#5236D6', primarySoft: 'rgba(82, 54, 214, 0.11)', primaryDeep: '#352096', onPrimary: '#FFFFFF', onDanger: '#FFFFFF',
  success: '#0F7B58', successSoft: 'rgba(15, 123, 88, 0.11)', warning: '#B54708', warningSoft: 'rgba(181, 71, 8, 0.11)', onInfo: '#FFFFFF',
  danger: '#C4321F', dangerSoft: 'rgba(196, 50, 31, 0.11)', info: '#1D5FD1', infoSoft: 'rgba(29, 95, 209, 0.11)',
  input: 'rgba(255, 255, 255, 0.72)', inputPlaceholder: '#8B879B', navigation: 'rgba(255, 255, 255, 0.74)', navigationActive: 'rgba(82, 54, 214, 0.12)',
  dialog: 'rgba(255, 255, 255, 0.92)', disabled: '#B8B8B3', focus: '#5236D6',
  overlay: 'rgba(16, 15, 24, 0.36)',
  glassSurface: 'rgba(255, 255, 255, 0.68)', glassSurfaceStrong: 'rgba(255, 255, 255, 0.86)',
  glassBorder: 'rgba(255, 255, 255, 0.72)', glassHighlight: 'rgba(255, 255, 255, 0.95)',
  ambientTop: '#EAE4F8', ambientBottom: '#F5EFE8', ambientOrb: 'rgba(82, 54, 214, 0.08)',
  blurTint: 'light' as const,
};

const dark = {
  background: '#0D0E12', backgroundSecondary: '#15171E', surface: 'rgba(26, 28, 36, 0.74)', surfaceRaised: 'rgba(34, 37, 47, 0.88)', surfaceMuted: 'rgba(34, 37, 47, 0.66)',
  text: '#F4F4F6', textMuted: '#A1A6B3', textSubtle: '#6E7482',
  border: 'rgba(255, 255, 255, 0.09)', borderStrong: 'rgba(255, 255, 255, 0.16)', divider: 'rgba(255, 255, 255, 0.08)',
  primary: '#9D93FF', primarySoft: 'rgba(157, 147, 255, 0.16)', primaryDeep: '#6A5CE6', onPrimary: '#0E0B20', onDanger: '#FFFFFF',
  success: '#4CC38A', successSoft: 'rgba(76, 195, 138, 0.15)', warning: '#F5A65B', warningSoft: 'rgba(245, 166, 91, 0.15)', onInfo: '#FFFFFF',
  danger: '#F0786A', dangerSoft: 'rgba(240, 120, 106, 0.15)', info: '#76A6F5', infoSoft: 'rgba(118, 166, 245, 0.15)',
  input: 'rgba(26, 28, 36, 0.78)', inputPlaceholder: '#6E7482', navigation: 'rgba(22, 24, 31, 0.76)', navigationActive: 'rgba(157, 147, 255, 0.18)',
  dialog: 'rgba(30, 32, 41, 0.90)', disabled: '#5D626B', focus: '#9D93FF',
  overlay: 'rgba(0, 0, 0, 0.56)',
  glassSurface: 'rgba(28, 30, 38, 0.66)', glassSurfaceStrong: 'rgba(36, 39, 49, 0.84)',
  glassBorder: 'rgba(255, 255, 255, 0.12)', glassHighlight: 'rgba(255, 255, 255, 0.20)',
  ambientTop: '#1A1730', ambientBottom: '#11141C', ambientOrb: 'rgba(157, 147, 255, 0.10)',
  blurTint: 'dark' as const,
};

const night = {
  ...dark,
  background: '#050608', backgroundSecondary: '#0C0E12', surface: 'rgba(16, 18, 22, 0.78)', surfaceRaised: 'rgba(22, 25, 31, 0.90)', surfaceMuted: 'rgba(22, 25, 31, 0.68)',
  text: '#F5F5F2', textMuted: '#9EA29E', textSubtle: '#646966',
  border: 'rgba(255, 255, 255, 0.07)', borderStrong: 'rgba(255, 255, 255, 0.13)', divider: 'rgba(255, 255, 255, 0.06)',
  primary: '#A89DFF', primarySoft: 'rgba(168, 157, 255, 0.14)', primaryDeep: '#5D4FD6', onPrimary: '#0B091A', onDanger: '#FFFFFF',
  input: 'rgba(16, 18, 22, 0.80)', inputPlaceholder: '#646966', navigation: 'rgba(14, 16, 20, 0.80)', navigationActive: 'rgba(168, 157, 255, 0.16)',
  dialog: 'rgba(20, 23, 28, 0.92)', disabled: '#505652', focus: '#A89DFF',
  overlay: 'rgba(0, 0, 0, 0.68)',
  glassSurface: 'rgba(18, 20, 26, 0.70)', glassSurfaceStrong: 'rgba(24, 27, 34, 0.88)',
  glassBorder: 'rgba(255, 255, 255, 0.09)', glassHighlight: 'rgba(255, 255, 255, 0.15)',
  ambientTop: '#121022', ambientBottom: '#07090C', ambientOrb: 'rgba(168, 157, 255, 0.07)',
  blurTint: 'dark' as const,
};

export const colors: Record<'light' | 'dark' | 'night', ThemeColors> = {
  light: { ...light, accent: light.warning },
  dark: { ...dark, accent: dark.warning },
  night: { ...night, accent: night.warning },
};
