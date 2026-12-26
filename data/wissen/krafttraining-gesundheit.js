export default {
  id: 'krafttraining-gesundheit',
  title: 'Was Krafttraining für die Gesundheit bringt',
  group: 'gesundheit',
  summary: 'Schon 30 bis 60 Minuten pro Woche hängen mit einem niedrigeren Sterberisiko zusammen. Blutdruck, Blutzucker, Knochen und Stimmung profitieren messbar.',
  evidence: 'mittel',
  evidenceNote: 'Zu Blutdruck, Blutzucker und Knochen gibt es viele kontrollierte Studien. Die Zahlen zur Lebenserwartung stammen aus Beobachtungsstudien und beweisen keine Ursache.',
  takeaways: [
    'Wer Muskeln trainiert, hat ein um 10 bis 17 % geringeres Risiko für frühen Tod, Herz-Kreislauf-Krankheiten, Krebs und Diabetes [1].',
    'Der größte Zusammenhang zeigt sich schon bei rund 60 Minuten pro Woche [2].',
    'Krafttraining senkt den Ruheblutdruck im Schnitt um 4,55 zu 3,04 mmHg, ähnlich wie Ausdauertraining [3].',
    'Bei Typ-2-Diabetes sinkt der Langzeitzucker HbA1c um 0,39 Prozentpunkte [4].',
    'Depressive Beschwerden gehen mit Krafttraining deutlich zurück, die Studien schwanken aber stark [5].'
  ],
  sections: [
    {
      h: 'Länger leben',
      body: [
        { p: 'Eine Meta-Analyse hat 16 Beobachtungsstudien ausgewertet. Menschen mit Krafttraining hatten ein um 10 bis 17 % geringeres Risiko für mehrere Krankheiten und für einen frühen Tod. Am besten schnitten 30 bis 60 Minuten pro Woche ab [1].' },
        { p: 'Eine zweite Auswertung mit 10 Studien kommt auf 15 % geringere Gesamtsterblichkeit. Bei etwa 60 Minuten pro Woche waren es 27 % [2].' },
        { warn: 'Ob sehr viel Krafttraining darüber hinaus nützt, ist unklar. Außerdem leben Trainierende oft auch sonst gesünder. Die Zahlen zeigen einen Zusammenhang, keinen Beweis.' }
      ]
    },
    {
      h: 'Blutdruck',
      body: [
        { p: 'Eine Netzwerk-Meta-Analyse mit 270 Studien und 15.827 Personen hat Trainingsarten verglichen. Alle senkten den Ruheblutdruck [3].' },
        { table: {
            head: ['Training', 'Oberer Wert', 'Unterer Wert'],
            rows: [
              ['Isometrisch, z. B. Wandsitz', '−8,24', '−4,00'],
              ['Kraft und Ausdauer', '−6,04', '−2,54'],
              ['Krafttraining', '−4,55', '−3,04'],
              ['Ausdauer', '−4,49', '−2,53'],
              ['Intervalltraining', '−4,08', '−2,50']
            ]
          } },
        { p: 'Bei Menschen mit Bluthochdruck zählt der Wert über den ganzen Tag. In 31 Studien senkte ihn die Kombination aus Kraft und Ausdauer am stärksten, um 6,18 mmHg. Für Krafttraining allein blieb der Effekt dort unsicher [6].' }
      ]
    },
    {
      h: 'Blutzucker und Stoffwechsel',
      body: [
        { p: 'Muskeln nehmen einen großen Teil des Zuckers aus dem Blut auf. In 20 Studien mit 1.172 Menschen mit Typ-2-Diabetes sank der HbA1c durch Krafttraining um 0,39 Punkte. Ausdauertraining war nicht besser. Wer mehr Kraft gewann, profitierte mehr [4].' },
        { p: 'Auch bei Menschen mit erhöhtem Risiko verbesserten sich Blutzucker und Blutfette. Das zeigen 14 Studien mit 668 Personen [7].' }
      ]
    },
    {
      h: 'Knochen',
      body: [
        { p: 'Nach den Wechseljahren verlieren Frauen schneller Knochendichte. In 17 Studien mit 690 Frauen verbesserte Krafttraining die Dichte an Lendenwirbelsäule und Schenkelhals. Am besten wirkten Lasten ab 70 % des Maximums, dreimal pro Woche und über mindestens 48 Wochen [8].' },
        { p: 'Bei Menschen ab 65 stieg die Dichte an Oberschenkel und Hüfte um 2,77 %. An der Lendenwirbelsäule war der Effekt nicht gesichert [9].' }
      ]
    },
    {
      h: 'Stimmung',
      body: [
        { p: 'In 29 Studien mit 2.036 Personen verringerte Krafttraining depressive Beschwerden deutlich [5]. Bei jungen Menschen gingen depressive Symptome und Ängste ebenfalls zurück, allerdings nur in 10 kleinen Studien [10].' },
        { p: 'Teilnehmer wissen, dass sie trainieren. Das macht solche Ergebnisse unsicherer. Training kann eine Behandlung ergänzen, ersetzt sie aber nicht.' }
      ]
    }
  ],
  practice: [
    'Halte auch in stressigen Wochen eine Einheit, denn schon 30 bis 60 Minuten hängen mit dem größten Teil des Nutzens zusammen.',
    'Kombiniere Kraft und Ausdauer. Für Blutdruck und Herz ist das günstiger als eines allein.',
    'Belaste für die Knochen auch schwer und im Stehen, zum Beispiel mit Kniebeugen oder Kreuzheben.',
    'Miss deinen Blutdruck gelegentlich. Trainingseffekte siehst du nach Wochen, nicht nach einer Einheit.',
    'Nimmst du Medikamente gegen Blutdruck oder Diabetes, sprich vor einem neuen Programm mit deiner Arztpraxis.'
  ],
  optimize: [
    'Wandsitz ist eine einfache Ergänzung für den Blutdruck. Er schnitt unter den isometrischen Übungen am besten ab [3].',
    'Trainierst du schon mehrmals pro Woche, bringt noch mehr Krafttraining gesundheitlich vermutlich wenig. Der bessere Hebel ist dann Ausdauer.',
    'Plane für Knochendichte in Jahren statt in Wochen. Knochen passen sich viel langsamer an als Muskeln.'
  ],
  sources: [
    { n: 1, authors: 'Momma H, Kawakami R, Honda T, Sawada SS', year: 2022, title: 'Muscle-strengthening activities are associated with lower risk and mortality in major non-communicable diseases: a systematic review and meta-analysis of cohort studies', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2021-105061', type: 'Meta-Analyse', finding: '16 Kohorten: 10 bis 17 % geringeres Risiko für Sterblichkeit und mehrere Krankheiten, am günstigsten 30 bis 60 Minuten pro Woche.' },
    { n: 2, authors: 'Shailendra P, Baldock KL, Li LSK, Bennie JA, Boyle T', year: 2022, title: 'Resistance Training and Mortality Risk: A Systematic Review and Meta-Analysis', journal: 'American Journal of Preventive Medicine', doi: '10.1016/j.amepre.2022.03.020', type: 'Meta-Analyse', finding: '10 Studien: 15 % geringere Gesamtsterblichkeit, bei rund 60 Minuten pro Woche 27 %.' },
    { n: 3, authors: 'Edwards JJ, Deenmamode AHP, Griffiths M, Arnold O, Cooper NJ, Wiles JD, et al.', year: 2023, title: 'Exercise training and resting blood pressure: a large-scale pairwise and network meta-analysis of randomised controlled trials', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2022-106503', type: 'Netzwerk-Meta-Analyse', finding: '270 RCTs: Alle Trainingsarten senkten den Ruheblutdruck, isometrisches Training am stärksten.' },
    { n: 4, authors: 'Jansson AK, Chan LX, Lubans DR, Duncan MJ, Plotnikoff RC', year: 2022, title: 'Effect of resistance training on HbA1c in adults with type 2 diabetes mellitus and the moderating effect of changes in muscular strength: a systematic review and meta-analysis', journal: 'BMJ Open Diabetes Research & Care', doi: '10.1136/bmjdrc-2021-002595', type: 'Meta-Analyse', finding: '20 RCTs: Krafttraining senkte den HbA1c bei Typ-2-Diabetes um 0,39 Punkte, ähnlich wie Ausdauertraining.' },
    { n: 5, authors: 'Chang Y, Wang H, Zhang X, Shan S, Liu H', year: 2025, title: 'Resistance training for depression: a systematic review and meta-analysis of randomized controlled trials', journal: 'Frontiers in Psychology', doi: '10.3389/fpsyg.2025.1655855', type: 'Meta-Analyse', finding: '29 RCTs: Krafttraining verringerte depressive Beschwerden (SMD −0,94) bei hoher Streuung.' },
    { n: 6, authors: 'Mallmann Schneider V, Klarmann Ziegelmann P, Muniz Pereira D, Ferrari R', year: 2026, title: 'Effects of different exercise training modalities on 24-hour ambulatory blood pressure in adults with hypertension: a network meta-analysis of randomised controlled trials', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2025-111474', type: 'Netzwerk-Meta-Analyse', finding: 'Bei Bluthochdruck senkte kombiniertes Training den 24-Stunden-Blutdruck am stärksten, Krafttraining allein blieb unsicher.' },
    { n: 7, authors: 'Qadir R, Sculthorpe NF, Todd T, Brown EC', year: 2021, title: 'Effectiveness of Resistance Training and Associated Program Characteristics in Patients at Risk for Type 2 Diabetes: a Systematic Review and Meta-analysis', journal: 'Sports Medicine - Open', doi: '10.1186/s40798-021-00321-x', type: 'Meta-Analyse', finding: '14 Studien: bessere Blutzucker- und Blutfettwerte bei Menschen mit erhöhtem Diabetesrisiko.' },
    { n: 8, authors: 'Zhao F, Su W, Sun Y, Wang J, Lu B, Yun H', year: 2025, title: 'Optimal resistance training parameters for improving bone mineral density in postmenopausal women: a systematic review and meta-analysis', journal: 'Journal of Orthopaedic Surgery and Research', doi: '10.1186/s13018-025-05890-1', type: 'Meta-Analyse', finding: '17 RCTs: mehr Knochendichte nach den Wechseljahren, besonders ab 70 % des Maximums und 48 Wochen Dauer.' },
    { n: 9, authors: 'O\'Bryan SJ, Giuliano C, Woessner MN, Vogrin S, Smith C, Duque G, et al.', year: 2022, title: 'Progressive Resistance Training for Concomitant Increases in Muscle Strength and Bone Mineral Density in Older Adults: A Systematic Review and Meta-Analysis', journal: 'Sports Medicine', doi: '10.1007/s40279-022-01675-2', type: 'Meta-Analyse', finding: '14 RCTs ab 65 Jahren: Dichte an Oberschenkel und Hüfte +2,77 %, Lendenwirbelsäule nicht gesichert.' },
    { n: 10, authors: 'Marinelli R, Parker AG, Levinger I, Bourke M, Patten R, Woessner MN', year: 2024, title: 'Resistance training and combined resistance and aerobic training as a treatment of depression and anxiety symptoms in young people: A systematic review and meta-analysis', journal: 'Early Intervention in Psychiatry', doi: '10.1111/eip.13528', type: 'Meta-Analyse', finding: '10 RCTs mit jungen Menschen: weniger depressive Symptome und Ängste.' }
  ]
};
