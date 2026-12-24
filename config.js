// Edit any message, caption, or soft color here directly on GitHub.
window.SURPRISE_CONFIG = {
  // Screen 1: Interactive couple start screen (floating "No" button!)
  eyebrow: "for my love · ending 2026",
  question: "Before 2026 ends, I made something for us.",
  subline: "Ready to see my favorite memories of you?",
  yesText: "Yes, show me",
  noText: "No",

  dodgeMessages: [
    "No? You already said yes once.",
    "Nice try, my love.",
    "That button is shy too.",
    "Nope, wrong button.",
    "Come on, just tap Yes.",
    "You really can't catch me.",
  ],

  // Screen 2: Private love lock (PIN hash matches 260826 — DDMMYY)
  lockEyebrow: "just between us",
  lockTitle: "Unlock our little secret",
  lockHint: "Hint: date of you accepted my love and you said yes",
  lockFormat: "DD · MM · YY",
  lockHash: "a6a13cdff5270366",
  lockError: "Not quite, my love… think back to the day you said yes.",
  lockSuccess: "You remembered.",

  pageTitle: "Us · Ending 2026",

  // Captions paired with all 14 hardcoded photos in memories.js
  memories: [
    {
      tag: "your eyes",
      caption: "The eyes that turned an ordinary year into my favorite one.",
      alwaysDots: true,
      vignette: "eyes",
    },
    {
      tag: "that smile",
      caption: "Every good morning still starts with this smile.",
      alwaysDots: true,
      vignette: "hat",
    },
    {
      tag: "effortless",
      caption: "Just you being effortlessly pretty.",
    },
    {
      tag: "only you",
      caption: "Even in a crowd, my eyes always find you.",
    },
    {
      tag: "by the water",
      caption: "Barefoot by the river, calm as ever.",
    },
    {
      tag: "still moments",
      caption: "Peace looks a lot like you.",
    },
    {
      tag: "celebrating you",
      caption: "Cake, that shy grin, and wishing you the world.",
    },
    {
      tag: "golden hour",
      caption: "Even the sunset looks softer next to you.",
    },
    {
      tag: "looking back",
      caption: "Wait… let me look at you one second longer.",
    },
    {
      tag: "warmest heart",
      caption: "So loved by everyone lucky enough to know you.",
    },
    {
      tag: "pure joy",
      caption: "The loud laughs and the softest hugs.",
    },
    {
      tag: "soft pink days",
      caption: "Soft pink days and my favorite mirror selfie.",
    },
    {
      tag: "silly you",
      caption: "Still the cutest face in the world, even like this.",
    },
    {
      tag: "us",
      caption: "Two hearts, wet feet, and my favorite memory of 2026.",
    },
  ],

  // Screen 4: Ending 2026 Couple Finale
  finaleEyebrow: "26 · 08 · 2026  ·  always us",
  finaleTitle: "2026 → 2027",
  finaleMessage:
    "The day you accepted my love and said yes quietly became my favorite date of the year. Every smile, every silly selfie, every calm moment by the water felt warmer because I got to call you mine. Thank you for choosing me — here is to a hundred more memories together in 2027.",
  finaleSignoff: "Always yours.",

  // Visual & pacing settings
  heroDotCols: 184,        // Signature dotted portrait density (auto-scales on mobile)
  memoryDotCols: 136,      // Dotted bloom density for memory slides
  heroIntroSeconds: 4.8,   // Opening dotted portrait bloom duration
  slideDotSeconds: 2.0,    // Dot-to-photo melt duration on slides 3–14
  slideHoldSeconds: 4.0,   // Hold time on each photo before auto-advance
  autoAdvance: true,
  colorMode: "soft",       // "soft" = harmonized photo tones, "pearl" = monochrome blush-pearl

  // Soft romantic plum & blush-pearl palette
  bg: "#171117",
  ink: "#f7e8e3",
  accent: "#f2b8c6",
  seed: 7,
};
