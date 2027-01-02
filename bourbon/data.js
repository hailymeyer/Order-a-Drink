/* The Rickhouse Blind — Haily vs. Ryan ("12 Days of Christmas" Lineup)
   2 Flights of 6: Flight I (Pours #1–#6) & Flight II (Pours #7–#12) */

window.RICKHOUSE_DATA = (function () {
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyCc67mw8-POfYdeazLQvY7hIqMetNm-Nt0",
    authDomain: "basement-bar-56d72.firebaseapp.com",
    databaseURL: "https://basement-bar-56d72-default-rtdb.firebaseio.com",
    projectId: "basement-bar-56d72",
    storageBucket: "basement-bar-56d72.firebasestorage.app",
    messagingSenderId: "580270829614",
    appId: "1:580270829614:web:9677efc88b1ddc57b06fbf"
  };

  const SESSION_PATH = "bourbon/tasting_12days_v1";

  const PLAYERS = {
    haily: {
      id: "haily",
      name: "Haily",
      img: "images/haily-portrait.jpg",
      tagline: "Flannel & Firewater"
    },
    ryan: {
      id: "ryan",
      name: "Ryan",
      img: "images/ryan-portrait.jpg",
      tagline: "Henley & High Proof"
    }
  };

  const JUDGE = {
    id: "tyler",
    name: "Tyler",
    role: "The Judge",
    img: "images/tyler-portrait.jpg",
    tagline: "Pour Master · Live Answer Key & Admin"
  };

  const OPTIONS = {
    proofRange: [
      { id: "under100", label: "Under 100", sub: "< 100 proof" },
      { id: "exact100", label: "100 Proof", sub: "BiB / 100" },
      { id: "over100", label: "Over 100", sub: "> 100 proof" }
    ],
    mashbill: [
      { id: "low_rye", label: "Low-Rye Bourbon", sub: "Classic ≤ 17% rye" },
      { id: "high_rye", label: "High-Rye Bourbon", sub: "Spicy 18–36% rye" },
      { id: "rye", label: "Rye Whiskey", sub: "51%+ rye mash" },
      { id: "wheated", label: "Wheated Bourbon", sub: "Soft wheat grain" }
    ],
    age: [
      { id: "nas", label: "NAS", sub: "No age statement" },
      { id: "young", label: "2–5 Years", sub: "Young craft" },
      { id: "mid", label: "6–10 Years", sub: "Mid-aged oak" },
      { id: "ultra", label: "15+ Years", sub: "Ultra-aged oak" }
    ],
    finish: [
      { id: "oak", label: "Classic Charred Oak", sub: "Unfinished" },
      { id: "charcoal", label: "Charcoal Filtered", sub: "Mellowed" },
      { id: "sherry", label: "Sherry / Wine Cask", sub: "PX / Wine finish" },
      { id: "toasted", label: "Toasted / Double Oak", sub: "Secondary oak" }
    ],
    price: [
      { id: "under50", label: "Under $50", sub: "$40 – $45" },
      { id: "50_75", label: "$50 – $75", sub: "Mid shelf" },
      { id: "80_120", label: "$80 – $120", sub: "Top shelf" },
      { id: "200plus", label: "$200+ Unicorn", sub: "Heavy hitter" }
    ]
  };

  const SCORING = {
    proofRange: 2,
    exactProofClose: 2,   // within ±5 proof
    exactProofBullseye: 4, // within ±1.5 proof
    mashbill: 2,
    age: 2,
    finish: 2,
    price: 2,
    hintPenalty: -1,
    flightMatch: 3,
    flightSweepBonus: 3
  };

  const FLIGHTS = [
    {
      id: 1,
      roman: "I",
      title: "Flight I — The Kentucky & Craft Showdown",
      subtitle: "Session 1 · Pours #1–#6 (All Bourbons)",
      pourIds: [1, 2, 3, 4, 5, 6],
      // Deterministic shuffled candidate bottle order for the Flight I Matching Game
      shuffledBottleIds: ["b4", "b5", "b1", "b6", "b3", "b2"]
    },
    {
      id: 2,
      roman: "II",
      title: "Flight II — Heavy Hitters & Rye Riot",
      subtitle: "Session 2 · Pours #7–#12 (Aged Bourbons & Wild Ryes)",
      pourIds: [7, 8, 9, 10, 11, 12],
      // Deterministic shuffled candidate bottle order for the Flight II Matching Game
      shuffledBottleIds: ["b11", "b7", "b12", "b9", "b8", "b10"]
    }
  ];

  const POURS = [
    {
      id: 1,
      bottleId: "b1",
      flight: 1,
      dayLabel: "Pour #1",
      name: "Kentucky Vintage",
      tags: "Strt · SmB · Blnd",
      distillery: "Willett Distillery, Bardstown, KY (KBD)",
      proof: 90,
      proofDisplay: "90 proof",
      proofRange: "under100",
      mashbill: "low_rye",
      mashbillDetail: "Blend: 85% (72% Corn / 13% Rye / 15% Barley) + 15% (79% Corn / 7% Rye / 14% Barley)",
      age: "nas",
      ageDetail: "NAS (Rumored nearly 10 yrs)",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Original Sour Mash",
      price: "under50",
      retailPrice: 40,
      secondaryPrice: 60,
      batchInfo: "DSP-KY-78 · Batch QBC #22-67 (67th Batch of 2022)",
      lore: "Label notes: \"...allowed to age long beyond that of any ordinary Bourbon...\" · \"Original Sour Mash\"",
      tastingNotes: {
        source: "breakingbourbon",
        nose: "A good amount of alcohol at first, then caramel takes over completely with subtle corn, rye, and decent oak.",
        palate: "Medium-bodied with a warm buttery smooth texture; surprising alcohol pop on first sip.",
        finish: "Smokey and oaky with more weight than many in its price range and manageable heat for 90 proof."
      },
      hints: [
        "Tasting Note: Caramel takes over the nose; warm buttery smooth palate; smokey, oaky finish that drinks heavier than its proof.",
        "Distillery Lore: Bottled in Bardstown, KY (DSP-KY-78) as an \"Original Sour Mash\" rumored to be aged nearly 10 years.",
        "Spec Clue: A blend of two low-rye bourbon mashbills (averaging ~12% rye), under 100 proof at $40 retail."
      ]
    },
    {
      id: 2,
      bottleId: "b2",
      flight: 1,
      dayLabel: "Pour #2",
      name: "Johnny Drum: Private Stock",
      tags: "Strt · SmB · Blnd",
      distillery: "Willett Distillery, Bardstown, KY (KBD)",
      proof: 101,
      proofDisplay: "101 proof",
      proofRange: "over100",
      mashbill: "high_rye",
      mashbillDetail: "Blend: 65% (72/13/15) + 35% (52% Corn / 38% Rye / 10% Barley) · ~22% rye",
      age: "nas",
      ageDetail: "NAS",
      finish: "charcoal",
      finishDetail: "Charcoal Filtered (\"Every drop charcoal filtered\")",
      price: "under50",
      retailPrice: 45,
      secondaryPrice: 60,
      batchInfo: "Developed by Thompson Willett in the 1960s",
      lore: "Legend tells of a Civil War drummer boy (1861) who returned to Kentucky to turn his excess corn crop into bourbon. \"Old Fashioned Sour Mash Bourbon.\"",
      tastingNotes: {
        source: "thebourbonculture",
        nose: "Vanilla custard, red berries, caramel-drizzled French toast, ripe apples, melted white chocolate; very botanical.",
        palate: "Nice oily mouthfeel; almond meal, apple dumplings, cinnamon, cardamom, and fresh oak wood.",
        finish: "Sweet mint, pine, baked apples, cinnamon, and tobacco leaf—reminds the reviewer of a rye whiskey."
      },
      hints: [
        "Tasting Note: Botanical nose of vanilla custard, red berries & French toast; oily palate of apple dumplings & cardamom; minty rye-like finish.",
        "Distillery Lore: Developed in Bardstown in the 1960s and named after a Civil War drummer boy—and the label says \"Every drop charcoal filtered.\"",
        "Spec Clue: Blends 65% classic bourbon with 35% high-rye bourbon (~22% rye overall), just over 100 proof ($45 retail)."
      ]
    },
    {
      id: 3,
      bottleId: "b3",
      flight: 1,
      dayLabel: "Pour #3",
      name: "Old Bardstown, Estate Bottled",
      tags: "Strt",
      distillery: "Old Bardstown Distilling Co. / Willett Distillery, Bardstown, KY",
      proof: 101,
      proofDisplay: "101 proof",
      proofRange: "over100",
      mashbill: "low_rye",
      mashbillDetail: "72% Corn · 13% Rye · 15% Malted Barley",
      age: "nas",
      ageDetail: "NAS",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Old Time Sour Mash",
      price: "under50",
      retailPrice: 40,
      secondaryPrice: 60,
      batchInfo: "The inaugural Willett Family Bourbon · \"Fifth Generation of Distillers\"",
      lore: "FUN FACT: Tasted at the club's very 1st Tasting (12/22/2016)! Named after famed Calumet Farms racehorse Old Bardstown (18 firsts, 7 seconds, 1 third).",
      tastingNotes: {
        source: "thescotchnoob",
        nose: "Dry leather, sage, musty hay, shoe polish, fresh turned earth, raw walnuts, with a gentle sweet undercurrent of creamed corn and toffee.",
        palate: "Medium-bodied with powerful tongue burn for 101 proof; tannic, mouth-drying, oaky, leather and boot polish.",
        finish: "On the short side; corn sweetness overbalanced by heavy oak, unsweetened almond butter, tree sap, and a ghost of menthol."
      },
      hints: [
        "Tasting Note: Dry earthy nose of leather, sage, walnuts & creamed corn; tannic mouth-drying oak palate; short finish with a ghost of menthol.",
        "Club Lore: The inaugural Willett Family bourbon—named after a famed Calumet Farms racehorse—and poured at the very 1st Tasting on 12/22/2016.",
        "Spec Clue: Single traditional bourbon mashbill (72% Corn / 13% Rye / 15% Barley), just over 100 proof at $40 retail."
      ]
    },
    {
      id: 4,
      bottleId: "b4",
      flight: 1,
      dayLabel: "Pour #4",
      name: "Pure Kentucky XO",
      tags: "SmB · Strt · Blnd",
      distillery: "Willett Distillery, Bardstown, KY (KBD)",
      proof: 107,
      proofDisplay: "107 proof",
      proofRange: "over100",
      mashbill: "low_rye",
      mashbillDetail: "Blend: 85% (72/13/15) + 15% (52/38/10) · ~16.75% rye",
      age: "nas",
      ageDetail: "NAS",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Small Batch Bourbon XO",
      price: "under50",
      retailPrice: 40,
      secondaryPrice: 50,
      batchInfo: "DSP-KY-78 · Batch QBC #23-51 (51st Batch of 2023)",
      lore: "Labeled \"Small Batch Bourbon XO\" from Kentucky Bourbon Distillers (Willett) in Bardstown.",
      tastingNotes: {
        source: "bourbonguy",
        nose: "Caramel, nougat, cinnamon, clove, mint, and a nutty note.",
        palate: "Nice heat expected from 107 proof with a thick, chewy mouthfeel; caramel, cinnamon, clove, pepper, and mint.",
        finish: "Warm and long with lingering nougat, baking spices, and nuttiness."
      },
      hints: [
        "Tasting Note: Caramel, nougat, cinnamon, clove & mint; thick chewy mouthfeel with noticeable heat; warm long nutty baking-spice finish.",
        "Distillery Lore: A Bardstown, KY (DSP-KY-78) small-batch bourbon bearing \"XO\" on the bottle (51st Batch of 2023).",
        "Spec Clue: The highest-proof pour in Flight I (above 105 proof), mostly low-rye bourbon blended with a splash of high-rye, $40 retail."
      ]
    },
    {
      id: 5,
      bottleId: "b5",
      flight: 1,
      dayLabel: "Pour #5",
      name: "Still Austin \"The Musician\"",
      tags: "Strt · SmB · Blnd",
      distillery: "Still Austin Whiskey Company, Manor, TX",
      proof: 98.4,
      proofDisplay: "98.4 proof",
      proofRange: "under100",
      mashbill: "high_rye",
      mashbillDetail: "70% non-GMO White Corn · 25% Elbon Rye · 5% Wildfire Malted Barley",
      age: "young",
      ageDetail: "Aged at least 2 years",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Grain-to-Glass TX Craft",
      price: "under50",
      retailPrice: 40,
      secondaryPrice: 40,
      batchInfo: "Grain-to-glass craft bourbon from Austin / Manor, TX",
      lore: "\"This is more than just distilled corn, rye, and barley. This is music in a bottle.\" — Still Austin",
      tastingNotes: {
        source: "breakingbourbon",
        nose: "Cinnamon, light citrus, pine, and brown sugar.",
        palate: "Cinnamon, maple sugar candy, caramel chews, and light body.",
        finish: "Spice intensifies with caramel, seasoned oak, and medium length."
      },
      hints: [
        "Tasting Note: Cinnamon, light citrus, pine & brown sugar nose; maple sugar candy & caramel chews on a lighter body; spicy seasoned-oak finish.",
        "Distillery Lore: Not from Kentucky! Grain-to-glass craft bourbon from Manor, Texas that describes itself as \"music in a bottle.\"",
        "Spec Clue: Aged at least 2 years with a 25% Elbon Rye mashbill, bottled just under 100 proof ($40 retail)."
      ]
    },
    {
      id: 6,
      bottleId: "b6",
      flight: 1,
      dayLabel: "Pour #6",
      name: "Colonel E.H. Taylor Small Batch",
      tags: "SmB · BiB · Strt",
      distillery: "Old Fashioned Copper (O.F.C.) / Buffalo Trace Distillery, Frankfort, KY",
      proof: 100,
      proofDisplay: "100 proof (BiB)",
      proofRange: "exact100",
      mashbill: "low_rye",
      mashbillDetail: "Buffalo Trace Low-Rye Mashbill #1 (~≤10% Rye)",
      age: "nas",
      ageDetail: "NAS (Bottled-in-Bond · 4+ yrs)",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Bottled-in-Bond",
      price: "50_75",
      retailPrice: 50,
      secondaryPrice: 100,
      batchInfo: "\"LET THE LABEL TELL THE TRUTH\" · Bottled-in-Bond Act of 1897",
      lore: "FUN FACT: Also tasted at the club's very 1st Tasting (12/22/2016)! Named for Col. Edmund Haynes Taylor Jr., \"Father of the Modern Bourbon Industry.\"",
      tastingNotes: {
        source: "bourbongents",
        nose: "An awesome explosion of baked toffee apples, cherries, cinnamon, and caramel.",
        palate: "Great warmth on first sip; lots of oak, chocolate, vanilla, and butterscotch with balanced back-end spice.",
        finish: "A rich oaky and creamy vanilla finish."
      },
      hints: [
        "Tasting Note: Explosion of baked toffee apples, cherries & caramel; oak, chocolate, vanilla & butterscotch palate; creamy vanilla finish.",
        "Club Lore: From Frankfort, KY (historic O.F.C. Distillery)—honors the \"Father of the Modern Bourbon Industry\" and was poured at the 1st Tasting (12/22/2016).",
        "Spec Clue: Classic low-rye Bottled-in-Bond at exact 100 proof, $50 retail ($100 secondary)."
      ]
    },
    {
      id: 7,
      bottleId: "b7",
      flight: 2,
      dayLabel: "Pour #7",
      name: "Sam Houston 15yr",
      tags: "NCF · SmB · Strt",
      distillery: "Distilled at Barton 1792 (Bardstown, KY) · Bottled in Bowling Green, KY",
      proof: 103,
      proofDisplay: "103 proof",
      proofRange: "over100",
      mashbill: "high_rye",
      mashbillDetail: "74% Corn · 18% Rye · 8% Malted Barley",
      age: "ultra",
      ageDetail: "15 yrs 6 mos (Barreled 04.2006)",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Non-Chill Filtered",
      price: "80_120",
      retailPrice: 100,
      secondaryPrice: 200,
      batchInfo: "Barreled 04.2006 · Bottle 376 of 516 · Western Spirits",
      lore: "Distilled and aged over 15.5 years at Barton 1792 in Bardstown, KY and bottled non-chill filtered in small batches by state.",
      tastingNotes: {
        source: "thebourbonculture",
        nose: "Delicate perfumed nose with cherries, vanilla flan with caramel, and orange peel.",
        palate: "Blueberry & raspberry fruit with lemon/orange citrus, brown sugar, caramel, licorice, fennel seed, leather, and seasoned oak.",
        finish: "Aged oak and leather balanced with orange, lemon & cherry, peppermint sting, and lingering vanilla buttercream."
      },
      hints: [
        "Tasting Note: Delicate perfumed cherry & vanilla flan nose; berry, citrus, licorice & seasoned oak palate; leather & vanilla buttercream finish.",
        "Distillery Lore: Distilled & aged at Barton 1792 in Bardstown, KY—barreled way back in April 2006 (Bottle 376 of 516, non-chill filtered).",
        "Spec Clue: Ultra-aged (15+ years) high-rye bourbon (74/18/8) just over 100 proof, $100 retail / $200 secondary."
      ]
    },
    {
      id: 8,
      bottleId: "b8",
      flight: 2,
      dayLabel: "Pour #8",
      name: "Tumbling Dice 6yr (\"ALL IN\" Barrel Pick)",
      tags: "BP · SiB · Strt · NCF",
      distillery: "Distilled at MGP (Lawrenceburg, IN) · Bottled by Proof & Wood (Stanford, KY)",
      proof: 112.18,
      proofDisplay: "112.18 proof (BP)",
      proofRange: "over100",
      mashbill: "high_rye",
      mashbillDetail: "MGP High-Rye: 60% Corn · 36% Rye · 4% Malted Barley",
      age: "mid",
      ageDetail: "6 yrs (Barreled 5.3.2015 · Bottled 8.12.2021)",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Single Barrel, Barrel Proof, NCF",
      price: "50_75",
      retailPrice: 50,
      secondaryPrice: 100,
      batchInfo: "Famous Wine & Spirits \"ALL IN\" Single Barrel Pick",
      lore: "Distilled in Lawrenceburg, IN using MGP's famed 36% high-rye bourbon recipe and selected as a store barrel pick.",
      tastingNotes: {
        source: "reddit",
        nose: "Cinnamon swirl French toast, rich oak, and a punch of ethanol—surprisingly complex oak for 6 years.",
        palate: "Rich oak, cinnamon spice, chewy sweetness, light brown sugar, yeasty sticky-bun dessert vibe; drinks hot like ~120 proof.",
        finish: "Builds nicely with extra spice and a lovely shortbread / biscuit vibe."
      },
      hints: [
        "Tasting Note: Cinnamon swirl French toast & rich oak nose; chewy brown sugar sticky-bun dessert palate that drinks hot; shortbread biscuit finish.",
        "Distillery Lore: A Famous Wine & Spirits \"ALL IN\" single-barrel store pick distilled at MGP in Lawrenceburg, Indiana.",
        "Spec Clue: Age-stated 6-year barrel-proof bourbon using MGP's 36% high-rye mashbill, over 110 proof ($50 retail)."
      ]
    },
    {
      id: 9,
      bottleId: "b9",
      flight: 2,
      dayLabel: "Pour #9",
      name: "SirDavis Rye Whisky",
      tags: "Strt · Blnd",
      distillery: "Davis Hogue Distilling Co., Houston, TX (Distilled in IN / MGP)",
      proof: 88,
      proofDisplay: "88 proof",
      proofRange: "under100",
      mashbill: "rye",
      mashbillDetail: "MGP Rye: 51% Rye · 49% Malted Barley",
      age: "nas",
      ageDetail: "NAS (First released 8.20.2024)",
      finish: "sherry",
      finishDetail: "Finished in Pedro Ximenez (PX) Sherry Casks",
      price: "80_120",
      retailPrice: 90,
      secondaryPrice: 100,
      batchInfo: "Beyoncé Knowles-Carter × Moët Hennessy × Dr. Bill Lumsden",
      lore: "Created by Beyoncé Knowles-Carter with Moët Hennessy & Dr. Bill Lumsden, named after her great-grandfather Davis Hogue who distilled moonshine during Prohibition.",
      tastingNotes: {
        source: "vinepair",
        nose: "Cereal grain, nutmeg, mandarin orange slices in syrup, dried citrus peel, red grape mash, toasted oak, cinnamon, and sawgrass.",
        palate: "Light & oak-forward at first, then spice & fruit plus roasted peanuts / creamy peanut butter, orange oil, dark chocolate, blackcurrants & dark grapes.",
        finish: "Lengthy and tannic rye spice, reminiscent of a dry, full-bodied Cabernet Sauvignon."
      },
      hints: [
        "Tasting Note: Mandarin orange, nutmeg & red grape nose; surprising roasted peanut, dark chocolate & blackcurrant palate; dry Cabernet-like finish.",
        "Distillery Lore: Created by a global music superstar with Moët Hennessy and Master Distiller Dr. Bill Lumsden, honoring a Prohibition moonshiner ancestor.",
        "Spec Clue: The lowest proof in Flight II (under 90 proof), 51% Rye / 49% Malted Barley, finished in Pedro Ximenez Sherry casks ($90 retail)."
      ]
    },
    {
      id: 10,
      bottleId: "b10",
      flight: 2,
      dayLabel: "Pour #10",
      name: "ChickenCock: Cotton Club Rye 20yr",
      tags: "Strt · Blnd",
      distillery: "Grain and Barrel Spirits, Bardstown, KY (20yr Canadian Rye)",
      proof: 100,
      proofDisplay: "100 proof",
      proofRange: "exact100",
      mashbill: "rye",
      mashbillDetail: "20-Year Canadian Rye Whiskey",
      age: "ultra",
      ageDetail: "20 Years (9,570 bottles · Dec 2021)",
      finish: "oak",
      finishDetail: "Classic Oak · Historic Prohibition Tribute",
      price: "200plus",
      retailPrice: 500,
      secondaryPrice: 400,
      batchInfo: "Limited Release of 9,570 bottles (Dec 2021)",
      lore: "Founded in Paris, KY in 1856, moved to Canada during Prohibition and smuggled back in tin cans—rising to fame as the house whiskey at Harlem's legendary Cotton Club.",
      tastingNotes: {
        source: "breakingbourbon",
        nose: "Bazooka bubble gum, sweet corn, butterscotch, soft vanilla, Sunny Delight, fresh cut grass, and a hint of pine.",
        palate: "Toasted oak, honey, soft vanilla, tempered lemon & orange, touch of ginger—a playful balance of sweet and spice.",
        finish: "Light dusty oak, rye spice, pepper, and mild malt with medium length."
      },
      hints: [
        "Tasting Note: Bazooka bubble gum, butterscotch & Sunny Delight nose; toasted oak, honey, citrus & ginger palate; dusty oak & pepper finish.",
        "Distillery Lore: Nicknamed \"The whiskey in a tin can\" during Prohibition—famously served as the house whiskey at Harlem's legendary speakeasy.",
        "Spec Clue: A 20-year Canadian Rye at exact 100 proof—and the $500 retail unicorn of the entire lineup!"
      ]
    },
    {
      id: 11,
      bottleId: "b11",
      flight: 2,
      dayLabel: "Pour #11",
      name: "New Riff Single Barrel Rye",
      tags: "Strt · SiB · BP",
      distillery: "New Riff Distilling, Newport, KY",
      proof: 109.2,
      proofDisplay: "109.2 proof (BP)",
      proofRange: "over100",
      mashbill: "rye",
      mashbillDetail: "95% Rye · 5% Malted Barley",
      age: "nas",
      ageDetail: "NAS",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Single Barrel, Barrel Proof",
      price: "50_75",
      retailPrice: 50,
      secondaryPrice: 50,
      batchInfo: "Single Barrel · Uncut & Unfiltered",
      lore: "Crafted in Newport, KY right across the Ohio River from Cincinnati using a bold 95/5 high-rye recipe bottled at full barrel strength.",
      tastingNotes: {
        source: "thewhiskeyramble",
        nose: "Sweet cereal, light woody grass & herbs, pepper, lemon, mint, vanilla, pine, licorice, brown sugar; borderline effervescent.",
        palate: "Lime, mint, pepper, caramel, light fruit, brown sugar, barrel char, slightly sweet licorice—oddly refreshing.",
        finish: "Building pepper & rye spice with eucalyptus, a whisper of vanilla, and a touch of effervescence."
      },
      hints: [
        "Tasting Note: Herbal lemon, mint & brown sugar nose; refreshing lime, mint, pepper & barrel char palate; eucalyptus & rye spice finish.",
        "Distillery Lore: Single-barrel, barrel-proof rye distilled in Newport, Kentucky right across the river from Cincinnati.",
        "Spec Clue: Classic 95% Rye / 5% Malted Barley mashbill, NAS, nearly 110 proof at $50 retail."
      ]
    },
    {
      id: 12,
      bottleId: "b12",
      flight: 2,
      dayLabel: "Pour #12",
      name: "Pinhook High Proof Rye",
      tags: "SmB · Strt · BP",
      distillery: "Distilled at Castle & Key (Frankfort, KY) · Bottled by Bardstown Bourbon Co.",
      proof: 122,
      proofDisplay: "122 proof (BP)",
      proofRange: "over100",
      mashbill: "rye",
      mashbillDetail: "Castle & Key Rye Mashbill (2021 Crop)",
      age: "nas",
      ageDetail: "NAS (2021 Crop)",
      finish: "oak",
      finishDetail: "Classic Charred Oak · Small Batch, High Proof",
      price: "50_75",
      retailPrice: 60,
      secondaryPrice: 90,
      batchInfo: "2021 Crop · \"Hard Rye Guy\" (16.3 Hands High)",
      lore: "Each annual release pays homage to a thoroughbred racehorse—this 2021 crop honors \"Hard Rye Guy,\" standing 16.3 hands high.",
      tastingNotes: {
        source: "from the website",
        nose: "Brims with warm and nutty notes of chocolate, black pepper, and cedar wood.",
        palate: "Black cherry and sorghum notes permeate the palate.",
        finish: "Spiced notes of cinnamon and black licorice."
      },
      hints: [
        "Tasting Note: Warm nutty chocolate, black pepper & cedar wood nose; rich black cherry & sorghum palate; cinnamon & black licorice finish.",
        "Distillery Lore: Distilled at Castle & Key in Frankfort, KY and bottled in Bardstown—this 2021 crop honors a thoroughbred named \"Hard Rye Guy.\"",
        "Spec Clue: The highest-proof pour of the entire 12-whiskey tasting (over 120 proof!), NAS rye whiskey at $60 retail."
      ]
    }
  ];

  const POURS_BY_ID = Object.fromEntries(POURS.map(p => [p.id, p]));
  const BOTTLES_BY_ID = Object.fromEntries(POURS.map(p => [p.bottleId, p]));

  return {
    FIREBASE_CONFIG,
    SESSION_PATH,
    PLAYERS,
    JUDGE,
    OPTIONS,
    SCORING,
    FLIGHTS,
    POURS,
    POURS_BY_ID,
    BOTTLES_BY_ID
  };
})();
