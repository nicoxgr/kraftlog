export default {
  id: 'versagen',
  title: 'Muskelversagen und RIR',
  group: 'intensitaet',
  summary: 'Für Muskelaufbau lohnt es sich wahrscheinlich, Sätze nah am Versagen zu beenden. Ganz bis zum Versagen musst du meist nicht gehen, und für Maximalkraft bringt es keinen erkennbaren Vorteil.',
  evidence: 'gemischt',
  evidenceNote: 'Mehrere Meta-Analysen und ein Positionspapier liegen vor, aber die Effekte sind klein, die Definitionen von Versagen uneinheitlich und die RIR-Werte in der wichtigsten Analyse nur geschätzt.',
  takeaways: [
    'Näher am Versagen wächst der Muskel im Trend etwas mehr. Die genaue Kurve ist unklar [1].',
    'Versagen gegen Nicht-Versagen: Der Unterschied beim Muskelaufbau ist klein bis nicht nachweisbar [2][3][4][11].',
    'Bei Trainierten wuchs der Quadrizeps in 8 Wochen mit 1–2 RIR so stark wie bis zum Versagen [5].',
    'Für Kraft spielt die Nähe zum Versagen kaum eine Rolle [1].',
    'Im Schnitt unterschätzt man die restlichen Wiederholungen um etwa 1 [8].'
  ],
  sections: [
    {
      h: 'RIR und RPE kurz erklärt',
      body: [
        { p: '**RIR** (Repetitions in Reserve) sagt, wie viele saubere Wiederholungen am Satzende noch möglich wären. **RPE** beschreibt die Anstrengung auf einer Skala bis 10. In der RIR-basierten Variante gilt: RPE = 10 minus RIR.' },
        { table: { head: ['RIR', 'RPE', 'Bedeutung'], rows: [
          ['0', '10', 'Keine weitere Wdh. möglich'],
          ['1', '9', 'Eine Wdh. übrig'],
          ['2', '8', 'Zwei übrig'],
          ['3', '7', 'Drei übrig'],
          ['5+', '≤ 5', 'Eher Aufwärmen']
        ] } },
        { p: '**Muskelversagen** heißt hier: Du versuchst die nächste Wiederholung mit voller Kraft und schaffst sie bei sauberer Technik nicht. Viele Studien definieren Versagen anders. Das erschwert den Vergleich [2].' }
      ]
    },
    {
      h: 'Was für Muskelaufbau gilt',
      body: [
        { p: 'Robinson und Kollegen werteten die Nähe zum Versagen als fließende Größe aus. Der Muskelzuwachs stieg, je näher die Sätze am Versagen endeten [1]. Die Autoren schätzten die RIR-Werte aber nachträglich aus den Studienbeschreibungen und nennen ihre Analyse selbst explorativ [1].' },
        { p: 'Der direkte Vergleich fällt nüchterner aus. Refalo und Kollegen fanden über alle Definitionen von Versagen einen trivialen Vorteil (Effektstärke 0,19). Bei echtem momentanem Versagen war er nicht mehr nachweisbar (0,12, 95-%-Intervall −0,13 bis 0,37) [2].' },
        { p: 'Grgic und Kollegen fanden insgesamt keinen signifikanten Unterschied. In der Untergruppe der Trainierten lag das Versagen leicht vorn (Effektstärke 0,15) [3]. Eine Meta-Analyse von 2026 mit 20 Studien und 556 Teilnehmenden sah beim Muskelaufbau ebenfalls keinen signifikanten Unterschied. Der Schätzwert lag leicht auf der Seite des Versagens (0,15, 95-%-Intervall −0,09 bis 0,39) [4].' },
        { p: 'Das Positionspapier des American College of Sports Medicine (ACSM) von 2026 wertete 137 Übersichtsarbeiten aus. Sein Fazit: Versagen ist für Kraft und Muskelaufbau nicht nötig. Als ausreichende Anstrengung nennt es zum Beispiel 2–3 RIR, einen exakten Zielwert gibt die Datenlage aber nicht her [11].' },
        { tip: 'Beides passt zusammen: Nähe zum Versagen hilft wahrscheinlich, aber der Schritt von 1–2 RIR auf 0 RIR bringt vermutlich wenig. Das ist eine Deutung der Daten, kein bewiesener Schwellenwert.' }
      ]
    },
    {
      h: 'Studien mit Trainierten',
      body: [
        { p: 'In einer 8-Wochen-Studie trainierten 18 Trainierte ein Bein bis zum Versagen und das andere mit 1–2 RIR. Der Quadrizeps wurde um 0,181 cm und 0,182 cm dicker, also praktisch gleich [5].' },
        { p: 'Anders sieht es eventuell bei sehr wenig Volumen aus. 42 Trainierte machten nur einen Satz pro Übung, zweimal pro Woche. Mehrere Maße für Muskelwachstum fielen mit Versagen etwas besser aus als mit 2 RIR, die Unterschiede waren aber gering [6].' },
        { warn: 'Beide Studien liefen nur 8 Wochen. Kleine Unterschiede, die sich über Jahre summieren, können sie weder zeigen noch ausschließen.' }
      ]
    },
    {
      h: 'Kraft und Ermüdung',
      body: [
        { p: 'Für Kraft ist der Zusammenhang mit der RIR vernachlässigbar: Der Zuwachs war über einen breiten RIR-Bereich ähnlich [1]. Die Meta-Analyse von 2026 sah bei dynamischer Kraft sogar einen kleinen Vorteil für Training ohne Versagen (0,24) [4].' },
        { p: 'Versagen kostet dafür mehr. Nach 6 Sätzen Bankdrücken mit 75 % des Maximalgewichts (1RM) sank die Hantelgeschwindigkeit je nach Satzende verschieden stark [7]:' },
        { table: { head: ['Satzende', 'Nach 4 min', 'Nach 24 h'], rows: [
          ['Versagen', '−25 %', '−3 %'],
          ['1 RIR', '−13 %', '−3 %'],
          ['3 RIR', '−8 %', '+2 %']
        ] } },
        { p: 'Nach 48 Stunden waren die Unterschiede verschwunden [7]. Muskelkater und Unbehagen nahmen zu, je näher die Sätze am Versagen lagen [7].' }
      ]
    },
    {
      h: 'Wo Versagen passt und wo nicht',
      body: [
        { p: 'Welche Übung du bis zum Versagen trainieren solltest, hat kaum jemand direkt untersucht. Die Tabelle ist deshalb eine Praxisableitung aus Ermüdung, Technik und Sicherheit.' },
        { table: { head: ['Übungstyp', 'Ziel-RIR', 'Versagen?'], rows: [
          ['Kniebeuge, Kreuzheben', '2–3', 'Meiden'],
          ['Bankdrücken', '1–3', 'Nur gesichert'],
          ['Rudern, Klimmzug', '1–2', 'Selten'],
          ['Beinpresse, Maschinen', '0–2', 'Letzter Satz'],
          ['Curls, Seitheben, Kabel', '0–1', 'Gut möglich']
        ] } },
        { p: 'Zur Einordnung: In US-Notaufnahmen gingen 65,5 % der behandelten Verletzungen aus dem Krafttraining auf herabfallende Gewichte zurück, und 90,4 % passierten mit freien Gewichten [10]. Die Daten stammen von 1990 bis 2007 und sagen nicht, wie oft Versagen die Ursache war.' },
        { warn: 'Drücke nie allein ohne Sicherungsablagen oder Spotter bis zum Versagen. Lass beim Bankdrücken ohne Sicherung die Verschlüsse weg, damit du die Scheiben notfalls abkippen kannst.' }
      ]
    },
    {
      h: 'Wie genau schätzt du deine RIR?',
      body: [
        { p: 'Eine Meta-Analyse mit 414 Teilnehmenden zeigt: Menschen sagen im Schnitt 0,95 Wiederholungen zu wenig voraus. Du hast also oft eine mehr im Tank, als du denkst. Die Ergebnisse streuten stark [8].' },
        { ul: [
          'Näher am Versagen wird die Schätzung tendenziell etwas genauer [8].',
          'Bei Sätzen mit mehr als 12 Wiederholungen wird sie deutlich schlechter [8].',
          'Trainingserfahrung machte in der Auswertung keinen erkennbaren Unterschied [8].'
        ] },
        { p: 'Bei Trainierten im Bankdrücken lag der absolute Fehler für 1 und 3 RIR im Schnitt nur bei 0,65 Wiederholungen [9]. Bei dieser Übung und in diesem Bereich taugt die RIR also gut zur Steuerung.' }
      ]
    }
  ],
  practice: [
    'Beende Arbeitssätze für Muskelaufbau in der Regel mit 0–3 RIR.',
    'Halte schwere Grundübungen bei 1–3 RIR und lass dort Technik und Sicherheit entscheiden.',
    'Hebe dir Versagen für den letzten Satz von Isolations- und Maschinenübungen auf.',
    'Trage nach jedem Satz die RIR ein und markiere echte Versagenssätze als Failure.',
    'Brechen deine Wiederholungen von Satz zu Satz stark ein, lass eine mehr im Tank oder verlängere die Pause.'
  ],
  optimize: [
    'Eiche dein Gefühl alle paar Wochen: Sage im letzten Satz einer sicheren Übung „noch 2“ an und geh dann bis zum Versagen.',
    'Rechne bei Sätzen über 12 Wiederholungen mit größeren Schätzfehlern [8] und geh dort näher ans Versagen.',
    'Trainierst du mit sehr wenigen Sätzen, lohnt sich Versagen eher. Darauf deutet die Studie mit einem Satz pro Übung hin [6].',
    'Lege Versagenssätze ans Ende der Einheit, damit die Ermüdung nicht die folgenden Übungen trifft.'
  ],
  sources: [
    { n: 1, authors: 'Robinson ZP, Pelland JC, Remmert JF, Refalo MC, Jukic I, Steele J, Zourdos MC', year: 2024, title: 'Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy: A Series of Meta-Regressions', journal: 'Sports Medicine', doi: '10.1007/s40279-024-02069-2', type: 'Meta-Analyse', finding: 'Muskelaufbau nimmt zu, je näher Sätze am Versagen enden, während Kraftzuwächse über einen breiten RIR-Bereich ähnlich sind.' },
    { n: 2, authors: 'Refalo MC, Helms ER, Trexler ET, Hamilton DL, Fyfe JJ', year: 2023, title: 'Influence of Resistance Training Proximity-to-Failure on Skeletal Muscle Hypertrophy: A Systematic Review with Meta-analysis', journal: 'Sports Medicine', doi: '10.1007/s40279-022-01784-y', type: 'Meta-Analyse', finding: 'Über 15 Studien bringt Satzversagen nur einen trivialen Vorteil (0,19), echtes momentanes Versagen keinen nachweisbaren.' },
    { n: 3, authors: 'Grgic J, Schoenfeld BJ, Orazem J, Sabol F', year: 2022, title: 'Effects of resistance training performed to repetition failure or non-failure on muscular strength and hypertrophy: A systematic review and meta-analysis', journal: 'Journal of Sport and Health Science', doi: '10.1016/j.jshs.2021.01.007', type: 'Meta-Analyse', finding: 'Insgesamt kein signifikanter Unterschied bei Kraft und Muskelaufbau, bei Trainierten ein kleiner Vorteil des Versagens für Hypertrophie (0,15).' },
    { n: 4, authors: 'Wu S, Xie L, Zhao Z, Zheng X, Yin X, Hou J, Zhou K, Tang P', year: 2026, title: 'Effects of resistance training performed to repetition non-failure on exercise performance in healthy adults: a systematic review and meta-analysis', journal: 'BMC Sports Science, Medicine and Rehabilitation', doi: '10.1186/s13102-026-01861-z', type: 'Meta-Analyse', finding: 'In 20 Studien war Training ohne Versagen bei dynamischer Kraft leicht überlegen (0,24), beim Muskelaufbau gab es keinen signifikanten Unterschied.' },
    { n: 5, authors: 'Refalo MC, Helms ER, Robinson ZP, Hamilton DL, Fyfe JJ', year: 2024, title: 'Similar muscle hypertrophy following eight weeks of resistance training to momentary muscular failure or with repetitions-in-reserve in resistance-trained individuals', journal: 'Journal of Sports Sciences', doi: '10.1080/02640414.2024.2321021', type: 'RCT', finding: 'Bei 18 Trainierten wuchs der Quadrizeps mit 1–2 RIR genauso wie mit Training bis zum Versagen.' },
    { n: 6, authors: 'Hermann T, Mohan AE, Enes A, Sapuppo M, Piñero A, Zamanzadeh A, et al.', year: 2025, title: 'Without Fail: Muscular Adaptations in Single-Set Resistance Training Performed to Failure or with Repetitions-in-Reserve', journal: 'Medicine & Science in Sports & Exercise', doi: '10.1249/MSS.0000000000003728', type: 'RCT', finding: 'Bei nur einem Satz pro Übung fielen mehrere Hypertrophiemaße mit Versagen etwas besser aus als mit 2 RIR, die Kraft stieg ähnlich.' },
    { n: 7, authors: 'Refalo MC, Helms ER, Hamilton DL, Fyfe JJ', year: 2023, title: 'Influence of Resistance Training Proximity-to-Failure, Determined by Repetitions-in-Reserve, on Neuromuscular Fatigue in Resistance-Trained Males and Females', journal: 'Sports Medicine - Open', doi: '10.1186/s40798-023-00554-y', type: 'RCT', finding: 'Je näher am Versagen, desto größer die akute Ermüdung, nach 48 Stunden waren die Unterschiede verschwunden (24 Trainierte, Crossover).' },
    { n: 8, authors: 'Halperin I, Malleron T, Har-Nir I, Androulakis-Korakakis P, Wolf M, Fisher J, Steele J', year: 2022, title: 'Accuracy in Predicting Repetitions to Task Failure in Resistance Exercise: A Scoping Review and Exploratory Meta-analysis', journal: 'Sports Medicine', doi: '10.1007/s40279-021-01559-x', type: 'Meta-Analyse', finding: 'Teilnehmende unterschätzten die verbleibenden Wiederholungen im Schnitt um 0,95, unabhängig von ihrer Trainingserfahrung.' },
    { n: 9, authors: 'Refalo MC, Remmert JF, Pelland JC, Robinson ZP, Zourdos MC, Hamilton DL, Fyfe JJ, Helms ER', year: 2024, title: 'Accuracy of Intraset Repetitions-in-Reserve Predictions During the Bench Press Exercise in Resistance-Trained Male and Female Subjects', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/JSC.0000000000004653', type: 'Beobachtungsstudie', finding: '24 Trainierte schätzten 1 und 3 RIR beim Bankdrücken mit einem mittleren absoluten Fehler von 0,65 Wiederholungen.' },
    { n: 10, authors: 'Kerr ZY, Collins CL, Comstock RD', year: 2010, title: 'Epidemiology of weight training-related injuries presenting to United States emergency departments, 1990 to 2007', journal: 'American Journal of Sports Medicine', doi: '10.1177/0363546509351560', type: 'Beobachtungsstudie', finding: 'Der häufigste Verletzungsmechanismus waren herabfallende Gewichte (65,5 %), 90,4 % der Verletzungen geschahen mit freien Gewichten.' },
    { n: 11, authors: 'Currier BS, D\'Souza AC, Singh MAF, Lowisz CV, Rawson ES, Schoenfeld BJ, et al.', year: 2026, title: 'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews', journal: 'Medicine & Science in Sports & Exercise', doi: '10.1249/MSS.0000000000003897', type: 'Positionspapier', finding: 'Auf Basis von 137 Reviews bringt Training bis zum Versagen keinen konsistenten Vorteil für Kraft oder Muskelaufbau.' }
  ]
};
