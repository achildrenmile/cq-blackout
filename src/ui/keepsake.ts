// What stays of the evening: the radio log to look at, the card to keep and to show, and what there is still to discover.
// Everything here happens on the player's device. No request leaves the page; sharing opens the system's own sheet, and only when the player presses the button.
import type { LogbookRow } from '../core/events.ts';
import type { Paper } from './sheet.ts';
import { h } from './dom.ts';
import type { Progress } from '../story/progress.ts';
import { explain } from '../radio/logbook.ts';
import { aboutOf, cardData, cleanName, nameOf, wayName, type Evening } from './card-data.ts';
import { SHAPES, drawCard, type Shape } from './card.ts';
import { BANDS, TEXT, far } from './keepsake-texts.ts';

/** The contacts as a list, newest last. */
export function contactList(rows: LogbookRow[]) {
  if (!rows.length) return h('p', { class: 'empty' }, TEXT.noContacts);
  return h('ol', { class: 'log contacts' }, rows.map((r) => {
    const e = explain(r), radio = [wayName(r), BANDS[e.band!], r.m ? far(r.m) : TEXT.farAway, r.q === null || r.q === undefined ? null : TEXT.signal(r.q), r.via && TEXT.relayed].filter(Boolean), ham = [TEXT.calls(e.call, e.own), TEXT.reports(e.got, e.gave)].filter(Boolean);
    return h('li', {}, h('time', {}, r.time), h('div', {}, h('b', {}, nameOf(r)), aboutOf(r) && h('p', {}, aboutOf(r)), h('p', { class: 'air' }, [...new Set(radio)].join(' · ')), ham.length > 0 && h('p', { class: 'air calls' }, ham.join(' · '))));
  }));
}
export function collectionList(groups: ReturnType<Progress['collection']>) {
  return h('div', { class: 'credits collection' }, h('p', {}, TEXT.collectionNote), groups.filter((g) => g.items.length).flatMap((g) => {
    const named = g.items.filter((i) => i.name), hidden = g.items.length - named.length;
    return [h('h3', {}, TEXT.groups[g.id] ?? g.id), h('ul', {}, named.map((i) => h('li', { class: i.done ? 'known' : '', 'aria-label': `${i.name}, ${i.done ? TEXT.done : TEXT.open_}` }, i.name)), hidden > 0 && h('li', { class: 'surprise' }, TEXT.surprises(hidden)))];
  }));
}

/** evening: see cardData(); map: { places, heightAt, town }; name: { invented(operator), get(), set(text) } */
export function createKeepsake({ evening, map, name }: { evening: Evening; map: Paper; name: { invented(operator: string): string; get(): string | null | undefined; set(text: string): void } }) {
  const { rows } = evening; let shape: Shape = 'wide', typed = name.get() ?? ''; const invented = name.invented(evening.summary.operator);
  const data = () => cardData(evening, cleanName(typed, invented));
  const small = h('canvas', { 'aria-hidden': 'true', width: SHAPES.wide[0], height: SHAPES.wide[1] }), draw = (canvas: HTMLCanvasElement, form?: Shape) => drawCard(canvas, data(), rows, map, form);
  /** The way in, on the end page. */
  function teaser(open: () => void) { draw(small, 'wide').catch((e) => { console.warn(e); small.remove(); }); return h('button', { type: 'button', class: 'way keepsake', onclick: open }, small, h('span', {}, TEXT.open, h('small', {}, TEXT.openSub(rows.length)))); }
  function sheet() {
    const picture = h('canvas', { role: 'img', 'aria-label': TEXT.picture }), status = h('p', { class: 'said', role: 'status' }), say = (text: string | null) => { status.textContent = text; }; let file: File | null = null, turn = 0, wait: ReturnType<typeof setTimeout> | undefined;
    const save = h('button', { type: 'button', class: 'primary', onclick: () => {
      if (!file) return; const url = URL.createObjectURL(file); h('a', { href: url, download: file.name }).click(); setTimeout(() => URL.revokeObjectURL(url), 60e3); say(TEXT.saved);
    } }, TEXT.save);
    const share = h('button', { type: 'button', hidden: true, onclick: () => { if (file) navigator.share({ files: [file], text: data().copy }).catch((e) => { if (e.name !== 'AbortError') say(TEXT.noShare); }); } }, TEXT.share);
    const copy = h('button', { type: 'button', onclick: async () => {
      const text = data().copy; try { await navigator.clipboard.writeText(text); say(TEXT.copied); return; } catch { /* no permission or an old browser */ }
      const t = h('textarea', { class: 'aside-copy' }); t.value = text; copy.after(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* then not */ } t.remove(); copy.focus({ preventScroll: true }); say(ok ? TEXT.copied : TEXT.notCopied);
    } }, TEXT.copy);
    /** The file is made ahead: sharing must follow the press at once, or the browser refuses it. */
    async function render() {
      const mine = ++turn; file = null; save.disabled = share.disabled = true; if (!picture.dataset.drawn) say(TEXT.drawing);
      const work = document.createElement('canvas');
      try {
        await draw(work, shape); if (mine !== turn) return; picture.width = work.width; picture.height = work.height; picture.dataset.shape = shape; picture.dataset.drawn = '1'; picture.getContext('2d')!.drawImage(work, 0, 0);
        const blob = await new Promise<Blob | null>((done) => work.toBlob(done, 'image/png')); if (mine !== turn) return; if (!blob) throw new Error('no picture');
        file = new File([blob], `${TEXT.file}-${shape === 'wide' ? 'quer' : 'hoch'}.png`, { type: 'image/png' }); save.disabled = share.disabled = false; share.hidden = !navigator.canShare?.({ files: [file] }); if (status.textContent === TEXT.drawing) say('');
      } catch (e) { console.warn(e); if (mine === turn) say(TEXT.failed); }
    }
    const shapes = h('div', { class: 'segment', role: 'group', 'aria-label': TEXT.shape }, (Object.keys(SHAPES) as Shape[]).map((id) => h('button', { type: 'button', 'aria-pressed': String(id === shape), onclick: (e) => { shape = id; for (const b of shapes.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); render(); } }, TEXT[id])));
    const field = h('input', { type: 'text', maxlength: '40', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'words', enterkeyhint: 'done', placeholder: invented });
    field.value = typed; field.addEventListener('input', () => { typed = field.value; name.set(cleanName(typed, '')); clearTimeout(wait); wait = setTimeout(() => { render(); draw(small, 'wide').catch(() => {}); }, 250); });
    field.addEventListener('keydown', (e) => { if (e.key === 'Enter') field.blur(); });
    render();
    return h('div', { class: 'keep' }, h('div', { class: 'show' }, picture), h('div', { class: 'tools-of' }, shapes, h('label', {}, h('span', {}, TEXT.nameLabel), field), h('p', { class: 'privacy' }, TEXT.privacy), h('div', { class: 'do' }, save, share, copy), status), h('section', {}, h('h3', {}, TEXT.contactsTab), contactList(rows)));
  }
  return { teaser, sheet, ways: data().ways };
}
