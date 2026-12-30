// Sheet for the alarm on the locked phone: topic for the ntfy app and a trial.

import { reach, switchAlarm, trial } from '../alarm.js';
import { esc } from '../format.js';
import { ic } from '../ui/icons.js';
import { openSheet, toast } from '../ui/sheet.js';

const TRIAL = 10; // seconds, enough to lock the phone
const missed = () => toast('Dein Server antwortet nicht. Ist Tailscale auf diesem Gerät an?', null, 6000);

/** Switches the alarm on when the service answers, then shows what is left to do. */
export async function turnOn() {
  let topic; try { topic = await reach(); } catch { return missed(); }
  switchAlarm(true); openAlarm(topic);
}
export async function openAlarm(topic) {
  if (!topic) try { topic = await reach(); } catch { return missed(); }
  return openSheet({
    title: 'Alarm einrichten', html: `<p class="muted">Am Ende einer Pause schickt dir dein Server „Pause vorbei“ über die App ntfy. Ist Kraftlog dann offen, bleibt die Mitteilung aus.</p>
      <ol class="steps-num"><li><b>Thema kopieren</b><small>Es wirkt wie ein Passwort, gib es nicht weiter.</small></li><li><b>In ntfy abonnieren</b><small>Auf das Plus tippen, das Thema einfügen und Mitteilungen erlauben.</small></li><li><b>Probealarm starten</b><small>Danach das iPhone sofort sperren.</small></li></ol>
      <div class="stack"><label class="field"><span>Thema</span><input type="text" value="${esc(topic)}" readonly></label>
      <button type="button" class="btn soft" data-a="copy">${ic('copy', 'sm')}Thema kopieren</button><button type="button" class="btn primary" data-a="trial">Probealarm in ${TRIAL} Sekunden</button></div>
      <p class="hint">Der Alarm klappt nur, solange Tailscale am iPhone verbunden ist. Damit er auch bei stummem iPhone klingt, schalte in ntfy „Critical Alerts“ ein, falls deine Version das anbietet.</p>`,
    on: {
      copy: async () => { try { await navigator.clipboard.writeText(topic); toast('Thema kopiert'); } catch { toast('Kopieren geht hier nicht. Halt das Thema gedrückt und kopier es von Hand.', null, 6000); } },
      trial: async (el) => { el.disabled = true; const ok = await trial(TRIAL); el.disabled = false; if (ok) toast('Alarm ist gestellt. Sperr jetzt das iPhone.', null, 6000); else missed(); },
    },
  });
}
