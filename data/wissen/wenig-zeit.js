export default {
  id: 'wenig-zeit',
  title: 'Training mit wenig Zeit',
  group: 'alltag',
  summary: 'Eine kurze Einheit pro Woche bringt schon viel Kraft. Supersätze verkürzen das Training, ohne dass du langfristig Ergebnisse verlierst.',
  evidence: 'mittel',
  evidenceNote: 'Zu Supersätzen gibt es eine aktuelle Meta-Analyse. Die Langzeitdaten zum Minimalprogramm stammen aus einer Trainingskette ohne Vergleichsgruppe.',
  takeaways: [
    'Einmal pro Woche ein harter Satz in 6 Übungen brachte im ersten Jahr rund 30 bis 50 % mehr Kraft [1].',
    'Danach geht es nur noch langsam weiter. Nach 1 bis 2 Jahren flacht die Kurve ab [1].',
    'Supersätze machen die Einheit deutlich kürzer und wirken langfristig ähnlich gut [2].',
    'Kombiniere Gegenspieler. Zwei Übungen für denselben Muskel kosten Wiederholungen [2].',
    'Auch kleine, häufige Einheiten zu Hause verbessern Kraft und Alltagsfunktion [3].'
  ],
  sections: [
    {
      h: 'Wie wenig reicht?',
      body: [
        { p: 'Eine Studio-Kette hat die Daten von 14.690 Kunden über bis zu 6,8 Jahre ausgewertet. Sie trainierten einmal pro Woche je einen Satz bis zum Versagen in 6 Übungen. Im ersten Jahr stiegen die Gewichte um 30 bis 50 %, nach etwa 6 Jahren lagen sie bei 50 bis 60 % [1].' },
        { p: 'Die Daten sind rückblickend, es gibt keine Vergleichsgruppe, und Muskelmasse wurde nicht gemessen. Sie zeigen aber: Ein Minimalprogramm ist viel besser als keines.' },
        { p: 'Willst du möglichst viel Muskelmasse, brauchst du mehr Sätze. Wie viele, steht im Artikel zum Trainingsvolumen.' }
      ]
    },
    {
      h: 'Zeit sparen mit Supersätzen',
      body: [
        { p: 'Beim Supersatz machst du zwei Übungen direkt hintereinander und pausierst erst danach. In 19 Studien mit 313 Personen war die Einheit damit deutlich kürzer. Kraft und Muskelaufbau waren langfristig ähnlich. Das Training fühlte sich allerdings anstrengender an [2].' },
        { table: {
            head: ['Paarung', 'Eignung', 'Beispiel'],
            rows: [
              ['Gegenspieler', 'Gut, Volumen bleibt erhalten [2]', 'Bankdrücken und Rudern'],
              ['Entfernte Muskeln', 'Praktisch, wenig Überschneidung', 'Seitheben und Wadenheben'],
              ['Gleicher Muskel', 'Weniger Wiederholungen [2]', 'Bankdrücken und Fliegende']
            ]
          } }
      ]
    },
    {
      h: 'Bewegungshäppchen',
      body: [
        { p: 'Eine Übersicht beschreibt zwei Wege zu weniger Aufwand: selten und schwer oder oft und leicht. Beides verbesserte Kraft und Funktion [3]. Für Zuhause sind das zum Beispiel ein paar Kniebeugen und Liegestütze am Tag.' }
      ]
    }
  ],
  practice: [
    'Streiche zuerst Übungen, nicht die Einheit. Behalte je eine Übung für Beine, Drücken und Ziehen.',
    'Paare Drücken und Ziehen zum Supersatz, zum Beispiel Bankdrücken mit Rudern.',
    'Geh bei wenigen Sätzen nah ans Versagen, damit jeder Satz zählt.',
    'Nimm Maschinen, wenn es eilt. Aufwärmen und Scheiben wechseln gehen schneller.',
    'Mach auch bei Zeitdruck einen Aufwärmsatz vor schweren Grundübungen.'
  ],
  optimize: [
    'Kürze Pausen bei kleinen Muskeln zuerst, bei schweren Grundübungen zuletzt.',
    'Teil eine lange Einheit lieber auf zwei kurze Tage auf, statt eine auszulassen.',
    'Nutze Dropsätze für die letzte Übung. Sie sparen Zeit und bringen ähnlich viel wie normale Sätze. Mehr dazu im Artikel zu Intensitätstechniken.'
  ],
  sources: [
    { n: 1, authors: 'Steele J, Fisher JP, Giessing J, Androulakis-Korakakis P, Wolf M, Kroeske B, et al.', year: 2023, title: 'Long-Term Time-Course of Strength Adaptation to Minimal Dose Resistance Training Through Retrospective Longitudinal Growth Modeling', journal: 'Research Quarterly for Exercise and Sport', doi: '10.1080/02701367.2022.2070592', type: 'Beobachtungsstudie', finding: '14.690 Personen: Einmal pro Woche Minimalprogramm brachte im ersten Jahr 30 bis 50 % mehr Kraft, danach ein Plateau.' },
    { n: 2, authors: 'Zhang X, Weakley J, Li H, Li Z, García-Ramos A', year: 2025, title: 'Superset Versus Traditional Resistance Training Prescriptions: A Systematic Review and Meta-analysis Exploring Acute and Chronic Effects on Mechanical, Metabolic, and Perceptual Variables', journal: 'Sports Medicine', doi: '10.1007/s40279-025-02176-8', type: 'Meta-Analyse', finding: '19 Studien: Supersätze verkürzen die Einheit und wirken langfristig ähnlich. Paare für denselben Muskel kosten Volumen.' },
    { n: 3, authors: 'Fyfe JJ, Hamilton DL, Daly RM', year: 2022, title: 'Minimal-Dose Resistance Training for Improving Muscle Mass, Strength, and Function: A Narrative Review of Current Evidence and Practical Considerations', journal: 'Sports Medicine', doi: '10.1007/s40279-021-01605-8', type: 'Übersichtsarbeit', finding: 'Wenig Volumen, selten und schwer oder oft und leicht, verbessert Kraft und Funktion bei Weniggeübten.' }
  ]
};
