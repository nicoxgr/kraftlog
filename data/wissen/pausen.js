export default {
  id: 'pausen',
  title: 'Satzpausen',
  group: 'training',
  summary:
    'Für Muskelaufbau reichen meist 1,5 bis 2 Minuten Pause, bei schweren Grundübungen eher 2 bis 4 Minuten. Unter 60 Sekunden verlierst du Wiederholungen, und die fehlen dir beim Volumen.',
  evidence: 'mittel',
  evidenceNote:
    'Mehrere Meta-Analysen zeigen in dieselbe Richtung, aber die Studien sind klein, kurz und oft mit Untrainierten.',
  takeaways: [
    'Pausen über 60 Sekunden haben einen kleinen Vorteil für den Muskelaufbau. Über 90 Sekunden zeigt sich kaum noch ein Unterschied [1].',
    'Trainierte bauten mit 3 Minuten mehr Kraft und mehr Muskeldicke am vorderen Oberschenkel auf als mit 1 Minute [2].',
    'Bei gleichem Volumen verschwindet der Nachteil: 13,1 % Zuwachs mit 3 Minuten, 12,9 % mit 1 Minute plus Zusatzsätzen [3].',
    'Feste 2 Minuten machten Einheiten rund 29 % kürzer als frei gewählte Pausen, bei praktisch gleichem Ergebnis [4].',
    'Ob lange Pausen mehr Maximalkraft bringen, ist offen. Die neueste Meta-Analyse und das Positionspapier von 2026 finden keinen klaren Vorteil [10][11].',
  ],
  sections: [
    {
      h: 'Warum die Pause zählt',
      body: [
        {
          p: 'Die Pause baut selbst keinen Muskel auf. Sie entscheidet, wie viele Wiederholungen du im nächsten Satz mit deinem Gewicht schaffst.',
        },
        {
          p: 'Longo et al. haben das getrennt geprüft. 28 Untrainierte absolvierten 10 Wochen lang Beintraining mit 80 % ihrer Maximalkraft und 1 oder 3 Minuten Pause. Einmal lief das Volumen frei mit, einmal wurde es angeglichen [3].',
        },
        {
          table: {
            head: ['Bedingung', 'Volumen', 'Quadrizeps'],
            rows: [
              ['3 min', 'hoch', '+13,1 %'],
              ['1 min, mehr Sätze', 'hoch', '+12,9 %'],
              ['1 min', 'niedrig', '+6,8 %'],
              ['3 min, gekürzt', 'niedrig', '+6,6 %'],
            ],
          },
        },
        {
          p: 'Das Wachstum folgte dem Volumen (Gewicht mal Wiederholungen), nicht der Uhr. Die Kraft stieg in allen Bedingungen ähnlich, um 26,5 bis 31,2 % [3].',
        },
      ],
    },
    {
      h: 'Was die Meta-Analyse zeigt',
      body: [
        {
          p: 'Singer et al. haben 9 Studien ausgewertet. Kurze Pausen bis 60 Sekunden kamen auf eine Effektstärke von 0,48, längere auf 0,56. Die Unsicherheitsbereiche überlappen stark [1].',
        },
        {
          ul: [
            '**Bis 60 s:** Effektstärke 0,47',
            '**61 bis 119 s:** 0,65',
            '**120 bis 179 s:** 0,55',
            '**Ab 180 s:** 0,50',
          ],
        },
        {
          p: 'Daraus folgt keine beste Pausenlänge. Die Autoren sehen einen kleinen Vorteil für mehr als 60 Sekunden und keinen nennenswerten Unterschied jenseits von 90 Sekunden [1].',
        },
        {
          warn: 'Nur 3 der 9 Studien liefen mit Trainierten, und alle dauerten nur 5 bis 10 Wochen [1]. Kleine Unterschiede über Jahre kann diese Datenlage nicht ausschließen.',
        },
      ],
    },
    {
      h: 'Studien mit Trainierten',
      body: [
        {
          p: 'Schoenfeld et al. ließen 21 trainierte Männer 8 Wochen lang mit 1 oder 3 Minuten Pause trainieren. Die 3-Minuten-Gruppe steigerte Kniebeuge und Bankdrücken stärker und legte am vorderen Oberschenkel mehr zu. Am Trizeps gab es nur einen Trend (p = 0,06) [2].',
        },
        {
          p: 'Ein Preprint von 2025 fasst 6 Studien mit trainierten Männern zusammen. Beim Muskelaufbau war der Unterschied zwischen kurzen Pausen und Pausen über 60 Sekunden trivial (Effektstärke 0,08). Bei der Kraft sehen die Autoren einen moderaten Vorteil für längere Pausen (0,74) [8]. Die Arbeit ist noch nicht begutachtet, und neuere Auswertungen bestätigen den Vorteil nicht.',
        },
        {
          p: 'Musst du auf die Uhr schauen? Bei 40 Trainierten wuchsen die Beine mit frei gewählten Pausen praktisch genauso wie mit festen 2 Minuten. Die feste Vorgabe sparte aber Zeit: 56 statt 78,5 Minuten pro Einheit [4].',
        },
      ],
    },
    {
      h: 'Neuer Stand zur Maximalkraft',
      body: [
        {
          p: 'Eine Meta-Analyse von 2026 rechnet mit 10 Studien. Längere Pausen lagen beim Maximalgewicht nur leicht vorn, mit einer Effektstärke von 0,12 am Oberkörper und 0,23 am Unterkörper. Die Unsicherheit ist groß: Ein Nachteil passt ebenso zu den Daten wie ein deutlicher Vorteil [10].',
        },
        {
          p: 'Das Positionspapier des American College of Sports Medicine kommt zum gleichen Schluss. Ob du unter oder über 1 Minute pausierst, änderte den Kraftzuwachs im Schnitt nicht. Für den Muskelaufbau reichten den Autoren die Daten nicht aus [11].',
        },
        {
          p: 'In der einzelnen Einheit ist der Effekt dagegen klar. Lange Pausen halten Wiederholungen und Kraft oben:',
        },
        {
          ul: [
            '**Trizepsdrücken am Kabel:** 1 Minute kostete deutlich Wiederholungen. 5 statt 3 Minuten halfen nur beim leichten Gewicht [12].',
            '**Trainierte Frauen:** Mit 3 Minuten war mehr Volumen möglich als mit 1 Minute [13].',
            '**Maximale Anspannung:** Nach 2 Minuten Pause sank die Kraft über die Sätze um 17 %, nach 5 Minuten nur um 4 % [14].',
            '**Schwere Sätze mit 85 %:** 8 Minuten brachten bei Bankdrücken und Kniebeuge mehr Volumen als 4 Minuten [15].',
          ],
        },
        {
          p: 'Mehr Leistung pro Einheit heißt also nicht automatisch mehr Zuwachs. Bei schweren Grundübungen bleiben 2 bis 4 Minuten trotzdem sinnvoll, weil du damit dein geplantes Volumen schaffst.',
        },
      ],
    },
    {
      h: 'Grundübung oder Isolation',
      body: [
        {
          p: 'Oft heißt es, Isolationsübungen brauchen weniger Pause. Die Daten sind hier widersprüchlich.',
        },
        {
          ul: [
            '**Dafür:** Bei sehr schweren Sätzen (5 Sätze mit 3RM, dem Gewicht für maximal 3 Wiederholungen) reichten an der Butterfly-Maschine 2 Minuten. Beim Bankdrücken brauchte es 3 bis 5 Minuten [5].',
            '**Dagegen:** Bei 5 Sätzen mit 10RM fielen die Wiederholungen bei beiden Übungstypen ähnlich ab, egal ob mit 1, 3 oder 5 Minuten Pause [6].',
            '**Dagegen:** An Multipresse und Beinstrecker lag der größte Unterschied jeweils zwischen 1 Minute und 2 bis 3 Minuten. 3 statt 2 Minuten brachten kaum mehr [7].',
          ],
        },
        {
          p: 'Diese drei Studien messen Leistung in einzelnen Einheiten, kein Muskelwachstum. Die folgenden Werte sind deshalb eine Praxisableitung und kein direktes Studienergebnis.',
        },
        {
          table: {
            head: ['Übung', 'Pause', 'Beispiel'],
            rows: [
              ['Schwere Grundübung', '2–4 min', 'Kniebeuge, Kreuzheben'],
              ['Mehrgelenkig, Maschine', '2–3 min', 'Beinpresse, Rudern'],
              ['Isolation', '1,5–2 min', 'Seitheben, Curls'],
              ['Maximalkraft', '3–5 min', 'Sätze mit 1–5 Wdh.'],
            ],
          },
        },
      ],
    },
    {
      h: 'Kurze Pausen und Hormone',
      body: [
        {
          p: 'Früher galten kurze Pausen als Vorteil, weil danach mehr Wachstumshormon im Blut ist. In einer Studie mit 20 Personen stieg das Hormon nur in der Gruppe mit kurzen Pausen und leichtem Gewicht akut deutlich an. Dieser Anstieg hing aber nicht mit dem Muskelwachstum zusammen [9].',
        },
        {
          p: 'Dieselbe Studie zeigt auch, dass kurze Pausen funktionieren können. Bei gleichem Volumen wuchs der Armquerschnitt mit 30 Sekunden Pause und leichtem Gewicht um 9,9 %, mit 3 Minuten und schwerem Gewicht um 4,7 % [9]. Gewicht und Pause änderten sich gleichzeitig, deshalb lässt sich der Unterschied nicht der Pause zuschreiben.',
        },
        {
          tip: 'Kurze Pausen sind ein Werkzeug gegen Zeitmangel. Ein eigener Wachstumsreiz ist nicht belegt.',
        },
      ],
    },
  ],
  practice: [
    'Stell den Pausentimer auf 2 Minuten als Standard und erhöhe bei schweren Grundübungen auf 3 Minuten.',
    'Starte den nächsten Satz erst, wenn sich deine Atmung beruhigt hat und du dich bereit für volle Leistung fühlst.',
    'Vergleiche im Log den ersten und den letzten Satz. Verlierst du bei gleichem Gewicht mehr als etwa 3 Wiederholungen, verlängere die Pause um 30 bis 60 Sekunden (Faustregel).',
    'Halte die Pausen pro Übung von Woche zu Woche gleich. Sonst weißt du nicht, ob du stärker geworden bist oder nur länger pausiert hast.',
    'Bei Zeitmangel: Kürze zuerst die Pausen bei Isolationsübungen und hänge dafür einen Satz an.',
  ],
  optimize: [
    'Rechne Pausen gegen Sätze auf. Wenn 1 Minute Pause dir Zeit für Zusatzsätze gibt, kann das Ergebnis gleich ausfallen [3]. Es wird aber anstrengender: Kurze Pausen erhöhen Anstrengung [6] und Unbehagen [7].',
    'Nutze lange Pausen gezielt für schwere Grundübungen, bei denen dir sonst Wiederholungen fehlen. Einen sicheren Vorteil für die Maximalkraft darfst du davon nicht erwarten [10][11].',
    'Paare Übungen für Gegenspieler, zum Beispiel Bankdrücken und Rudern. So erholt sich ein Muskel, während der andere arbeitet. Auch Bankdrücken und Kniebeuge im Wechsel geben jeder Übung lange Pausen, ohne dass die Einheit ausufert [15]. Mehr dazu im Artikel zu Intensitätstechniken.',
  ],
  sources: [
    {
      n: 1,
      authors: 'Singer A, Wolf M, Generoso L, Arias E, Delcastillo K, Echevarria E, et al.',
      year: 2024,
      title:
        'Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy',
      journal: 'Frontiers in Sports and Active Living',
      doi: '10.3389/fspor.2024.1429789',
      type: 'Meta-Analyse',
      finding: 'Pausen über 60 Sekunden bringen einen kleinen Vorteil, jenseits von 90 Sekunden zeigt sich kein nennenswerter Unterschied.',
    },
    {
      n: 2,
      authors: 'Schoenfeld BJ, Pope ZK, Benik FM, Hester GM, Sellers J, Nooner JL, et al.',
      year: 2016,
      title: 'Longer Interset Rest Periods Enhance Muscle Strength and Hypertrophy in Resistance-Trained Men',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000001272',
      type: 'RCT',
      finding: 'Bei 21 trainierten Männern brachten 3 Minuten mehr Kraft und mehr Dicke am vorderen Oberschenkel als 1 Minute.',
    },
    {
      n: 3,
      authors: 'Longo AR, Silva-Batista C, Pedroso K, de Salles Painelli V, Lasevicius T, Schoenfeld BJ, et al.',
      year: 2022,
      title:
        'Volume Load Rather Than Resting Interval Influences Muscle Hypertrophy During High-Intensity Resistance Training',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000003668',
      type: 'RCT',
      finding: 'Das Volumen bestimmte das Quadrizepswachstum, nicht die Pausenlänge.',
    },
    {
      n: 4,
      authors: 'Mohan AE, Piñero A, Coleman M, Hopper A, Segtnan R, Montenegro D, et al.',
      year: 2026,
      title: 'Freedom of Choice? Effects of Self-Selected Rest Intervals on Muscular Adaptations',
      journal: 'International Journal of Sports Medicine',
      doi: '10.1055/a-2999-0052',
      type: 'RCT',
      finding: 'Feste 2 Minuten und frei gewählte Pausen führten bei 40 Trainierten zu ähnlichen Ergebnissen, die feste Pause sparte Zeit.',
    },
    {
      n: 5,
      authors: 'Senna GW, Willardson JM, Scudese E, Simão R, Queiroz C, Avelar R, Martin Dantas EH',
      year: 2016,
      title:
        'Effect of Different Interset Rest Intervals on Performance of Single and Multijoint Exercises With Near-Maximal Loads',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000001142',
      type: 'RCT',
      finding: 'Mit 3RM reichten an der Butterfly-Maschine 2 Minuten, beim Bankdrücken waren 3 bis 5 Minuten nötig (15 Trainierte, Akutstudie).',
    },
    {
      n: 6,
      authors: 'Senna G, Willardson JM, de Salles BF, Scudese E, Carneiro F, Palma A, Simão R',
      year: 2011,
      title:
        'The effect of rest interval length on multi and single-joint exercise performance and perceived exertion',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0b013e318212e23b',
      type: 'RCT',
      finding: 'Mit 10RM fiel die Leistung bei Grund- und Isolationsübungen ähnlich ab, mit 1 Minute war die Anstrengung höher (15 Trainierte, Akutstudie).',
    },
    {
      n: 7,
      authors: 'Rosa A, Coleman M, Haun C, Grgic J, Schoenfeld BJ',
      year: 2023,
      title:
        'Repetition Performance, Rating of Perceived Discomfort, and Blood Lactate Responses to Different Rest Interval Lengths in Single-Joint and Multijoint Lower-Body Exercise',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000004508',
      type: 'RCT',
      finding: 'Der Unterschied zwischen 2 und 3 Minuten war bei beiden Übungstypen trivial, mit 1 Minute gelangen weniger Wiederholungen (Akutstudie).',
    },
    {
      n: 8,
      authors: 'Davidson L, Barillas S',
      year: 2025,
      title:
        'Investigating the impact of less than or greater than 60 seconds of inter-set rest on muscle hypertrophy and strength increases in males with >1 year of resistance training experience: systematic review with meta-analysis',
      journal: 'medRxiv',
      doi: '10.1101/2025.09.22.25336351',
      type: 'Preprint',
      finding: 'Bei trainierten Männern half mehr als 60 Sekunden Pause der Kraft, beim Muskelaufbau war der Unterschied trivial.',
    },
    {
      n: 9,
      authors: 'Fink J, Kikuchi N, Nakazato K',
      year: 2018,
      title: 'Effects of rest intervals and training loads on metabolic stress and muscle hypertrophy',
      journal: 'Clinical Physiology and Functional Imaging',
      doi: '10.1111/cpf.12409',
      type: 'RCT',
      finding: 'Der akute Anstieg von Wachstumshormon nach kurzen Pausen hing nicht mit dem Muskelwachstum zusammen.',
    },
    {
      n: 10,
      authors: 'Men M, Wang D, Tian S, Xiong Z',
      year: 2026,
      title: 'Longer versus shorter interset rest for strength adaptation during resistance training: a systematic review and meta-analysis of randomized trials',
      journal: 'Frontiers in Physiology',
      doi: '10.3389/fphys.2026.2032957',
      type: 'Meta-Analyse',
      finding: '21 Studien, 10 davon in den Berechnungen: Ein Vorteil längerer Pausen für das Maximalgewicht ist nicht gesichert, Gleichwertigkeit aber auch nicht.',
    },
    {
      n: 11,
      authors: 'Currier BS, D\'Souza AC, Singh MAF, Lowisz CV, Rawson ES, Schoenfeld BJ, et al.',
      year: 2026,
      title: 'American College of Sports Medicine Position Stand. Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews',
      journal: 'Medicine and Science in Sports and Exercise',
      doi: '10.1249/MSS.0000000000003897',
      type: 'Positionspapier',
      finding: 'Auswertung von 137 Reviews: Pausen unter oder über 1 Minute veränderten den Kraftzuwachs nicht, für den Muskelaufbau fehlten Daten.',
    },
    {
      n: 12,
      authors: 'Senna GW, Rodrigues BM, Sandy D, Scudese E, Bianco A, Dantas EHM',
      year: 2017,
      title: 'Heavy vs Light Load Single-Joint Exercise Performance with Different Rest Intervals',
      journal: 'Journal of Human Kinetics',
      doi: '10.1515/hukin-2017-0077',
      type: 'Akutstudie',
      finding: '16 Trainierte schafften am Kabel mit 1 Minute deutlich weniger Wiederholungen als mit 3 Minuten.',
    },
    {
      n: 13,
      authors: 'Millender DJ, Mang ZA, Beam JR, Realzola RA, Kravitz L',
      year: 2021,
      title: 'The Effect of Rest Interval Length on Upper and Lower Body Exercises in Resistance-Trained Females',
      journal: 'International Journal of Exercise Science',
      doi: '10.70252/eado7587',
      type: 'Akutstudie',
      finding: '14 trainierte Frauen schafften mit 3 Minuten mehr Volumen als mit 1 Minute.',
    },
    {
      n: 14,
      authors: 'McMahon G, Best N, Coulter T, Erskine RM',
      year: 2024,
      title: 'Increased Neuromuscular Activity, Force Output, and Resistance Exercise Volume When Using 5-Minute Compared with 2-Minute Rest Intervals Between the Sets',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000004832',
      type: 'Akutstudie',
      finding: 'Bei 8 jungen Erwachsenen hielten 5 Minuten die Kraft über 4 Sätze besser als 2 Minuten.',
    },
    {
      n: 15,
      authors: 'Yamazaki Y, Shimamori K, Takizawa K, Yamaguchi T, Shibata K',
      year: 2025,
      title: 'Effects of Rest Interval Configuration Between Sets on Volume Load During Five Sets of Bench Press and Back Squat Exercise',
      journal: 'Journal of Strength and Conditioning Research',
      doi: '10.1519/JSC.0000000000005202',
      type: 'Akutstudie',
      finding: '13 Trainierte bewegten bei 5 schweren Sätzen mit 8 Minuten Pause mehr Volumen als mit 4 Minuten. Zwei Übungen im Wechsel sparten Zeit.',
    },
  ],
};
