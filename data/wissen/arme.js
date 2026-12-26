export default {
  id: 'arme',
  title: 'Arme',
  group: 'muskeln',
  summary: 'Trizeps wächst über Kopf besonders gut. Beim Bizeps ist die Curl-Variante fast egal, wichtig ist, dass du überhaupt welche machst.',
  evidence: 'mittel',
  evidenceNote: 'Zu Armen gibt es vergleichsweise viele Wachstumsstudien. Sie sind aber klein, dauern 6 bis 12 Wochen und liefen oft mit Untrainierten.',
  takeaways: [
    'Trizepsstrecken über Kopf brachte 19,9 % Zuwachs, mit dem Arm am Körper waren es 13,9 % [1].',
    'Curls ließen die Armbeuger etwa doppelt so stark wachsen wie Kurzhantelrudern [2].',
    'Kabelcurls mit Arm neben oder hinter dem Körper brachten gleich viel [3].',
    'Curls auf der Schrägbank betonen den Bizeps, Curls am Pult den Armbeuger darunter. In der Summe ist der Zuwachs gleich [4].',
    'Bankdrücken und Latzug trainieren die Arme mit. Anfänger kommen damit eine Zeit lang aus [5].'
  ],
  sections: [
    {
      h: 'Trizeps',
      body: [
        { p: 'Der Trizeps macht den größeren Teil des Oberarms aus. Sein langer Kopf zieht über das Schultergelenk. Hebst du den Arm über den Kopf, arbeitet er in gedehnter Position.' },
        { p: 'In einer Studie trainierten 21 Personen 12 Wochen lang einen Arm über Kopf und den anderen mit dem Arm am Körper. Der lange Kopf wuchs über Kopf um 28,5 %, sonst um 19,6 %. Auch der restliche Trizeps profitierte [1].' },
        { p: 'Ein Gegenbefund: Bei 9 Anfängerinnen brachten Trizepsdrücken am Kabel und Strecken über Kopf nach 6 Wochen ähnliche Ergebnisse [6]. Die Studie ist sehr klein und kurz.' }
      ]
    },
    {
      h: 'Bizeps und Armbeuger',
      body: [
        { p: 'Unter dem Bizeps liegt der Brachialis. Er macht den Arm von der Seite dicker. Welche Übung welchen Muskel betont, zeigt eine Studie mit MRT über 12 Wochen [4].' },
        { table: {
            head: ['Übung', 'Bizeps', 'Brachialis'],
            rows: [
              ['Schrägbank-Curl', '+22,1 %', '+17,1 %'],
              ['Preacher-Curl', '+18,9 %', '+21,1 %']
            ]
          } },
        { p: 'Zusammengenommen war der Zuwachs gleich. Andere Vergleiche bestätigen das: Curls mit gebeugter und mit gestreckter Schulter führten zu ähnlichem Wachstum [7]. Dasselbe gilt für Kabelcurls mit dem Arm neben oder hinter dem Körper [3].' }
      ]
    },
    {
      h: 'Reichen Grundübungen?',
      body: [
        { p: 'Hier widersprechen sich zwei Studien mit Untrainierten. In der einen wuchsen die Armbeuger mit Curls um 11,06 %, mit Kurzhantelrudern nur um 5,16 % [2].' },
        { p: 'In der anderen machten 29 Männer Latzug und Bankdrücken, eine Gruppe zusätzlich Curls und Trizepsstrecken. Nach 10 Wochen lagen beide mit 6,5 und 7,04 % praktisch gleichauf [5].' },
        { p: 'Daraus lässt sich ableiten: Am Anfang wachsen die Arme mit jedem Zug und Druck. Willst du gezielt dickere Arme oder trainierst du schon länger, sind direkte Sätze der sicherere Weg.' }
      ]
    }
  ],
  practice: [
    'Mach mindestens eine Trizepsübung über Kopf, zum Beispiel am Kabel oder mit der Kurzhantel.',
    'Wähle eine Curl-Variante, die Ellbogen und Handgelenke gut vertragen, und steigere sie über Wochen.',
    'Zähl schwere Zug- und Drücksätze etwa halb für die Arme mit (Faustregel).',
    'Leg Armübungen ans Ende der Einheit, sonst fehlt dir Kraft beim Drücken und Ziehen.',
    'Senk das Gewicht kontrolliert ab, bis der Arm fast gestreckt ist.'
  ],
  optimize: [
    'Kombiniere zwei Curl-Varianten, wenn du Bizeps und Brachialis gleichmäßig aufbauen willst: eine mit dem Arm hinter dem Körper, eine am Pult [4].',
    'Für Arme eignen sich Supersätze besonders gut, zum Beispiel Curls und Trizepsstrecken im Wechsel. Das spart Zeit.',
    'Machen die Ellbogen bei Übungen über Kopf Ärger, wechsle zu Trizepsdrücken am Kabel. Der Unterschied ist es nicht wert, durch Schmerzen zu trainieren.'
  ],
  sources: [
    { n: 1, authors: 'Maeo S, Wu Y, Huang M, Sakurai H, Kusagawa Y, Sugiyama T, et al.', year: 2023, title: 'Triceps brachii hypertrophy is substantially greater after elbow extension training performed in the overhead versus neutral arm position', journal: 'European Journal of Sport Science', doi: '10.1080/17461391.2022.2100279', type: 'RCT', finding: 'Trizepsstrecken über Kopf ließ den Trizeps stärker wachsen als mit dem Arm am Körper.' },
    { n: 2, authors: 'Mannarino P, Matta T, Lima J, Simão R, Freitas de Salles B', year: 2021, title: 'Single-Joint Exercise Results in Higher Hypertrophy of Elbow Flexors Than Multijoint Exercise', journal: 'Journal of Strength and Conditioning Research', doi: '10.1519/jsc.0000000000003234', type: 'RCT', finding: '10 Untrainierte: Curls führten zu etwa doppelt so viel Wachstum der Armbeuger wie Kurzhantelrudern.' },
    { n: 3, authors: 'Larsen S, Sandvik Kristiansen B, Østerås Sandberg N, Bao Fredriksen A, van den Tillaar R, Wolf M, et al.', year: 2026, title: 'The effects of shoulder extension angle on elbow flexor hypertrophy in the cable curl exercise', journal: 'Frontiers in Physiology', doi: '10.3389/fphys.2026.1750722', type: 'RCT', finding: 'Kabelcurls mit neutraler und gestreckter Schulter brachten den gleichen Zuwachs.' },
    { n: 4, authors: 'Kobayashi Y, Maeo S, Eihara Y, Ono M, Sato M, Sugiyama T, et al.', year: 2026, title: 'Exercise-specific preferential hypertrophy of individual elbow flexor muscles after incline versus preacher dumbbell curl training', journal: 'Journal of Sports Sciences', doi: '10.1080/02640414.2026.2741751', type: 'RCT', finding: 'Schrägbank-Curls betonten den Bizeps, Preacher-Curls den Brachialis, die Summe war gleich.' },
    { n: 5, authors: 'Gentil P, Soares SR, Pereira MC, da Cunha RR, Martorelli SS, Martorelli AS, et al.', year: 2013, title: 'Effect of adding single-joint exercises to a multi-joint exercise resistance-training program on strength and hypertrophy in untrained subjects', journal: 'Applied Physiology, Nutrition, and Metabolism', doi: '10.1139/apnm-2012-0176', type: 'RCT', finding: 'Zusätzliche Armübungen brachten Untrainierten in 10 Wochen keinen messbaren Vorteil.' },
    { n: 6, authors: 'Stasinaki AN, Zaras N, Methenitis S, Tsitkanou S, Krase A, Kavvoura A, et al.', year: 2018, title: 'Triceps Brachii Muscle Strength and Architectural Adaptations with Resistance Training Exercises at Short or Long Fascicle Length', journal: 'Journal of Functional Morphology and Kinesiology', doi: '10.3390/jfmk3020028', type: 'RCT', finding: '9 Anfängerinnen: Trizepsdrücken und Strecken über Kopf wirkten in 6 Wochen ähnlich.' },
    { n: 7, authors: 'Attarieh P, Nunes JP, Khani S, Negahdar S, Goli A, Nazarirad H, et al.', year: 2025, title: 'Comparison Between Shoulder Flexed and Extended Positions in Elbow Flexion Resistance Training on Regional Hypertrophy and Maximum Strength: Preacher versus Bayesian Cable Curls', journal: 'European Journal of Sport Science', doi: '10.1002/ejsc.12279', type: 'RCT', finding: 'Curls mit gebeugter und gestreckter Schulter führten zu ähnlichem Wachstum.' }
  ]
};
