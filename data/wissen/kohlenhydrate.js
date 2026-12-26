export default {
  id: 'kohlenhydrate',
  title: 'Kohlenhydrate, Keto und Fasten',
  group: 'ernaehrung',
  summary: 'Für Muskelaufbau zählen Protein und Gesamtkalorien. Wie viele Kohlenhydrate du isst und in welchem Zeitfenster, ist vor allem Geschmackssache.',
  evidence: 'mittel',
  evidenceNote: 'Es gibt mehrere Meta-Analysen aus 2022 bis 2026. Die Studien sind klein, und bei den akuten Effekten kommen sie nicht zum selben Schluss.',
  takeaways: [
    'Mehr Kohlenhydrate führten in 11 Studien nicht zu gesichert mehr Muskelaufbau [1].',
    'Auch der langfristige Kraftzuwachs hing in 15 von 17 Studien nicht an der Kohlenhydratmenge [2].',
    'Kohlenhydrate vor dem Training helfen am ehesten bei langen Einheiten und nach langer Essenspause [3].',
    'Keto mit Krafttraining senkte das Fett, kostete im Schnitt aber auch 1,26 kg fettfreie Masse [4].',
    'Intervallfasten bremste den Erhalt und Aufbau fettfreier Masse mit Krafttraining nicht [5].'
  ],
  sections: [
    {
      h: 'Wie viel braucht der Muskel?',
      body: [
        { p: 'Beim Krafttraining verbrauchst du Zucker aus den Muskelspeichern. Eine normale Einheit leert sie aber nicht. Deshalb überrascht das Ergebnis der neuesten Meta-Analyse wenig: Mit mehr Kohlenhydraten war der Muskelaufbau nur minimal und nicht gesichert größer. Die Sicherheit ist niedrig [1].' },
        { p: 'Bei der Leistung in einer einzelnen Einheit fanden 13 von 19 Studien keinen Vorteil. Die 6 anderen verglichen meist mit nüchternen Personen oder hatten mehr als 10 Sätze pro Muskel [2].' },
        { p: 'Eine noch nicht begutachtete Auswertung aus 2026 sieht einen kleinen Vorteil für die Zahl der Wiederholungen. Er war bei Einheiten über 45 Minuten etwas größer, dieser Unterschied war aber nicht gesichert [3].' }
      ]
    },
    {
      h: 'Keto',
      body: [
        { p: 'In 13 Studien mit 244 Personen führte Keto mit Krafttraining zu 3,67 kg weniger Gewicht und 2,21 kg weniger Fett. Die fettfreie Masse sank um 1,26 kg. Ein Teil davon ist Wasser, weil mit den Kohlenhydraten auch Wasser aus den Speichern geht [4].' },
        { p: 'Bei Trainierten fand eine kleinere Auswertung keinen gesicherten Unterschied bei der fettfreien Masse. Als Dauerlösung im Aufbau eignet sich Keto trotzdem schlecht: Es macht so satt, dass viele zu wenig essen [6].' }
      ]
    },
    {
      h: 'Fasten',
      body: [
        { p: 'Beim Intervallfasten isst du nur in einem Teil des Tages, zum Beispiel zwischen 12 und 20 Uhr. In 11 Studien mit 303 Personen, die dazu Kraft trainierten, war das Ergebnis für die fettfreie Masse gleich [5].' },
        { p: 'Mit einem Fenster von 8 bis 10 Stunden verloren Teilnehmer in 8 Studien 1,25 kg mehr Fett. Die fettfreie Masse blieb erhalten [7]. Vermutlich essen viele mit Fenster einfach etwas weniger.' },
        { table: {
            head: ['Ziel', 'Kohlenhydrate', 'Fasten'],
            rows: [
              ['Aufbau', 'Reichlich, damit genug Kalorien zusammenkommen', 'Möglich, aber oft unpraktisch'],
              ['Fettabbau', 'So viele, wie nach Protein und Fett übrig sind', 'Gut, wenn es dir das Einhalten erleichtert'],
              ['Lange Einheiten', 'Vorher etwas essen', 'Training ins Essensfenster legen']
            ]
          } }
      ]
    }
  ],
  practice: [
    'Setze zuerst Kalorien und Protein fest. Den Rest teilst du nach Geschmack auf Kohlenhydrate und Fett auf.',
    'Iss ein bis drei Stunden vor langen oder satzreichen Einheiten etwas mit Kohlenhydraten (Faustregel).',
    'Nutze Fasten nur, wenn es dir das Essen leichter macht. Einen eigenen Effekt auf Muskeln hat es nicht.',
    'Verteile Protein auch im Essensfenster auf mindestens zwei bis drei Mahlzeiten.',
    'Erschrick nicht über schnelle Sprünge auf der Waage. Mit weniger Kohlenhydraten verlierst du zuerst Wasser.'
  ],
  optimize: [
    'Trainierst du denselben Muskel mit mehr als 10 Sätzen in einer Einheit, lohnen Kohlenhydrate vorher am ehesten [2].',
    'Im Defizit legst du den größeren Teil der Kohlenhydrate rund ums Training. Das ist eine praktische Regel, kein belegter Vorteil.',
    'Willst du Keto testen, gib dir vier Wochen Eingewöhnung und beobachte in der App deine Wiederholungen, nicht nur das Gewicht.'
  ],
  sources: [
    { n: 1, authors: 'Henselmans M, Vårvik FT, Izquierdo M', year: 2026, title: 'The Effect of Carbohydrate Intake on Muscle Hypertrophy: A Systematic Review and Meta-analysis', journal: 'Sports Medicine', doi: '10.1007/s40279-025-02341-z', type: 'Meta-Analyse', finding: '11 Studien: kein gesicherter Vorteil von mehr Kohlenhydraten für den Muskelaufbau (SMD 0,15), niedrige Sicherheit.' },
    { n: 2, authors: 'Henselmans M, Bjørnsen T, Hedderman R, Vårvik FT', year: 2022, title: 'The Effect of Carbohydrate Intake on Strength and Resistance Training Performance: A Systematic Review', journal: 'Nutrients', doi: '10.3390/nu14040856', type: 'Systematischer Review', finding: '49 Studien: Akut fanden 13 von 19 keinen Vorteil, langfristig 15 von 17 keinen Einfluss auf die Kraft.' },
    { n: 3, authors: 'King A, Helms ER, Jukić I', year: 2026, title: 'An Updated Meta-analysis on The Ergogenic Effects of Acute Carbohydrate Feeding on Resistance Exercise Performance', journal: 'SportRxiv', doi: '10.51224/srxiv.696', type: 'Preprint', finding: 'Kleiner akuter Vorteil (SMD 0,28) für die Leistung im Krafttraining, noch nicht begutachtet.' },
    { n: 4, authors: 'Ashtary-Larky D, Bagheri R, Asbaghi O, Tinsley GM, Kooti W, Abbasnezhad A, et al.', year: 2022, title: 'Effects of resistance training combined with a ketogenic diet on body composition: a systematic review and meta-analysis', journal: 'Critical Reviews in Food Science and Nutrition', doi: '10.1080/10408398.2021.1890689', type: 'Meta-Analyse', finding: '13 RCTs, 244 Personen: Keto mit Krafttraining senkte Gewicht und Fett, aber auch die fettfreie Masse um 1,26 kg.' },
    { n: 5, authors: 'Zhang M, Wang S, Wutichat S, Tanphanich T, Li H, Zhang X', year: 2026, title: 'Effects of intermittent fasting combined with resistance training on training adaptations: an exploratory multilevel meta-analysis', journal: 'Frontiers in Nutrition', doi: '10.3389/fnut.2026.1879031', type: 'Meta-Analyse', finding: '11 Studien, 303 Personen: Intervallfasten mit Krafttraining ohne Unterschied bei der fettfreien Masse.' },
    { n: 6, authors: 'Vargas-Molina S, Gómez-Urquiza JL, García-Romero J, Benítez-Porres J', year: 2022, title: 'Effects of the Ketogenic Diet on Muscle Hypertrophy in Resistance-Trained Men and Women: A Systematic Review and Meta-Analysis', journal: 'International Journal of Environmental Research and Public Health', doi: '10.3390/ijerph191912629', type: 'Meta-Analyse', finding: '5 Studien, 111 Trainierte: kein gesicherter Unterschied bei der fettfreien Masse, auf Dauer schwer genug zu essen.' },
    { n: 7, authors: 'Ali AM, Messenburger GP, Neves Collares LD, Nuñez FF, Pieniz S', year: 2026, title: 'Time-restricted eating shows a modest reduction in fat mass in resistance-trained individuals: A systematic review and meta-analysis', journal: 'Nutrition Research', doi: '10.1016/j.nutres.2026.01.001', type: 'Meta-Analyse', finding: '8 RCTs: Essensfenster von 8 bis 10 Stunden mit 1,25 kg mehr Fettverlust, fettfreie Masse unverändert.' }
  ]
};
