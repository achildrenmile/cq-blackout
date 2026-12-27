// Who you are on the air, and what you carry. Two worlds: licence-free radio for everybody ("Jedermannfunk"), and amateur radio, which needs an exam.
import { CALLS } from './callsigns.ts';
import type { OperatorId } from '../core/events.ts';
import type { ModeId } from './propagation.ts';
export type GroupId = 'free' | 'ham';
export const GROUPS: Record<GroupId, { label: string; sub: string; short: string; modes: ModeId[]; why?: string }> = {
  free: { label: 'Jedermannfunk', sub: 'ohne Prüfung', short: 'darf jeder, ohne Prüfung', modes: ['pmr', 'mesh', 'cb'] },
  ham: { label: 'Amateurfunk', sub: 'nur mit Prüfung, Bewilligung und Rufzeichen', short: 'Prüfung, Rufzeichen', modes: ['vhf', 'uhf'], why: 'Amateurfunk geht nur mit Prüfung, Bewilligung und eigenem Rufzeichen.' },
};
/** The player's own callsign, only ever shown on the amateur handheld. */
export const OWN_CALL = { text: CALLS.player };
/** One device per kind of radio; 2 m and 70 cm share one. `name` stands in the panel, `short` in the status line. */
export type DeviceId = 'pmr' | 'mesh' | 'cb' | 'ham';
export const KIT: Record<DeviceId, { name: string; short: string }> = {
  pmr: { name: 'PMR-Handfunkgerät', short: 'PMR-Gerät' },
  mesh: { name: 'Mesh-Gerät (LoRa)', short: 'Mesh-Gerät' },
  cb: { name: 'CB-Handfunkgerät', short: 'CB-Gerät' },
  ham: { name: 'Amateurfunk-Handgerät', short: 'Amateurfunkgerät' },
};
// about: what it is good for and where it ends, shown when the device is taken out
export const HANDHELD: Record<ModeId, { device: DeviceId; label: string; sub: string; name: string; about: string }> = {
  pmr: { device: 'pmr', label: 'PMR', sub: 'Sprache', name: 'PMR', about: 'Für Haus, Straße und Nachbarn. Durch einen Berg kommt es nicht.' },
  mesh: { device: 'mesh', label: 'Mesh', sub: 'Text', name: 'Mesh', about: 'Nur kurze Texte. Nodes geben sie weiter, auch über einen Berg.' },
  cb: { device: 'cb', label: 'CB', sub: 'Sprache', name: 'CB-Funk', about: 'Stark mit Antenne am Auto oder am Dach, als Handgerät schwach.' },
  vhf: { device: 'ham', label: '2 m', sub: 'Sprache', name: '2 Meter', about: 'Fünf Watt, mit Rufzeichen. Kommt manchmal knapp über einen Berg.' },
  uhf: { device: 'ham', label: '70 cm', sub: 'Sprache', name: '70 Zentimeter', about: 'Fünf Watt, mit Rufzeichen. Gut in der Stadt, hinter dem Berg kaum.' },
};
export const OPERATORS: Record<OperatorId, { label: string; sub: string; modes: ModeId[] }> = {
  free: { label: 'Ohne Prüfung', sub: 'Jedermannfunk: PMR, CB und Mesh', modes: GROUPS.free.modes },
  ham: { label: 'Mit Amateurfunkprüfung', sub: 'dazu 2 m, 70 cm und am Funktisch Kurzwelle, Satellit', modes: [...GROUPS.free.modes, ...GROUPS.ham.modes] },
};
export const operatorOf = (id?: string | null) => (Object.hasOwn(OPERATORS, id ?? '') ? id as OperatorId : 'free');
