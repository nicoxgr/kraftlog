export default {
  id: 'fortschritt-messen',
  title: 'Fortschritt richtig messen',
  group: 'alltag',
  summary: 'Dein Log zeigt Fortschritt zuverlässiger als jede Körperfettwaage. Einzelne Messwerte schwanken stark, erst der Verlauf über Wochen zählt.',
  evidence: 'mittel',
  evidenceNote: 'Zur Genauigkeit von Körperfettwaagen und Kraftformeln gibt es gute Vergleiche mit Referenzmethoden, jeweils aber mit bestimmten Geräten und Gruppen.',
  takeaways: [
    'Mehr Gewicht oder mehr Wiederholungen bei gleicher Technik sind das beste Zeichen, dass dein Training wirkt.',
    'Körperfettwaagen treffen Gruppenmittelwerte, liegen beim Einzelnen aber oft daneben [1].',
    'Selbst ein gutes Gerät schätzte die Veränderung der fettfreien Masse mit einem Fehler von 1,5 kg [2].',
    'Formeln fürs 1RM überschätzten die Maximalkraft beim Bankziehen um 3,4 bis 4,1 % [3].',
    'Vergleiche immer unter gleichen Bedingungen: gleiche Uhrzeit, gleiche Übung, gleiche Pausen.'
  ],
  sections: [
    {
      h: 'Körperfettwaage',
      body: [
        { p: 'Waagen und Handgeräte schicken schwachen Strom durch den Körper und rechnen daraus Fett und Muskeln aus. Was du getrunken und gegessen hast, verändert das Ergebnis.' },
        { p: 'In einer Studie mit 105 älteren Frauen stimmte der Durchschnitt nach 24 Wochen Training. Die Werte einzelner Frauen passten aber nur schwach zur genaueren Röntgenmessung [1].' },
        { p: 'Bei 21 jungen Männern zeigte ein Profigerät im Mittel 0,10 kg mehr fettfreie Masse, die Röntgenmessung 0,37 kg. Die Autoren halten das für den Verlauf bei Fett und fettfreier Masse für brauchbar. Werte für einzelne Arme oder Beine waren dagegen unzuverlässig [2].' },
        { tip: 'Nutze die Waage für den Trend beim Gewicht. Den Wert für Muskelmasse kannst du ignorieren.' }
      ]
    },
    {
      h: 'Geschätzte Maximalkraft',
      body: [
        { p: 'Die App rechnet aus Gewicht und Wiederholungen dein geschätztes 1RM aus, also das Gewicht für genau eine Wiederholung. Solche Formeln wurden bei 26 Männern beim Bankziehen geprüft. Zwei davon überschätzten den echten Wert um 3,4 und 4,1 %. Auch ein direkter Maximaltest schwankte zwischen zwei Tagen um 2,45 % [3].' },
        { p: 'Eine Steigerung um ein bis zwei Prozent kann also Zufall sein. Steigt die Kurve über mehrere Wochen, ist sie echt.' }
      ]
    },
    {
      h: 'Was du messen kannst',
      body: [
        { table: {
            head: ['Methode', 'Wie oft', 'Aussage'],
            rows: [
              ['Trainingslog', 'Jede Einheit', 'Kraft pro Übung, sehr nützlich'],
              ['Körpergewicht', 'Mehrmals pro Woche, Schnitt bilden', 'Trend für Aufbau oder Diät'],
              ['Maßband', 'Alle 4 Wochen', 'Taille, Arme und Beine grob'],
              ['Fotos', 'Alle 4 bis 8 Wochen', 'Gleiches Licht, gleiche Haltung'],
              ['Körperfettwaage', 'Selten', 'Nur grober Trend']
            ]
          } }
      ]
    }
  ],
  practice: [
    'Wieg dich morgens nüchtern nach der Toilette und vergleiche Wochenschnitte.',
    'Trag jeden Arbeitssatz ein, auch schlechte. Nur so stimmt der Verlauf.',
    'Miss die Taille alle vier Wochen an derselben Stelle. Sie zeigt Fettzuwachs im Aufbau früher als der Spiegel.',
    'Mach Fotos im gleichen Licht und in gleicher Haltung.',
    'Triff Entscheidungen erst nach drei bis vier Wochen Daten, nicht nach einem Tag.'
  ],
  optimize: [
    'Nutze für das geschätzte 1RM Sätze mit höchstens etwa 10 Wiederholungen. Bei mehr wird die Schätzung ungenauer.',
    'Tritt eine Übung vier Wochen auf der Stelle, prüfe zuerst Schlaf, Essen und Pausen, dann den Plan.',
    'Bleib mehrere Wochen bei den gleichen Übungen. Sonst misst du Übung und Fortschritt zugleich.'
  ],
  sources: [
    { n: 1, authors: 'Ribeiro AS, Cahebo ANS, Canguali AT, Lisboa F, Kassiano W, Cunha PM, et al.', year: 2026, title: 'Agreement of Bioelectrical Impedance Analysis Prediction Equations with Dual-Energy X-Ray Absorptiometry for Tracking Resistance Training-Induced Changes in Fat-Free Mass in Older Women', journal: 'Sports', doi: '10.3390/sports14100421', type: 'Kontrollierte Studie', finding: '105 ältere Frauen, 24 Wochen: Bioimpedanz traf den Gruppenmittelwert, für Einzelne war die Übereinstimmung schwach (r 0,26 bis 0,42).' },
    { n: 2, authors: 'Schoenfeld BJ, Nickerson BS, Wilborn CD, Urbina SL, Hayward SB, Krieger J, et al.', year: 2020, title: 'Comparison of Multifrequency Bioelectrical Impedance vs. Dual-Energy X-ray Absorptiometry for Assessing Body Composition Changes After Participation in a 10-Week Resistance Training Program', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000002708', type: 'Kontrollierte Studie', finding: '21 Männer: Bioimpedanz und DXA im Mittel ähnlich, Schätzfehler 1,5 kg, einzelne Körperteile unzuverlässig.' },
    { n: 3, authors: 'García-Ramos A, Barboza-González P, Ulloa-Díaz D, Rodriguez-Perea A, Martinez-Garcia D, Guede-Rojas F, et al.', year: 2019, title: 'Reliability and validity of different methods of estimating the one-repetition maximum during the free-weight prone bench pull exercise', journal: 'Journal of Sports Sciences', doi: '10.1080/02640414.2019.1626071', type: 'Messstudie', finding: '26 Männer beim Bankziehen: Zwei Formeln überschätzten das 1RM um 3,4 bis 4,1 %, der direkte Test schwankte um 2,45 %.' }
  ]
};
