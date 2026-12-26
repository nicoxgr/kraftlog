// Sheets for the cloud copy: connect, state, restore, solve a conflict.

import { S, on } from '../store.js';
import { cloud, statusText, cleanRepo, connect, disconnect, sync, peek, pushOver, pull } from '../sync.js';
import { date, plural, esc } from '../format.js';
import { refresh } from '../nav.js';
import { $ } from '../ui/dom.js';
import { ic } from '../ui/icons.js';
import { openSheet, confirm, ask, toast } from '../ui/sheet.js';

/** On GitHub Pages the owner is part of the address. */
const suggest = () => (/\.github\.io$/.test(location.hostname) ? `${location.hostname.split('.')[0]}/kraftlog-daten` : '');
/** Form for a new key with everything filled in that GitHub allows. The repository has to be picked there. */
const keyUrl = (repo) => `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: 'Kraftlog', description: 'Cloud-Sync der Trainings-App', ...(repo.includes('/') ? { target_name: repo.split('/')[0] } : {}), expires_in: '366', contents: 'write' })}`;
const has = (list) => (list.length ? `${plural(list.length, 'Training', 'Trainings')}, das letzte am ${date(Math.max(...list.map((w) => w.start)), 'dayY')}` : 'keine Trainings');

export function openCloud() { const c = cloud(); return !c ? connectSheet() : c.conflict ? solve() : stateSheet(); }

function connectSheet(repo = suggest()) {
  return openSheet({
    title: 'Cloud-Sync', html: `<p class="muted">Kraftlog lädt deinen Stand nach jedem Training in ein privates GitHub-Repo. Dafür braucht die App einmal einen Schlüssel, der nur für dieses Repo gilt.</p>
      <form class="stack"><label class="field"><span>Privates Repo</span><input name="repo" type="text" value="${esc(repo)}" placeholder="name/kraftlog-daten" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next"></label>
      <ol class="steps-num"><li><b>Schlüssel auf GitHub anlegen</b><small>Name, Laufzeit und Schreibrecht sind schon ausgefüllt.</small></li><li><b>Repo auswählen</b><small>Bei „Repository access“ auf „Only select repositories“ tippen und dein Repo markieren.</small></li><li><b>Kopieren und hier einfügen</b><small>Ganz unten auf „Generate token“, dann den Schlüssel kopieren.</small></li></ol>
      <a class="btn soft" data-key target="_blank" rel="noopener">${ic('share', 'sm')}Schlüssel anlegen</a>
      <label class="field"><span>Schlüssel</span><input name="key" type="password" placeholder="github_pat_…" autocomplete="off" enterkeyhint="done"></label>
      <button class="btn primary big">Verbinden</button><p class="hint">Der Schlüssel bleibt auf diesem Gerät. Er steht in keinem Backup.</p></form>`,
    mount(d, close) {
      const f = $('form', d), a = $('[data-key]', d), btn = $('.btn.primary', d), url = () => { a.href = keyUrl(cleanRepo(f.elements.repo.value)); };
      url(); f.elements.repo.oninput = url;
      f.onsubmit = async (e) => {
        e.preventDefault();
        const name = cleanRepo(f.elements.repo.value), key = f.elements.key.value.trim();
        if (!name) return toast('Das Repo braucht die Form name/repo.');
        if (!/^[\w-]{20,}$/.test(key)) return toast('Füg den ganzen Schlüssel ein.');
        btn.disabled = true; btn.textContent = 'Wird verbunden …';
        try { await connect(name, key); } catch (x) { btn.disabled = false; btn.textContent = 'Verbinden'; return toast(x.message, null, 6000); }
        close(true); refresh();
        const c = cloud(); if (c?.conflict) solve(); else toast(c?.error ? statusText(c) : 'Cloud-Sync ist eingerichtet');
      };
    },
  });
}

function stateSheet() {
  const c = cloud();
  return openSheet({
    title: 'Cloud-Sync', html: `<p data-state></p><p class="hint">${esc(c.repo)}. Kraftlog gleicht beim Öffnen und nach jedem Training ab. Frühere Stände bleiben auf GitHub erhalten.</p><div class="stack">
      <button type="button" class="btn primary" data-a="now">Jetzt hochladen</button><button type="button" class="btn soft" data-a="pull">Aus der Cloud wiederherstellen</button><button type="button" class="btn soft" data-a="key">Neuen Schlüssel eintragen</button><button type="button" class="btn danger" data-a="off">Trennen</button></div>`,
    mount(d) { const draw = () => { const n = cloud(); $('[data-state]', d).textContent = `${statusText(n)}.`; $('[data-a=now]', d).disabled = !!n?.running; }; draw(); return on('cloud', draw); },
    on: {
      now: async (el, e, close) => { await sync(); const n = cloud(); if (n?.conflict) { close(); solve(); } else toast(n?.error || !n?.at ? statusText(n) : 'Alles ist hochgeladen'); },
      pull: async (el, e, close) => {
        el.disabled = true; let far; try { far = await peek(); } catch (x) { return toast(x.message, null, 6000); } finally { el.disabled = false; }
        if (!(await confirm('Stand wiederherstellen?', `In der Cloud: ${has(far.data.workouts)}. In der App: ${has(S.workouts)}. Der Stand aus der Cloud ersetzt alles, was jetzt in der App ist.`, 'Ersetzen'))) return;
        if (await take(far)) close();
      },
      key: (el, e, close) => { close(); connectSheet(c.repo); },
      off: async (el, e, close) => { if (await confirm('Cloud-Sync trennen?', 'Kraftlog vergisst den Schlüssel und lädt nichts mehr hoch. Die Kopie auf GitHub bleibt.', 'Trennen')) { disconnect(); close(); refresh(); } },
    },
  });
}
async function take(far) { try { await pull(far); toast('Stand aus der Cloud geladen'); refresh(); return true; } catch (e) { toast(e.message, null, 6000); return false; } }

/** Cloud and phone differ and neither may win on its own. */
async function solve() {
  let far; try { far = await peek(); } catch (e) { if (['key', 'repo'].includes(e.kind)) return connectSheet(cloud()?.repo); if (e.kind) return toast(e.message, null, 6000); }
  const mine = S.workouts.length;
  const pick = await ask('Welcher Stand gilt?', '', [...(far ? [{ id: 'pull', label: 'Aus der Cloud holen', cls: mine ? 'soft' : 'primary' }] : []), ...(mine ? [{ id: 'push', label: 'Vom Gerät hochladen', cls: 'soft' }] : []), { id: 'off', label: 'Cloud-Sync trennen', cls: 'soft' }],
    `<p><b>In der Cloud:</b> ${far ? has(far.data.workouts) : 'eine Datei, die Kraftlog nicht lesen kann'}.</p><p><b>In der App:</b> ${has(S.workouts)}.</p><p class="muted">Der gewählte Stand ersetzt den anderen. Bis dahin lädt Kraftlog nichts hoch.</p>`);
  if (pick === 'pull') await take(far);
  if (pick === 'push') try { await pushOver(); toast('Stand vom Gerät hochgeladen'); } catch (e) { toast(e.message, null, 6000); }
  if (pick === 'off') disconnect();
  if (pick) refresh();
}
