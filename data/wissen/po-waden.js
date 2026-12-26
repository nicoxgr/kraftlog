export default {
  id: 'po-waden',
  title: 'Po und Waden',
  group: 'muskeln',
  summary: 'Der Po wächst mit Kniebeugen genauso wie mit Hip Thrusts, am besten mit beidem. Waden trainierst du im Stehen, gedehnt und mit genug Sätzen.',
  evidence: 'mittel',
  evidenceNote: 'Für beide Muskeln gibt es mehrere Wachstumsstudien. Sie liefen fast alle mit Untrainierten über 6 bis 12 Wochen.',
  takeaways: [
    'Hip Thrust und Kniebeuge ließen den Po in 9 Wochen gleich stark wachsen [1].',
    'Beides zu kombinieren lohnt sich: Mit Hip Thrust zusätzlich waren es 9,3 statt 6,0 % [2].',
    'Wadenheben im Stehen ließ den sichtbaren Wadenmuskel um 9 bis 12 % wachsen, im Sitzen kaum [3].',
    'Zwölf Sätze pro Woche brachten den Waden mehr als sechs [4].',
    'Halbe Wiederholungen in der Dehnung nach dem Versagen gaben den Waden einen Zusatzreiz [5].'
  ],
  sections: [
    {
      h: 'Po: viele Wege funktionieren',
      body: [
        { p: 'Eine Meta-Analyse über 11 Studien fand einen klaren Zuwachs am großen Gesäßmuskel (Effektstärke 0,71). Viele verschiedene Übungen kamen zum Ziel [6].' },
        { p: 'Im direkten Duell stand es unentschieden. Hip Thrust und Kniebeuge führten zu ähnlichem Wachstum am Po, obwohl die Muskelaktivität beim Hip Thrust höher war. Quadrizeps und Adduktoren wuchsen mit Kniebeugen stärker [1].' },
        { p: 'Bei 33 Untrainierten legte der Po mehr zu, wenn zu Beinpresse und gestrecktem Kreuzheben noch Hip Thrusts kamen [2]. Diese Gruppe machte allerdings auch mehr Sätze. Ein Teil des Vorteils kann daher kommen.' }
      ]
    },
    {
      h: 'Waden: im Stehen',
      body: [
        { p: 'Der äußere Wadenmuskel zieht über das Knie. Beugst du es, ist er verkürzt und kann wenig leisten. Der Schollenmuskel darunter arbeitet dagegen in beiden Positionen.' },
        { table: {
            head: ['Muskel', 'Stehend', 'Sitzend'],
            rows: [
              ['Äußerer Kopf', '+12,4 %', '+1,7 %'],
              ['Innerer Kopf', '+9,2 %', '+0,6 %'],
              ['Schollenmuskel', 'gleich', 'gleich']
            ]
          } },
        { p: 'Wadenheben im Stehen deckt also alles ab [3]. Statt im Stehen kannst du auch an der Beinpresse mit gestreckten Knien trainieren.' }
      ]
    },
    {
      h: 'Dehnung, Sätze und Fußstellung',
      body: [
        { p: 'Waden gelten als stur. Eine Studie mit 61 Frauen spricht für mehr Sätze: 12 pro Woche brachten 12,0 % Zuwachs, 6 Sätze 6,9 % [4].' },
        { p: 'Halbe Wiederholungen in der gedehnten Position nach dem Versagen erhöhten den Zuwachs von 6,7 auf 9,6 % [5]. In einer weiteren Studie reichte mit solchen Zusatzwiederholungen die halbe Satzzahl für das gleiche Ergebnis [7].' },
        { p: 'Die Fußstellung verschiebt den Reiz leicht. Zehen nach außen betonte den inneren Kopf, Zehen nach innen den äußeren [8].' }
      ]
    }
  ],
  practice: [
    'Kombiniere für den Po eine Kniebeugenvariante oder Beinpresse mit einer Hüftübung wie Hip Thrust oder gestrecktem Kreuzheben.',
    'Mach Wadenheben mit gestreckten Knien. Die Maschine im Sitzen ist höchstens eine Ergänzung.',
    'Geh bei jeder Wiederholung tief in die Dehnung und halte unten kurz, statt zu federn.',
    'Fang bei den Waden mit 6 Sätzen pro Woche an und steigere bei Bedarf auf etwa 12.',
    'Häng nach dem letzten vollen Wadenheben noch halbe Wiederholungen in der Dehnung an.'
  ],
  optimize: [
    'Für den inneren Wadenkopf dreh die Zehen leicht nach außen, für den äußeren leicht nach innen. Bleib in einem Winkel, den Knie und Sprunggelenk gut vertragen [8].',
    'Leg Waden an den Anfang der Einheit, wenn sie dir wichtig sind. Hinten fallen sie am häufigsten aus.',
    'Hip Thrusts belasten den unteren Rücken weniger mit als schweres Kreuzheben. Das kann in Wochen mit viel Rückenarbeit helfen (Praxiserfahrung).'
  ],
  sources: [
    { n: 1, authors: 'Plotkin DL, Rodas MA, Vigotsky AD, McIntosh MC, Breeze E, Ubrik R, et al.', year: 2023, title: 'Hip thrust and back squat training elicit similar gluteus muscle hypertrophy and transfer similarly to the deadlift', journal: 'Frontiers in Physiology', doi: '10.3389/fphys.2023.1279170', type: 'RCT', finding: 'Hip Thrust und Kniebeuge ließen den Po ähnlich wachsen, Oberschenkel profitierten mehr von der Kniebeuge.' },
    { n: 2, authors: 'Kassiano W, Kunevaliki G, Costa B, Nunes JP, Castro-E-Souza P, Tricoli I, et al.', year: 2024, title: 'Addition of The Barbell Hip Thrust Elicits Greater Increases in Gluteus Maximus Muscle Thickness in Untrained Young Women', journal: 'International Journal of Strength and Conditioning', doi: '10.47206/ijsc.v4i1.284', type: 'RCT', finding: 'Zusätzliche Hip Thrusts vergrößerten den Po stärker als Beinpresse und gestrecktes Kreuzheben allein.' },
    { n: 3, authors: 'Kinoshita M, Maeo S, Kobayashi Y, Eihara Y, Ono M, Sato M, et al.', year: 2023, title: 'Triceps surae muscle hypertrophy is greater after standing versus seated calf-raise training', journal: 'Frontiers in Physiology', doi: '10.3389/fphys.2023.1272106', type: 'RCT', finding: 'Stehendes Wadenheben ließ den zweiköpfigen Wadenmuskel deutlich stärker wachsen als sitzendes.' },
    { n: 4, authors: 'Kassiano W, Costa BDV, Kunevaliki G, Lisboa F, Tricoli I, Francsuel J, et al.', year: 2024, title: 'Bigger Calves from Doing Higher Resistance Training Volume?', journal: 'International Journal of Sports Medicine', doi: '10.1055/a-2316-7885', type: 'RCT', finding: '61 Frauen: 12 Sätze pro Woche brachten mehr Wadenwachstum als 6.' },
    { n: 5, authors: 'Larsen S, Swinton PA, Sandberg NØ, Kristiansen BS, Fredriksen AB, Falch HN, et al.', year: 2025, title: 'Resistance training beyond momentary failure: the effects of past-failure partials on muscle hypertrophy in the gastrocnemius', journal: 'Frontiers in Psychology', doi: '10.3389/fpsyg.2025.1494323', type: 'RCT', finding: 'Teilwiederholungen nach dem Versagen steigerten das Wadenwachstum.' },
    { n: 6, authors: 'Krause Neto W, Krause TLV, Gama EF', year: 2025, title: 'The impact of resistance training on gluteus maximus hypertrophy: a systematic review and meta-analysis', journal: 'Frontiers in Physiology', doi: '10.3389/fphys.2025.1542334', type: 'Meta-Analyse', finding: 'Krafttraining vergrößert den großen Gesäßmuskel deutlich, mit vielen verschiedenen Übungen.' },
    { n: 7, authors: 'Goli A, Attarieh P, Nunes JP, Nehegadar S, Khani S, Fashi M, et al.', year: 2026, title: 'Does Performing Partial Repetitions Beyond Momentary Failure Enhance Muscle Hypertrophy in Volume-Load-Equated Calf-Raise Resistance Training?', journal: 'International Journal of Exercise Science', doi: '10.70252/ijes2026403', type: 'RCT', finding: 'Mit Teilwiederholungen nach dem Versagen genügte die halbe Satzzahl für gleiches Wadenwachstum.' },
    { n: 8, authors: 'Nunes JP, Costa BDV, Kassiano W, Kunevaliki G, Castro-E-Souza P, Rodacki ALF, et al.', year: 2020, title: 'Different Foot Positioning During Calf Training to Induce Portion-Specific Gastrocnemius Muscle Hypertrophy', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000003674', type: 'RCT', finding: 'Zehen nach außen betonte den inneren, Zehen nach innen den äußeren Wadenkopf.' }
  ]
};
