export default {
  id: 'protein',
  title: 'Protein: Menge und Verteilung',
  group: 'ernaehrung',
  summary: 'Etwa 1,6 g Protein pro kg Körpergewicht und Tag reichen den meisten für den Muskelaufbau, bis 2,2 g/kg sind ein sinnvoller Puffer. Die Tagesmenge zählt mehr als Timing, Verteilung und Quelle.',
  evidence: 'stark',
  evidenceNote: 'Zur Tagesmenge gibt es große Meta-Analysen randomisierter Studien. Zu Verteilung und Proteinquelle ist die Datenlage deutlich dünner.',
  takeaways: [
    'Ziele auf 1,6–2,2 g Protein pro kg Körpergewicht und Tag.',
    'Über rund 1,6 g/kg fand die bekannteste Meta-Analyse im Mittel keinen weiteren Muskelzuwachs.',
    '3 bis 5 Mahlzeiten mit je 0,4–0,55 g/kg sind praktisch, aber kein Muss.',
    'Der Zusatznutzen von mehr Protein ist klein. Das Training macht den Hauptteil.',
    'Soja und Erbse schneiden in direkten Vergleichen ähnlich ab wie Whey. Milchprotein ist nicht nötig.',
  ],
  sections: [
    {
      h: 'Wie viel pro Tag',
      body: [
        { p: 'Die meistzitierte Meta-Analyse fasst 49 Studien mit 1863 Personen zusammen. Zusätzliches Protein verstärkte den Zuwachs an fettfreier Masse. Oberhalb von 1,62 g/kg pro Tag kam im Mittel nichts mehr hinzu [1].' },
        { p: 'Eine neuere Auswertung von 74 Studien kommt zu einem ähnlichen Bild. Bei Menschen unter 65 Jahren mit Krafttraining war der Effekt ab 1,6 g/kg statistisch gesichert. Er war aber klein, mit einer standardisierten Differenz von 0,22 [2].' },
        { p: 'Der Wert 1,6 ist ein Schätzwert, keine harte Grenze. Das Unsicherheitsintervall reicht von 1,03 bis 2,20 g/kg, und der Knickpunkt selbst war statistisch nicht gesichert (p = 0,079) [1]. Manche Menschen profitieren womöglich von etwas mehr. Eine Übersichtsarbeit nennt deshalb 2,2 g/kg als obere Marke [4].' },
        { table: {
          head: ['Körpergewicht', '1,6 g/kg', '2,2 g/kg'],
          rows: [
            ['60 kg', '96 g', '132 g'],
            ['70 kg', '112 g', '154 g'],
            ['80 kg', '128 g', '176 g'],
            ['90 kg', '144 g', '198 g'],
            ['100 kg', '160 g', '220 g'],
          ],
        } },
        { tip: 'Bei hohem Körperfettanteil rechnest du besser mit deinem Zielgewicht. Sonst fällt die Menge unnötig hoch aus. Das ist eine Faustregel, kein Studienergebnis.' },
      ],
    },
    {
      h: 'Wie viel pro Mahlzeit',
      body: [
        { p: 'Die alte Regel „mehr als 30 g kann der Körper nicht verwerten“ gilt so nicht. In einer Studie mit jungen Männern löste eine Portion von 100 g nach dem Training eine stärkere und längere Aufbaureaktion aus als 25 g. Sie hielt über 12 Stunden an [3].' },
        { p: 'Diese Studie hat Proteinsynthese gemessen, also den kurzfristigen Einbau von Aminosäuren in Gewebe. Muskelwachstum über Wochen hat sie nicht untersucht. Sie zeigt, dass große Portionen nicht verloren sind. Sie zeigt nicht, dass sie besser sind.' },
        { p: 'Als praktische Vorgabe schlägt eine Übersichtsarbeit 0,4 g/kg pro Mahlzeit bei mindestens vier Mahlzeiten vor. Wer 2,2 g/kg am Tag isst, landet so bei 0,55 g/kg pro Mahlzeit [4].' },
      ],
    },
    {
      h: 'Verteilung und Timing',
      body: [
        { p: 'Zur Verteilung gibt es kaum Langzeitstudien. In einer Studie mit 26 jungen Männern über 12 Wochen legte die Gruppe mit proteinreichem Frühstück 2,5 kg fettfreie Masse zu, die andere 1,8 kg. Der Unterschied verfehlte knapp die statistische Absicherung (P = 0,06) [5].' },
        { p: 'Die Teilnehmer aßen insgesamt nur etwa 1,3 g/kg pro Tag [5]. Ob die Verteilung bei höherer Tagesmenge noch zählt, bleibt damit offen.' },
        { p: 'Ob du dein Protein vor oder nach dem Training isst, scheint für den Muskelaufbau egal zu sein. Eine Meta-Analyse fand keinen Unterschied bei der fettfreien Masse. Bei der Kraft in der Beinpresse lag Protein vor dem Training knapp vorn, beim Brustdrücken nicht. Die Auswertung stützt sich auf nur fünf Studien [6].' },
      ],
    },
    {
      h: 'Pflanzlich, tierisch, milchfrei',
      body: [
        { p: 'Bei gleicher Gesamtmenge sind pflanzliche Quellen eine vollwertige Option. 19 Veganer und 19 Mischköstler trainierten 12 Wochen bei je 1,6 g/kg Protein. Muskelmasse und Kraft stiegen in beiden Gruppen ohne gesicherten Unterschied [7]. Die Teilnehmer waren untrainiert und nicht zufällig zugeteilt.' },
        { p: 'Auch eine Meta-Analyse fand zwischen Whey und Pulvern aus Soja oder Erbse keinen gesicherten Unterschied. Sie umfasst nur fünf Studien mit Untrainierten [8].' },
        { p: 'Es gibt ein Gegenargument. Eine Netzwerk-Meta-Analyse mit 36 Studien sah Whey vorn, mit 1,24 kg mehr fettfreier Masse als Placebo. Pflanzliche Proteine hatten kleinere Schätzwerte. Die Autoren stufen diese Belege aber als wenig bis sehr wenig sicher ein [9].' },
        { ul: [
          '**Milchfrei, tierisch:** Eier, Fleisch, Fisch',
          '**Milchfrei, pflanzlich:** Tofu, Tempeh, Sojadrink, Linsen, Bohnen, Seitan',
          '**Milchfreie Pulver:** Soja, Erbse, Mischungen aus Erbse und Reis',
        ] },
        { tip: 'Verträgst du keine Milch, brauchst du kein Whey. Soja- und Erbsenprotein sind die am besten untersuchten milchfreien Pulver. Achte auf die gleiche Menge Protein, nicht auf die gleiche Menge Pulver.' },
      ],
    },
    {
      h: 'Sicherheit',
      body: [
        { p: 'Eine Meta-Analyse mit 28 Arbeiten und 1358 Personen ohne Nierenerkrankung verglich hohe mit niedrigerer Proteinzufuhr. Die Veränderung der Nierenfilterleistung unterschied sich zwischen den Gruppen nicht gesichert [10].' },
        { warn: 'Das gilt nur für gesunde Nieren. Bei einer Nierenerkrankung oder auffälligen Nierenwerten klärst du die Proteinmenge vorher mit deinem Arzt.' },
      ],
    },
  ],
  practice: [
    'Rechne dein Tagesziel aus: Körpergewicht in kg mal 1,6 bis 2,2.',
    'Teile die Menge auf 3 bis 5 Mahlzeiten auf, so wie es in deinen Alltag passt.',
    'Plane zu jeder Hauptmahlzeit eine klare Proteinquelle ein, auch zum Frühstück.',
    'Nutze Pulver nur, um Lücken zu füllen. Milchfrei gehen Soja oder Erbse.',
    'Protokolliere ein bis zwei Wochen lang, was du isst. Danach kannst du meist gut schätzen.',
  ],
  optimize: [
    'Isst du schon 1,6 g/kg und mehr, bringt weiteres Protein wenig. Stecke die Mühe eher in Training, Schlaf und Gesamtkalorien.',
    'Iss bei rein pflanzlicher Ernährung eher am oberen Ende der Spanne und mische Hülsenfrüchte mit Getreide. Das ist eine vorsichtige Empfehlung, kein belegter Vorteil.',
    'In der Diät kann mehr Protein sinnvoll sein. Details stehen im Artikel „Aufbau und Diät“.',
  ],
  sources: [
    { n: 1, authors: 'Morton RW, Murphy KT, McKellar SR et al.', year: 2018, title: 'A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2017-097608', type: 'Meta-Analyse', finding: 'In 49 Studien mit 1863 Personen brachte eine Zufuhr über 1,62 g/kg pro Tag im Mittel keinen weiteren Zuwachs an fettfreier Masse.' },
    { n: 2, authors: 'Nunes EA, Colenso-Semple L, McKellar SR et al.', year: 2022, title: 'Systematic review and meta-analysis of protein intake to support muscle mass and function in healthy adults', journal: 'Journal of Cachexia, Sarcopenia and Muscle', doi: '10.1002/jcsm.12922', type: 'Meta-Analyse', finding: 'Mehr Protein steigerte mit Krafttraining die fettfreie Masse leicht (SMD 0,22), bei unter 65-Jährigen gesichert ab 1,6 g/kg pro Tag.' },
    { n: 3, authors: 'Trommelen J, van Lieshout GAA, Nyakayiru J et al.', year: 2023, title: 'The anabolic response to protein ingestion during recovery from exercise has no upper limit in magnitude and duration in vivo in humans', journal: 'Cell Reports Medicine', doi: '10.1016/j.xcrm.2023.101324', type: 'RCT', finding: '100 g Milchprotein lösten nach dem Training eine stärkere und über 12 Stunden anhaltende Aufbaureaktion aus als 25 g.' },
    { n: 4, authors: 'Schoenfeld BJ, Aragon AA', year: 2018, title: 'How much protein can the body use in a single meal for muscle-building? Implications for daily protein distribution', journal: 'Journal of the International Society of Sports Nutrition', doi: '10.1186/s12970-018-0215-1', type: 'Übersichtsarbeit', finding: 'Die Autoren empfehlen 0,4–0,55 g/kg pro Mahlzeit bei mindestens vier Mahlzeiten, also 1,6–2,2 g/kg pro Tag.' },
    { n: 5, authors: 'Yasuda J, Tomita T, Arimitsu T, Fujita S', year: 2020, title: 'Evenly Distributed Protein Intake over 3 Meals Augments Resistance Exercise-Induced Muscle Hypertrophy in Healthy Young Men', journal: 'The Journal of Nutrition', doi: '10.1093/jn/nxaa101', type: 'RCT', finding: 'Ein proteinreicheres Frühstück führte bei 26 Männern in 12 Wochen tendenziell zu mehr fettfreier Masse (2,5 statt 1,8 kg, P = 0,06).' },
    { n: 6, authors: 'Casuso RA, Goossens L', year: 2025, title: 'Does Protein Ingestion Timing Affect Exercise-Induced Adaptations? A Systematic Review with Meta-Analysis', journal: 'Nutrients', doi: '10.3390/nu17132070', type: 'Meta-Analyse', finding: 'In fünf Studien machte es für die fettfreie Masse keinen Unterschied, ob Protein vor oder nach dem Training kam.' },
    { n: 7, authors: 'Hevia-Larraín V, Gualano B, Longobardi I et al.', year: 2021, title: 'High-Protein Plant-Based Diet Versus a Protein-Matched Omnivorous Diet to Support Resistance Training Adaptations: A Comparison Between Habitual Vegans and Omnivores', journal: 'Sports Medicine', doi: '10.1007/s40279-021-01434-9', type: 'Beobachtungsstudie', finding: 'Nicht randomisierte Trainingsstudie: Je 19 Veganer und Mischköstler bauten bei 1,6 g/kg Protein in 12 Wochen ohne gesicherten Unterschied Muskelmasse und Kraft auf.' },
    { n: 8, authors: 'Callegari IOM, Silva GM, Oliveira AG', year: 2026, title: 'Is plant-based protein supplementation as effective as whey protein? A systematic review and meta-analysis in untrained adults undergoing resistance training', journal: 'Journal of the International Society of Sports Nutrition', doi: '10.1080/15502783.2026.2752317', type: 'Meta-Analyse', finding: 'In fünf Studien mit Untrainierten unterschieden sich Soja- und Erbsenprotein nicht signifikant von Whey.' },
    { n: 9, authors: 'Li Y, Qin G, Wang Z, Zhang J', year: 2026, title: 'Dose-structure-population interactions of protein supplementation combined with resistance training on body composition: a Bayesian network meta-analysis with dose-response modeling', journal: 'Frontiers in Nutrition', doi: '10.3389/fnut.2026.1860234', type: 'Meta-Analyse', finding: 'In 36 Studien lag Whey mit 1,24 kg mehr fettfreier Masse als Placebo vorn, die kleineren Werte für Pflanzenprotein sind aber unsicher.' },
    { n: 10, authors: 'Devries MC, Sithamparapillai A, Brimble KS, Banfield L, Morton RW, Phillips SM', year: 2018, title: 'Changes in Kidney Function Do Not Differ between Healthy Adults Consuming Higher- Compared with Lower- or Normal-Protein Diets: A Systematic Review and Meta-Analysis', journal: 'The Journal of Nutrition', doi: '10.1093/jn/nxy197', type: 'Meta-Analyse', finding: 'Bei 1358 Personen ohne Nierenerkrankung veränderte eine hohe Proteinzufuhr die Nierenfunktion nicht anders als eine niedrigere.' },
  ],
};
