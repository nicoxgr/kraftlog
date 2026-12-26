export default {
  id: 'mahlzeiten',
  title: 'Mahlzeiten, Trinken und Training',
  group: 'ernaehrung',
  summary: 'Nüchtern zu trainieren kostet dich keine Muskeln, manchmal aber Wiederholungen. Trink genug, der Rest ist Feinschliff.',
  evidence: 'gemischt',
  evidenceNote: 'Zum Trinken gibt es eine solide Meta-Analyse. Zu Frühstück, Nüchterntraining und Protein vor dem Schlafen liegen nur wenige kleine Studien vor.',
  takeaways: [
    'Über 12 Wochen brachten nüchternes Training und Training nach dem Essen gleich viel Muskeln und Kraft [1].',
    'Ohne gewohntes Frühstück sanken die Kniebeuge-Wiederholungen von 68 auf 58 [2].',
    'Ein Teil davon ist Hunger und Kopfsache: Ein Frühstück fast ohne Kalorien half genauso gut [3].',
    'Wassermangel senkt die Kraft um 5,5 % und die Kraftausdauer um 8,3 % [4].',
    'Protein vor dem Schlafen ist eine Möglichkeit, dein Tagesziel zu erreichen, aber kein Muss [5].'
  ],
  sections: [
    {
      h: 'Nüchtern oder nach dem Essen',
      body: [
        { p: 'In einer brasilianischen Studie trainierten 28 Personen 12 Wochen lang zweimal pro Woche, entweder morgens nüchtern oder nach dem Essen. Muskeldicke und Kraft stiegen in beiden Gruppen gleich [1].' },
        { p: 'In der einzelnen Einheit kann es anders aussehen. 16 Trainierte, die sonst immer frühstücken, schafften ohne Frühstück weniger Kniebeugen (58 statt 68) und etwas weniger Bankdrücken (38 statt 40) [2].' },
        { p: 'Dann wurde es spannend: In der Folgestudie bekamen 22 Männer Wasser, ein echtes Frühstück oder ein zähes Getränk fast ohne Energie. Beide Frühstücke brachten gleich viele Kniebeugen (44 und 43), Wasser nur 38 [3]. Satt zu sein scheint also wichtiger zu sein als die Kohlenhydrate selbst.' }
      ]
    },
    {
      h: 'Trinken',
      body: [
        { p: 'Eine Meta-Analyse aus 28 Arbeiten zeigt: Mit Wassermangel sinken Kraft und Kraftausdauer spürbar, die Sprunghöhe dagegen nicht [4]. Die Studien haben die Teilnehmer oft gezielt schwitzen lassen. Ein bisschen Durst vor dem Training ist nicht dasselbe.' },
        { p: 'Ein einfacher Test ist die Farbe des Urins. Hellgelb passt, dunkelgelb heißt trinken.' }
      ]
    },
    {
      h: 'Protein vor dem Schlafen',
      body: [
        { p: '20 bis 40 g Casein etwa 30 Minuten vor dem Schlafen erhöhen nachts den Muskelaufbau. In Trainingsstudien über 10 bis 12 Wochen hatten junge Männer damit teils mehr Zuwachs. Sie aßen aber auch insgesamt mehr Protein [5]. Entscheidend ist wahrscheinlich die Menge am Tag.' }
      ]
    },
    {
      h: 'Fett und Testosteron',
      body: [
        { p: 'Sehr fettarme Ernährung senkte in 6 kleinen Studien mit 206 Männern das Testosteron leicht [6]. Zu dieser Arbeit gibt es inzwischen eine Korrektur. Ob sich der kleine Unterschied je auf Muskeln auswirkt, wurde nicht untersucht.' },
        { p: 'Als Faustregel reichen etwa 0,6 bis 1 g Fett pro Kilogramm Körpergewicht. Im Defizit gehst du besser nicht dauerhaft darunter.' }
      ]
    }
  ],
  practice: [
    'Trainiere nüchtern, wenn es in deinen Tag passt. Iss vorher etwas, wenn dir sonst die Kraft fehlt.',
    'Frühstückst du sonst immer, dann auch vor dem Training.',
    'Trink über den Tag verteilt und nimm eine Flasche mit ins Gym.',
    'Iss nach nüchternem Training zeitnah eine Mahlzeit mit 25 bis 40 g Protein (Faustregel).',
    'Fehlt dir abends noch Protein, sind Quark oder Skyr vor dem Schlafen eine einfache Lösung.'
  ],
  optimize: [
    'Keine Zeit für ein Frühstück? Schon etwas Sättigendes wie Joghurt kann gegen den Leistungsabfall helfen.',
    'Schwitzt du stark, wiege dich vor und nach der Einheit. Pro Kilogramm Verlust trinkst du etwa 1,2 bis 1,5 Liter nach (Faustregel).',
    'Teste große Mahlzeiten vor schweren Beintagen nicht zum ersten Mal kurz vorher. Zwei bis drei Stunden Abstand sind angenehmer.'
  ],
  sources: [
    { n: 1, authors: 'Vieira AF, Blanco-Rambo E, Bandeira-Guimarães M, Silva RT, Fergutz A, Paz IA, et al.', year: 2025, title: 'Impact of Overnight Fasted State Versus Fed State on Adaptations to Resistance Training: A Randomized Clinical Trial', journal: 'International Journal of Sport Nutrition and Exercise Metabolism', doi: '10.1123/ijsnem.2024-0215', type: 'RCT', finding: '28 Personen, 12 Wochen: Training nüchtern und nach dem Essen mit gleichem Zuwachs an Muskeldicke und Kraft.' },
    { n: 2, authors: 'Bin Naharudin MN, Yusof A, Shaw H, Stockton M, Clayton DJ, James LJ', year: 2019, title: 'Breakfast Omission Reduces Subsequent Resistance Exercise Performance', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000003054', type: 'Akutstudie', finding: '16 Trainierte: Ohne Frühstück weniger Wiederholungen bei Kniebeugen und Bankdrücken.' },
    { n: 3, authors: 'Naharudin MN, Adams J, Richardson H, Thomson T, Oxinou C, Marshall C, et al.', year: 2020, title: 'Viscous placebo and carbohydrate breakfasts similarly decrease appetite and increase resistance exercise performance compared with a control breakfast in trained males', journal: 'British Journal of Nutrition', doi: '10.1017/s0007114520001002', type: 'Akutstudie', finding: '22 Männer: Ein Frühstück fast ohne Energie steigerte die Kniebeugen so gut wie eines mit Kohlenhydraten.' },
    { n: 4, authors: 'Savoie FA, Kenefick RW, Ely BR, Cheuvront SN, Goulet ED', year: 2015, title: 'Effect of Hypohydration on Muscle Endurance, Strength, Anaerobic Power and Capacity and Vertical Jumping Ability: A Meta-Analysis', journal: 'Sports Medicine', doi: '10.1007/s40279-015-0349-0', type: 'Meta-Analyse', finding: '28 Arbeiten: Wassermangel senkte Kraftausdauer (−8,3 %) und Kraft (−5,5 %), nicht die Sprunghöhe.' },
    { n: 5, authors: 'Reis CEG, Loureiro LMR, Roschel H, da Costa THM', year: 2021, title: 'Effects of pre-sleep protein consumption on muscle-related outcomes - A systematic review', journal: 'Journal of Science and Medicine in Sport', doi: '10.1016/j.jsams.2020.07.016', type: 'Systematischer Review', finding: '9 Arbeiten: Casein vor dem Schlafen steigert die nächtliche Proteinsynthese, langfristiger Nutzen möglich, aber nicht sauber getrennt.' },
    { n: 6, authors: 'Whittaker J, Wu K', year: 2021, title: 'Low-fat diets and testosterone in men: Systematic review and meta-analysis of intervention studies', journal: 'Journal of Steroid Biochemistry and Molecular Biology', doi: '10.1016/j.jsbmb.2021.105878', type: 'Meta-Analyse', finding: '6 Studien, 206 Männer: Fettarme Kost senkte das Testosteron leicht. Die Arbeit wurde nachträglich korrigiert.' }
  ]
};
