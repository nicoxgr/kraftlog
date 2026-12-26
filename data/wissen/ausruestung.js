export default {
  id: 'ausruestung',
  title: 'Gürtel, Zughilfen, Schuhe und Atmung',
  group: 'alltag',
  summary: 'Gürtel und Zughilfen bringen in schweren Sätzen ein paar Wiederholungen mehr. Nötig sind sie nicht. Beim Atmen reicht eine einfache Regel.',
  evidence: 'schwach',
  evidenceNote: 'Alle Studien messen einzelne Einheiten. Ob Zubehör auf Dauer mehr Muskeln bringt oder Verletzungen verhindert, wurde hier nicht untersucht.',
  takeaways: [
    'Mit Gewichthebergürtel gelangen in schweren Kniebeugen 8,1 statt 6,5 Wiederholungen [1].',
    'Der Rücken war mit Gürtel nur gefühlt stabiler, gemessen nicht [1].',
    'Zughilfen bringen beim Kreuzheben mehr Wiederholungen und schonen die Griffkraft [2].',
    'Schuhe mit erhöhter Ferse machen die Kniebeuge aufrechter und verlagern Beugung in die Knie [3].',
    'Kurzes Luftanhalten ist bei schweren Sätzen normal und für Gesunde nach heutigem Stand kein Problem [4].'
  ],
  sections: [
    {
      h: 'Gürtel',
      body: [
        { p: 'Ein Gürtel gibt dem Bauch etwas, wogegen er drücken kann. 49 Personen machten Kniebeugen mit ihrem Gewicht für 6 Wiederholungen. Mit Gürtel schafften sie im Schnitt 8,1, ohne 6,5 [1].' },
        { p: 'Vor Verletzungen schützt er nach dieser Studie nicht nachweislich. Er ist ein Leistungswerkzeug, kein Schutzschild. Lern die Bauchspannung zuerst ohne.' }
      ]
    },
    {
      h: 'Zughilfen',
      body: [
        { p: '10 Frauen schafften mit Zughilfen mehr Wiederholungen im Kreuzheben bei 80 % ihres Maximums. Ihre Griffkraft ließ dabei weniger nach [2]. Das lohnt sich, wenn der Rücken oder die Beine das Ziel sind und die Hände vorher aufgeben.' }
      ]
    },
    {
      h: 'Schuhe',
      body: [
        { p: 'Gewichtheberschuhe haben eine feste, erhöhte Ferse. Bei 32 Personen beugten sich damit die Knie mehr und die Sprunggelenke weniger, der Oberkörper blieb aufrechter. Getestet wurde ohne Zusatzgewicht [3].' },
        { p: 'Bei 32 Trainierten mit 80 % ihres Maximums standen schwächere Personen damit nach vorn und hinten stabiler, seitlich eher wackeliger. Starke hatten keinen Unterschied [5]. Für die meisten reicht ein fester, flacher Schuh. Kommst du wegen steifer Sprunggelenke nicht tief, sind erhöhte Fersen einen Versuch wert.' }
      ]
    },
    {
      h: 'Atmung',
      body: [
        { p: 'Einfache Regel: beim Ablassen einatmen, beim Heben ausatmen. Bei schweren Lasten hältst du die Luft kurz an, das stabilisiert den Rumpf. Fachleute nennen das Pressatmung.' },
        { p: 'Über 80 % des Maximums und bei Sätzen bis zum Versagen lässt sie sich kaum vermeiden. Sie erhöht kurz den Blutdruck stark. Ein Gesundheitsrisiko für Gesunde ließ sich bisher nicht bestätigen [4].' },
        { warn: 'Bei Bluthochdruck, Herz- oder Gefäßkrankheiten, Augenleiden oder in der Schwangerschaft klärst du schwere Sätze mit Luftanhalten vorher ärztlich ab.' }
      ]
    }
  ],
  practice: [
    'Kauf Zubehör erst, wenn du ein konkretes Problem hast, zum Beispiel einen schwachen Griff beim Rudern.',
    'Setz den Gürtel nur in den schwersten Sätzen ein und wärm dich ohne ihn auf.',
    'Nutze Zughilfen für Rückenübungen, bei denen die Hände zuerst aufgeben.',
    'Trag beim Beintraining feste Schuhe. Weiche Laufschuhe wackeln unter Last.',
    'Atme in leichten und mittleren Sätzen durch. Halte die Luft nur für den schwersten Teil der Wiederholung an.'
  ],
  optimize: [
    'Willst du auch einen starken Griff, mach die ersten Sätze ohne Zughilfen und nimm sie nur am Ende.',
    'Notier in der App, ob du mit Gürtel oder Zughilfen trainiert hast. Sonst vergleichst du Sätze, die nicht vergleichbar sind.',
    'Zum Testen erhöhter Fersen reichen zwei kleine Gewichtsscheiben unter den Fersen bei leichter Last.'
  ],
  sources: [
    { n: 1, authors: 'Veltzke F, Qiu F, Bey ME, Legerlotz K', year: 2026, title: 'A Weight lifting Belt Increases Squat Performance and Subjectively Perceived But Not Objectively Measured Postural Stability', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000005426', type: 'Akutstudie', finding: '49 Personen: Mit Gürtel mehr Kniebeugen (8,1 gegen 6,5), gefühlt stabiler, gemessen nicht.' },
    { n: 2, authors: 'Trahey KM, Lapp EM, Talipan TN, Guydan TJ, Krupka AJ, Ellis CE', year: 2023, title: 'The Effect of Lifting Straps on Deadlift Performance in Females', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000004494', type: 'Akutstudie', finding: '10 Frauen: Zughilfen ermöglichten mehr Wiederholungen im Kreuzheben, die Griffkraft blieb eher erhalten.' },
    { n: 3, authors: 'Legg HS, Glaister M, Cleather DJ, Goodwin JE', year: 2017, title: 'The effect of weightlifting shoes on the kinetics and kinematics of the back squat', journal: 'Journal of Sports Sciences', doi: '10.1080/02640414.2016.1175652', type: 'Akutstudie', finding: '32 Personen: Gewichtheberschuhe mit mehr Kniebeugung, weniger Sprunggelenkbeugung und aufrechterem Oberkörper.' },
    { n: 4, authors: 'Hackett DA, Chow CM', year: 2013, title: 'The Valsalva maneuver: its effect on intra-abdominal pressure and safety issues during resistance exercise', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0b013e31827de07d', type: 'Übersichtsarbeit', finding: 'Pressatmung ist ab etwa 80 % des Maximums kaum vermeidbar. Ein erhöhtes Risiko für Gesunde ist nicht bestätigt.' },
    { n: 5, authors: 'Ocaña-García Á, Herrero-Atiénzar JM, López-Gullón JM, Bonacasa B, Bayonas-Ruiz A', year: 2026, title: 'Relative strength moderates the effect of weightlifting shoes on squat stability: a randomized crossover study', journal: 'Footwear Science', doi: '10.1080/19424280.2026.2750536', type: 'Akutstudie', finding: '32 Trainierte: Der Effekt der Schuhe auf die Standfestigkeit hing von der relativen Kraft ab.' }
  ]
};
