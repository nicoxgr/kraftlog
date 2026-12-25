// The exercise catalogue. One line per exercise:
//   id | German name | English names, first one is shown, all are used for search and import | gear | primary | secondary | kind | flags
// The section name is the file in js/anim/moves/ that holds the animations. Instructions live in data/texts/<section>.js.
//
// gear: lh barbell, sz EZ bar, kh dumbbell, kb kettlebell, ka cable, ma machine with stack, pl plate loaded machine, sm smith, kg bodyweight, ba band, so other
// kind: w weight x reps (default), b bodyweight x reps (+ optional weight), a assisted (counterweight x reps), r reps only, t time, tw time + weight, d distance + time, dw weight + distance
// flags: u one side at a time, reha shows up under rehab & mobility, cardio, whole = full body

const RAW = {
  press: `
bankdruecken-lh | Bankdrücken (Langhantel) | Bench Press (Barbell); Barbell Bench Press; Flachbankdrücken | lh | ch | df tri
schraegbankdruecken-lh | Schrägbankdrücken (Langhantel) | Incline Bench Press (Barbell) | lh | cu | df tri ch
negativbankdruecken-lh | Negativbankdrücken (Langhantel) | Decline Bench Press (Barbell) | lh | cl | df tri
bankdruecken-pause-lh | Bankdrücken mit Pause (Langhantel) | Paused Bench Press (Barbell); Spoto Press | lh | ch | df tri
larsen-press | Larsen Press (Langhantel) | Larsen Press (Barbell); Larsen Press; Bankdrücken mit gestreckten Beinen | lh | ch | df tri
floor-press-lh | Floor Press (Langhantel) | Floor Press (Barbell); Bodendrücken | lh | ch tri | df
bankdruecken-kh | Bankdrücken (Kurzhantel) | Bench Press (Dumbbell); Dumbbell Bench Press | kh | ch | df tri
schraegbankdruecken-kh | Schrägbankdrücken (Kurzhantel) | Incline Bench Press (Dumbbell) | kh | cu | df tri ch
negativbankdruecken-kh | Negativbankdrücken (Kurzhantel) | Decline Bench Press (Dumbbell) | kh | cl | df tri
squeeze-press-kh | Squeeze Press (Kurzhantel) | Squeeze Press (Dumbbell); Hex Press; Bankdrücken mit neutralem Griff | kh | ch | tri df
bankdruecken-einarmig-kh | Einarmiges Bankdrücken (Kurzhantel) | Single Arm Bench Press (Dumbbell) | kh | ch | df tri ob | w | u
floor-press-kh | Floor Press (Kurzhantel) | Floor Press (Dumbbell) | kh | ch tri | df
bankdruecken-smith | Bankdrücken (Multipresse) | Bench Press (Smith Machine) | sm | ch | df tri
schraegbankdruecken-smith | Schrägbankdrücken (Multipresse) | Incline Bench Press (Smith Machine) | sm | cu | df tri ch
brustpresse-maschine | Brustpresse (Maschine) | Chest Press (Machine); Seated Chest Press | ma | ch | df tri
brustpresse-isolateral | Brustpresse mit getrennten Armen (Scheiben) | Iso-Lateral Chest Press (Machine); Hammer Strength Chest Press; Chest Press (Plate Loaded) | pl | ch | df tri
schraegbrustpresse-maschine | Schrägbrustpresse (Maschine) | Incline Chest Press (Machine); Iso-Lateral Incline Press | ma | cu | df tri ch
negativbrustpresse-maschine | Negativbrustpresse (Maschine) | Decline Chest Press (Machine); Iso-Lateral Decline Press | pl | cl | tri df
brustpresse-kabel | Brustpresse stehend (Kabel) | Chest Press (Cable); Standing Cable Press | ka | ch | df tri ab
svend-press | Svend Press (Scheibe) | Svend Press (Plate); Plate Press | so | ch | df
liegestuetz | Liegestütz | Push Up; Pushup | kg | ch | tri df se ab | b
liegestuetz-knie | Liegestütz auf den Knien | Push Up (Knees); Knee Push Up | kg | ch | tri df | r
liegestuetz-erhoeht | Liegestütz mit erhöhten Händen | Incline Push Up | kg | ch | tri df | r
liegestuetz-fuesse-erhoeht | Liegestütz mit erhöhten Füßen | Decline Push Up | kg | cu | tri df se | b
liegestuetz-defizit | Defizit-Liegestütz | Deficit Push Up | kg | ch | tri df | b
dips-brust | Dips (Brustfokus) | Chest Dip; Dip; Weighted Dip | kg | cl | tri df | b
dips-brust-unterstuetzt | Dips mit Unterstützung (Brustfokus) | Chest Dip (Assisted) | ma | cl | tri df | a
`,
  fly: `
butterfly-maschine | Butterfly (Maschine) | Chest Fly; Chest Fly (Machine); Pec Deck (Machine); Pec Deck | ma | ch | df
fliegende-kh | Fliegende (Kurzhantel) | Chest Fly (Dumbbell); Dumbbell Fly | kh | ch | df
schraege-fliegende-kh | Schräge Fliegende (Kurzhantel) | Incline Chest Fly (Dumbbell) | kh | cu | df
kabelzug-ueberkreuz | Kabelzug über Kreuz | Cable Crossover; Cable Fly; Chest Fly (Cable) | ka | ch | df
kabelzug-ueberkreuz-hoch | Kabelzug von oben nach unten | High to Low Cable Fly; High Cable Crossover | ka | cl | df
kabelzug-ueberkreuz-tief | Kabelzug von unten nach oben | Low to High Cable Fly; Low Cable Crossover | ka | cu | df
kabel-fly-einarmig | Einarmiger Kabel-Fly | Single Arm Cable Fly | ka | ch | df | w | u
kabel-fly-sitzend | Kabel-Fly sitzend | Seated Cable Fly | ka | ch | df
kabel-fly-flachbank | Fliegende auf der Flachbank (Kabel) | Bench Cable Fly; Lying Cable Fly | ka | ch | df
kabel-fly-schraegbank | Fliegende auf der Schrägbank (Kabel) | Incline Cable Fly; Incline Chest Fly (Cable) | ka | cu | df
schulterdruecken-lh | Schulterdrücken stehend (Langhantel) | Overhead Press (Barbell); Military Press; Strict Press | lh | df | ds tri cu ab
schulterdruecken-lh-sitzend | Schulterdrücken sitzend (Langhantel) | Seated Overhead Press (Barbell) | lh | df | ds tri cu
schulterdruecken-kh-sitzend | Schulterdrücken sitzend (Kurzhantel) | Seated Overhead Press (Dumbbell); Shoulder Press (Dumbbell) | kh | df | ds tri
schulterdruecken-kh | Schulterdrücken stehend (Kurzhantel) | Overhead Press (Dumbbell); Standing Shoulder Press | kh | df | ds tri ab
schulterdruecken-kh-einarmig | Einarmiges Schulterdrücken (Kurzhantel) | Single Arm Overhead Press (Dumbbell) | kh | df | ds tri ob | w | u
arnold-press | Arnold Press | Arnold Press (Dumbbell) | kh | df | ds tri
schulterdruecken-smith | Schulterdrücken (Multipresse) | Overhead Press (Smith Machine); Seated Overhead Press (Smith Machine) | sm | df | ds tri
schulterpresse-maschine | Schulterpresse (Maschine) | Shoulder Press (Machine); Overhead Press (Machine) | ma | df | ds tri
schulterpresse-scheiben | Schulterpresse (Scheiben) | Shoulder Press (Plate Loaded); Iso-Lateral Shoulder Press | pl | df | ds tri
nackendruecken | Nackendrücken (Langhantel) | Behind the Neck Press (Barbell) | lh | df ds | tri
push-press | Push Press (Langhantel) | Push Press; Push Press (Barbell) | lh | df | ds tri qu gl
z-press | Z-Press (Langhantel) | Z Press (Barbell) | lh | df | ds tri ab
landmine-press | Landmine Press | Landmine Press (Barbell); Einarmiges Drücken an der Landmine | lh | df cu | tri se | w | u
schulterdruecken-kabel | Schulterdrücken (Kabel) | Overhead Press (Cable); Cable Shoulder Press | ka | df | ds tri
schulterdruecken-kb | Schulterdrücken (Kettlebell) | Kettlebell Press; Overhead Press (Kettlebell) | kb | df | ds tri ob | w | u
pike-liegestuetz | Pike-Liegestütz | Pike Push Up | kg | df | tri ds | b
handstand-liegestuetz | Handstand-Liegestütz | Handstand Push Up | kg | df | tri ds tr | b
`,
  raise: `
seitheben-kh | Seitheben (Kurzhantel) | Lateral Raise (Dumbbell); Side Lateral Raise | kh | ds | tr
seitheben-kh-sitzend | Seitheben sitzend (Kurzhantel) | Seated Lateral Raise (Dumbbell) | kh | ds | tr
seitheben-kabel | Seitheben (Kabel) | Lateral Raise (Cable); Cable Lateral Raise | ka | ds | tr | w | u
seitheben-kabel-hinter-ruecken | Seitheben hinter dem Rücken (Kabel) | Behind the Back Cable Lateral Raise | ka | ds | tr | w | u
seitheben-maschine | Seitheben (Maschine) | Lateral Raise (Machine) | ma | ds | tr
seitheben-angelehnt | Seitheben angelehnt (Kurzhantel) | Leaning Lateral Raise (Dumbbell) | kh | ds | tr | w | u
seitheben-schraegbank | Seitheben seitlich auf der Schrägbank | Incline Lateral Raise (Dumbbell); Side Lying Lateral Raise | kh | ds | dr | w | u
seitheben-band | Seitheben (Band) | Lateral Raise (Band) | ba | ds | tr
y-raise-kabel | Y-Raise (Kabel) | Cable Y Raise | ka | ds | tr dr
frontheben-kh | Frontheben (Kurzhantel) | Front Raise (Dumbbell) | kh | df | cu ds
frontheben-lh | Frontheben (Langhantel) | Front Raise (Barbell) | lh | df | cu ds
frontheben-scheibe | Frontheben (Scheibe) | Front Raise (Plate) | so | df | cu ds
frontheben-kabel | Frontheben (Kabel) | Front Raise (Cable) | ka | df | cu ds
reverse-butterfly | Reverse Butterfly (Maschine) | Reverse Fly (Machine); Rear Delt Fly (Machine); Reverse Pec Deck | ma | dr | mb ro
reverse-fly-kh | Vorgebeugtes Seitheben (Kurzhantel) | Reverse Fly (Dumbbell); Bent Over Reverse Fly; Rear Delt Raise | kh | dr | mb ro
reverse-fly-schraegbank | Reverse Fly auf der Schrägbank (Kurzhantel) | Incline Reverse Fly (Dumbbell); Chest Supported Reverse Fly | kh | dr | mb ro
reverse-fly-kabel | Reverse Fly (Kabel) | Reverse Fly (Cable); Rear Delt Fly (Cable) | ka | dr | mb ro
face-pull | Face Pull (Kabel) | Face Pull (Cable); Face Pull | ka | dr | mb ro tr
aufrechtes-rudern-sz | Aufrechtes Rudern (SZ-Stange) | Upright Row (Barbell); Upright Row (EZ Bar) | sz | ds tr | df bi
aufrechtes-rudern-kabel | Aufrechtes Rudern (Kabel) | Upright Row (Cable) | ka | ds tr | df bi
aufrechtes-rudern-kh | Aufrechtes Rudern (Kurzhantel) | Upright Row (Dumbbell) | kh | ds tr | df bi
cuban-press | Cuban Press (Kurzhantel) | Cuban Press (Dumbbell); Cuban Press; Cuban Rotation | kh | ro ds | df dr tr
shrugs-lh | Schulterheben (Langhantel) | Shrug (Barbell); Barbell Shrug | lh | tr | fa mb
shrugs-kh | Schulterheben (Kurzhantel) | Shrug (Dumbbell); Dumbbell Shrug | kh | tr | fa mb
shrugs-smith | Schulterheben (Multipresse) | Shrug (Smith Machine) | sm | tr | fa mb
shrugs-kabel | Schulterheben (Kabel) | Shrug (Cable); Shrug (Machine) | ka | tr | fa mb
`,
  pull: `
latzug-breit | Latzug breit (Kabel) | Lat Pulldown (Cable); Lat Pulldown - Wide Grip (Cable); Wide Grip Lat Pulldown | ka | la | bi mb dr
latzug-maschine | Latzug (Maschine) | Lat Pulldown (Machine) | ma | la | bi mb dr
latzug-eng | Latzug eng mit V-Griff (Kabel) | Lat Pulldown - Close Grip (Cable); V-Bar Pulldown; Pulldown V Grip | ka | la | bi mb
latzug-untergriff | Latzug im Untergriff (Kabel) | Lat Pulldown - Underhand (Cable); Underhand Lat Pulldown; Reverse Grip Pulldown | ka | la | bi mb
latzug-neutral | Latzug neutral, schulterbreit (Kabel) | Lat Pulldown - Neutral Grip (Cable) | ka | la | bi mb dr
latzug-einarmig | Einarmiger Latzug (Kabel) | Lat Pulldown (Single Arm); Single Arm Lat Pulldown (Cable) | ka | la | bi ob | w | u
latzug-isolateral | Latzug mit getrennten Armen (Scheiben) | Iso-Lateral Lat Pulldown (Machine); Front Lat Pulldown (Plate Loaded) | pl | la | bi mb
klimmzug | Klimmzug (Obergriff) | Pull Up; Pullup | kg | la | bi mb fa dr | b
chin-up | Klimmzug (Untergriff) | Chin Up; Chinup | kg | la bi | mb fa | b
klimmzug-neutral | Klimmzug (neutraler Griff) | Neutral Grip Pull Up; Pull Up (Neutral Grip) | kg | la | bi mb fa | b
klimmzug-unterstuetzt | Klimmzug mit Unterstützung (Maschine) | Pull Up (Assisted); Assisted Pull Up | ma | la | bi mb fa | a
klimmzug-band | Klimmzug mit Band | Pull Up (Band) | ba | la | bi mb fa | r
klimmzug-negativ | Negativer Klimmzug | Negative Pull Up | kg | la | bi mb fa | r
muscle-up | Muscle-up | Muscle Up; Bar Muscle Up; Muscleup | kg | la tri | ch bi mb ab | b
ueberzuege-kabel | Überzüge am Kabel (Stange) | Straight Arm Lat Pulldown (Cable); Straight Arm Pulldown; Pullover (Cable) | ka | la | tri mb
ueberzuege-kabel-seil | Überzüge am Kabel (Seil) | Lat Prayer; Rope Straight Arm Pulldown | ka | la | tri mb ab
ueberzuege-maschine | Überzüge (Maschine) | Pullover (Machine); Lat Pullover | ma | la | ch tri
ueberzuege-kh | Überzüge (Kurzhantel) | Pullover (Dumbbell); Dumbbell Pullover | kh | la ch | tri se
dead-hang | Aushängen an der Stange | Dead Hang | kg | fa | la | t
scapula-klimmzug | Scapula-Klimmzug | Scapular Pull Up; Scap Pull Up | kg | la tr | mb | r | reha
`,
  row: `
rudern-lh | Vorgebeugtes Rudern (Langhantel) | Bent Over Row (Barbell); Barbell Row | lh | mb la | dr bi lb
rudern-untergriff-lh | Rudern im Untergriff (Langhantel) | Bent Over Row - Underhand (Barbell); Yates Row | lh | la mb | bi dr lb
pendlay-row | Pendlay Row (Langhantel) | Pendlay Row (Barbell) | lh | mb la | dr bi lb
rudern-kh | Vorgebeugtes Rudern (Kurzhantel) | Bent Over Row (Dumbbell) | kh | mb la | dr bi lb
rudern-kh-einarmig | Einarmiges Rudern (Kurzhantel) | Bent Over One Arm Row (Dumbbell); Dumbbell Row; Single Arm Row; Kroc Row | kh | la mb | dr bi | w | u
rudern-brustgestuetzt-kh | Rudern auf der Schrägbank (Kurzhantel) | Incline Row (Dumbbell); Chest Supported Row (Dumbbell) | kh | mb la | dr bi
seal-row | Seal Row (Langhantel) | Seal Row (Barbell) | lh | mb la | dr bi
t-bar-rudern | T-Bar-Rudern | T Bar Row; Landmine Row | pl | mb la | dr bi lb
t-bar-rudern-brustgestuetzt | T-Bar-Rudern mit Brustpolster | T Bar Row (Chest Supported); Chest Supported T-Bar Row (Machine) | pl | mb la | dr bi
meadows-row | Meadows Row | Meadows Row (Barbell) | lh | la mb | dr bi | w | u
kabelrudern-eng | Kabelrudern sitzend eng | Seated Row (Cable); Cable Row; Seated Cable Row - V Grip | ka | mb la | bi dr
kabelrudern-breit | Kabelrudern sitzend breit | Seated Wide-Grip Row (Cable); Seated Cable Row - Bar Wide Grip | ka | mb dr | la bi
kabelrudern-einarmig | Einarmiges Kabelrudern | Seated One Arm Row (Cable); Single Arm Cable Row | ka | la mb | bi dr | w | u
rudermaschine-sitzend | Rudern sitzend (Maschine) | Seated Row (Machine) | ma | mb la | bi dr
rudern-isolateral | Rudern mit getrennten Armen (Scheiben) | Iso-Lateral Row (Machine); Hammer Strength Row; Seated Row (Plate Loaded) | pl | la mb | bi dr
high-row | High Row (Scheiben) | Iso-Lateral High Row (Machine); High Row (Machine) | pl | la mb | bi dr
low-row | Low Row (Scheiben) | Iso-Lateral Low Row (Machine); Low Row (Machine) | pl | la mb | bi dr
rudern-smith | Vorgebeugtes Rudern (Multipresse) | Bent Over Row (Smith Machine) | sm | mb la | dr bi lb
inverted-row | Umgekehrtes Rudern (Körpergewicht) | Inverted Row (Bodyweight); Inverted Row; Australian Pull Up | kg | mb la | dr bi | b
gorilla-row | Gorilla Row (Kettlebell) | Gorilla Row (Kettlebell) | kb | mb la | dr bi lb
kelso-shrug | Kelso Shrug (Schrägbank) | Kelso Shrug; Chest Supported Shrug | kh | mb tr | dr
`,
  curl: `
curl-lh | Bizepscurl (Langhantel) | Bicep Curl (Barbell); Barbell Curl | lh | bi | fa
curl-sz | Bizepscurl (SZ-Stange) | Bicep Curl (EZ Bar); EZ Bar Biceps Curl | sz | bi | fa
curl-kh | Bizepscurl (Kurzhantel) | Bicep Curl (Dumbbell); Dumbbell Curl | kh | bi | fa
curl-kh-alternierend | Bizepscurl im Wechsel (Kurzhantel) | Alternating Bicep Curl (Dumbbell) | kh | bi | fa
curl-kabel | Bizepscurl (Kabel) | Bicep Curl (Cable); Cable Curl | ka | bi | fa
bayesian-curl | Bayesian Curl (Kabel) | Bayesian Curl; Behind the Back Bicep Curl (Cable) | ka | bi | fa | w | u
curl-kabel-hoch | Doppelbizeps-Curl am hohen Kabel | High Cable Curl; Overhead Curl (Cable) | ka | bi | fa
hammercurl-kh | Hammercurl (Kurzhantel) | Hammer Curl (Dumbbell) | kh | bi fa | 
hammercurl-seil | Hammercurl mit Seil (Kabel) | Hammer Curl (Cable); Rope Hammer Curl | ka | bi fa | 
hammercurl-ueberkreuz | Hammercurl vor dem Körper (Kurzhantel) | Cross Body Hammer Curl (Dumbbell) | kh | bi fa | | w | u
schraegbank-curl | Schrägbankcurl (Kurzhantel) | Incline Curl (Dumbbell); Seated Incline Curl (Dumbbell) | kh | bi | fa
preacher-curl-sz | Scottcurl (SZ-Stange) | Preacher Curl (Barbell); Preacher Curl (EZ Bar) | sz | bi | fa
preacher-curl-kh | Scottcurl (Kurzhantel) | Preacher Curl (Dumbbell) | kh | bi | fa | w | u
preacher-curl-maschine | Scottcurl (Maschine) | Preacher Curl (Machine); Bicep Curl (Machine) | ma | bi | fa
preacher-hammercurl | Scott-Hammercurl (Kurzhantel) | Preacher Hammer Curl (Dumbbell) | kh | bi fa | | w | u
konzentrationscurl | Konzentrationscurl | Concentration Curl (Dumbbell) | kh | bi | fa | w | u
spider-curl | Spider Curl | Spider Curl (Barbell); Spider Curl (Dumbbell) | sz | bi | fa
drag-curl | Drag Curl (Langhantel) | Drag Curl (Barbell) | lh | bi | dr fa
reverse-curl-sz | Reverse Curl (SZ-Stange) | Reverse Curl (Barbell); Reverse Curl (EZ Bar) | sz | fa bi | 
zottman-curl | Zottman Curl | Zottman Curl (Dumbbell) | kh | bi fa | 
curl-band | Bizepscurl (Band) | Bicep Curl (Band) | ba | bi | fa
handgelenkcurl | Handgelenkcurl (Langhantel) | Seated Palms Up Wrist Curl (Barbell); Wrist Curl (Barbell); Seated Palms Up Wrist Curl (Dumbbell) | lh | fa | 
handgelenkcurl-reverse | Reverse-Handgelenkcurl (Langhantel) | Seated Wrist Extension (Barbell); Reverse Wrist Curl | lh | fa | 
wrist-roller | Wrist Roller | Wrist Roller | so | fa | df
`,
  triceps: `
trizepsdruecken-stange | Trizepsdrücken mit Stange (Kabel) | Triceps Pushdown (Cable - Straight Bar); Tricep Pushdown | ka | tri | 
trizepsdruecken-seil | Trizepsdrücken mit Seil (Kabel) | Triceps Rope Pushdown; Triceps Pushdown (Cable - Rope); Triceps Pushdown | ka | tri | 
trizepsdruecken-v | Trizepsdrücken mit V-Griff (Kabel) | Triceps Pushdown (Cable - V Bar) | ka | tri | 
trizepsdruecken-untergriff | Trizepsdrücken im Untergriff (Kabel) | Reverse Grip Triceps Pushdown (Cable) | ka | tri | 
trizepsdruecken-einarmig | Einarmiges Trizepsdrücken (Kabel) | Single Arm Triceps Pushdown (Cable) | ka | tri | | w | u
trizeps-ueberkopf-seil | Trizepsstrecken über Kopf mit Seil (Kabel) | Triceps Extension (Cable); Overhead Triceps Extension (Cable) | ka | tri | 
trizeps-ueberkopf-kabel-einarmig | Einarmiges Trizepsstrecken über Kopf (Kabel) | Single Arm Overhead Triceps Extension (Cable) | ka | tri | | w | u
trizeps-kabel-ueberkreuz | Trizepsstrecken über Kreuz (Kabel) | Cross Cable Triceps Extension | ka | tri | 
trizeps-ueberkopf-kh | Trizepsstrecken über Kopf (Kurzhantel) | Triceps Extension (Dumbbell); Overhead Triceps Extension (Dumbbell) | kh | tri | 
trizeps-ueberkopf-kh-einarmig | Einarmiges Trizepsstrecken über Kopf (Kurzhantel) | Single Arm Triceps Extension (Dumbbell) | kh | tri | | w | u
trizeps-ueberkopf-sz | Trizepsstrecken über Kopf (SZ-Stange) | Triceps Extension (Barbell); French Press | sz | tri | 
french-press-sz | French Press liegend (SZ-Stange) | Skullcrusher (Barbell); Lying Triceps Extension (Barbell); Skull Crusher | sz | tri | 
french-press-kh | French Press liegend (Kurzhantel) | Skullcrusher (Dumbbell); Lying Triceps Extension (Dumbbell) | kh | tri | 
tate-press | Tate Press (Kurzhantel) | Tate Press (Dumbbell); Tate Press; Elbows Out Extension | kh | tri | 
jm-press | JM Press (Langhantel) | JM Press (Barbell) | lh | tri | ch df
bankdruecken-eng-lh | Enges Bankdrücken (Langhantel) | Bench Press - Close Grip (Barbell); Close Grip Bench Press | lh | tri | ch df
bankdruecken-eng-smith | Enges Bankdrücken (Multipresse) | Bench Press - Close Grip (Smith Machine) | sm | tri | ch df
kickback-kh | Trizeps-Kickback (Kurzhantel) | Triceps Kickback (Dumbbell); Kickback | kh | tri | dr | w | u
kickback-kabel | Trizeps-Kickback (Kabel) | Triceps Kickback (Cable) | ka | tri | dr | w | u
trizeps-maschine | Trizepsstrecken (Maschine) | Triceps Extension (Machine); Triceps Extension | ma | tri | 
dip-maschine | Dip-Maschine sitzend | Seated Dip (Machine); Triceps Dip (Machine); Triceps Press (Machine) | ma | tri | cl df
dips-trizeps | Dips (Trizepsfokus) | Triceps Dip; Bar Dip | kg | tri | cl df | b
dips-trizeps-unterstuetzt | Dips mit Unterstützung (Trizepsfokus) | Triceps Dip (Assisted) | ma | tri | cl df | a
bank-dips | Bank-Dips | Bench Dip | kg | tri | df ch | b
liegestuetz-eng | Enger Liegestütz | Diamond Push Up; Close Grip Push Up | kg | tri | ch df | b
`,
  squat: `
kniebeuge-lh | Kniebeuge (Langhantel) | Squat (Barbell); Back Squat; High Bar Squat | lh | qu gl | add lb ha
kniebeuge-lowbar | Low-Bar-Kniebeuge (Langhantel) | Low Bar Squat (Barbell) | lh | gl qu | add ha lb
kniebeuge-pause | Kniebeuge mit Pause (Langhantel) | Pause Squat (Barbell) | lh | qu gl | add lb
frontkniebeuge | Frontkniebeuge (Langhantel) | Front Squat (Barbell) | lh | qu | gl mb ab
kniebeuge-safety-bar | Kniebeuge (Safety Bar) | Safety Squat Bar Squat; Safety Bar Squat (Barbell); SSB Squat | lh | qu gl | add mb lb
ueberkopfkniebeuge | Überkopfkniebeuge (Langhantel) | Overhead Squat (Barbell); Overhead Squat | lh | qu gl | df tr ab lb
box-squat | Box-Kniebeuge (Langhantel) | Box Squat (Barbell) | lh | gl qu | ha lb
zercher-kniebeuge | Zercher-Kniebeuge (Langhantel) | Zercher Squat (Barbell) | lh | qu gl | ab bi mb
kniebeuge-smith | Kniebeuge (Multipresse) | Squat (Smith Machine) | sm | qu | gl add
hackenschmidt | Hackenschmidt-Kniebeuge (Maschine) | Hack Squat (Machine); Hack Squat | pl | qu | gl add
pendelkniebeuge | Pendel-Kniebeuge (Maschine) | Pendulum Squat (Machine) | pl | qu | gl add
belt-squat | Belt Squat (Maschine) | Belt Squat (Machine) | pl | qu gl | add
goblet-squat | Goblet Squat | Goblet Squat (Kettlebell); Goblet Squat (Dumbbell) | kh | qu gl | add ab
kniebeuge-kh | Kniebeuge (Kurzhantel) | Squat (Dumbbell) | kh | qu gl | add fa
kniebeuge-kg | Kniebeuge (Körpergewicht) | Squat (Bodyweight); Air Squat | kg | qu gl | add | r
sissy-squat | Sissy Squat | Sissy Squat (Bodyweight) | kg | qu | hf | b
reverse-nordic | Reverse Nordic Curl | Reverse Nordic; Reverse Nordic Curl | kg | qu | hf | b
pistol-squat | Pistol Squat | Pistol Squat; Single Leg Squat | kg | qu gl | hf add | b | u
wandsitz | Wandsitz | Wall Sit | kg | qu | gl | t
jump-squat | Jump Squat | Jump Squat | kg | qu gl | ca | r
beinpresse | Beinpresse 45° | Leg Press; Leg Press (Plate Loaded) | pl | qu gl | add ha
beinpresse-horizontal | Beinpresse sitzend (Maschine) | Seated Leg Press (Machine); Horizontal Leg Press | ma | qu gl | add ha
beinpresse-einbeinig | Einbeinige Beinpresse | Single Leg Press; Leg Press (Single Leg) | pl | qu gl | add ha | w | u
beinstrecker | Beinstrecker (Maschine) | Leg Extension (Machine); Leg Extension | ma | qu | 
beinstrecker-einbeinig | Einbeiniger Beinstrecker (Maschine) | Single Leg Extension (Machine) | ma | qu | | w | u
split-squat | Split Squat (Kurzhantel) | Split Squat (Dumbbell) | kh | qu gl | add | w | u
bulgarian-split-squat | Bulgarian Split Squat (Kurzhantel) | Bulgarian Split Squat (Dumbbell); Bulgarian Split Squat | kh | qu gl | add ha | w | u
bulgarian-split-squat-smith | Bulgarian Split Squat (Multipresse) | Bulgarian Split Squat (Smith Machine) | sm | qu gl | add ha | w | u
ausfallschritt-kh | Ausfallschritt (Kurzhantel) | Lunge (Dumbbell); Lunge | kh | qu gl | add ha
ausfallschritt-lh | Ausfallschritt (Langhantel) | Lunge (Barbell) | lh | qu gl | add ha
ausfallschritt-gehend | Gehende Ausfallschritte | Walking Lunge (Dumbbell); Walking Lunge | kh | qu gl | add ha ca
ausfallschritt-rueckwaerts | Rückwärts-Ausfallschritt | Reverse Lunge (Dumbbell); Reverse Lunge | kh | gl qu | add ha
seitlicher-ausfallschritt | Seitlicher Ausfallschritt | Side Lunge; Lateral Lunge; Cossack Squat | kg | add qu | gl | b
step-up | Step-up (Kurzhantel) | Step-up; Step Up (Dumbbell) | kh | qu gl | ha ca | w | u
box-jump | Box Jump | Box Jump | kg | qu gl | ca ha | r
`,
  hinge: `
kreuzheben | Kreuzheben (Langhantel) | Deadlift (Barbell); Conventional Deadlift | lh | gl ha lb | qu tr la fa
sumo-kreuzheben | Sumo-Kreuzheben (Langhantel) | Sumo Deadlift (Barbell); Sumo Deadlift | lh | gl add qu | ha lb tr fa
trapbar-kreuzheben | Kreuzheben (Trap Bar) | Trap Bar Deadlift; Deadlift (Trap Bar); Hex Bar Deadlift | lh | gl qu | ha lb tr fa
rumaenisches-kreuzheben-lh | Rumänisches Kreuzheben (Langhantel) | Romanian Deadlift (Barbell); RDL | lh | ha gl | lb fa
rumaenisches-kreuzheben-kh | Rumänisches Kreuzheben (Kurzhantel) | Romanian Deadlift (Dumbbell) | kh | ha gl | lb fa
rdl-einbeinig | Einbeiniges Rumänisches Kreuzheben | Single Leg Romanian Deadlift (Dumbbell); Single Leg RDL | kh | ha gl | lb abd | w | u
rdl-smith | Rumänisches Kreuzheben (Multipresse) | Romanian Deadlift (Smith Machine) | sm | ha gl | lb
gestrecktes-kreuzheben | Gestrecktes Kreuzheben (Langhantel) | Stiff Leg Deadlift (Barbell); Straight Leg Deadlift | lh | ha | gl lb
rack-pull | Rack Pull (Langhantel) | Rack Pull (Barbell) | lh | gl lb tr | ha mb fa
good-morning | Good Morning (Langhantel) | Good Morning (Barbell) | lh | ha lb | gl
rueckenstrecker | Rückenstrecker 45° | Back Extension; Hyperextension; 45 Degree Back Extension | kg | lb gl | ha | b
rueckenstrecker-maschine | Rückenstrecker (Maschine) | Back Extension (Machine); Lower Back Machine | ma | lb | gl
reverse-hyper | Reverse Hyperextension | Reverse Hyperextension; Reverse Hyper | ma | gl lb | ha
glute-ham-raise | Glute Ham Raise | Glute Ham Raise; GHR | kg | ha | gl lb | b
nordic-curl | Nordic Curl | Nordic Hamstring Curl; Nordic Curl | kg | ha | gl | b
beinbeuger-liegend | Beinbeuger liegend (Maschine) | Lying Leg Curl (Machine); Lying Leg Curl | ma | ha | ca
beinbeuger-sitzend | Beinbeuger sitzend (Maschine) | Seated Leg Curl (Machine); Seated Leg Curl | ma | ha | ca
beinbeuger-stehend | Beinbeuger stehend (Maschine) | Standing Leg Curl (Machine) | ma | ha | ca | w | u
beinbeuger-ball | Beinbeuger mit Gymnastikball | Leg Curl (Stability Ball); Stability Ball Leg Curl | so | ha gl | ca | r
hip-thrust-lh | Hip Thrust (Langhantel) | Hip Thrust (Barbell); Barbell Hip Thrust | lh | gl | ha add
hip-thrust-maschine | Hip Thrust (Maschine) | Hip Thrust (Machine); Glute Drive | pl | gl | ha add
hip-thrust-kg | Hip Thrust (Körpergewicht) | Hip Thrust (Bodyweight) | kg | gl | ha | r
hip-thrust-einbeinig | Einbeiniger Hip Thrust | Single Leg Hip Thrust | kg | gl | ha | b | u
glute-bridge-lh | Glute Bridge (Langhantel) | Glute Bridge (Barbell) | lh | gl | ha
pull-through | Cable Pull Through | Cable Pull Through; Pull Through | ka | gl ha | lb
glute-kickback-kabel | Glute Kickback (Kabel) | Cable Kickback; Glute Kickback (Cable) | ka | gl | ha | w | u
glute-kickback-maschine | Glute Kickback (Maschine) | Glute Kickback (Machine) | ma | gl | ha | w | u
abduktoren-maschine | Abduktoren (Maschine) | Hip Abductor (Machine); Hip Abduction (Machine) | ma | abd gl | 
adduktoren-maschine | Adduktoren (Maschine) | Hip Adductor (Machine); Hip Adduction (Machine) | ma | add | 
abduktion-kabel | Hüftabduktion (Kabel) | Hip Abduction (Cable) | ka | abd | gl | w | u
adduktion-kabel | Hüftadduktion (Kabel) | Hip Adduction (Cable) | ka | add | | w | u
frog-pump | Frog Pump | Frog Pumps (Dumbbell); Frog Pump | kh | gl | add | b
kettlebell-swing | Kettlebell Swing | Kettlebell Swing | kb | gl ha | lb qu | w | whole
`,
  core: `
wadenheben-stehend-maschine | Wadenheben stehend (Maschine) | Standing Calf Raise (Machine); Calf Raise | ma | ca | 
wadenheben-smith | Wadenheben stehend (Multipresse) | Standing Calf Raise (Smith Machine) | sm | ca | 
wadenheben-kh | Einbeiniges Wadenheben (Kurzhantel) | Standing Calf Raise (Dumbbell); Single Leg Calf Raise (Dumbbell) | kh | ca | | w | u
wadenheben-kg | Einbeiniges Wadenheben (Körpergewicht) | Standing Calf Raise (Bodyweight); Single Leg Standing Calf Raise | kg | ca | | r | u
wadenheben-sitzend-maschine | Wadenheben sitzend (Maschine) | Seated Calf Raise (Machine) | ma | ca | 
wadenheben-sitzend-scheiben | Wadenheben sitzend (Scheiben) | Seated Calf Raise (Plate Loaded); Seated Calf Raise | pl | ca | 
wadenheben-beinpresse | Wadendrücken an der Beinpresse | Calf Press on Leg Press; Calf Press (Machine) | pl | ca | 
wadenheben-esel | Eselswadenheben (Maschine) | Donkey Calf Raise (Machine); Donkey Calf Raise | ma | ca | 
tibialis-raise | Tibialis Raise | Tibialis Raise | kg | ti | | r
crunch | Crunch | Crunch; Crunches | kg | ab | ob | b
crunch-kabel | Crunch kniend (Kabel) | Cable Crunch; Kneeling Cable Crunch | ka | ab | ob
crunch-maschine | Crunch (Maschine) | Crunch (Machine); Ab Crunch Machine | ma | ab | ob
crunch-negativbank | Crunch auf der Negativbank | Decline Crunch; Decline Sit Up | kg | ab | hf | b
crunch-ball | Crunch auf dem Gymnastikball | Crunch (Stability Ball) | so | ab | ob | b
reverse-crunch | Reverse Crunch | Reverse Crunch | kg | ab | hf ob | r
bicycle-crunch | Fahrrad-Crunch | Bicycle Crunch | kg | ab ob | hf | r
sit-up | Sit-up | Sit Up | kg | ab | hf | b
v-up | V-Up | V Up; Jackknife Sit Up | kg | ab | hf | r
beinheben-haengend | Beinheben hängend | Hanging Leg Raise | kg | ab hf | ob fa | b
knieheben-haengend | Knieheben hängend | Hanging Knee Raise | kg | ab | hf ob fa | b
knieheben-stuetz | Knieheben im Unterarmstütz | Knee Raise (Captain's Chair); Captain's Chair Leg Raise | kg | ab | hf ob | b
beinheben-liegend | Beinheben liegend | Lying Leg Raise; Leg Raise | kg | ab hf | | r
toes-to-bar | Toes to Bar | Toes To Bar | kg | ab hf | la fa | r
flutter-kicks | Flutter Kicks | Flutter Kicks | kg | ab hf | | t
ab-wheel | Ab Wheel | Ab Wheel; Ab Wheel Rollout | so | ab | la se | r
dragon-flag | Dragon Flag | Dragon Flag | kg | ab | hf la | r
plank | Unterarmstütz | Plank; Front Plank | kg | ab | ob se gl | t
side-plank | Seitstütz | Side Plank | kg | ob | abd ab | t | u
copenhagen-plank | Copenhagen Plank | Copenhagen Plank | kg | add | ob | t | u
hollow-hold | Hollow Hold | Hollow Hold | kg | ab | hf | t
l-sit | L-Sit | L-Sit | kg | ab hf | tri qu | t
mountain-climber | Mountain Climber | Mountain Climber | kg | ab | hf df se | r
russian-twist | Russian Twist | Russian Twist | so | ob | ab hf | b
pallof-press | Pallof Press (Kabel) | Pallof Press (Cable); Pallof Press | ka | ob ab | | w | u
woodchopper | Holzhacker (Kabel) | Cable Twist; Woodchopper; Cable Woodchop | ka | ob | ab | w | u
rumpfrotation-maschine | Rumpfrotation (Maschine) | Torso Rotation (Machine); Torso Rotation | ma | ob | ab
seitbeugen-kh | Seitbeugen (Kurzhantel) | Side Bend (Dumbbell) | kh | ob | lb | w | u
`,
  reha: `
bird-dog | Bird Dog | bird dog; Bird Dog | kg | lb gl | ab dr | r | reha
dead-bug | Dead Bug | Dead Bug | kg | ab | hf | r | reha
glute-bridge | Glute Bridge | glute bridge; Glute Bridge; Beckenheben | kg | gl | ha | r | reha
glute-bridge-einbeinig | Einbeinige Glute Bridge | Single Leg Glute Bridge | kg | gl | ha abd | r | reha u
mcgill-curl-up | McGill Curl-up | McGill Curl Up; Curl Up | kg | ab | | r | reha
superman | Superman | Superman | kg | lb | gl dr | r | reha
side-plank-knie | Seitstütz auf den Knien | Side Plank (Knees); Modified Side Plank | kg | ob | abd | t | reha u
cat-cow | Katze-Kuh | Cat Cow | kg | lb | ab mb | r | reha
mckenzie-press-up | Press-up in Bauchlage | McKenzie Press Up; Cobra Stretch; Prone Press Up | kg | lb | ab | r | reha
clamshell | Muschel (Clamshell) | Clamshell; Clamshell (Band) | ba | abd | gl | r | reha u
abduktion-seitlage | Beinheben in Seitlage | Side Lying Hip Abduction; Side Lying Leg Raise | kg | abd | gl | r | reha u
monster-walk | Seitliches Gehen mit Band | Lateral Band Walk; Monster Walk | ba | abd | gl | r | reha
step-down | Step-down | Step Down; Eccentric Step Down | kg | qu gl | abd | r | reha u
einbeinstand | Einbeinstand | Single Leg Balance; Single Leg Stand | kg | ca abd | gl ti | t | reha u
band-pull-apart | Band Pull-Apart | Band Pull Apart; Pull Apart (Band) | ba | dr mb | ro | r | reha
aussenrotation-kabel | Außenrotation (Kabel) | External Rotation (Cable); Cable External Rotation | ka | ro | dr | w | reha u
aussenrotation-band | Außenrotation (Band) | External Rotation (Band) | ba | ro | dr | r | reha
aussenrotation-seitlage | Außenrotation in Seitlage (Kurzhantel) | Side Lying External Rotation (Dumbbell) | kh | ro | dr | w | reha u
innenrotation-kabel | Innenrotation (Kabel) | Internal Rotation (Cable); Cable Internal Rotation | ka | ro | ch | w | reha u
scapula-liegestuetz | Scapula-Liegestütz | Scapula Push Up; Serratus Push Up | kg | se | ch | r | reha
wall-slide | Wall Slide | Wall Slide; Wall Angel | kg | tr se | dr ro | r | reha
ytw-raise | Y-T-W in Bauchlage | Prone YTW Raise; Y-T-W Raise | kg | tr mb dr | ro | r | reha
schulterkreisen-stab | Schulterkreisen mit Stab | Shoulder Dislocates; Shoulder Pass Through | so | ro | df ch | r | reha
chin-tuck | Kinn zurückziehen | Chin Tuck | kg | ne | | r | reha
nacken-flexion | Nackenbeugen (Scheibe) | Neck Curl (Plate); Lying Neck Curl (Weighted) | so | ne | | w
nacken-extension | Nackenstrecken (Scheibe) | Neck Extension (Plate); Lying Neck Extension (Weighted) | so | ne | tr | w
hueftbeuger-dehnung | Hüftbeuger-Dehnung | Half Kneeling Hip Flexor Stretch; Hip Flexor Stretch | kg | hf | qu | t | reha u
couch-stretch | Couch Stretch | Couch Stretch | kg | hf qu | | t | reha u
beinbeuger-dehnung | Beinbeuger-Dehnung | Hamstring Stretch; Supine Hamstring Stretch | kg | ha | ca | t | reha u
piriformis-dehnung | Gesäßdehnung (Figure 4) | Figure Four Stretch; Piriformis Stretch | kg | gl | abd | t | reha u
hip-switch | 90/90 Hip Switch | 90/90 Hip Switch; Shin Box | kg | gl abd | add | r | reha
worlds-greatest-stretch | World's Greatest Stretch | World's Greatest Stretch | kg | hf add | mb gl | r | reha u
tiefe-hocke | Tiefe Hocke halten | Deep Squat Hold | kg | add | ca gl | t | reha
open-book | BWS-Rotation (Open Book) | Open Book; Thoracic Rotation | kg | mb | ch ob | r | reha u
bws-streckung-rolle | BWS-Streckung auf der Rolle | Thoracic Extension (Foam Roller) | so | mb | | r | reha
kindhaltung | Kindhaltung | Child's Pose | kg | la lb | gl | t | reha
brustdehnung | Brustdehnung am Türrahmen | Doorway Chest Stretch; Pec Stretch | kg | ch | df | t | reha
wadendehnung | Wadendehnung an der Wand | Calf Stretch; Wall Calf Stretch | kg | ca | | t | reha u
`,
  whole: `
power-clean | Umsetzen (Langhantel) | Power Clean (Barbell); Clean (Barbell); Power Clean | lh | gl ha qu | tr df lb | w | whole
reissen-lh | Reißen (Langhantel) | Snatch (Barbell); Snatch; Power Snatch (Barbell) | lh | gl qu ha | tr ds df lb | w | whole
thruster | Thruster (Langhantel) | Thruster (Barbell); Thruster | lh | qu df | gl tri ds | w | whole
clean-press-kh | Clean and Press (Kurzhantel) | Clean and Press (Dumbbell) | kh | df gl | qu ha tr tri | w | whole
turkish-get-up | Turkish Get-up (Kettlebell) | Turkish Get Up; Turkish Get Up (Kettlebell) | kb | ab df | gl ob qu tri | w | whole u
burpee | Burpee | Burpee | kg | qu ch | tri df ab gl | r | whole
farmers-walk | Farmers Walk | Farmer's Walk; Farmers Walk; Farmer's Carry | kh | fa tr | ab ob ca | dw | whole
suitcase-carry | Suitcase Carry | Suitcase Carry | kh | ob fa | tr abd | dw | whole u
schlitten-schieben | Schlitten schieben | Sled Push; Prowler Push | so | qu gl | ca ha | dw | whole
battle-ropes | Battle Ropes | Battle Ropes | so | df ab | fa ds | t | whole
med-ball-slam | Medizinball-Slam | Ball Slams; Medicine Ball Slam | so | ab la | df gl | r | whole
laufband | Laufband | Running (Treadmill); Treadmill; Running | ma | qu ca | ha gl | d | cardio
gehen-steigung | Gehen mit Steigung (Laufband) | Incline Walk (Treadmill); Walking; Hiking | ma | gl ca | ha qu | d | cardio
radergometer | Radergometer | Cycling (Indoor); Stationary Bike; Cycling; Spinning | ma | qu | gl ca ha | d | cardio
crosstrainer | Crosstrainer | Elliptical Machine; Elliptical | ma | qu gl | ha ca | d | cardio
ruderergometer | Ruderergometer | Rowing (Machine); Rowing Machine; Rowing | ma | mb qu | la ha gl bi | d | cardio
treppensteiger | Treppensteiger | Climbing Stairs (Machine); Stairmaster; Stair Climber | ma | gl qu | ca ha | d | cardio
air-bike | Air Bike | Air Bike; Assault Bike | ma | qu | df tri gl | d | cardio
ski-ergometer | Ski-Ergometer | SkiErg; Ski Erg | ma | la tri | ab gl | d | cardio
seilspringen | Seilspringen | Jump Rope; Skipping | so | ca | qu fa | t | cardio
jumping-jack | Hampelmann | Jumping Jack | kg | ca ds | abd add | r | cardio
`,
};

const M = {
  ch: 'chest', cu: 'chestUpper', cl: 'chestLower', df: 'shouldersFront', ds: 'shouldersSide', dr: 'shouldersRear', bi: 'biceps', tri: 'triceps', fa: 'forearms',
  tr: 'traps', mb: 'midback', la: 'lats', lb: 'lowerback', ro: 'rotator', ab: 'abs', ob: 'obliques', se: 'serratus', hf: 'hipflexors', gl: 'glutes', abd: 'abductors',
  add: 'adductors', qu: 'quads', ha: 'hamstrings', ca: 'calves', ti: 'tibialis', ne: 'neck',
};
const list = (s, map) => (s || '').split(/\s+/).filter(Boolean).map((x) => { if (!map[x]) throw new Error('unknown code ' + x); return map[x]; });

export const MUSCLES = {
  chest: 'Brust', chestUpper: 'Obere Brust', chestLower: 'Untere Brust', shouldersFront: 'Vordere Schulter', shouldersSide: 'Seitliche Schulter', shouldersRear: 'Hintere Schulter',
  biceps: 'Bizeps', triceps: 'Trizeps', forearms: 'Unterarme', traps: 'Nacken und Trapez', midback: 'Oberer Rücken', lats: 'Latissimus', lowerback: 'Unterer Rücken', rotator: 'Rotatorenmanschette',
  abs: 'Bauch', obliques: 'Seitliche Bauchmuskeln', serratus: 'Serratus', hipflexors: 'Hüftbeuger', glutes: 'Gesäß', abductors: 'Abduktoren', adductors: 'Adduktoren',
  quads: 'Quadrizeps', hamstrings: 'Beinbeuger', calves: 'Waden', tibialis: 'Schienbein', neck: 'Hals',
};
export const GEAR = { lh: 'Langhantel', sz: 'SZ-Stange', kh: 'Kurzhantel', kb: 'Kettlebell', ka: 'Kabel', ma: 'Maschine', pl: 'Scheibenmaschine', sm: 'Multipresse', kg: 'Körpergewicht', ba: 'Band', so: 'Sonstiges' };
/** Body part filter: label and the muscles that count as "belongs here". */
export const PARTS = [
  ['brust', 'Brust', ['chest', 'chestUpper', 'chestLower', 'serratus']],
  ['ruecken', 'Rücken', ['lats', 'midback', 'traps', 'lowerback']],
  ['schultern', 'Schultern', ['shouldersFront', 'shouldersSide', 'shouldersRear', 'rotator']],
  ['bizeps', 'Bizeps', ['biceps']],
  ['trizeps', 'Trizeps', ['triceps']],
  ['unterarme', 'Unterarme', ['forearms']],
  ['quadrizeps', 'Quadrizeps', ['quads', 'adductors']],
  ['beinbeuger', 'Beinbeuger', ['hamstrings']],
  ['gesaess', 'Gesäß', ['glutes', 'abductors', 'adductors']],
  ['waden', 'Waden', ['calves', 'tibialis']],
  ['bauch', 'Bauch', ['abs', 'obliques', 'hipflexors']],
  ['nacken', 'Nacken', ['neck', 'traps']],
];
const KIND = { lh: 1.25, sz: 1.25, kh: 1, kb: 2, ka: 1.25, ma: 2.5, pl: 1.25, sm: 1.25 };

export const EXERCISES = Object.entries(RAW).flatMap(([group, text]) => text.trim().split('\n').map((line) => {
  const [id, name, en, gear, primary, secondary, kind, flags] = line.split('|').map((s) => s.trim());
  const f = (flags || '').split(/\s+/).filter(Boolean);
  const names = en.split(';').map((s) => s.trim());
  return { id, group, name, en: names.find((n) => /^[A-Z0-9]/.test(n)) || names[0], names, gear, primary: list(primary, M), secondary: list(secondary, M), kind: kind || 'w', uni: f.includes('u'), tag: f.find((x) => x !== 'u') || null, step: KIND[gear] || 1.25 };
}));
export const BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

/** Muscle levels for the figure: 1 primary, 0.45 secondary. */
export function levels(e) {
  const o = {};
  for (const m of e.secondary) o[m] = 0.45;
  for (const m of e.primary) o[m] = 1;
  return o;
}
