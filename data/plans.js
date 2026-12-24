// Training plans. One line per exercise: id, sets, optional rep range. A leading + joins the exercise above in a superset.
// f: last set to failure, d: a drop set after the last set, top: first set heavy, the others with less weight.

export const PLANS = [
  {
    id: 'gk-2', name: 'Ganzkörper, 2 Tage', days: 2, level: [1, 2], time: 60, badge: 'Wenig Zeit',
    text: 'Zwei Einheiten, die alles treffen. Mehr als genug für einen starken Anfang und um in vollen Wochen dranzubleiben.',
    who: 'Für den Einstieg, stressige Phasen oder neben einer anderen Sportart.',
    order: 'Zum Beispiel Montag und Donnerstag, dazwischen mindestens ein freier Tag.',
    list: [
      ['Ganzkörper A', 'beinpresse 3|bankdruecken-lh 3|latzug-breit 3|beinbeuger-liegend 3|seitheben-kh 3|curl-kh 2|+trizepsdruecken-seil 2|wadenheben-stehend-maschine 2'],
      ['Ganzkörper B', 'rumaenisches-kreuzheben-lh 3|schraegbankdruecken-kh 3|kabelrudern-eng 3|beinstrecker 3|reverse-butterfly 3|hammercurl-kh 2|+trizeps-ueberkopf-seil 2|crunch-kabel 3'],
    ],
  },
  {
    id: 'gk-3', name: 'Ganzkörper, 3 Tage', days: 3, level: [1, 2], time: 65, badge: 'Bester Einstieg',
    text: 'Jeder Muskel dreimal pro Woche mit wenigen, frischen Sätzen. Du übst die Grundübungen oft und machst am Anfang sehr schnelle Fortschritte.',
    who: 'Für die ersten ein bis zwei Jahre und für alle, die drei Termine sicher schaffen.',
    order: 'Zum Beispiel Montag, Mittwoch, Freitag.',
    list: [
      ['Ganzkörper A', 'kniebeuge-lh 3|bankdruecken-lh 3|rudern-brustgestuetzt-kh 3|beinbeuger-sitzend 2|seitheben-kabel 3|curl-sz 2|+trizepsdruecken-seil 2'],
      ['Ganzkörper B', 'rumaenisches-kreuzheben-lh 3|schulterdruecken-kh-sitzend 3|latzug-neutral 3|beinstrecker 3|butterfly-maschine 3|wadenheben-stehend-maschine 3|crunch-kabel 3'],
      ['Ganzkörper C', 'beinpresse 3|schraegbankdruecken-kh 3|kabelrudern-breit 3|beinbeuger-liegend 3|reverse-butterfly 3|hammercurl-kh 2|+trizeps-ueberkopf-seil 2|wadenheben-sitzend-maschine 2'],
    ],
  },
  {
    id: 'ppl-3', name: 'Push, Pull, Beine, 3 Tage', days: 3, level: [2, 3], time: 65, badge: '',
    text: 'Klar getrennt nach Drücken, Ziehen und Beinen. Jeder Muskel kommt direkt nur einmal pro Woche dran, dafür mit mehr Sätzen.',
    who: 'Für alle, die kurze Trainingswochen haben und Muskelgruppen lieber am Stück trainieren.',
    order: 'In fester Reihenfolge, egal an welchen Tagen. Mit einem vierten Tag startest du einfach von vorn.',
    list: [
      ['Push', 'bankdruecken-lh 4|schraegbankdruecken-kh 3|kabelzug-ueberkreuz 3 f|schulterpresse-maschine 2|seitheben-kabel 4|trizeps-ueberkopf-seil 3|trizepsdruecken-stange 3 f'],
      ['Pull', 'latzug-breit 4|rudern-brustgestuetzt-kh 4|kabelrudern-eng 3|face-pull 3|shrugs-kh 2|schraegbank-curl 3|preacher-curl-maschine 3 f'],
      ['Beine', 'kniebeuge-lh 4|rumaenisches-kreuzheben-lh 3|beinstrecker 3 f|beinbeuger-sitzend 3|adduktoren-maschine 2|wadenheben-stehend-maschine 4|beinheben-haengend 3'],
    ],
  },
  {
    id: 'ok-uk-4', name: 'Oberkörper / Unterkörper, 4 Tage', days: 4, level: [2, 1, 3], time: 70, badge: 'Allrounder',
    text: 'Jeder Muskel zweimal pro Woche, genug Zeit zwischen den Einheiten und viel Platz für Volumen. Für die meisten der beste Kompromiss aus Aufwand und Ertrag.',
    who: 'Für alle mit etwas Erfahrung, die vier Termine schaffen.',
    order: 'Zum Beispiel Montag und Dienstag, Donnerstag und Freitag.',
    list: [
      ['Oberkörper A', 'bankdruecken-lh 4 5-8 top|rudern-brustgestuetzt-kh 4|schulterdruecken-kh-sitzend 3|latzug-neutral 3|seitheben-kabel 3 f|curl-sz 3|+trizepsdruecken-seil 3'],
      ['Unterkörper A', 'kniebeuge-lh 4 5-8 top|rumaenisches-kreuzheben-lh 3|beinstrecker 3 f|beinbeuger-sitzend 3|wadenheben-stehend-maschine 4|crunch-kabel 3'],
      ['Oberkörper B', 'latzug-breit 4|schraegbankdruecken-kh 4|kabelrudern-breit 3|butterfly-maschine 3 f|seitheben-kh 3|reverse-butterfly 3|bayesian-curl 3|+trizeps-ueberkopf-seil 3'],
      ['Unterkörper B', 'beinpresse 4|hip-thrust-lh 3|beinbeuger-liegend 3 f|bulgarian-split-squat 2|adduktoren-maschine 2|wadenheben-sitzend-maschine 4|beinheben-haengend 3'],
    ],
  },
  {
    id: 'torso-limbs-4', name: 'Torso / Arme und Beine, 4 Tage', days: 4, level: [3, 2], time: 70, badge: 'Für starke Arme',
    text: 'Torso heißt Brust, Rücken und Schultern. Am zweiten Tag kommen Beine und Arme dran, dadurch trainierst du die Arme ausgeruht statt am Ende einer langen Einheit.',
    who: 'Für Fortgeschrittene, deren Arme im Oberkörpertag zu kurz kommen.',
    order: 'Zum Beispiel Montag und Dienstag, Donnerstag und Freitag.',
    list: [
      ['Torso A', 'bankdruecken-lh 4 5-8 top|latzug-breit 4|kabelzug-ueberkreuz 3 f|kabelrudern-eng 4|seitheben-kabel 4|reverse-butterfly 3'],
      ['Arme und Beine A', 'kniebeuge-lh 4|beinbeuger-sitzend 4|curl-sz 4|+french-press-sz 4|hammercurl-kh 3|+trizepsdruecken-seil 3 f|wadenheben-stehend-maschine 4'],
      ['Torso B', 'schraegbankdruecken-kh 4|rudern-brustgestuetzt-kh 4|latzug-neutral 3|butterfly-maschine 3|schulterpresse-maschine 2|seitheben-kh 3 d|face-pull 3'],
      ['Arme und Beine B', 'rumaenisches-kreuzheben-lh 4|beinpresse 3|beinstrecker 3 f|bayesian-curl 3|+trizeps-ueberkopf-seil 3|preacher-curl-maschine 3 f|wadenheben-sitzend-maschine 4'],
    ],
  },
  {
    id: 'ok-fokus-4', name: 'Oberkörper-Schwerpunkt, 4 Tage', days: 4, level: [2, 3], time: 70, badge: 'Oberkörper',
    text: 'Drei Tage für den Oberkörper, ein kräftiger Tag für die Beine. Brust, Rücken, Schultern und Arme bekommen viel Volumen, die Beine bleiben im wirksamen Bereich.',
    who: 'Für alle, die bewusst am Oberkörper zulegen wollen.',
    order: 'Den Beintag in die Mitte legen, zum Beispiel Montag, Dienstag, Donnerstag, Samstag.',
    list: [
      ['Push', 'bankdruecken-lh 4 5-8 top|schraegbankdruecken-kh 3|kabelzug-ueberkreuz 3 f|schulterpresse-maschine 2|seitheben-kabel 4|trizeps-ueberkopf-seil 3|trizepsdruecken-stange 2 f'],
      ['Pull', 'latzug-breit 4|rudern-brustgestuetzt-kh 4|kabelrudern-breit 3|reverse-butterfly 3|shrugs-kh 2|schraegbank-curl 3|preacher-curl-maschine 2 f'],
      ['Beine', 'beinpresse 4|rumaenisches-kreuzheben-lh 3|beinstrecker 4 f|beinbeuger-liegend 4|adduktoren-maschine 2|wadenheben-stehend-maschine 5|crunch-kabel 3'],
      ['Oberkörper', 'schraegbankdruecken-lh 3|latzug-neutral 3|butterfly-maschine 3|kabelrudern-eng 3|seitheben-kh 4 d|hammercurl-kh 3|+trizepsdruecken-seil 3'],
    ],
  },
  {
    id: 'ppl-ok-uk-5', name: 'Push, Pull, Beine plus Ober / Unter, 5 Tage', days: 5, level: [2, 3], time: 65, badge: 'Viel Volumen',
    text: 'Verbindet beide Welten: Jeder Muskel kommt zweimal pro Woche dran, die Einheiten bleiben überschaubar, und die Woche behält zwei freie Tage.',
    who: 'Für Fortgeschrittene, die gern und oft trainieren.',
    order: 'Montag bis Mittwoch Push, Pull, Beine, dann ein freier Tag, Freitag und Samstag Ober- und Unterkörper.',
    list: [
      ['Push', 'bankdruecken-lh 4 5-8 top|schraegbankdruecken-kh 3|kabelzug-ueberkreuz 3 f|seitheben-kabel 4|trizeps-ueberkopf-seil 3|trizepsdruecken-stange 3 f'],
      ['Pull', 'latzug-breit 4|rudern-brustgestuetzt-kh 4|ueberzuege-kabel 2|reverse-butterfly 4|schraegbank-curl 3|hammercurl-kh 3'],
      ['Beine', 'kniebeuge-lh 4 5-8 top|beinbeuger-sitzend 4|beinstrecker 3 f|adduktoren-maschine 2|wadenheben-stehend-maschine 4|crunch-kabel 3'],
      ['Oberkörper', 'schraegbankdruecken-lh 3|kabelrudern-breit 4|brustpresse-maschine 3|latzug-neutral 3|seitheben-kh 4 d|preacher-curl-maschine 3|+trizepsdruecken-seil 3'],
      ['Unterkörper', 'rumaenisches-kreuzheben-lh 4|beinpresse 4|beinbeuger-liegend 3 f|bulgarian-split-squat 2|wadenheben-sitzend-maschine 4|beinheben-haengend 3'],
    ],
  },
  {
    id: 'split-5', name: 'Klassischer 5er-Split', days: 5, level: [3], time: 60, badge: 'Old School',
    text: 'Ein Muskel pro Tag, maximaler Fokus und Pump. Bei gleicher Satzzahl wächst man damit ähnlich gut, nur musst du alle Sätze eines Muskels in eine Einheit packen. Verpasst du einen Tag, fehlt dieser Muskel die ganze Woche.',
    who: 'Für Erfahrene, die sehr intensiv trainieren und danach mehrere Tage Pause für einen Muskel mögen.',
    order: 'Fünf Tage am Stück oder mit einem freien Tag nach dem Beintraining.',
    list: [
      ['Brust', 'bankdruecken-lh 4 5-8 top|schraegbankdruecken-kh 4|kabelzug-ueberkreuz 3|butterfly-maschine 3 d|crunch-kabel 3'],
      ['Rücken', 'latzug-breit 4|rudern-lh 4|latzug-neutral 3|kabelrudern-eng 3|ueberzuege-kabel 2 f|shrugs-kh 3'],
      ['Beine', 'kniebeuge-lh 4|rumaenisches-kreuzheben-lh 4|beinpresse 3|beinbeuger-sitzend 4|beinstrecker 4 d|wadenheben-stehend-maschine 5'],
      ['Schultern', 'schulterdruecken-kh-sitzend 4|seitheben-kabel 5 f|seitheben-maschine 3 d|reverse-butterfly 4|face-pull 3|beinheben-haengend 3'],
      ['Arme', 'curl-sz 4|+french-press-sz 4|schraegbank-curl 3|+trizeps-ueberkopf-seil 3|hammercurl-kh 3|+trizepsdruecken-seil 3 d|wadenheben-sitzend-maschine 4'],
    ],
  },
  {
    id: 'ppl-6', name: 'Push, Pull, Beine, 6 Tage', days: 6, level: [3, 2], time: 60, badge: 'Klassiker',
    text: 'Der bekannteste Split für viel Volumen: zwei Durchgänge pro Woche, jeder mit eigenen Übungen. Die Einheiten sind kürzer, dafür gibt es nur einen freien Tag.',
    who: 'Für Fortgeschrittene mit gutem Schlaf und einem Alltag, der sechs Termine hergibt.',
    order: 'Zweimal Push, Pull, Beine, danach ein freier Tag. Wird dir das zu viel, häng nach jedem Durchgang einen Ruhetag an.',
    list: [
      ['Push A', 'bankdruecken-lh 4 5-8 top|schulterpresse-maschine 3|kabelzug-ueberkreuz 3 f|seitheben-kabel 4|trizeps-ueberkopf-seil 3'],
      ['Pull A', 'latzug-breit 4|rudern-brustgestuetzt-kh 4|reverse-butterfly 3|curl-sz 3|hammercurl-kh 2 f'],
      ['Beine A', 'kniebeuge-lh 4 5-8 top|beinbeuger-sitzend 4|beinstrecker 3|wadenheben-stehend-maschine 4|crunch-kabel 3'],
      ['Push B', 'schraegbankdruecken-kh 4|brustpresse-maschine 3|butterfly-maschine 2 f|seitheben-kh 4 d|trizepsdruecken-seil 4'],
      ['Pull B', 'kabelrudern-breit 4|latzug-neutral 3|ueberzuege-kabel 2|face-pull 3|bayesian-curl 3|preacher-curl-maschine 2 f'],
      ['Beine B', 'rumaenisches-kreuzheben-lh 4|beinpresse 4|beinbeuger-liegend 3 f|adduktoren-maschine 2|wadenheben-sitzend-maschine 4|beinheben-haengend 3'],
    ],
  },
  {
    id: 'arnold-6', name: 'Arnold-Split, 6 Tage', days: 6, times: 2, level: [3], time: 70, badge: 'Pump',
    text: 'Brust mit Rücken, Schultern mit Armen, dann Beine. Gegenspieler im Supersatz sparen viel Zeit und sorgen für ordentlich Pump, die Arme bekommen einen eigenen Tag.',
    who: 'Für Erfahrene, die hohes Volumen gut vertragen und Supersätze mögen.',
    order: 'Zwei Durchgänge pro Woche, danach ein freier Tag.',
    list: [
      ['Brust und Rücken', 'bankdruecken-lh 3|+latzug-breit 3|schraegbankdruecken-kh 3|+rudern-brustgestuetzt-kh 3|kabelzug-ueberkreuz 2|+kabelrudern-eng 2'],
      ['Schultern und Arme', 'schulterpresse-maschine 2|seitheben-kabel 4 d|reverse-butterfly 3|curl-sz 3|+french-press-sz 3|schraegbank-curl 2|+trizeps-ueberkopf-seil 2'],
      ['Beine', 'beinpresse 3|rumaenisches-kreuzheben-lh 3|beinstrecker 3 f|beinbeuger-sitzend 3|wadenheben-stehend-maschine 4|crunch-kabel 3'],
    ],
  },
];

const LIGHT = /beuger|strecker|curl|butterfly|heben-k|heben-m|heben-s|kabelzug|trizeps|face|fly|adduktoren|shrugs|crunch|french/;
/** Turns the short notation into templates: [{ name, items }] */
export function planDays(plan) {
  return plan.list.map(([name, text]) => {
    let ss = 0, items = [];
    for (const line of text.split('|')) {
      const join = line[0] === '+', [ex, n, ...rest] = line.slice(+join).split(' '), range = rest.find((x) => /^\d+-\d+$/.test(x))?.split('-').map(Number), has = (f) => rest.includes(f);
      const rir = LIGHT.test(ex) && !/kreuzheben/.test(ex) ? 1 : 2, sets = Array.from({ length: +n }, (_, i) => ({ t: has('top') ? (i ? 'bo' : 'top') : 'n', ...(range ? (has('top') && i ? { lo: range[1], hi: range[1] + 4 } : { lo: range[0], hi: range[1] }) : {}), rir: has('f') && i === n - 1 ? 0 : rir }));
      if (has('d')) sets.push({ t: 'd' });
      const it = { ex, sets };
      if (join) { const prev = items.at(-1); prev.ss ||= ++ss; it.ss = prev.ss; }
      items.push(it);
    }
    return { name, items };
  });
}
