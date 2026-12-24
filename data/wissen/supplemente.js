export default {
  id: 'supplemente',
  title: 'Supplemente: Was sich lohnt',
  group: 'ernaehrung',
  summary: 'Kreatin und Koffein haben belegte, aber überschaubare Effekte. Bei den meisten anderen Mitteln fehlt ein überzeugender Nutzen für den Muskelaufbau.',
  evidence: 'gemischt',
  evidenceNote: 'Kreatin und Koffein sind in vielen Studien geprüft, bei Citrullin, Ashwagandha und BCAA sind die Daten klein oder widersprüchlich.',
  takeaways: [
    'Kreatin: 3–5 g Monohydrat täglich steigern vor allem die Kraft. Die Ladephase ist unnötig.',
    'Der direkte Effekt von Kreatin auf die Muskeldicke ist sehr klein: 0,10–0,16 cm.',
    'Koffein: 3–6 mg/kg etwa 60 Minuten vor dem Training helfen, schon 2 mg/kg können reichen.',
    'BCAA, EAA und Beta-Alanin brauchst du für Muskelaufbau nicht, wenn dein Protein stimmt.',
    'Ashwagandha: schwache Belege und Berichte über teils schwere Leberschäden.',
  ],
  sections: [
    {
      h: 'Überblick',
      body: [
        { table: {
          head: ['Mittel', 'Nutzen', 'Urteil'],
          rows: [
            ['Kreatin', 'Kraft, etwas Masse', 'Lohnt sich'],
            ['Koffein', 'Leistung am Tag', 'Lohnt sich gezielt'],
            ['Citrullin', 'Sehr klein', 'Optional, unsicher'],
            ['Beta-Alanin', 'Ausdauernde Sätze', 'Meist unnötig'],
            ['Vitamin D', 'Bei Mangel', 'Nur nach Blutwert'],
            ['Omega-3', 'Evtl. Erholung', 'Kein Aufbau-Mittel'],
            ['Ashwagandha', 'Unklar', 'Eher lassen'],
            ['BCAA, EAA', 'Kaum Zusatznutzen', 'Geld sparen'],
          ],
        } },
        { warn: 'Hast du eine Vorerkrankung oder nimmst du Medikamente, kläre jedes Supplement vorher mit deinem Arzt. Das gilt auch in Schwangerschaft und Stillzeit.' },
      ],
    },
    {
      h: 'Kreatin',
      body: [
        { p: 'In einer Netzwerk-Meta-Analyse mit 35 Studien und 1211 trainierten Sportlern lag Kreatin bei der Kraft vorn. Die standardisierte Differenz zu Placebo betrug 0,46, ein kleiner bis mittlerer Effekt aus elf Studien [1]. Die Rangfolge gegenüber Protein und Omega-3 beruht auf indirekten Vergleichen und ist weniger sicher.' },
        { p: 'Beim Muskelwachstum bleibt der Effekt klein. Zehn Studien mit direkter Messung am Muskel ergaben im Schnitt 0,10–0,16 cm mehr Dicke. Das Unsicherheitsintervall des Gesamteffekts schließt null knapp ein [2].' },
        { p: 'Bei der fettfreien Masse sieht es nach mehr aus. Bei unter 50-Jährigen brachte Kreatin zum Krafttraining in zwölf Studien 1,14 kg mehr als Training allein [11]. Darin steckt aber auch Wasser, denn Kreatin bindet Wasser im Muskel.' },
        { p: 'Alle 14 Kreatin-Studien der Netzwerk-Meta-Analyse nutzten Monohydrat. Neun begannen mit einer Ladephase von 20 g pro Tag, fünf gaben durchgehend 3–5 g [1]. Die Ladephase kannst du dir sparen, dann dauert es nur etwas länger bis zur vollen Wirkung.' },
        { p: 'Kreatin erhöht den Blutwert Kreatinin im Schnitt um 0,14 mg/dl. Damit sieht die geschätzte Nierenfunktion schlechter aus. Bei direkter Messung der Filterleistung zeigte sich keine Verschlechterung [3].' },
        { tip: 'Sag vor einer Blutabnahme, dass du Kreatin nimmst. Sonst wird ein erhöhter Kreatininwert leicht falsch gedeutet. Bei einer Nierenerkrankung nimmst du Kreatin nur nach ärztlicher Rücksprache.' },
      ],
    },
    {
      h: 'Koffein',
      body: [
        { p: 'Die Fachgesellschaft ISSN beschreibt kleine bis mittlere Vorteile bei Kraft, Kraftausdauer und Bewegungsgeschwindigkeit. Wirksam sind 3–6 mg/kg, meist 60 Minuten vor dem Training. Womöglich genügen schon 2 mg/kg [4].' },
        { p: 'Bei 80 kg Körpergewicht sind das 160 mg am unteren und 240–480 mg im üblichen Bereich. Starte unten. Um 9 mg/kg häufen sich Nebenwirkungen, ohne dass so viel nötig wäre [4].' },
        { warn: 'Koffein kann den Schlaf stören und unruhig machen, je nach Person unterschiedlich stark [4]. Bei Herzrhythmusstörungen, Bluthochdruck oder Angststörungen sprichst du vorher mit deinem Arzt.' },
      ],
    },
    {
      h: 'Citrullin und Beta-Alanin',
      body: [
        { p: 'Citrullinmalat verbesserte die Leistung in 30 Studien im Mittel minimal (Effektstärke 0,16). Die Sicherheit der Belege reicht von niedrig bis sehr niedrig. Eine verlässliche Dosis lässt sich nicht angeben [6].' },
        { p: 'Beta-Alanin hat über 40 Studien einen kleinen Gesamteffekt von 0,18. Wie viel es bringt, hängt von der Belastungsdauer ab [5]. Klassische schwere Sätze sind dafür meist zu kurz. Interessant ist es eher für sehr lange Sätze oder Zirkel.' },
      ],
    },
    {
      h: 'Vitamin D und Omega-3',
      body: [
        { p: 'Vitamin D brachte zusätzlich zum Training in 28 Studien mit 1675 Personen keinen Vorteil bei der fettfreien Masse oder beim Beinpressen. Die Kraft im Beinstrecken stieg etwas stärker, die Griffkraft nur bei Älteren und bei höheren Dosen [7]. Einen Mangel solltest du trotzdem beheben, aber aus gesundheitlichen Gründen.' },
        { p: 'Omega-3 schnitt bei der Erholung am besten ab (standardisierte Differenz 0,40). Gesichert war das nur bei mehr als 2 g EPA und DHA pro Tag. Dahinter stehen nur sieben Omega-3-Studien [1]. Für fettfreie Masse und Kraft fand eine Meta-Analyse keinen klaren Nutzen. Die Beleglage ist dort sehr unsicher [12].' },
        { warn: 'Nimm Vitamin D nicht hoch dosiert auf Verdacht. Hohe Omega-3-Mengen klärst du ärztlich ab, vor allem bei Blutverdünnern oder Herzerkrankungen.' },
      ],
    },
    {
      h: 'Ashwagandha, BCAA und EAA',
      body: [
        { p: 'Für Ashwagandha mit Krafttraining ließen sich nur drei Studien mit 161 Personen zusammenfassen. Der Vorteil beim Bankdrücken (0,60) war nach strengerer Rechnung nicht mehr gesichert. Hersteller hatten alle drei Studien finanziert oder beliefert [8].' },
        { p: 'Dem stehen Berichte über Leberschäden gegenüber. Eine Übersicht zählt 25 Betroffene, darunter eine Lebertransplantation und drei Todesfälle bei vorbestehender Leberzirrhose [9]. Wie häufig das vorkommt, lässt sich aus Fallberichten nicht ablesen.' },
        { p: 'BCAA sind drei der neun essenziellen Aminosäuren, EAA alle neun. Eine Übersicht wertete 22 BCAA-Studien aus. Fünf davon prüften die Körperzusammensetzung, nur eine fand einen Effekt. Muskelkater ging teils zurück, bei der Kraft waren die Ergebnisse uneinheitlich [10].' },
        { p: 'Vollständiges Protein regt den Muskelaufbau laut derselben Übersicht stärker an als BCAA allein. Eine dort zitierte, laut Übersicht nicht randomisierte Studie fand auch mit 18 g EAA pro Tag keinen Effekt auf die Körperzusammensetzung [10].' },
        { warn: 'Verzichte auf Ashwagandha bei Lebererkrankungen, in Schwangerschaft und Stillzeit. Bei Schilddrüsenproblemen oder Medikamenten fragst du vorher deinen Arzt.' },
      ],
    },
  ],
  practice: [
    'Bringe zuerst Training, Schlaf, Kalorien und Protein in Ordnung.',
    'Nimm täglich 3–5 g Kreatin-Monohydrat, auch an trainingsfreien Tagen. Die Uhrzeit ist zweitrangig.',
    'Teste Koffein mit 2–3 mg/kg vor wichtigen Einheiten und möglichst nicht am Abend.',
    'Lass Vitamin D beim Arzt messen, bevor du es dauerhaft nimmst.',
    'Kaufe einzelne Wirkstoffe statt Mischungen, achte auf unabhängige Laborprüfungen.',
  ],
  optimize: [
    'Beurteile Kreatin nach acht bis zwölf Wochen an deinen Trainingsdaten, nicht am Gewicht. Die ersten Kilos können Wasser sein.',
    'Hebe Koffein für schwere Einheiten auf. Leidet dein Schlaf, ist der Nutzen schnell verspielt.',
    'Teste neue Mittel immer einzeln und mindestens vier Wochen. Sonst weißt du nicht, was gewirkt hat.',
  ],
  sources: [
    { n: 1, authors: 'Wang Z, Qin G, Kim BM', year: 2026, title: 'Comparative Effects of Dietary Protein, Creatine, and Omega-3 Supplementation on Muscle Strength, Endurance, and Recovery in Trained Athletes: A Systematic Review and Network Meta-Analysis', journal: 'Nutrients', doi: '10.3390/nu18060909', type: 'Meta-Analyse', finding: 'In 35 Studien mit 1211 Sportlern lag Kreatin bei der Kraft vorn (SMD 0,46), Omega-3 bei der Erholung (SMD 0,40).' },
    { n: 2, authors: 'Burke R, Piñero A, Coleman M et al.', year: 2023, title: 'The Effects of Creatine Supplementation Combined with Resistance Training on Regional Measures of Muscle Hypertrophy: A Systematic Review with Meta-Analysis', journal: 'Nutrients', doi: '10.3390/nu15092116', type: 'Meta-Analyse', finding: 'Kreatin vergrößerte den direkt gemessenen Muskel nur minimal (Effekt 0,11, Intervall −0,02 bis 0,25).' },
    { n: 3, authors: 'de Souza Almeida A, da Silva LOD, Takahasi BNA et al.', year: 2026, title: 'Impact of creatine supplementation on kidney health: a systematic review and meta-analysis', journal: 'International Urology and Nephrology', doi: '10.1007/s11255-026-05287-x', type: 'Meta-Analyse', finding: 'Kreatin erhöhte in 26 Studien das Kreatinin um 0,14 mg/dl, die direkt gemessene Filterleistung der Nieren aber sank nicht.' },
    { n: 4, authors: 'Guest NS, VanDusseldorp TA, Nelson MT et al.', year: 2021, title: 'International society of sports nutrition position stand: caffeine and exercise performance', journal: 'Journal of the International Society of Sports Nutrition', doi: '10.1186/s12970-020-00383-4', type: 'Positionspapier', finding: 'Koffein verbessert mit 3–6 mg/kg die Leistung in vielen Bereichen leicht bis mittel, darunter Kraft und Kraftausdauer.' },
    { n: 5, authors: 'Saunders B, Elliott-Sale K, Artioli GG et al.', year: 2017, title: 'β-alanine supplementation to improve exercise capacity and performance: a systematic review and meta-analysis', journal: 'British Journal of Sports Medicine', doi: '10.1136/bjsports-2016-096396', type: 'Meta-Analyse', finding: 'In 40 Studien mit 1461 Personen hatte Beta-Alanin einen kleinen Effekt von 0,18, der von der Belastungsdauer abhing.' },
    { n: 6, authors: 'Wang X, Fan X, Chang J et al.', year: 2026, title: 'Effects of Citrulline Malate Supplementation on Exercise Performance: A Systematic Review and Three-Level Meta-Analysis', journal: 'Nutrients', doi: '10.3390/nu18121881', type: 'Meta-Analyse', finding: 'In 30 Studien mit 644 Personen war der Leistungseffekt sehr klein (g = 0,16) und die Beleglage unsicher.' },
    { n: 7, authors: 'Kazeminasab F, Moein AR, Baharlooie M et al.', year: 2026, title: 'Effects of Vitamin D Supplementation in Combination With Exercise Training on Body Composition and Muscular Strength in Adults: A Systematic Review and Dose-Response Meta-Analysis of Randomized Controlled Trials', journal: 'Nutrition Reviews', doi: '10.1093/nutrit/nuaf264', type: 'Meta-Analyse', finding: 'In 28 Studien brachte Vitamin D zum Training keinen Vorteil bei fettfreier Masse oder Beinpresse, aber einen kleinen beim Beinstrecken (+4,36 kg).' },
    { n: 8, authors: 'Lee JC, Heo AS', year: 2026, title: 'Adjunctive Ashwagandha (Withania somnifera) Supplementation and Resistance-Training Adaptations in Healthy Adults: A Systematic Review and Random-Effects Meta-Analysis of Muscular Strength, Chest Circumference, and Body Composition', journal: 'Nutrients', doi: '10.3390/nu18172815', type: 'Meta-Analyse', finding: 'Drei Studien deuten auf mehr Kraft hin, die Belege sind aber statistisch wackelig und von geringer Sicherheit.' },
    { n: 9, authors: 'McIntyre D, Nguyen P, Kim Y, Meyer B, Salloum M', year: 2026, title: 'Ashwagandha (Withania somnifera)-Associated Liver Injury: A Scoping Review of Clinical Characteristics and Safety Considerations', journal: 'Cureus', doi: '10.7759/cureus.109764', type: 'Übersichtsarbeit', finding: 'Die Übersicht beschreibt 25 Personen mit Leberschäden nach Ashwagandha, darunter eine Transplantation und drei Todesfälle bei Leberzirrhose.' },
    { n: 10, authors: 'Julea M, Saleh SN', year: 2025, title: 'The Effect of Oral Pure Branched-Chain Amino Acid Supplementation on Exercise Performance and Body Composition: A Systematic Review', journal: 'Cureus', doi: '10.7759/cureus.96017', type: 'Systematischer Review', finding: 'Nur eine von fünf Studien fand einen Effekt von BCAA auf die Körperzusammensetzung, die Wirkung auf die Kraft war uneinheitlich.' },
    { n: 11, authors: 'Desai I, Wewege MA, Jones MD et al.', year: 2024, title: 'The Effect of Creatine Supplementation on Resistance Training-Based Changes to Body Composition: A Systematic Review and Meta-analysis', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000004862', type: 'Meta-Analyse', finding: 'In zwölf Studien mit unter 50-Jährigen brachte Kreatin zum Krafttraining 1,14 kg mehr fettfreie Masse.' },
    { n: 12, authors: 'Silva AMF, Simões MO, Artioli GG', year: 2026, title: 'Omega-3 supplementation shows no clear benefit for fat-free mass or muscle strength in healthy adults: a systematic review and meta-analysis of randomized controlled trials', journal: 'Nutrition', doi: '10.1016/j.nut.2026.113378', type: 'Meta-Analyse', finding: 'Omega-3 zeigte keinen klaren Effekt auf fettfreie Masse (vier Studien) oder Kraft (acht Studien), bei sehr geringer Sicherheit.' },
  ],
};
