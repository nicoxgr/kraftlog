export default {
  id: 'gewohnheiten',
  title: 'Dranbleiben',
  group: 'alltag',
  summary: 'Der beste Plan ist der, den du durchhältst. Feste Tage, ein klarer Auslöser und einfaches Mitschreiben helfen dabei nachweislich.',
  evidence: 'mittel',
  evidenceNote: 'Es gibt Meta-Analysen zu Gewohnheiten und Selbstbeobachtung bei Bewegung allgemein. Speziell zum Gym liegen nur einzelne Studien vor, meist über wenige Wochen.',
  takeaways: [
    'Neue Mitglieder im Gym wurden aktiver, wenn sie einen festen Auslöser und eine feste Routine planten [1].',
    'Wer in den ersten 6 Wochen mindestens viermal pro Woche kam, baute eher eine Gewohnheit auf [2].',
    'Regelmäßigkeit war dabei wichtiger als Spaß [2].',
    'Ziele setzen und den eigenen Fortschritt beobachten stärkt die Motivation [3].',
    'Programme zum Aufbau von Gewohnheiten steigern die Aktivität, der Effekt ist klein [4].'
  ],
  sections: [
    {
      h: 'So wird Training zur Gewohnheit',
      body: [
        { p: 'Eine Gewohnheit entsteht, wenn du in der gleichen Situation immer wieder das Gleiche tust. Dann brauchst du weniger Willenskraft. Am Anfang ist es also klug, Tag, Uhrzeit und Weg zum Gym gleich zu halten.' },
        { p: 'In einer Studie mit 94 neuen Gym-Mitgliedern plante eine Gruppe feste Auslöser und eine gleichbleibende Routine. Nach 8 Wochen bewegte sie sich mehr als die Vergleichsgruppe. Das zeigten Messgeräte und Selbstauskunft [1].' },
        { p: 'Eine Beobachtung von 111 neuen Mitgliedern über 12 Wochen fand vier Faktoren für eine stärkere Gewohnheit [2]:' },
        { ul: ['Regelmäßigkeit', 'Ein einfacher Ablauf', 'Eine Umgebung, in der du dich wohlfühlst', 'Spaß'] },
        { p: 'Vier Einheiten pro Woche sind kein Muss. Die Studie zeigt aber, dass Häufigkeit am Anfang hilft. Drei kurze Einheiten sind dafür besser als eine lange.' }
      ]
    },
    {
      h: 'Ziele und Mitschreiben',
      body: [
        { p: 'In einer Auswertung von 89 Studien mit 19.212 Personen stärkten Ziele, Selbstbeobachtung und praktisches Üben die Motivation. Die Effekte waren klein bis mittel [3].' },
        { p: 'Das Prinzip wirkt auch im Alltag: Schrittzähler plus Ziel oder Beratung brachten in 85 Studien 926 Schritte mehr pro Tag. Nach dem Ende des Programms blieben 413 davon übrig [5].' },
        { tip: 'Dein Trainingslog ist genau so eine Selbstbeobachtung. Du siehst schwarz auf weiß, dass sich etwas bewegt, auch wenn der Spiegel noch nichts zeigt.' }
      ]
    },
    {
      h: 'Wenn es hakt',
      body: [
        { p: 'Bei Programmen zu Gewohnheiten half Problemlösen: vorher überlegen, was dazwischenkommt und was du dann tust. Belohnung durch andere ging dagegen eher mit weniger Wirkung einher [4]. Plane also lieber, was du bei Regen, Überstunden oder Müdigkeit machst.' }
      ]
    }
  ],
  practice: [
    'Leg feste Trainingstage und Uhrzeiten fest und trag sie wie Termine ein.',
    'Häng das Training an etwas, das ohnehin passiert, zum Beispiel direkt nach der Arbeit, ohne Zwischenstopp zu Hause.',
    'Pack die Tasche am Abend vorher.',
    'Lege eine Kurzfassung für schlechte Tage fest: drei Übungen, 25 Minuten.',
    'Verpasst du eine Einheit, mach einfach mit der nächsten weiter. Nachholen musst du nichts.'
  ],
  optimize: [
    'Setz dir Ziele, die du selbst steuerst, zum Beispiel drei Einheiten pro Woche über acht Wochen statt fünf Kilo Muskeln.',
    'Schau alle vier Wochen auf deinen Verlauf statt nach jeder Einheit. Einzelne schlechte Tage sagen nichts.',
    'Such dir Übungen und ein Studio, die du magst. Spaß war in der Studie der schwächste der vier Faktoren, half aber trotzdem [2].'
  ],
  sources: [
    { n: 1, authors: 'Kaushal N, Rhodes RE, Spence JC, Meldrum JT', year: 2017, title: 'Increasing Physical Activity Through Principles of Habit Formation in New Gym Members: a Randomized Controlled Trial', journal: 'Annals of Behavioral Medicine', doi: '10.1007/s12160-017-9881-5', type: 'RCT', finding: '94 neue Gym-Mitglieder: Feste Auslöser und Routine steigerten die Aktivität in 8 Wochen (gemessen d = 0,39).' },
    { n: 2, authors: 'Kaushal N, Rhodes RE', year: 2015, title: 'Exercise habit formation in new gym members: a longitudinal study', journal: 'Journal of Behavioral Medicine', doi: '10.1007/s10865-015-9640-7', type: 'Beobachtungsstudie', finding: '111 neue Mitglieder: Mindestens 4 Einheiten pro Woche über 6 Wochen, dazu Regelmäßigkeit und Einfachheit, gingen mit einer stärkeren Gewohnheit einher.' },
    { n: 3, authors: 'Knittle K, Nurmi J, Crutzen R, Hankonen N, Beattie M, Dombrowski SU', year: 2018, title: 'How can interventions increase motivation for physical activity? A systematic review and meta-analysis', journal: 'Health Psychology Review', doi: '10.1080/17437199.2018.1435299', type: 'Meta-Analyse', finding: '89 Studien: Ziele, Selbstbeobachtung und Üben stärkten die Motivation (d 0,12 bis 0,46).' },
    { n: 4, authors: 'Ma H, Wang A, Pei R, Piao M', year: 2023, title: 'Effects of habit formation interventions on physical activity habit strength: meta-analysis and meta-regression', journal: 'International Journal of Behavioral Nutrition and Physical Activity', doi: '10.1186/s12966-023-01493-3', type: 'Meta-Analyse', finding: '10 Studien: Gewohnheitsprogramme steigerten die Aktivität leicht (SMD 0,31), Problemlösen half.' },
    { n: 5, authors: 'Vetrovsky T, Borowiec A, Juřík R, Wahlich C, Śmigielski W, Steffl M, et al.', year: 2022, title: 'Do physical activity interventions combining self-monitoring with other components provide an additional benefit compared with self-monitoring alone? A systematic review and meta-analysis', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2021-105198', type: 'Meta-Analyse', finding: '85 Studien, 12.057 Personen: Selbstbeobachtung plus Beratung oder Ziel brachte 926 Schritte mehr pro Tag, später noch 413.' }
  ]
};
