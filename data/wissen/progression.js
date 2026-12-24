export default {
  id: 'progression',
  title: 'Progression und Deload',
  group: 'training',
  summary: 'Steigere Wiederholungen oder Gewicht, beides baut ähnlich viel Muskel auf. Periodisierung hilft, wenn überhaupt, der Maximalkraft, und ein Deload ist ein Werkzeug gegen Ermüdung, kein Wachstumsbeschleuniger.',
  evidence: 'mittel',
  evidenceNote: 'Mehrere kontrollierte Studien und eine Meta-Analyse zeigen in dieselbe Richtung, die Einzelstudien dauern aber nur 8 bis 10 Wochen, und zum Deload gibt es kaum Versuche mit Trainierten.',
  takeaways: [
    'Mehr Gewicht oder mehr Wiederholungen: Bei 43 Trainierten wuchsen die Beine in 8 Wochen ähnlich [1].',
    'Periodisierung bringt eventuell etwas mehr Maximalkraft [4][11], aber keinen gesicherten Vorteil beim Muskelaufbau [4].',
    'Eine Woche komplette Pause mitten in 9 Wochen kostete kein messbares Muskelwachstum, aber wahrscheinlich etwas Kraftzuwachs [5].',
    'Wettkampfathleten, die Deloads nutzen, machen sie im Schnitt alle 5,6 Wochen für 6,4 Tage [7].',
    'Ein 1RM-Test schwankt im Median um 4,2 %. Ein einzelner schwacher Tag ist also noch kein Plateau [9].'
  ],
  sections: [
    {
      h: 'Was progressive Überlastung heißt',
      body: [
        { p: 'Progressive Überlastung bedeutet: Der Trainingsreiz wächst mit deiner Leistung mit. Das Gewicht ist dabei nur eine Stellschraube. Mehr Wiederholungen mit demselben Gewicht sind ein zweiter Weg.' },
        { p: 'Plotkin und Kollegen teilten 43 Trainierte in zwei Gruppen. Eine steigerte das Gewicht im Bereich von 8–12 Wiederholungen, die andere steigerte bei gleichem Gewicht die Wiederholungen. Alle Sätze sollten bis zum Muskelversagen gehen [1].' },
        { ul: [
          '**Muskeldicke:** an fast allen Messstellen ein vernachlässigbarer Unterschied. Beim geraden Oberschenkelmuskel lag die Wiederholungsgruppe leicht vorn, statistisch unsicher [1].',
          '**Kraft:** 2,0 kg Vorteil in der Kniebeuge für die Gewichtsgruppe, ebenfalls unsicher (90-%-Intervall −2,4 bis 7,8 kg) [1].'
        ] },
        { p: 'Eine zweite Studie mit 39 Untrainierten verglich beide Wege an den Beinen derselben Person. Nach 10 Wochen gab es weder bei der Kraft noch beim Muskelquerschnitt einen gesicherten Unterschied [2].' },
        { p: 'Eine Auswertung einzelner Personen aus einem solchen Versuch fand Teilnehmende, die auf einen der beiden Wege besser ansprachen [3]. Die Gruppen waren klein (12 und 7 Personen). Ob das stabile Veranlagung oder Zufall ist, bleibt offen.' }
      ]
    },
    {
      h: 'Doppelte Progression',
      body: [
        { p: 'Die doppelte Progression verbindet beide Wege. Du legst einen Wiederholungsbereich fest und steigerst zuerst die Wiederholungen. Erst wenn alle Sätze am oberen Ende sind, legst du Gewicht auf.' },
        { table: { head: ['Einheit', 'Gewicht', 'Sätze'], rows: [
          ['1', '80 kg', '10 / 9 / 8'],
          ['2', '80 kg', '11 / 10 / 9'],
          ['3', '80 kg', '12 / 11 / 10'],
          ['4', '80 kg', '12 / 12 / 12'],
          ['5', '82,5 kg', '10 / 10 / 9']
        ] } },
        { p: 'Das Beispiel ist ein idealer Verlauf. Als Fortgeschrittener brauchst du für dieselben Schritte oft viele Wochen.' },
        { p: 'Der Bereich sollte zur kleinsten Gewichtsstufe passen. Ein Sprung von 10 auf 12 kg beim Seitheben sind 20 %, von 100 auf 102,5 kg beim Bankdrücken nur 2,5 %. Bei leichten Isolationsübungen hilft deshalb ein breiter Bereich, etwa 12–20.' },
        { warn: 'Vergleiche nur gleiche Bedingungen. Kürzerer Weg, mehr Schwung oder weniger Reserve sehen im Log wie Fortschritt aus, sind aber keiner.' }
      ]
    },
    {
      h: 'Periodisierung: Kraft ja, Masse kaum',
      body: [
        { p: 'Periodisierung heißt, Umfang und Intensität geplant zu verändern. Moesgaard und Kollegen werteten 35 Studien aus, in denen das Gesamtvolumen gleich war [4].' },
        { table: { head: ['Vergleich', 'Maximalkraft', 'Muskelmasse'], rows: [
          ['Mit gegen ohne', '0,31 für mit', '0,13, unsicher'],
          ['Wellenförmig gegen linear', '0,31 für Welle', '0,05, gleich']
        ] } },
        { p: 'Die Zahlen sind Effektstärken: 0,2 gilt grob als klein, 0,5 als mittel. Linear heißt: Das Gewicht steigt über Wochen, die Wiederholungen sinken. Wellenförmig heißt: Schwere und leichtere Tage wechseln in kurzen Abständen.' },
        { p: 'Der Kraftvorteil der Wellenform zeigte sich nur bei Trainierten (0,61), und auch dort nur knapp [4]. Das Positionspapier des American College of Sports Medicine (ACSM) von 2026 ist zurückhaltender. Es wertete 137 Übersichtsarbeiten aus und fand keinen durchgängigen Nutzen der Periodisierung [11].' },
        { p: 'Für reinen Muskelaufbau darfst du also nach Vorliebe planen. Willst du zusätzlich stark werden, plane schwere Tage fest ein.' }
      ]
    },
    {
      h: 'Deload: was er kann und was nicht',
      body: [
        { p: 'Ein Deload ist eine Phase mit verringertem Trainingsstress. Sie soll Ermüdung abbauen und dich auf das folgende Training vorbereiten [8]. Die Praxis ist verbreitet, die Forschung dazu dünn.' },
        { p: 'Coleman und Kollegen ließen 39 Trainierte 9 Wochen mit hohem Volumen trainieren. Eine Gruppe pausierte in der Mitte eine Woche ganz. Die Beinmuskeln wuchsen gleich, die Kraft stieg ohne Pause wahrscheinlich etwas stärker [5].' },
        { p: 'Das war eine komplette Pause, kein leichteres Training. In einer Studie von 2026 trainierten 19 Untrainierte Arme und Beine einseitig. In einer Bedingung sanken in Woche 4 und 8 Sätze und Häufigkeit, in der anderen nicht. Muskeldicke und 10-Wiederholungs-Maximum entwickelten sich in beiden Bedingungen ähnlich [6].' },
        { p: 'Eine Umfrage erfasste 246 Wettkampfathleten, die Deloads nutzen. Wer keine macht, durfte nicht teilnehmen. Die Befragten senkten Wiederholungen, Sätze, Gewicht und Anstrengung. Trainingshäufigkeit und Übungen blieben meist gleich [7]. Das zeigt die Praxis, nicht die Wirkung.' },
        { tip: 'Fazit: Ein Deload kostet dich nach heutigem Stand kaum Muskeln, macht sie aber auch nicht nachweislich wieder empfänglicher [5][6]. Nutze ihn bei Bedarf, nicht aus Pflicht.' }
      ]
    },
    {
      h: 'Realistische Fortschrittsraten',
      body: [
        { p: 'Fortschritt flacht ab. Bei Powerliftern stieg die Wettkampfleistung im ersten Jahr um etwa 7,5–12,5 %. Nach 10 Jahren waren es insgesamt bis zu rund 20 % [10].' },
        { p: 'Diese Sportler hatten vor dem ersten Wettkampf vermutlich schon länger trainiert. Für dich als Fortgeschrittenen ist das ein grober Maßstab für die Maximalkraft, nicht für Muskelmasse. Rechne es um: 10 % pro Jahr auf 100 kg sind 10 kg, also nicht einmal 1 kg im Monat.' },
        { p: 'Deshalb siehst du Fortschritt von Einheit zu Einheit oft nicht. Dazu kommt die Tagesform: Zwischen zwei 1RM-Tests liegt im Median eine Schwankung von 4,2 % [9]. Ein echter Monatsfortschritt kann darin verschwinden.' }
      ]
    },
    {
      h: 'Plateau im Log erkennen',
      body: [
        { p: 'Schau auf den Trend über Wochen. Vergleiche den besten Satz und die Summe der Wiederholungen bei gleichem Gewicht. Das geschätzte 1RM hilft, wenn du Gewicht und Wiederholungen mischst.' },
        { table: { head: ['Bild im Log', 'Deutung', 'Schritt'], rows: [
          ['1–2 schwache Tage', 'Tagesform', 'Weiter nach Plan'],
          ['4–6 Wochen flach, erholt', 'Reiz zu klein oder Schritt zu groß', '1–2 Sätze mehr, kleinere Stufen'],
          ['Mehrere Übungen fallen', 'Ermüdung', 'Deload, Schlaf und Essen prüfen'],
          ['Nur eine Übung steht', 'Lokales Problem', 'Technik oder Übung ändern']
        ] } },
        { p: 'Diese Schwellen sind Faustregeln aus der Praxis. Eine geprüfte Definition für ein Plateau im Muskelaufbau ist uns nicht bekannt. In der Diät ist schon Halten ein gutes Ergebnis.' }
      ]
    }
  ],
  practice: [
    'Gib jeder Übung einen Bereich, zum Beispiel 6–10 bei schweren Grundübungen und 12–20 bei Seitheben.',
    'Versuche in jeder Einheit, in mindestens einem Satz eine Wiederholung mehr zu schaffen, bei gleicher Technik und gleicher Reserve.',
    'Erreichen alle Sätze das obere Ende, erhöhe um die kleinste verfügbare Stufe.',
    'Trage Wiederholungen in Reserve (RIR) und Satzart mit ein, sonst sind Sätze nicht vergleichbar.',
    'Prüfe den Trend alle 4–6 Wochen und ändere dann nur eine Sache auf einmal.',
    'Fallen mehrere Übungen und fühlst du dich müde, trainiere etwa eine Woche mit der Hälfte der Sätze und mehr Reserve. Das ist eine Faustregel, kein Studienwert.'
  ],
  optimize: [
    'Kaufe kleine Scheiben (0,5 oder 1,25 kg). Sie machen Gewichtsstufen möglich, die zu deinem tatsächlichen Fortschritt passen.',
    'Steigt nur dein erster Satz, fehlt oft Pause. Verlängere sie, bevor du Volumen ergänzt, und vergleiche danach neu.',
    'Ist Maximalkraft gerade dein Ziel, reduziere im Deload eher die Sätze, statt ganz zu pausieren. Die komplette Pause schnitt bei der Kraft eher schlechter ab [5]. Ein direkter Vergleich beider Formen fehlt hier.',
    'Vergleiche Trainingsblöcke statt Einzeltage: Mittelwert der besten Sätze aus drei Einheiten gegen drei Einheiten im Vormonat.'
  ],
  sources: [
    { n: 1, authors: 'Plotkin D, Coleman M, Van Every D, Maldonado J, Oberlin D, Israetel M, Feather J, Alto A, Vigotsky AD, Schoenfeld BJ', year: 2022, title: 'Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations', journal: 'PeerJ', doi: '10.7717/peerj.14142', type: 'RCT', finding: 'Steigerung über Gewicht oder Wiederholungen führte bei 43 Trainierten in 8 Wochen zu ähnlichen Zuwächsen.' },
    { n: 2, authors: 'Chaves TS, Scarpelli MC, Bergamasco JGA, Silva DGD, Medalha Junior RA, Dias NF, Bittencourt D, Carello Filho PC, Angleri V, Nóbrega SR, Roberts MD, Ugrinowitsch C, Libardi CA', year: 2024, title: 'Effects of Resistance Training Overload Progression Protocols on Strength and Muscle Mass', journal: 'International Journal of Sports Medicine', doi: '10.1055/a-2256-5857', type: 'RCT', finding: 'Bei 39 Untrainierten steigerten beide Progressionswege Kraft und Muskelquerschnitt in 10 Wochen ohne Unterschied.' },
    { n: 3, authors: 'Scarpelli MC, Bergamasco JGA, Godwin JS, Mesquita PHC, Chaves TS, Silva DG, Bittencourt D, Dias NF, Junior RAM, Filho PCC, Angleri V, Costa LAR, Kavazis AN, Ugrinowitsch C, Roberts MD, Libardi CA', year: 2025, title: 'Individual muscle hypertrophy response is affected by the overload progression model and is associated with changes in satellite cell content', journal: 'European Journal of Applied Physiology', doi: '10.1007/s00421-025-05817-y', type: 'RCT', finding: 'Von 37 Untrainierten sprachen 12 besser auf mehr Wiederholungen und 7 besser auf mehr Gewicht an.' },
    { n: 4, authors: 'Moesgaard L, Beck MM, Christiansen L, Aagaard P, Lundbye-Jensen J', year: 2022, title: 'Effects of Periodization on Strength and Muscle Hypertrophy in Volume-Equated Resistance Training Programs: A Systematic Review and Meta-analysis', journal: 'Sports Medicine', doi: '10.1007/s40279-021-01636-1', type: 'Meta-Analyse', finding: 'Bei gleichem Volumen verbesserte Periodisierung die Maximalkraft, beim Muskelaufbau zeigte sich kein signifikanter Unterschied.' },
    { n: 5, authors: 'Coleman M, Burke R, Augustin F, Piñero A, Maldonado J, Fisher JP, Israetel M, Androulakis Korakakis P, Swinton P, Oberlin D, Schoenfeld BJ', year: 2024, title: 'Gaining more from doing less? The effects of a one-week deload period during supervised resistance training on muscular adaptations', journal: 'PeerJ', doi: '10.7717/peerj.16777', type: 'RCT', finding: 'Eine Woche Trainingspause in der Mitte von 9 Wochen änderte das Muskelwachstum nicht, dämpfte aber wahrscheinlich den Kraftzuwachs.' },
    { n: 6, authors: 'Pancar Z, Ilhan MT, Darendeli MK, Karaca B, Ikidag MA, Tasdogan AM, Ulema MS, Alkhamees NH, Al-Mhanna SB, Batrakoulis A', year: 2026, title: 'Effects of deload periods in resistance training on muscle hypertrophy and strength endurance in untrained young men using a randomized within subject design', journal: 'Scientific Reports', doi: '10.1038/s41598-026-40612-5', type: 'RCT', finding: 'Weniger Sätze und Einheiten in Woche 4 und 8 bremsten die Anpassung bei 19 Untrainierten nicht erkennbar.' },
    { n: 7, authors: 'Rogerson D, Nolan D, Androulakis Korakakis P, Immonen V, Wolf M, Bell L', year: 2024, title: 'Deloading Practices in Strength and Physique Sports: A Cross-sectional Survey', journal: 'Sports Medicine - Open', doi: '10.1186/s40798-024-00691-y', type: 'Beobachtungsstudie', finding: '246 Athleten, die Deloads nutzen, machten sie im Schnitt alle 5,6 Wochen für 6,4 Tage.' },
    { n: 8, authors: 'Bell L, Strafford BW, Coleman M, Androulakis Korakakis P, Nolan D', year: 2023, title: 'Integrating Deloading into Strength and Physique Sports Training Programmes: An International Delphi Consensus Approach', journal: 'Sports Medicine - Open', doi: '10.1186/s40798-023-00633-0', type: 'Positionspapier', finding: 'Trainer einigten sich in einer Delphi-Befragung auf eine Definition und Leitlinien für Deloads, es handelt sich um Expertenmeinung.' },
    { n: 9, authors: 'Grgic J, Lazinica B, Schoenfeld BJ, Pedisic Z', year: 2020, title: 'Test-Retest Reliability of the One-Repetition Maximum (1RM) Strength Assessment: a Systematic Review', journal: 'Sports Medicine - Open', doi: '10.1186/s40798-020-00260-z', type: 'Systematischer Review', finding: 'Über 32 Studien lag die mittlere Schwankung zwischen zwei 1RM-Tests im Median bei 4,2 %, die Spanne reichte von 0,5 bis 12,1 %.' },
    { n: 10, authors: 'Latella C, van den Hoek D, Wolf M, Androulakis-Korakakis P, Fisher JP, Steele J', year: 2024, title: 'Using Powerlifting Athletes to Determine Strength Adaptations Across Ages in Males and Females: A Longitudinal Growth Modelling Approach', journal: 'Sports Medicine', doi: '10.1007/s40279-023-01962-6', type: 'Beobachtungsstudie', finding: 'Powerlifter steigerten sich im ersten Wettkampfjahr um etwa 7,5–12,5 % und über 10 Jahre um bis zu rund 20 %.' },
    { n: 11, authors: 'Currier BS, D’Souza AC, Fiatarone Singh M, Lowisz CV, Rawson ES, Schoenfeld BJ, Smith-Ryan AE, Steen JP, Thomas GA, Triplett NT, Washington TA, Werner TJ, Phillips SM', year: 2026, title: 'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews', journal: 'Medicine & Science in Sports & Exercise', doi: '10.1249/mss.0000000000003897', type: 'Positionspapier', finding: 'Die Auswertung von 137 Übersichtsarbeiten fand keinen durchgängigen Einfluss der Periodisierung auf die Trainingsergebnisse.' }
  ]
};
