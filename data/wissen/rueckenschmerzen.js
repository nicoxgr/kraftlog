export default {
  id: 'rueckenschmerzen',
  title: 'Training bei Rückenschmerzen',
  group: 'gesundheit',
  summary: 'Bei gewöhnlichen Kreuzschmerzen ist Bewegung besser als Schonung. Krafttraining lindert die Schmerzen, auch mit Gewichten. Warnzeichen gehören vorher abgeklärt.',
  evidence: 'schwach',
  evidenceNote: 'Mehrere aktuelle Meta-Analysen zeigen in die gleiche Richtung. Die einzelnen Studien sind aber oft klein, und die Sicherheit der Ergebnisse reicht von sehr niedrig bis mittel.',
  takeaways: [
    'Krafttraining kann Kreuzschmerzen innerhalb von 3 Monaten spürbar lindern. Die Belege dafür sind aber noch sehr unsicher [1].',
    'Zusatzgewicht ist machbar und sicher. Der Vorteil gegenüber Übungen ohne Last ist mit 0,52 Punkten klein [2].',
    'Bettruhe hilft bei akuten Kreuzschmerzen nicht. Aktiv bleiben ist etwas besser [3].',
    'Dass ein runder Rücken beim Heben Schmerzen verursacht, ist nicht belegt [4].',
    'Schwere Ursachen sind selten. Bei Warnzeichen gehst du trotzdem zuerst zum Arzt [5].'
  ],
  sections: [
    {
      h: 'Erst die Warnzeichen',
      body: [
        { warn: 'Sofort in ärztliche Abklärung gehören: Taubheit im Schritt oder an der Innenseite der Oberschenkel, Probleme mit Blase oder Darm und zunehmende Lähmung in Bein oder Fuß.' },
        { p: 'Zeitnah abklären solltest du Schmerzen nach einem Unfall, mit Fieber, bei ungewolltem Gewichtsverlust oder nach einer Krebserkrankung.' },
        { p: 'Ernste Ursachen sind selten. Kein einzelnes Zeichen ist besonders treffsicher, deshalb zählt das Gesamtbild und der Verlauf [5].' }
      ]
    },
    {
      h: 'Hilft Krafttraining?',
      body: [
        { p: 'Wahrscheinlich ja. Eine Meta-Analyse aus 2026 fand nach 3 Monaten einen mittleren bis großen Effekt auf den Schmerz und einen großen auf die Einschränkung im Alltag. Verglichen wurde mit keiner oder üblicher Behandlung. Die Sicherheit stufen die Autoren als sehr niedrig ein [1].' },
        { p: 'Eine zweite Auswertung mit 10 Studien und 434 Personen bestätigt weniger Schmerz und mehr Lebensqualität. Nur der Effekt auf den Schmerz war groß genug, um im Alltag zu zählen [6].' },
        { p: 'Leitlinien empfehlen vor allem Aufklärung und aktive Übungen [7]. Welche Übung es ist, scheint weniger wichtig zu sein als regelmäßig zu trainieren.' }
      ]
    },
    {
      h: 'Mit Gewichten oder ohne',
      body: [
        { p: 'In 13 Studien mit 778 Personen war Training mit Zusatzlast mindestens so gut wie ohne. Der Vorteil nach mehr als 7 Wochen war klein, das Training galt als sicher [2].' },
        { p: 'Übungen für die hintere Kette, also Rücken, Gesäß und Beinbeuger, schnitten besser ab als allgemeines Training. Das galt für Schmerz, Einschränkung und Kraft, vor allem nach 12 bis 16 Wochen. Nebenwirkungen gab es nicht mehr [8].' },
        { p: 'Kreuzheben unter Anleitung kann helfen. Am meisten profitierten Menschen mit weniger Schmerz und ausdauernden Rückenstreckern zu Beginn [9]. Besser als leichte Kontrollübungen ist es bei Schmerzen aber nicht [10].' }
      ]
    },
    {
      h: 'Runder Rücken beim Heben',
      body: [
        { p: 'Eine Übersicht hat geprüft, ob Menschen mit Rückenschmerzen runder heben oder nach rundem Heben eher Schmerzen bekommen. Ein Beleg fand sich nicht. Die Qualität der Studien war allerdings niedrig [4].' },
        { p: 'Das ist keine Einladung zu schlechter Technik unter Maximallast. Es heißt nur: Eine leichte Rundung ist kein Grund zur Panik. Gewöhn deinen Rücken schrittweise an die Last.' }
      ]
    }
  ],
  practice: [
    'Bleib in Bewegung und such Übungen, die sich erträglich anfühlen, statt ganz zu pausieren.',
    'Starte leicht, mit kurzer Bewegung und langsamem Tempo. Steigere erst Wiederholungen und Umfang, dann das Gewicht.',
    'Leichter Schmerz während der Übung ist meist in Ordnung, wenn er danach wieder abklingt und am nächsten Tag nicht stärker ist (Faustregel).',
    'Baue Übungen für Gesäß, Beinbeuger und Rückenstrecker ein, zum Beispiel Hüftheben oder Rückenstrecken.',
    'Lass eine schlimmer werdende Ausstrahlung ins Bein ärztlich oder in der Physiotherapie prüfen.'
  ],
  optimize: [
    'Gib dem Training mindestens 12 Wochen. Die Vorteile zeigen sich oft erst dann [8].',
    'Reagiert der Rücken empfindlich, rudere mit Brustauflage und nutze Beinpresse oder Beinbeuger. So trainierst du weiter und belastest ihn weniger.',
    'Notier in der App, wie sich der Rücken anfühlt. Über Wochen erkennst du besser als nach einem einzelnen Tag, was dir guttut.'
  ],
  sources: [
    { n: 1, authors: 'Alves E, Davidson SRE, Gibbs B, Gerth J, Mudd E, Linton J, et al.', year: 2026, title: 'How Effective Is Resistance Training as a Treatment for Low Back Pain? A Systematic Review With Meta-Analysis of Randomized Controlled Trials', journal: 'Journal of Orthopaedic and Sports Physical Therapy', doi: '10.2519/jospt.2026.14184', type: 'Meta-Analyse', finding: 'Nach 3 Monaten weniger Schmerz (Effekt −1,33) und Einschränkung (−1,75) als ohne oder mit üblicher Behandlung, Sicherheit sehr niedrig.' },
    { n: 2, authors: 'Ranzani M, Pozzi A, Fornasari D, Ristori D, Testa M', year: 2025, title: 'Is resistance training with external loads superior to unloaded exercise in the management of chronic low back pain? A systematic review and meta-analysis', journal: 'Archives of Physiotherapy', doi: '10.33393/aop.2025.3533', type: 'Meta-Analyse', finding: '13 RCTs: Training mit Zusatzlast war sicher und nach mehr als 7 Wochen minimal besser gegen Schmerz.' },
    { n: 3, authors: 'Hagen KB, Jamtvedt G, Hilde G, Winnem MF', year: 2005, title: 'The updated cochrane review of bed rest for low back pain and sciatica', journal: 'Spine', doi: '10.1097/01.brs.0000154625.02586.95', type: 'Systematischer Review', finding: 'Der Rat zu Bettruhe führte bei akutem Kreuzschmerz zu etwas mehr Schmerz und schlechterer Funktion als Aktivbleiben.' },
    { n: 4, authors: 'Saraceni N, Kent P, Ng L, Campbell A, Straker L, O\'Sullivan P', year: 2020, title: 'To Flex or Not to Flex? Is There a Relationship Between Lumbar Spine Flexion During Lifting and Low Back Pain? A Systematic Review With Meta-analysis', journal: 'Journal of Orthopaedic and Sports Physical Therapy', doi: '10.2519/jospt.2020.9218', type: 'Systematischer Review', finding: 'Kein Beleg, dass ein stärker gebeugter Rücken beim Heben mit Schmerzen zusammenhängt, niedrige Studienqualität.' },
    { n: 5, authors: 'Finucane LM, Downie A, Mercer C, Greenhalgh SM, Boissonnault WG, Pool-Goudzwaard AL, et al.', year: 2020, title: 'International Framework for Red Flags for Potential Serious Spinal Pathologies', journal: 'Journal of Orthopaedic and Sports Physical Therapy', doi: '10.2519/jospt.2020.9971', type: 'Positionspapier', finding: 'Schwere Ursachen sind selten. Einzelne Warnzeichen sind schlecht belegt und müssen im Zusammenhang bewertet werden.' },
    { n: 6, authors: 'Rodríguez-Domínguez ÁJ, Moral-Munoz JA, Guzmán-Gómez JD, Valero-Ortiz J, González-Gómez L, Cardellat-González M', year: 2026, title: 'Does resistance training improve pain intensity, quality of life, and disability in people with chronic nonspecific low back pain? A systematic review and meta-analysis', journal: 'Disability and Rehabilitation', doi: '10.1080/09638288.2025.2566275', type: 'Meta-Analyse', finding: '10 RCTs, 434 Personen: weniger Schmerz, mehr Lebensqualität, weniger Einschränkung.' },
    { n: 7, authors: 'Apeldoorn AT, Swart NM, Conijn D, Meerhoff GA, Ostelo RW', year: 2024, title: 'Management of low back pain and lumbosacral radicular syndrome: the Guideline of the Royal Dutch Society for Physical Therapy (KNGF)', journal: 'European Journal of Physical and Rehabilitation Medicine', doi: '10.23736/s1973-9087.24.08352-7', type: 'Leitlinie', finding: 'Die niederländische Leitlinie empfiehlt Risikoeinschätzung, Aufklärung und aktive Übungen.' },
    { n: 8, authors: 'Tataryn N, Simas V, Catterall T, Furness J, Keogh JWL', year: 2021, title: 'Posterior-Chain Resistance Training Compared to General Exercise and Walking Programmes for the Treatment of Chronic Low Back Pain in the General Population: A Systematic Review and Meta-Analysis', journal: 'Sports Medicine - Open', doi: '10.1186/s40798-021-00306-w', type: 'Meta-Analyse', finding: 'Training der hinteren Kette war bei chronischem Kreuzschmerz wirksamer als allgemeines Training.' },
    { n: 9, authors: 'Berglund L, Aasa B, Hellqvist J, Michaelson P, Aasa U', year: 2015, title: 'Which Patients With Low Back Pain Benefit From Deadlift Training?', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000000837', type: 'Beobachtungsstudie', finding: '35 Personen: Weniger Schmerz und ausdauernde Rückenstrecker zu Beginn sagten mehr Nutzen von Kreuzheben voraus.' },
    { n: 10, authors: 'Fischer SC, Calley DQ, Hollman JH', year: 2021, title: 'Effect of an Exercise Program That Includes Deadlifts on Low Back Pain', journal: 'Journal of Sport Rehabilitation', doi: '10.1123/jsr.2020-0324', type: 'Systematischer Review', finding: 'Drei Studien: Programme mit Kreuzheben waren nicht besser als leichte Übungen zur Bewegungskontrolle.' }
  ]
};
