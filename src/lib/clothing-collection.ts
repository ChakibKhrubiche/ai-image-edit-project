// Garment collection for the clothing try-on mode: ghost-mannequin product photos (reference image sent to the
// try-on) and, for each, a sample result shown as a preview in the studio. Hosted on the project's ImageKit.
const BASE = "https://ik.imagekit.io/u4odjerit/HijabAISaas/clothes";

export const CLOTHING_ITEMS = [
  { id: "abaya-sand", label: "Sand linen abaya" },
  { id: "abaya-black", label: "Classic black abaya" },
  { id: "jilbab-mauve", label: "Mauve jilbab" },
  { id: "kimono-sage", label: "Sage abaya" },
  { id: "shirt-dress-ivory", label: "Ivory shirt dress" },
  { id: "maxi-navy", label: "Navy maxi dress" },
  { id: "set-taupe", label: "Taupe tunic set" },
  { id: "dress-burgundy", label: "Burgundy long dress" },
] as const;

export const CLOTHING_COLLECTION = CLOTHING_ITEMS.map((i) => `${BASE}/${i.id}.jpg`);
export const CLOTHING_SAMPLE_RESULTS = CLOTHING_ITEMS.map((i) => `${BASE}/sample-${i.id}.jpg`);
export const CLOTHING_LABELS = CLOTHING_ITEMS.map((i) => i.label);

export const HERO_IMAGE = `${BASE}/hero.jpg`;
