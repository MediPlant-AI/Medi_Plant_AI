export const mockPlants = [
  {
    id: 'tulsi-001',
    commonName: 'Tulsi',
    scientificName: 'Ocimum tenuiflorum',
    family: 'Lamiaceae',
    image:
      'https://images.unsplash.com/photo-1618375569909-3c8616cf7733?q=80&w=800&auto=format&fit=crop',
    confidence: 98.65,
    category: 'Herbs',
    description:
      'Tulsi, also known as Holy Basil, is a sacred aromatic shrub native to the Indian subcontinent. Revered in Ayurveda for over 3,000 years, it is prized as an adaptogen that helps the body manage physical and emotional stress.',
    benefits: [
      'Supports respiratory health and eases coughs',
      'Acts as a natural adaptogen against stress',
      'Rich in antioxidants that support immunity',
      'Traditionally used to reduce fever',
    ],
    traditionalUses: [
      'Brewed as a daily herbal tea for immunity',
      'Chewed fresh to relieve sore throat',
      'Used in steam inhalation for congestion',
      'Applied in Ayurvedic formulations for stress relief',
    ],
    activeCompounds: ['Eugenol', 'Ursolic acid', 'Rosmarinic acid', 'Apigenin'],
    partsUsed: ['Leaves', 'Seeds', 'Whole plant'],
    preparationMethods: [
      'Fresh leaf tea: steep 8–10 leaves in hot water for 5 minutes',
      'Dried leaf powder mixed with honey',
      'Steam inhalation using crushed leaves',
    ],
    safety: [
      'Generally recognized as safe in culinary and tea amounts',
      'May interact with blood-thinning or blood-sugar medication',
      'Avoid high therapeutic doses during pregnancy without medical guidance',
    ],
    dosage: 'Typically 1–2 cups of leaf tea per day; consult a practitioner for concentrated extracts.',
    savedDate: '2026-07-18',
  },
  {
    id: 'neem-002',
    commonName: 'Neem',
    scientificName: 'Azadirachta indica',
    family: 'Meliaceae',
    image:
      'https://images.unsplash.com/photo-1615486511262-c7ac802e6c56?q=80&w=800&auto=format&fit=crop',
    confidence: 97.21,
    category: 'Trees',
    description:
      'Neem is a fast-growing tree native to South Asia, often called the "village pharmacy" for the breadth of traditional remedies drawn from its leaves, bark, and seeds.',
    benefits: [
      'Traditionally used to support clear, healthy skin',
      'Natural antibacterial and antifungal properties',
      'Used to support oral hygiene',
      'May help regulate blood sugar levels',
    ],
    traditionalUses: [
      'Leaf paste applied topically for skin irritation',
      'Neem twigs used traditionally as toothbrushes',
      'Leaf-infused water used as a natural skin toner',
      'Oil extracted for topical antiseptic use',
    ],
    activeCompounds: ['Azadirachtin', 'Nimbin', 'Nimbidin', 'Quercetin'],
    partsUsed: ['Leaves', 'Bark', 'Seeds', 'Oil'],
    preparationMethods: [
      'Leaf paste: grind fresh leaves with a little water',
      'Neem oil diluted with a carrier oil for topical use',
      'Dried leaf powder for capsules or masks',
    ],
    safety: [
      'Not recommended for internal use during pregnancy',
      'Neem oil is for external use only unless prescribed',
      'May cause irritation in sensitive skin; patch test first',
    ],
    dosage: 'Topical use only recommended without medical supervision.',
    savedDate: '2026-07-15',
  },
  {
    id: 'aloevera-003',
    commonName: 'Aloe Vera',
    scientificName: 'Aloe barbadensis',
    family: 'Asphodelaceae',
    image:
      'https://images.unsplash.com/photo-1596547609652-9cf5d8d76921?q=80&w=800&auto=format&fit=crop',
    confidence: 96.44,
    category: 'Medicinal Plants',
    description:
      'Aloe Vera is a succulent plant whose gel-filled leaves have been used for thousands of years across cultures for skin healing, hydration, and digestive support.',
    benefits: [
      'Soothes minor burns and skin irritation',
      'Deeply hydrating for skin and scalp',
      'May support digestive comfort',
      'Contains vitamins, enzymes, and antioxidants',
    ],
    traditionalUses: [
      'Fresh gel applied directly to sunburn or cuts',
      'Used as a natural moisturizing face mask',
      'Juice consumed in small amounts for digestion',
      'Added to hair masks for scalp health',
    ],
    activeCompounds: ['Aloin', 'Acemannan', 'Vitamin E', 'Salicylic acid'],
    partsUsed: ['Leaf gel', 'Leaf juice'],
    preparationMethods: [
      'Slice leaf and scoop fresh gel for topical use',
      'Blend gel into juice, strain before drinking',
      'Mix gel with other ingredients for face masks',
    ],
    safety: [
      'Oral consumption of latex/sap can cause stomach upset',
      'Avoid oral use during pregnancy or breastfeeding',
      'Patch test before applying to broken skin',
    ],
    dosage: 'Topical: as needed. Oral juice: 20–30ml per day maximum, food-grade only.',
    savedDate: '2026-07-10',
  },
  {
    id: 'ashwagandha-004',
    commonName: 'Ashwagandha',
    scientificName: 'Withania somnifera',
    family: 'Solanaceae',
    image:
      'https://images.unsplash.com/photo-1591857177580-dc82b9ac4e1e?q=80&w=800&auto=format&fit=crop',
    confidence: 95.12,
    category: 'Herbs',
    description:
      'Ashwagandha is one of the most important herbs in Ayurveda, classified as a rasayana (rejuvenative). Its root is best known for helping the body adapt to stress.',
    benefits: [
      'Traditionally used to reduce stress and anxiety',
      'May support restful sleep',
      'Supports energy and stamina',
      'Used to support hormonal balance',
    ],
    traditionalUses: [
      'Root powder mixed with warm milk before bed',
      'Included in Ayurvedic tonics for vitality',
      'Used in capsule or tablet form for daily wellness',
    ],
    activeCompounds: ['Withanolides', 'Withaferin A', 'Alkaloids'],
    partsUsed: ['Root', 'Root powder'],
    preparationMethods: [
      'Root powder: 1/2 tsp mixed with warm milk or water',
      'Standardized capsule extracts',
      'Decoction of dried root simmered in water',
    ],
    safety: [
      'Avoid during pregnancy',
      'May interact with thyroid, sedative, or immunosuppressant medication',
      'Discontinue use two weeks before scheduled surgery',
    ],
    dosage: 'Commonly 300–600mg standardized extract per day; consult a practitioner for higher doses.',
    savedDate: '2026-07-02',
  },
  {
    id: 'turmeric-005',
    commonName: 'Turmeric',
    scientificName: 'Curcuma longa',
    family: 'Zingiberaceae',
    image:
      'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?q=80&w=800&auto=format&fit=crop',
    confidence: 94.8,
    category: 'Herbs',
    description:
      'Turmeric is a golden-hued rhizome long used in South Asian cooking and traditional medicine, best known for curcumin, its primary bioactive compound.',
    benefits: [
      'Supports healthy inflammatory response',
      'Rich source of antioxidants',
      'Traditionally used for joint comfort',
      'Supports digestive wellness',
    ],
    traditionalUses: [
      'Golden milk: turmeric simmered in warm milk',
      'Paste applied topically for minor skin issues',
      'Added to cooking for daily wellness',
    ],
    activeCompounds: ['Curcumin', 'Turmerone', 'Demethoxycurcumin'],
    partsUsed: ['Rhizome (root)'],
    preparationMethods: [
      'Fresh or dried rhizome powder in cooking or milk',
      'Paste made with water for topical application',
      'Standardized curcumin extract capsules',
    ],
    safety: [
      'High doses may interact with blood thinners',
      'Can cause stomach upset in some people',
      'Consult a doctor before use with gallbladder conditions',
    ],
    dosage: 'Culinary use is generally safe; supplement doses vary — follow label guidance.',
    savedDate: '2026-06-28',
  },
  {
    id: 'brahmi-006',
    commonName: 'Brahmi',
    scientificName: 'Bacopa monnieri',
    family: 'Plantaginaceae',
    image:
      'https://images.unsplash.com/photo-1591857177692-79d7c4b4c3b0?q=80&w=800&auto=format&fit=crop',
    confidence: 93.5,
    category: 'Herbs',
    description:
      'Brahmi is a creeping, water-loving herb long used in Ayurvedic tradition to support memory, focus, and cognitive clarity.',
    benefits: [
      'Traditionally used to support memory and focus',
      'May help calm the nervous system',
      'Used to support healthy hair and scalp',
    ],
    traditionalUses: [
      'Leaf juice taken for cognitive support',
      'Oil infusion massaged into the scalp',
      'Powdered leaf included in herbal tonics',
    ],
    activeCompounds: ['Bacosides', 'Alkaloids', 'Saponins'],
    partsUsed: ['Leaves', 'Whole plant'],
    preparationMethods: [
      'Fresh leaf juice, small daily amounts',
      'Dried leaf powder blended into tonics',
      'Infused oil for scalp massage',
    ],
    safety: [
      'May cause mild digestive upset initially',
      'Avoid combining with sedative medication without guidance',
    ],
    dosage: 'Commonly 300mg standardized extract per day.',
    savedDate: '2026-06-20',
  },
];

export const getPlantById = (id) => mockPlants.find((plant) => plant.id === id);

export default mockPlants;
