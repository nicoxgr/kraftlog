export default {
  id: 'verletzungen',
  title: 'Verletzungen und Schmerzen im Training',
  group: 'gesundheit',
  summary: 'Krafttraining ist im Vergleich zu vielen Sportarten verletzungsarm, vor allem im Bodybuilding-Stil. Beschwerden sind trotzdem häufig und selten ein Grund für eine Komplettpause.',
  evidence: 'schwach',
  evidenceNote: 'Die Verletzungsraten stammen meist aus Befragungen von Wettkampfsportlern. Zum Training mit Schmerzen gibt es kontrollierte Studien, aber nur wenige.',
  takeaways: [
    'Bodybuilding hat mit 0,24 bis 1 Verletzung pro 1.000 Stunden die niedrigste Rate der Kraftsportarten [1].',
    'Am häufigsten betroffen sind Schulter, unterer Rücken, Knie, Ellbogen und Hand [1].',
    '70 % der befragten Powerlifter hatten gerade Beschwerden, aber nur 16 % mussten ganz pausieren [2].',
    'Übungen mit leichtem Schmerz schaden bei chronischen Beschwerden nicht, sie wirken auf Dauer gleich gut [3].',
    'In den Schmerz hinein zu trainieren bringt an der Schulter aber auch keinen Vorteil [4].'
  ],
  sections: [
    {
      h: 'Wie gefährlich ist Krafttraining?',
      body: [
        { table: {
            head: ['Sportart', 'Verletzungen pro 1.000 Stunden', 'Quelle'],
            rows: [
              ['Bodybuilding', '0,24 bis 1', '[1]'],
              ['Powerlifting', '1,0 bis 4,4', '[5]'],
              ['Gewichtheben', '2,4 bis 3,3', '[5]'],
              ['Strongman', '4,5 bis 6,1', '[1]']
            ]
          } },
        { p: 'Damit liegt Kraftsport unter vielen Mannschaftssportarten. Die Zahlen beruhen meist auf Befragungen. In einer Übersicht mit 20 Studien hatten nur 5 ein geringes Verzerrungsrisiko [1].' },
        { p: 'Ein Thema wird oft verschwiegen: In einer Übersicht berichteten 50 % der Gewichtheberinnen und Powerlifterinnen von Problemen mit dem Beckenboden, bei Männern waren es 9,3 % [5]. Das ist behandelbar. Physiotherapie mit Schwerpunkt Beckenboden ist die richtige Adresse.' }
      ]
    },
    {
      h: 'Beschwerden sind normal, Pausen selten nötig',
      body: [
        { p: 'Von 104 Powerliftern hatten 87 % im letzten Jahr eine Verletzung oder Beschwerden. Die meisten passten Übungen oder Gewicht an und trainierten weiter [2]. Das ist in vielen Fällen der bessere Weg als Schonung.' }
      ]
    },
    {
      h: 'Darf es wehtun?',
      body: [
        { p: 'Bei chronischen Schmerzen an Muskeln und Gelenken wurden Übungen mit und ohne erlaubten Schmerz verglichen. Kurzfristig war die Variante mit Schmerz minimal besser, später gab es keinen Unterschied. Grundlage waren 7 Studien mit 385 Personen [3].' },
        { p: 'Eine Studie mit 43 Menschen mit Schulterschmerzen fand nach 12 Wochen und nach 6 Monaten ebenfalls keinen Unterschied [4]. Du musst Schmerz also weder suchen noch ängstlich vermeiden.' },
        { warn: 'Das gilt für bekannte, länger bestehende Beschwerden. Ein plötzlicher stechender Schmerz, eine Schwellung, ein Knall oder Kraftverlust gehört ärztlich abgeklärt.' }
      ]
    }
  ],
  practice: [
    'Passe bei Beschwerden zuerst die Übung an: weniger Gewicht, kürzerer Bewegungsumfang, anderer Griff.',
    'Halte Schmerzen beim Training im leichten Bereich, etwa bis 3 oder 4 von 10. Am nächsten Tag sollten sie nicht stärker sein (Faustregel).',
    'Trainiere den Rest des Körpers normal weiter, wenn eine Stelle Ruhe braucht.',
    'Steigere nach einer Pause oder mit einer neuen Übung langsam. Große Sprünge bei Gewicht und Sätzen vermeidest du besser.',
    'Lass Beschwerden abklären, die nach einigen Wochen Anpassung nicht besser werden.'
  ],
  optimize: [
    'Lege dir für jede Grundübung eine Ausweichübung fest, die denselben Muskel trainiert. Dann fällt bei Beschwerden keine Einheit aus.',
    'Höhere Wiederholungen mit leichterem Gewicht belasten Gelenke pro Wiederholung weniger und bauen trotzdem Muskeln auf. Details stehen im Artikel zu den Wiederholungen.',
    'Trag Beschwerden als Notiz zur Übung ein. So erkennst du Muster, etwa Schulterschmerz nach viel breitem Drücken.'
  ],
  sources: [
    { n: 1, authors: 'Keogh JW, Winwood PW', year: 2017, title: 'The Epidemiology of Injuries Across the Weight-Training Sports', journal: 'Sports Medicine', doi: '10.1007/s40279-016-0575-0', type: 'Systematischer Review', finding: '20 Studien: Bodybuilding mit der niedrigsten Rate, Schulter, unterer Rücken, Knie, Ellbogen und Hand am häufigsten betroffen.' },
    { n: 2, authors: 'Strömbäck E, Aasa U, Gilenstam K, Berglund L', year: 2018, title: 'Prevalence and Consequences of Injuries in Powerlifting: A Cross-sectional Study', journal: 'Orthopaedic Journal of Sports Medicine', doi: '10.1177/2325967118771016', type: 'Beobachtungsstudie', finding: '104 Powerlifter: 70 % mit aktuellen Beschwerden, 87 % innerhalb eines Jahres, 16 % mussten ganz aussetzen.' },
    { n: 3, authors: 'Smith BE, Hendrick P, Smith TO, Bateman M, Moffatt F, Rathleff MS, et al.', year: 2017, title: 'Should exercises be painful in the management of chronic musculoskeletal pain? A systematic review and meta-analysis', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2016-097383', type: 'Meta-Analyse', finding: '7 RCTs: Übungen mit erlaubtem Schmerz kurzfristig minimal besser, mittel- und langfristig gleich.' },
    { n: 4, authors: 'Cavaggion C, Luque-Suarez A, Voogt L, Juul-Kristensen B, Wollants G, Beke L, et al.', year: 2024, title: 'Exercise into Pain in Chronic Rotator Cuff-Related Shoulder Pain: A Randomized Controlled Trial with 6-Month Follow-Up', journal: 'Open Access Journal of Sports Medicine', doi: '10.2147/oajsm.s483272', type: 'RCT', finding: '43 Personen mit Schulterschmerz: Training in den Schmerz war nicht besser als schmerzarmes Training.' },
    { n: 5, authors: 'Tung MJ, Lantz GA, Lopes AD, Berglund L', year: 2024, title: 'Injuries in weightlifting and powerlifting: an updated systematic review', journal: 'BMJ Open Sport & Exercise Medicine', doi: '10.1136/bmjsem-2023-001884', type: 'Systematischer Review', finding: '2,4 bis 3,3 Verletzungen pro 1.000 Stunden im Gewichtheben, 1,0 bis 4,4 im Powerlifting. Beckenbodenprobleme sind bei Frauen häufig.' }
  ]
};
