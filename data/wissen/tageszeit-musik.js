export default {
  id: 'tageszeit-musik',
  title: 'Tageszeit, Musik und Betreuung',
  group: 'alltag',
  summary: 'Trainiere, wann es dir passt. Lieblingsmusik kann ein paar Wiederholungen bringen, und gute Betreuung lohnt sich vor allem fürs Gewicht und die Intensität.',
  evidence: 'gemischt',
  evidenceNote: 'Zur Tageszeit gibt es eine Meta-Analyse. Zu Musik und Betreuung stützen sich die Aussagen auf wenige, kleine Studien, die sich nicht verblinden lassen.',
  takeaways: [
    'Kraftzuwachs und Muskelaufbau sind morgens und abends ähnlich [1].',
    'Abends bist du oft etwas stärker. Wer regelmäßig morgens trainiert, gleicht das aus [1].',
    'Mit Lieblingsmusik schafften Trainierte mehr Wiederholungen im Bankdrücken [2].',
    'Die eigene Vorliebe zählt mehr als eine bestimmte Musikrichtung [3].',
    'Mit Betreuung wuchsen Trizeps und Teile des Oberschenkels in 8 Wochen stärker als ohne [4].'
  ],
  sections: [
    {
      h: 'Morgens oder abends',
      body: [
        { p: 'Ohne Gewöhnung ist die Kraft am Abend meist etwas höher. Trainierst du über Wochen morgens, verschwindet dieser Unterschied weitgehend. Beim Zuwachs an Kraft und Muskeln fand eine Meta-Analyse aus 11 Studien keinen nennenswerten Unterschied zwischen den Tageszeiten [1].' },
        { p: 'Wichtiger ist, dass du die Zeit durchhältst. Willst du an einem bestimmten Tag einen Rekord versuchen, trainiere vorher regelmäßig zur gleichen Uhrzeit.' }
      ]
    },
    {
      h: 'Musik',
      body: [
        { p: '12 Trainierte machten Bankdrücken mit 75 % ihres Maximums. Mit ihrer Lieblingsmusik schafften sie mehr Wiederholungen als mit Musik, die sie nicht mochten [2].' },
        { p: 'Eine Übersicht kommt zum gleichen Schluss: Am wichtigsten ist, dass du die Musik magst. Schnelle Titel über 120 Schläge pro Minute passen gut [3]. Die Teilnehmer wissen natürlich, was sie hören. Ein Teil des Effekts kann also Erwartung sein.' }
      ]
    },
    {
      h: 'Betreuung',
      body: [
        { p: 'In einer Studie trainierten 36 Erfahrene 8 Wochen lang mit oder ohne direkte Betreuung nach dem gleichen Plan. Mit Betreuung stiegen Kniebeuge und Muskeldicke an mehreren Stellen stärker, beim Bankdrücken gab es keinen Unterschied [4].' },
        { p: 'Vermutlich trainiert man beaufsichtigt härter und sauberer. Ein paar Stunden mit Trainer oder ein aufmerksamer Partner können also etwas bringen, gerade bei schweren Beinübungen.' }
      ]
    }
  ],
  practice: [
    'Wähle die Uhrzeit, zu der du am zuverlässigsten kommst.',
    'Plane morgens ein paar Minuten mehr zum Aufwärmen ein.',
    'Leg dir eine Playlist mit Titeln an, die du wirklich magst, und heb dir die besten für schwere Sätze auf.',
    'Hol dir für neue Grundübungen ein- bis zweimal Rückmeldung von einem Trainer.',
    'Halte Abstand zum Schlafen, wenn dich späte Einheiten wach halten.'
  ],
  optimize: [
    'Filme gelegentlich einen schweren Satz von der Seite. So siehst du Technik und Tiefe auch ohne Trainer.',
    'Vergleiche Leistungen nur zwischen Einheiten zur ähnlichen Tageszeit.',
    'Verabrede dich für den Beintag mit einem Trainingspartner. Dort war der Vorteil von Betreuung am deutlichsten.'
  ],
  sources: [
    { n: 1, authors: 'Grgic J, Lazinica B, Garofolini A, Schoenfeld BJ, Saner NJ, Mikulic P', year: 2019, title: 'The effects of time of day-specific resistance training on adaptations in skeletal muscle hypertrophy and muscle strength: A systematic review and meta-analysis', journal: 'Chronobiology International', doi: '10.1080/07420528.2019.1567524', type: 'Meta-Analyse', finding: '11 Studien: Zuwachs an Kraft und Muskeln morgens und abends ähnlich, Morgentraining gleicht den Kraftunterschied an.' },
    { n: 2, authors: 'Ballmann CG, McCullum MJ, Rogers RR, Marshall MR, Williams TD', year: 2021, title: 'Effects of Preferred vs. Nonpreferred Music on Resistance Exercise Performance', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000002981', type: 'Akutstudie', finding: '12 Trainierte: Lieblingsmusik brachte mehr Wiederholungen beim Bankdrücken mit 75 % des Maximums.' },
    { n: 3, authors: 'Grgić J', year: 2021, title: 'Effects of Music on Resistance Exercise Performance: A Narrative Review', journal: 'Strength and Conditioning Journal', doi: '10.1519/ssc.0000000000000682', type: 'Übersichtsarbeit', finding: 'Musik kann Kraftausdauer verbessern, am wichtigsten ist die eigene Vorliebe.' },
    { n: 4, authors: 'Coleman M, Burke R, Benavente C, Piñero A, Augustin F, Maldonado J, et al.', year: 2023, title: 'Supervision during resistance training positively influences muscular adaptations in resistance-trained individuals', journal: 'Journal of Sports Sciences', doi: '10.1080/02640414.2023.2261090', type: 'RCT', finding: '36 Trainierte, 8 Wochen: Mit Betreuung mehr Muskeldicke an Trizeps und Teilen des Quadrizeps und mehr Kniebeugekraft.' }
  ]
};
