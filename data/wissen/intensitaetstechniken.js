export default {
  id: 'intensitaetstechniken',
  title: 'Intensitätstechniken',
  group: 'intensitaet',
  summary:
    'Dropsätze, Supersätze, Rest-Pause und Myo-Reps bauen nach heutigem Stand etwa gleich viel Muskel auf wie normale Sätze. Ihr Vorteil ist die gesparte Zeit, ihr Preis die höhere Anstrengung.',
  evidence: 'mittel',
  evidenceNote:
    'Meta-Analysen finden für den Muskelaufbau insgesamt keinen klaren Mehrwert. Sie beruhen aber auf kleinen, kurzen Studien, und bei der Kraft widersprechen sie sich.',
  takeaways: [
    'Dropsätze bringen nicht messbar mehr Muskel (Effektstärke 0,04), fühlen sich aber deutlich anstrengender an [2].',
    'Supersätze mit Gegenspielern machten Einheiten 36 % kürzer, bei ähnlichem Zuwachs an Muskeldicke und Kraft [3].',
    'Supersätze für denselben Muskel senken das Volumen deutlich. Nutze sie nur gezielt [4].',
    'Myo-Reps kamen mit rund 30 % weniger bewegtem Gewicht auf ähnliche Zuwächse, bisher in einer Studie mit 22 Männern [6].',
    'Vorermüdung und Cluster-Sätze bringen für den Muskelaufbau keinen belegten Vorteil [7][8].',
  ],
  sections: [
    {
      h: 'Überblick',
      body: [
        {
          p: 'Alle Techniken packen harte Wiederholungen dichter zusammen oder verteilen sie anders. Die Studien fanden dabei kaum Unterschiede im Muskelaufbau. Entscheidend ist also, was du damit erreichen willst.',
        },
        {
          p: 'Zwei große Übersichten von 2026 stützen das. Cowley et al. fanden keine Methode, die beim Muskelaufbau durchgehend besser ist als normales Training [11]. Tsartsapakis et al. kamen bei Freizeitsportlern auf einen Unterschied von nur 0,05 [12]. Bei der Kraft sind sie uneins: Tsartsapakis et al. sehen einen Vorteil (0,35) [12], Cowley et al. keinen [11].',
        },
        {
          table: {
            head: ['Technik', 'Zeit', 'Mehr Muskel?'],
            rows: [
              ['Dropsatz', 'spart viel', 'nein [1][2]'],
              ['Supersatz, Gegenspieler', 'spart viel', 'nein [3][4]'],
              ['Supersatz, gleicher Muskel', 'spart Zeit', 'unklar [4]'],
              ['Rest-Pause', 'spart Zeit', 'unsicher [5][12]'],
              ['Myo-Reps', 'spart viel', 'nein [6]'],
              ['Cluster', 'neutral', 'nein [7]'],
              ['Vorermüdung', 'neutral', 'nein [8]'],
              ['BFR', 'neutral', 'nein, aber leicht [9]'],
            ],
          },
        },
        {
          p: '„Nein“ heißt: kein belegter Vorteil gegenüber normalen Sätzen. Kleine Unterschiede können die Studien nicht ausschließen. Die Zeitangaben sind eine grobe Einordnung.',
        },
      ],
    },
    {
      h: 'Dropsätze',
      body: [
        {
          p: 'Du gehst bis zum Muskelversagen, senkst sofort das Gewicht und machst ohne Pause weiter. Zwei Meta-Analysen finden beim Muskelaufbau keinen klaren Unterschied zu normalen Sätzen: Effektstärke 0,16 bei Sødal et al. [1] und 0,04 bei Havers et al. [2].',
        },
        {
          p: 'Einige Protokolle brauchten nur die Hälfte bis ein Drittel der Zeit [1]. Dafür lag die empfundene Anstrengung klar höher (Effektstärke 1,62) [2].',
        },
        {
          ul: [
            '**Ausführung:** letzter Satz bis zum Versagen, Gewicht um etwa 20 bis 25 % senken, sofort weiter. 1 bis 3 Stufen reichen (Praxiswert).',
            '**Geeignet:** Maschinen, Kabelzug und Kurzhanteln, weil der Wechsel schnell geht.',
            '**Im Log:** Trag jede Stufe als eigene Zeile mit Gewicht und Wiederholungen ein und wähl den Satztyp Dropsatz.',
          ],
        },
      ],
    },
    {
      h: 'Supersätze',
      body: [
        {
          p: 'Du machst zwei Übungen direkt nacheinander und pausierst erst danach. Es kommt darauf an, welche Muskeln du kombinierst.',
        },
        {
          p: '**Gegenspieler** wie Brust und Rücken funktionieren gut. Burke et al. ließen 43 Trainierte 8 Wochen lang so trainieren, mit 2 Minuten Pause nach jedem Paar. Muskeldicke, Kraft und Kraftausdauer entwickelten sich ähnlich, die Einheiten waren 36 % kürzer [3].',
        },
        {
          p: '**Derselbe Muskel** zweimal hintereinander kostet Leistung. Das Volumen sank hier deutlich (Effektstärke minus 1,08), allerdings nur in 2 Studien gemessen [4]. Wie sich das langfristig auf den Muskelaufbau auswirkt, ist offen.',
        },
        {
          ul: [
            '**Ausführung:** Übung A, direkt zu Übung B, dann rund 2 Minuten Pause. Leg beide Geräte vorher bereit.',
            '**Gute Paare:** Latzug und Bankdrücken, Beinbeuger und Beinstrecker, Bizeps und Trizeps [3].',
            '**Im Log:** Verknüpfe beide Übungen als Supersatz und trag die Sätze pro Übung normal ein.',
          ],
        },
        {
          warn: 'Kombiniere nicht zwei schwere Übungen, die beide den unteren Rücken belasten, etwa Kreuzheben und freies Rudern. Das ist eine Vorsichtsregel, kein Studienergebnis.',
        },
      ],
    },
    {
      h: 'Rest-Pause und Myo-Reps',
      body: [
        {
          p: '**Rest-Pause:** Du gehst bis ans Versagen, atmest kurz durch und machst mit demselben Gewicht weiter. Bei 28 trainierten Männern wuchs der Oberschenkel in 8 Wochen ähnlich wie mit normalen Sätzen. In der Kniebeuge stieg die Kraft etwas stärker [5]. Eine Meta-Analyse deutet einen kleinen Vorteil beim Muskelaufbau an. Der Vergleich zwischen den Methoden war dort aber nicht signifikant [12].',
        },
        {
          p: '**Myo-Reps** sind eine Variante mit festem Ablauf: ein harter Aktivierungssatz, danach mehrere Minisätze. 22 trainierte Männer trainierten damit 8 Wochen lang Brustübungen. Muskelgröße und Kraft stiegen ähnlich wie mit normalen Sätzen, bei rund 30 % weniger bewegtem Gewicht [6].',
        },
        {
          ul: [
            '**Rest-Pause:** ein Satz bis fast zum Versagen, 20 bis 30 Sekunden Pause, weiter bis fast zum Versagen, 1 bis 3 Runden (Praxiswert).',
            '**Myo-Reps:** 10 bis 20 Wiederholungen bis kurz vor das Versagen, dann Minisätze mit 3 bis 5 Wiederholungen und 15 bis 20 Sekunden Pause. Stopp, sobald du die Zahl nicht mehr schaffst (Praxiswert).',
            '**Im Log:** Wähl den Satztyp Rest-Pause oder Myo-Reps. Trag den ersten Block als Wiederholungen ein und die Minisätze dahinter, zum Beispiel 15+4+4+4.',
          ],
        },
      ],
    },
    {
      h: 'Cluster und Vorermüdung',
      body: [
        {
          p: '**Cluster-Sätze** teilen einen Satz durch kurze Pausen, zum Beispiel 3-mal 4 statt 12 Wiederholungen am Stück. Eine Meta-Analyse mit 29 Studien zeigt weder bei Muskelaufbau (minus 0,05) noch bei Kraft (minus 0,05) einen klaren Unterschied [7]. Interessant sind sie, wenn deine Technik bei schweren Sätzen sonst leidet.',
        },
        {
          p: '**Vorermüdung** heißt: erst Isolation, dann sofort die Grundübung, zum Beispiel Beinstrecker vor der Kniebeuge. Bei anfangs 48 Trainierten (41 beendeten die Studie) lag das normale Training minimal vorn (0,06), der Unterschied ist unsicher [8]. Die Gruppe mit normalem Training bewegte insgesamt rund 30 % mehr Gewicht, auch das mit großer Unsicherheit [8].',
        },
        {
          ul: [
            '**Cluster im Log:** Wähl den Satztyp Cluster und trag die Blöcke einzeln ein, zum Beispiel 4+4+4.',
            '**Vorermüdung im Log:** Verknüpfe beide Übungen als Supersatz und halte die Reihenfolge fest. Vergleiche das Gewicht der Grundübung nur mit Einheiten in derselben Reihenfolge.',
          ],
        },
      ],
    },
    {
      h: 'BFR kurz erklärt',
      body: [
        {
          p: 'BFR (Blood Flow Restriction) heißt: Eine Manschette am Oberarm oder Oberschenkel drosselt den Blutfluss, während du mit leichtem Gewicht trainierst. Bei untrainierten Männern wuchs der Muskel so ähnlich wie mit schwerem Training, die Kraft stieg aber weniger [9].',
        },
        {
          ul: [
            '**Gewicht:** 20 bis 40 % deiner Maximalkraft [10]',
            '**Sätze:** 30, 15, 15 und 15 Wiederholungen [10]',
            '**Pause:** 30 bis 60 Sekunden [10]',
            '**Druck:** 40 bis 80 % des Drucks, der die Arterie ganz verschließt [10]',
            '**Dauer:** 5 bis 10 Minuten pro Übung, dann Manschette lösen [10]',
            '**Im Log:** Wähl den Satztyp Blood Flow Restriction, damit du die leichten Sätze später erkennst.',
          ],
        },
        {
          warn: 'Verzichte auf BFR oder frag vorher ärztlich nach, wenn du ein erhöhtes Thromboserisiko hast, zum Beispiel nach einer Operation oder in der Schwangerschaft [10]. Bei Taubheit sofort lösen. Einfache Bänder ohne Druckmessung lassen sich nicht genau dosieren.',
        },
      ],
    },
  ],
  practice: [
    'Bau dein Training auf normalen Sätzen auf und setz Techniken dort ein, wo dir Zeit fehlt.',
    'Fang mit Supersätzen für Gegenspieler an. Sie sparen Zeit, und das Volumen bleibt in Studien erhalten [4].',
    'Setz Dropsätze, Rest-Pause und Myo-Reps nur im letzten Satz von Isolations- oder Maschinenübungen ein, höchstens bei 1 bis 2 Übungen pro Einheit (Faustregel).',
    'Lass schwere Kniebeugen, Kreuzheben und freies Bankdrücken ohne Sicherung bei normalen Sätzen.',
    'Markiere jede Technik im Log. Vergleiche Dropsätze nur mit Dropsätzen, sonst täuscht dich der Verlauf.',
  ],
  optimize: [
    'Zähl eine Technik nicht als Bonus obendrauf. Ersetz damit 1 bis 2 normale Sätze, sonst steigt mit dem Umfang auch die Ermüdung.',
    'Plan nach Supersatz-Einheiten eventuell etwas mehr Erholung ein, bevor derselbe Muskel wieder dran ist. Die Meta-Analyse hält einen längeren Erholungsbedarf für möglich [4].',
    'In einer Diät oder bei knapper Zeit können Myo-Reps und Dropsätze helfen, die Zahl harter Wiederholungen zu halten. Das ist eine Praxisüberlegung, kein Studienergebnis.',
  ],
  sources: [
    {
      n: 1,
      authors: 'Sødal LK, Kristiansen E, Larsen S, van den Tillaar R',
      year: 2023,
      title: 'Effects of Drop Sets on Skeletal Muscle Hypertrophy: A Systematic Review and Meta-analysis',
      journal: 'Sports Medicine - Open',
      doi: '10.1186/s40798-023-00620-5',
      type: 'Meta-Analyse',
      finding: 'Kein signifikanter Unterschied zu normalen Sätzen (0,155, p = 0,392), teils in der Hälfte bis einem Drittel der Zeit.',
    },
    {
      n: 2,
      authors: 'Havers T, Micke F, Geisler S, Held S',
      year: 2026,
      title: 'Acute and Chronic Effects of Drop-Set Training: A Meta-Analysis and Systematic Review',
      journal: 'Sports Medicine - Open',
      doi: '10.1186/s40798-026-01012-1',
      type: 'Meta-Analyse',
      finding: 'Muskelaufbau und Kraft unterschieden sich nicht signifikant, die Anstrengung war mit Dropsätzen höher (insgesamt 12 Studien, 274 Personen).',
    },
    {
      n: 3,
      authors: 'Burke R, Hermann T, Piñero A, Mohan A, Augustin F, Sapuppo M, et al.',
      year: 2026,
      title:
        'Less time, same gains: Comparison of superset vs. traditional set training on muscular adaptations',
      journal: 'Science & Sports',
      doi: '10.1016/j.scispo.2025.07.011',
      type: 'RCT',
      finding: 'Bei 43 Trainierten brachten Supersätze ähnliche Zuwächse in 36 % kürzeren Einheiten.',
    },
    {
      n: 4,
      authors: 'Zhang X, Weakley J, Li H, Li Z, García-Ramos A',
      year: 2025,
      title:
        'Superset Versus Traditional Resistance Training Prescriptions: A Systematic Review and Meta-analysis Exploring Acute and Chronic Effects on Mechanical, Metabolic, and Perceptual Variables',
      journal: 'Sports Medicine',
      doi: '10.1007/s40279-025-02176-8',
      type: 'Meta-Analyse',
      finding: 'Supersätze sind zeiteffizient, senken bei gleichem Zielmuskel aber das Volumen; zum Muskelaufbau gab es nur 2 Studien.',
    },
    {
      n: 5,
      authors: 'Enes A, Alves RC, Schoenfeld BJ, Oneda G, Perin SC, Trindade TB, Prestes J, Souza-Junior TP',
      year: 2021,
      title:
        'Rest-pause and drop-set training elicit similar strength and hypertrophy adaptations compared with traditional sets in resistance-trained males',
      journal: 'Applied Physiology, Nutrition, and Metabolism',
      doi: '10.1139/apnm-2021-0278',
      type: 'RCT',
      finding: 'Bei gleichem Volumen wuchs der Muskel mit Rest-Pause, Dropsätzen und normalen Sätzen ähnlich.',
    },
    {
      n: 6,
      authors: 'Bradshaw JT, Sanzo K, Barakat C, Barshun A, Inglima S, Gotla T, et al.',
      year: 2026,
      title:
        'Similar Strength and Hypertrophic Adaptations in Less Time? Myo-Reps vs. Traditional Straight-Sets in Resistance-Trained Men',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000005388',
      type: 'RCT',
      finding: 'Myo-Reps führten bei rund 30 % weniger Volumenlast zu keinem erkennbaren Unterschied bei Muskelgröße und Kraft.',
    },
    {
      n: 7,
      authors: 'Davies TB, Tran DL, Hogan CM, Haff GG, Latella C',
      year: 2021,
      title:
        'Chronic Effects of Altering Resistance Training Set Configurations Using Cluster Sets: A Systematic Review and Meta-Analysis',
      journal: 'Sports Medicine',
      doi: '10.1007/s40279-020-01408-3',
      type: 'Meta-Analyse',
      finding: 'Cluster-Sätze und normale Sätze unterschieden sich weder bei Muskelaufbau noch bei Kraft signifikant.',
    },
    {
      n: 8,
      authors: 'Hermann T, Mohan AE, Piñero A, Enes A, Coleman M, Zamanzadeh A, et al.',
      year: 2026,
      title:
        'Front-Loading Fatigue: Does the Pre-exhaustion Method influence Resistance Training-induced Muscular Adaptations?',
      journal: 'International Journal of Exercise Science',
      doi: '10.70252/ijes2026108',
      type: 'RCT',
      finding: 'Vorermüdung brachte keinen Vorteil, von 48 gestarteten Trainierten beendeten 41 die Studie.',
    },
    {
      n: 9,
      authors: 'Chang H, Zhang J, Yan J, Yang X, Chen B, Zhang J',
      year: 2024,
      title:
        'Effects of Blood Flow Restriction Training on Muscle Strength and Hypertrophy in Untrained Males: A Systematic Review and Meta-Analysis Based on a Comparison with High-Load Resistance Training',
      journal: 'Life',
      doi: '10.3390/life14111442',
      type: 'Meta-Analyse',
      finding: 'BFR baute bei Untrainierten ähnlich viel Muskel auf wie schweres Training, aber weniger Kraft (minus 0,33).',
    },
    {
      n: 10,
      authors: 'Patterson SD, Hughes L, Warmington S, Burr J, Scott BR, Owens J, et al.',
      year: 2019,
      title: 'Blood Flow Restriction Exercise: Considerations of Methodology, Application, and Safety',
      journal: 'Frontiers in Physiology',
      doi: '10.3389/fphys.2019.00533',
      type: 'Positionspapier',
      finding: 'Das Papier gibt konkrete Vorgaben zu Last, Druck und Dauer und benennt Risikofaktoren.',
    },
    {
      n: 11,
      authors: 'Cowley N, Nicholson V, Timmins RG, Munteanu G, Weakley J',
      year: 2026,
      title:
        'The Effects of Advanced Resistance Training Prescription Methods on Strength, Power, Hypertrophy, and Performance Adaptations in Healthy Adults: A Systematic Review and Bayesian Network Meta-analysis',
      journal: 'Sports Medicine',
      doi: '10.1007/s40279-026-02428-1',
      type: 'Meta-Analyse',
      finding: 'Keine Methode war beim Muskelaufbau durchgehend überlegen (nur systematisch ausgewertet), bei Kraft gab es keine klaren Unterschiede.',
    },
    {
      n: 12,
      authors: 'Tsartsapakis I, Zafeiroudi A, Kouthouris C',
      year: 2026,
      title:
        'Effects of Advanced Resistance Training Systems on Muscle Hypertrophy and Strength in Recreationally Trained Adults: A Systematic Review and Meta-Analysis',
      journal: 'Journal of Functional Morphology and Kinesiology',
      doi: '10.3390/jfmk11010080',
      type: 'Meta-Analyse',
      finding: 'Beim Muskelaufbau kein signifikanter Vorteil (0,046), bei der Maximalkraft ein moderater Vorteil (0,351).',
    },
  ],
};
