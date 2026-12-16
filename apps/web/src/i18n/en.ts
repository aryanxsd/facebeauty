// All user-facing copy lives here so Hindi can be added later as hi.ts with the same shape.
// The banned-words test (src/i18n/copy.test.ts) scans every string in this file.
// Placeholders like {name} are filled by fill() in src/i18n/index.ts.

export const en = {
  site: {
    name: "RoutineFit",
    tagline: "A simple skincare routine that fits your budget.",
  },
  nav: {
    label: "Main",
    home: "Home",
    howItWorks: "How it works",
    samples: "Sample routines",
    faq: "FAQ",
    about: "About",
    cta: "Get my routine",
  },
  footer: {
    label: "Footer",
    privacy: "Privacy",
    disclaimer: "Disclaimer",
    about: "About",
    note: "Prices are checked by hand and can change. Always check the price on the store's page.",
  },
  common: {
    notMedicalAdvice:
      "RoutineFit suggests skincare products. It is not medical advice and does not diagnose, treat or cure any condition.",
    skipToContent: "Skip to content",
    back: "Back",
    continue: "Continue",
    draftNotice: "Draft: to be reviewed by a lawyer before launch.",
  },
  home: {
    heading: "A simple skincare routine that fits your budget",
    headingStart: "Skincare that fits",
    headingHighlight: "your budget.",
    intro:
      "Answer a few quick questions. Get a morning and night routine with real products, real store prices, and a total that never goes over your budget.",
    cta: "Get my routine",
    ctaNote: "About 2 minutes · Free · No sign-up",
    secondary: "See sample routines",
    stickers: ["Any budget", "Real store prices", "No fake reviews"],
    visual: {
      budget: "Your budget",
      fits: "Fits",
      steps: ["Cleanser", "Moisturiser", "Sunscreen"],
      caption: "Illustration",
      packs: { cleanser: "Wash", serum: "Serum", sunscreen: "SPF" },
    },
    stepsHeading: "Three steps. That's it.",
    steps: [
      {
        title: "Tell us about your skin",
        body: "Skin type, what you want to work on, and your monthly budget.",
      },
      {
        title: "We do the maths",
        body: "We compare prices across stores and fit the best picks inside your budget.",
      },
      {
        title: "Shop with reasons",
        body: "Every product says why it's there, where it's sold, and when the price was checked.",
      },
    ],
    finalHeading: "Ready for a routine you can actually afford?",
    compare: {
      heading: "Same product. Different stores. We show you the cheapest.",
      body: "Prices for the same pack can differ a lot between stores. For every product we list each store we've checked, cheapest first, with a direct link to that store's page.",
      cheapest: "Cheapest",
      rows: ["Store A", "Store B", "Store C"],
      caption: "Example layout",
    },
    pointsHeading: "Why RoutineFit",
    points: [
      {
        title: "Your budget is the limit",
        body: "Tell us what you want to spend in a month. Your routine total never goes over it.",
      },
      {
        title: "Compared across stores",
        body: "We compare prices from several Indian stores and show the date each price was checked.",
      },
      {
        title: "Reasons, not hype",
        body: "Every product comes with a short, plain reason it was picked for you.",
      },
      {
        title: "Just the basics",
        body: "Cleanser, moisturiser and sunscreen, plus at most one extra product for your main concern.",
      },
    ],
  },
  how: {
    title: "How it works",
    intro: "RoutineFit builds a short routine from a small, hand-checked list of products.",
    steps: [
      {
        title: "1. Tell us about your skin",
        body: "Your skin type, up to three concerns in order, whether your skin is sensitive, and your monthly budget.",
      },
      {
        title: "2. We check what fits",
        body: "We only use products that suit your skin type, are in stock, and had their price checked in the last 14 days.",
      },
      {
        title: "3. We fit it to your budget",
        body: "We pick a cleanser, moisturiser and sunscreen (SPF 30 or more) first. If there is room, we add one product for your top concern.",
      },
      {
        title: "4. You see why",
        body: "Each product shows why it was picked, which store has it, the price and when that price was checked.",
      },
    ],
    honestyTitle: "If your budget is too small",
    honestyBody:
      "We say so. We show the cheapest suitable basic routine and its real total, instead of hiding the cost.",
    dermTitle: "When to see a dermatologist",
    dermBody:
      "If you tell us about painful lumps, scarring, sudden changes, a changing mole or broken skin, we suggest seeing a dermatologist and keep your routine to gentle basics.",
  },
  samples: {
    title: "Sample routines",
    intro:
      "These are built live from our current catalog with the same rules as your own routine. Prices are the latest we checked.",
    profileLabel: "Example profile",
    unavailable:
      "This sample is not available right now because some prices are being rechecked. Please try again later.",
    cards: {
      "under-499": { title: "Under ₹499", profile: "Combination skin, concern: dryness" },
      "under-999": {
        title: "Under ₹999",
        profile: "Oily skin, concerns: oil control, then acne-prone skin",
      },
      "under-1999": {
        title: "Under ₹1,999",
        profile: "Dry skin, concerns: dark spots, then dryness",
      },
    },
  },
  about: {
    title: "About RoutineFit",
    body: [
      "Skincare in India can get expensive and confusing fast. Most people just want a short routine they can afford and keep up.",
      "RoutineFit starts from your budget. We compare a small, hand-checked list of products across stores and build the simplest routine that fits.",
      "We never invent prices, reviews or ratings. Every price shows the date we checked it, and old prices are hidden until we check them again.",
      "Some links on this site are affiliate links. If you buy through them, we may earn a small commission at no extra cost to you. It never changes which products we pick.",
    ],
  },
  faq: {
    title: "Frequently asked questions",
    items: [
      {
        q: "Is this medical advice?",
        a: "No. RoutineFit suggests everyday skincare products. It does not diagnose, treat or cure any condition. For skin problems, please see a dermatologist.",
      },
      {
        q: "Will my routine ever cost more than my budget?",
        a: "No. If even the basic three products cannot fit, we tell you plainly and show the cheapest suitable basic routine with its real total.",
      },
      {
        q: "Where do the prices come from?",
        a: "We check them by hand on store pages, or take them from official feeds we are allowed to use. Each price shows the date it was checked. Prices older than 14 days are hidden.",
      },
      {
        q: "Why only a few products?",
        a: "A short routine is easier to afford and stick to. We add more products to the catalog over time.",
      },
      {
        q: "Do you show prescription-only products?",
        a: "No. We never show prescription-only products.",
      },
      {
        q: "Do I need an account?",
        a: "No. There are no accounts. We do not ask for your name.",
      },
      {
        q: "Do you make money from this?",
        a: "Some store links are affiliate links, so we may earn a small commission if you buy. It does not change your price or which products we pick.",
      },
      {
        q: "Who can use RoutineFit?",
        a: "Adults aged 18 or older.",
      },
    ],
  },
  quiz: {
    title: "Get my routine",
    progress: "Step {current} of {total}",
    age: {
      heading: "Before we start",
      body: "RoutineFit is for adults. Please confirm your age to continue.",
      checkbox: "I am 18 or older",
      error: "Please confirm you are 18 or older.",
    },
    photo: {
      heading: "Use a photo? (optional)",
      consent: [
        "Your photo is looked at only on this device, in your browser. It is never uploaded or saved, and we never see it.",
        "It can only suggest answers. You decide whether to use them, and you can change anything.",
        "Light and cameras change how skin looks in photos, so these are only possible hints.",
      ],
      privacyLink: "How we handle photos",
      useCamera: "Use camera",
      upload: "Upload a photo",
      skip: "Skip photo",
      loading: "Getting the photo helper ready on your device…",
      cameraHeading: "Take a photo",
      cameraTips:
        "Face the camera in even light, with no filter. Keep your whole face in the frame and look straight ahead.",
      videoLabel: "Camera preview",
      capture: "Take photo",
      cameraBlocked:
        "We couldn't open your camera. You can upload a photo instead, or skip this step.",
      loadError: "The photo helper couldn't start on this device. Please skip this step.",
      analysing: "Looking at your photo on this device…",
      failedHeading: "Let's try another photo",
      issues: {
        no_face: "We couldn't find a face. Try a clear photo of your face, looking at the camera.",
        multiple_faces: "We found more than one face. Use a photo with only you in it.",
        face_cut_off:
          "Part of your face is outside the photo. Move back a little so your whole face fits.",
        too_far: "Your face is small in the photo. Move a little closer.",
        not_facing_forward: "Look straight at the camera with your head level.",
        too_dark: "The photo is too dark. Try facing a window or a lamp.",
        too_bright: "The photo is too bright. Move out of direct light.",
        uneven_light: "One side of your face is in shadow. Face the light evenly.",
        colour_filter: "The photo looks filtered or tinted. Use a photo without a filter.",
      },
      retry: "Try another photo",
      resultsHeading: "What we might see",
      resultsIntro:
        "These are only possible hints from one photo. Tell us if each one sounds right to you.",
      tone: "Skin tone in this photo: {band}. Light and camera change this. We use it only to adjust the hints.",
      bands: {
        very_light: "very light",
        light: "light",
        intermediate: "medium",
        tan: "tan",
        brown: "brown",
        dark: "deep",
      },
      noHints: "We didn't spot anything to suggest. You'll choose your concerns yourself next.",
      hintsOffForPhoto:
        "We're still testing photo hints for photos like this one, so we won't suggest anything from it. You'll answer the questions yourself next.",
      hints: {
        dark_circles: "Possible dark circles under the eyes",
        spots_redness: "Possible visible spots or redness",
        shine: "Your skin looks shiny in this photo",
      },
      experimental: "(experimental)",
      shineNote: "This doesn't change any answer. You'll choose your skin type next.",
      answer: { yes: "Yes", no: "No", not_sure: "Not sure" },
      useAnswers: "Use these answers",
      answerError: "Please answer each question, or choose Skip photo.",
      prefilled: "We added answers from your photo. Change anything you like.",
    },
    skinType: {
      heading: "What is your skin type?",
      help: "Think about how your skin feels a few hours after washing.",
      error: "Please choose a skin type.",
      options: {
        oily: { label: "Oily", hint: "Shiny all over by midday" },
        dry: { label: "Dry", hint: "Feels tight or flaky" },
        combination: { label: "Combination", hint: "Oily forehead and nose, normal or dry cheeks" },
        normal: { label: "Normal", hint: "Comfortable, not very oily or dry" },
      },
    },
    concerns: {
      heading: "What would you like to work on?",
      help: "Pick up to three, most important first. You can also skip this.",
      max: "You can pick up to three.",
      rank: "#{n}",
    },
    sensitive: {
      heading: "Is your skin sensitive?",
      help: "For example, it often stings, burns or turns red with new products.",
      yes: "Yes, it is sensitive",
      no: "No",
      error: "Please choose one.",
    },
    derm: {
      heading: "Do any of these apply to you right now?",
      help: "This helps us know when to suggest seeing a dermatologist.",
      none: "None of these",
      error: "Please choose at least one option, or None of these.",
      options: {
        painful_lumps: "Painful or deep lumps under the skin",
        scarring_acne: "Acne that leaves scars",
        sudden_changes: "Sudden or spreading changes in my skin",
        changing_spot: "A mole or spot that bleeds, itches or changes",
        broken_skin: "Broken, weeping or very irritated skin",
      },
    },
    budget: {
      heading: "What is your monthly budget?",
      help: "The total of your routine will not go over this.",
      custom: "Another amount (₹)",
      customHelp: "Between ₹100 and ₹50,000.",
      error: "Please choose a budget between ₹100 and ₹50,000.",
      storesHeading: "Only shop from (optional)",
      storesHelp: "Leave all unticked to compare every store we list.",
      submit: "Show my routine",
      submitting: "Building your routine…",
    },
    serverError: "Something went wrong. Please check your answers and try again.",
  },
  labels: {
    skinType: {
      oily: "oily skin",
      dry: "dry skin",
      combination: "combination skin",
      normal: "normal skin",
    },
    concern: {
      acne_prone: "Acne-prone skin",
      dark_spots: "Dark spots",
      dullness: "Dullness",
      dark_circles: "Dark circles",
      sensitivity: "Sensitivity",
      oil_control: "Oil control",
      dryness: "Dryness",
    },
    step: {
      cleanser: "Cleanser",
      moisturiser: "Moisturiser",
      sunscreen: "Sunscreen",
      serum: "Serum",
      spot: "Spot product",
    },
  },
  reasons: {
    skin_type: "Suits {skinType}",
    concern: "Picked for: {concern}",
    fragrance_free: "Fragrance-free",
    spf: "SPF {spf}",
    preferred_store: "From a store you prefer",
  },
  results: {
    title: "Your routine",
    morning: "Morning",
    night: "Night",
    product: "Product",
    price: "Price",
    store: "Store",
    total: "Total",
    budget: "Your budget",
    moneyLeft: "Money left",
    overBy: "Over budget by",
    perMonthNote: "Prices are one-off purchase prices. Most products last about a month or more.",
    mrp: "MRP {mrp}",
    checked: "Price checked {date}",
    buyAt: "View at {store}",
    atStore: "at {store}",
    summaryLabel: "Your total and budget",
    meterLabel: "{pct}% of your budget used",
    meterUsed: "{pct}% of budget used",
    productsHeading: "Your {n} products",
    howToUse: "How to use them",
    whyLabel: "Why we picked it",
    off: "{pct}% off",
    cheapest: "Cheapest",
    builtFor: "Built for",
    sensitiveChip: "Sensitive skin",
    budgetChip: "{amount} budget",
    compared: "Compared {n} stores",
    saveVs: "Save {amount} vs {store}",
    onlySeller: "Only {store} has this size in our list right now.",
    sellersLabel: "Prices at each store",
    sellerLink: "{store}, {price}",
    opensNewTab: "(opens the store's page in a new tab)",
    imageAlt: "{brand} {product}",
    photoCredit: "Photo: {credit}",
    affiliateNote: "(affiliate link)",
    affiliateDisclosure:
      "Some links are affiliate links. If you buy through them we may earn a small commission at no extra cost to you. It does not change which products we pick.",
    priceNote: "Prices change. Please check the price on the store's page before you buy.",
    dermHeading: "Please see a dermatologist",
    dermBody:
      "Some of what you told us is best checked by a dermatologist (a skin doctor). We have not added an extra product for that. Meanwhile, here is a gentle basic routine.",
    overBudgetHeading: "Your budget can't cover the basics right now",
    overBudgetBody:
      "The cheapest suitable cleanser, moisturiser and sunscreen we have cost {total}, which is {over} more than your budget of {budget}. Here they are, so you can decide.",
    unavailableHeading: "We can't build your routine right now",
    unavailableBody:
      "We don't have a fresh price for every basic step at the moment ({steps}). We hide prices older than 14 days. Please try again soon.",
    notes: {
      targeted_blocked:
        "We did not add an extra product for some of your concerns because of your answers above.",
      targeted_over_budget: "An extra product for {concern} did not fit in your budget.",
      no_targeted_product: "We don't have a suitable extra product for {concern} yet.",
    },
    startOver: "Start again",
    notFound: "We couldn't find that routine.",
  },
  leads: {
    heading: "Send me this routine",
    intro: "Get a copy of this routine by email or WhatsApp. This is optional.",
    channel: "Send it by",
    email: "Email",
    whatsapp: "WhatsApp",
    emailLabel: "Your email address",
    whatsappLabel: "Your WhatsApp number (India)",
    // Changing this wording? Bump consentVersion so stored consents point to the right text.
    consentVersion: "2026-12-16-v1",
    consent:
      "I agree that RoutineFit can store my {channel} and use it only to send me this routine. I can ask for it to be deleted at any time.",
    channelWord: { email: "email address", whatsapp: "WhatsApp number" },
    privacyLink: "How we use your details",
    submit: "Send me this routine",
    submitting: "Saving…",
    saved: "Thanks. We've saved your request and will send your routine soon.",
    errors: {
      email: "Please enter a valid email address.",
      whatsapp: "Please enter a 10-digit Indian mobile number.",
      consent: "Please tick the box to agree.",
      rate: "Too many tries. Please wait a minute and try again.",
      server: "Something went wrong. Please try again.",
    },
  },
  errors: {
    title: "Something went wrong",
    body: "Sorry, this page didn't load properly. Please try again.",
    retry: "Try again",
    home: "Go to the home page",
    tooMany: "Too many requests. Please wait a minute and try again.",
  },
  stats: {
    title: "Test stats",
    loginHeading: "Internal: enter the password",
    password: "Password",
    login: "Show stats",
    wrongPassword: "Wrong password.",
    tooMany: "Too many tries. Please wait and try again later.",
    logout: "Log out",
    from: "From",
    to: "To (inclusive)",
    apply: "Show",
    rangeNote: "Dates are India time. Source codes come from ?src= links.",
    noSrc: "(no source)",
    total: "Total",
    columns: {
      src: "Source",
      starts: "Starts",
      routines: "Routines shown",
      leads: "Leads saved",
      clicks: "Product clicks",
      clickRate: "Click rate",
      photoUsed: "Photo used",
      photoSkipped: "Photo skipped",
    },
    purchasesHeading: "Purchases (from affiliate reports)",
    purchases: "Purchases",
    sales: "Sales value",
    commission: "Commission",
    purchasesNote:
      "Imported from affiliate network reports by CSV, by report date. Not split by source.",
    targetsHeading: "Against the test targets (assumptions, not facts)",
    target: "Target",
    actual: "Actual",
    targetSignups: "Sign-ups (leads saved)",
    targetClickRate: "Click rate",
    targetPurchases: "Purchases",
  },
  legal: {
    privacyTitle: "Privacy",
    privacyUpdated: "Last updated: [DATE]",
    privacy: [
      {
        h: "Who we are",
        p: ["RoutineFit is run by [COMPANY NAME]. You can reach us at [CONTACT EMAIL]."],
      },
      {
        h: "Face photos stay on your device",
        p: [
          "The photo step is optional. If you use it, your photo is processed only in your browser, on your device. It is never uploaded, saved, or sent to us or anyone else. The camera is turned off as soon as the photo is taken, and the photo is cleared when you leave that step.",
          "The photo only suggests answers. You confirm or change every suggestion yourself.",
        ],
      },
      {
        h: "What we store",
        p: [
          "Your answers: skin type, concerns, whether your skin is sensitive, your budget, whether you used the photo step, and the routine we showed you. We do not ask for your name.",
          "A random visit ID in a first-party cookie, so we can count visits and clicks on product links. It does not identify you.",
          "A short code for the link that brought you here (for example, a campaign code), if there was one.",
          "If you ask us to send you your routine, the email address or WhatsApp number you give us, the time you agreed, and the wording you agreed to. We keep this separately so we can delete it on request.",
        ],
      },
      {
        h: "What we don't do",
        p: [
          "We don't use third-party analytics, advertising trackers or ad cookies. We don't sell your data.",
          "When you click a product link, you leave RoutineFit and the store's own privacy policy applies. Some links are affiliate links; the store or affiliate network may record that the visit came from us.",
        ],
      },
      {
        h: "Security and abuse protection",
        p: [
          "To stop abuse, our server briefly counts requests from each network (IP) address in memory. These counts are not saved and are cleared within minutes.",
          "Cookies we set: a random visit ID (rf_sid), and, for our own team only, a sign-in cookie for an internal stats page. No advertising or third-party cookies.",
        ],
      },
      {
        h: "Your consent and your rights",
        p: [
          "India's Digital Personal Data Protection Act, 2023 says consent must be free, specific, informed, unconditional and unambiguous, given by a clear action. We only store your contact details after you tick a box agreeing to it, and you can withdraw that consent at any time.",
          "You can ask us to see, correct or delete your data, or withdraw consent, by writing to [CONTACT EMAIL]. We will reply within [NUMBER] days.",
          "Grievance contact: [GRIEVANCE OFFICER NAME], [CONTACT EMAIL].",
        ],
      },
      {
        h: "How long we keep data",
        p: [
          "Contact details: until you ask us to delete them, or [RETENTION PERIOD] after you gave them, whichever is sooner. Anonymous answers and click counts: [RETENTION PERIOD].",
        ],
      },
      {
        h: "Age",
        p: ["RoutineFit is for adults aged 18 or older."],
      },
      {
        h: "Changes",
        p: ["If we change this policy, we will update the date at the top of this page."],
      },
    ],
    disclaimerTitle: "Disclaimer",
    disclaimer: [
      {
        h: "Not medical advice",
        p: [
          "RoutineFit suggests everyday skincare products based on your answers. It is not medical advice and does not diagnose, treat or cure any condition. It is not a substitute for a dermatologist.",
          "If you have painful or deep lumps, acne that scars, sudden or spreading changes, a mole or spot that bleeds, itches or changes, or broken or very irritated skin, please see a dermatologist.",
          "We never show prescription-only products.",
        ],
      },
      {
        h: "Try new products carefully",
        p: [
          "Always read the label for ingredients you may react to. Try a new product on a small area of skin first, and stop using it if your skin reacts.",
        ],
      },
      {
        h: "Prices and availability",
        p: [
          "We check prices by hand or from official feeds and show the date each price was checked. Prices and stock can change at any time. The price on the store's page is the one that counts.",
        ],
      },
      {
        h: "Affiliate links",
        p: [
          "Some links are affiliate links. If you buy through them, we may earn a small commission at no extra cost to you. Commissions never change which products we pick.",
        ],
      },
    ],
  },
  notFound: {
    title: "Page not found",
    body: "The page you are looking for doesn't exist.",
    home: "Go to the home page",
  },
} as const;

export type Copy = typeof en;
