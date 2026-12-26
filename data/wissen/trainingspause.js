export default {
  id: 'trainingspause',
  title: 'Urlaub, Pause und Krankheit',
  group: 'gesundheit',
  summary: 'Ein paar Wochen Pause kosten dich langfristig fast nichts. Was verloren geht, kommt schnell zurück. Nach Fieber steigst du langsam wieder ein.',
  evidence: 'mittel',
  evidenceNote: 'Zu Trainingspausen gibt es mehrere kontrollierte Studien, meist mit Untrainierten. Für die Rückkehr nach Infekten stützen sich die Empfehlungen vor allem auf Beobachtungen und Fachkonsens.',
  takeaways: [
    'Mit 10 Wochen Pause in der Mitte war das Ergebnis am Ende so gut wie nach 20 Wochen ohne Pause [1].',
    'Der Wiederaufbau läuft in den ersten 5 Wochen besonders schnell [1].',
    'Kraft hält länger als Muskelmasse. Nach 20 Wochen Pause war noch rund 60 % des Kraftzuwachses da [2].',
    'Die meisten Atemwegsinfekte kosten keinen Trainingstag, Symptome dauern im Schnitt 7,1 Tage [3].',
    'Fieber, Schüttelfrost, Brustschmerz oder Atemnot sprechen für eine längere Pause [4].'
  ],
  sections: [
    {
      h: 'Was eine Pause wirklich kostet',
      body: [
        { p: 'In einer finnischen Studie trainierte eine Gruppe 20 Wochen durch. Die andere machte nach 10 Wochen eine Pause von 10 Wochen und trainierte dann noch einmal 10 Wochen. Am Ende lagen beide bei Kraft und Muskelgröße gleichauf [1].' },
        { p: 'Die Pausengruppe hat insgesamt also länger gebraucht, aber nichts dauerhaft verloren. Trainiert wurde nur zweimal pro Woche.' },
        { p: 'Eine Übersicht mit 20 Studien passt dazu: Die Kraft lag auch nach 16 bis 24 Wochen Pause noch über dem Niveau von Untrainierten. Nach 32 Wochen war das nicht mehr sicher. Diese Rechnung stützt sich allerdings nur auf 2 Studien [5].' },
        { p: 'Im Alter wird es knapper. Bei 12 bis 24 Wochen Pause war der Muskelverlust noch nicht gesichert, bei 31 bis 52 Wochen dagegen deutlich [6].' }
      ]
    },
    {
      h: 'Gibt es ein Muskelgedächtnis?',
      body: [
        { p: 'Der schnelle Wiederaufbau spricht dafür. Nach einer Pause blieben einige Eiweiße im Muskel länger als 2 Monate verändert [7].' },
        { p: 'Es gibt aber einen Gegenbefund: In einer Studie trainierten 19 Personen ein Bein vor und beide nach 20 Wochen Pause. Das vortrainierte Bein wuchs nicht besser [2]. Dass du schneller zurückkommst, ist gut belegt, warum das so ist, noch nicht.' }
      ]
    },
    {
      h: 'Krank, was nun?',
      body: [
        { p: 'Eine Auswertung von 54 Studien mit 31.065 Sportlern zeigt: In rund 80 % der Fälle führte ein akuter Atemwegsinfekt zu keinem Ausfalltag [3]. Ein leichter Schnupfen ist also selten ein Problem.' },
        { p: 'Starke Müdigkeit, Schüttelfrost, Fieber, Kopfschmerzen, Brustschmerz und Atemnot gingen dagegen mit einer längeren Rückkehr einher [4].' },
        { p: 'Neuere Übersichten empfehlen, stufenweise und nach Verträglichkeit zu steigern statt nach festem Kalender [8]. Auch das IOC hat dazu ein Konsenspapier veröffentlicht. Es behandelt Einschätzung, Behandlung und Rückkehr nach Atemwegsinfekten [9].' },
        { warn: 'Mit Fieber trainierst du nicht. Brustschmerz, Herzstolpern, Atemnot oder Ohnmacht während oder nach einem Infekt gehören sofort abgeklärt.' }
      ]
    }
  ],
  practice: [
    'Genieß den Urlaub. Ein bis drei Wochen ohne Training holst du schnell wieder auf.',
    'Steig nach zwei bis vier Wochen Pause mit etwa 80 bis 90 % der alten Gewichte ein und mach weniger Sätze (Faustregel).',
    'Rechne nach langer Pause mit Muskelkater und steigere über zwei bis drei Wochen.',
    'Warte nach Fieber, bis du mindestens einen Tag ohne Medikamente fieberfrei bist, und starte mit einer leichten Einheit (Faustregel).',
    'Brich ab, wenn dich eine leichte Einheit ungewöhnlich erschöpft, und gib dir noch ein paar Tage.'
  ],
  optimize: [
    'Hast du im Urlaub wenig Zeit, reicht eine kurze Ganzkörpereinheit pro Woche. Muskeln zu erhalten braucht viel weniger als sie aufzubauen.',
    'Lege geplante Pausen auf Reisen oder Prüfungszeiten, statt sie dann schlechten Gewissens zu nehmen.',
    'Achte in der Pause auf genug Protein und bleib im Alltag aktiv.'
  ],
  sources: [
    { n: 1, authors: 'Halonen EJ, Gabriel I, Kelahaara MM, Ahtiainen JP, Hulmi JJ', year: 2024, title: 'Does Taking a Break Matter-Adaptations in Muscle Strength and Size Between Continuous and Periodic Resistance Training', journal: 'Scandinavian Journal of Medicine & Science in Sports', doi: '10.1111/sms.14739', type: 'RCT', finding: '10 Wochen Pause zwischen zwei Trainingsblöcken führten am Ende zu gleicher Kraft und Muskelgröße wie 20 Wochen am Stück.' },
    { n: 2, authors: 'Psilander N, Eftestøl E, Cumming KT, Juvkam I, Ekblom MM, Sunding K, et al.', year: 2019, title: 'Effects of training, detraining, and retraining on strength, hypertrophy, and myonuclear number in human skeletal muscle', journal: 'Journal of Applied Physiology', doi: '10.1152/japplphysiol.00917.2018', type: 'Kontrollierte Studie', finding: '19 Personen: Nach 20 Wochen Pause war die Muskeldicke zurück am Ausgangswert, rund 60 % der Kraft blieben. Das vortrainierte Bein sprach nicht besser an.' },
    { n: 3, authors: 'Snyders C, Pyne DB, Sewry N, Hull JH, Kaulback K, Schwellnus M', year: 2022, title: 'Acute respiratory illness and return to sport: a systematic review and meta-analysis by a subgroup of the IOC consensus on \'acute respiratory illness in the athlete\'', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2021-104719', type: 'Meta-Analyse', finding: '54 Studien: Rund 80 % der Atemwegsinfekte ohne Ausfalltag, Symptome im Schnitt 7,1 Tage.' },
    { n: 4, authors: 'Schwellnus M, Sewry N, Snyders C, Kaulback K, Wood PS, Seocharan I, et al.', year: 2021, title: 'Symptom cluster is associated with prolonged return-to-play in symptomatic athletes with acute respiratory illness (including COVID-19): a cross-sectional study-AWARE study I', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2020-103782', type: 'Beobachtungsstudie', finding: '84 Sportler: Müdigkeit, Schüttelfrost, Fieber, Kopf- und Brustschmerz sowie Atemnot gingen mit längerer Rückkehr einher.' },
    { n: 5, authors: 'Encarnação IGA, Viana RB, Soares SRS, Freitas EDS, de Lira CAB, Ferreira-Junior JB', year: 2022, title: 'Effects of Detraining on Muscle Strength and Hypertrophy Induced by Resistance Training: A Systematic Review', journal: 'Muscles', doi: '10.3390/muscles1010001', type: 'Meta-Analyse', finding: '20 Studien, davon 2 in der Meta-Analyse: Kraft nach 16 bis 24 Wochen Pause noch über Kontrollniveau, nach 32 und 48 Wochen nicht mehr gesichert.' },
    { n: 6, authors: 'Grgic J', year: 2022, title: 'Use It or Lose It? A Meta-Analysis on the Effects of Resistance Training Cessation (Detraining) on Muscle Size in Older Adults', journal: 'International Journal of Environmental Research and Public Health', doi: '10.3390/ijerph192114048', type: 'Meta-Analyse', finding: 'Ältere Menschen: Muskelverlust nach 12 bis 24 Wochen nicht gesichert, nach 31 bis 52 Wochen deutlich.' },
    { n: 7, authors: 'Hulmi JJ, Halonen EJ, Sharples AP, O\'Connell TM, Kuikka L, Lappi VM, et al.', year: 2025, title: 'Human skeletal muscle possesses both reversible proteomic signatures and a retained proteomic memory after repeated resistance training', journal: 'Journal of Physiology', doi: '10.1113/jp288104', type: 'Kontrollierte Studie', finding: '30 Personen: Einige Muskelproteine blieben nach dem Training über mehr als 2 Monate Pause verändert.' },
    { n: 8, authors: 'Garbacz K, Wiczuk N, Siwko M, Kanadys S, Satławska K, Goc A, et al.', year: 2026, title: 'Return to Training After Acute Respiratory Infections in Athletes: Performance Impairment, Red Flags and a Graduated Return-to-Sport Approach - A Narrative Review', journal: 'Quality in Sport', doi: '10.12775/qs.2026.78.76521', type: 'Übersichtsarbeit', finding: 'Empfohlen wird eine stufenweise Rückkehr nach Verträglichkeit statt nach festem Zeitplan.' },
    { n: 9, authors: 'Schwellnus M, Adami PE, Bougault V, Budgett R, Clemm HH, Derman W, et al.', year: 2022, title: 'International Olympic Committee (IOC) consensus statement on acute respiratory illness in athletes part 1: acute respiratory infections', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2022-105759', type: 'Positionspapier', finding: 'Das Konsenspapier des IOC beschreibt Einschätzung, Behandlung und Rückkehr in den Sport bei Atemwegsinfekten.' }
  ]
};
