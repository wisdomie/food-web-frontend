/**
 * Rule-based food knowledge used in place of the OpenAI features:
 * - typical ingredients of each Food-101 dish (for dietary-restriction notes)
 * - a food group per dish, with healthier alternatives per group
 *
 * Ingredients describe a typical recipe only; real dishes vary.
 */

// Typical ingredients that matter for dietary restrictions.
// meat = any non-fish animal flesh (pork is also tagged separately)
const TAGS = {
  apple_pie: 'gluten dairy',
  baby_back_ribs: 'meat pork',
  baklava: 'gluten nuts dairy',
  beef_carpaccio: 'meat dairy',
  beef_tartare: 'meat egg',
  beet_salad: 'dairy nuts',
  beignets: 'gluten dairy egg',
  bibimbap: 'meat egg',
  bread_pudding: 'gluten dairy egg',
  breakfast_burrito: 'meat gluten dairy egg',
  bruschetta: 'gluten',
  caesar_salad: 'gluten dairy egg seafood',
  cannoli: 'gluten dairy',
  caprese_salad: 'dairy',
  carrot_cake: 'gluten dairy egg nuts',
  ceviche: 'seafood',
  cheese_plate: 'dairy',
  cheesecake: 'gluten dairy egg',
  chicken_curry: 'meat',
  chicken_quesadilla: 'meat gluten dairy',
  chicken_wings: 'meat',
  chocolate_cake: 'gluten dairy egg',
  chocolate_mousse: 'dairy egg',
  churros: 'gluten',
  clam_chowder: 'seafood dairy pork meat',
  club_sandwich: 'meat pork gluten egg',
  crab_cakes: 'seafood gluten egg',
  creme_brulee: 'dairy egg',
  croque_madame: 'meat pork gluten dairy egg',
  cup_cakes: 'gluten dairy egg',
  deviled_eggs: 'egg',
  donuts: 'gluten dairy egg',
  dumplings: 'meat pork gluten',
  edamame: '',
  eggs_benedict: 'meat pork gluten dairy egg',
  escargots: 'meat dairy',
  falafel: '',
  filet_mignon: 'meat',
  fish_and_chips: 'seafood gluten',
  foie_gras: 'meat',
  french_fries: '',
  french_onion_soup: 'meat gluten dairy',
  french_toast: 'gluten dairy egg',
  fried_calamari: 'seafood gluten',
  fried_rice: 'meat egg',
  frozen_yogurt: 'dairy',
  garlic_bread: 'gluten dairy',
  gnocchi: 'gluten',
  greek_salad: 'dairy',
  grilled_cheese_sandwich: 'gluten dairy',
  grilled_salmon: 'seafood',
  guacamole: '',
  gyoza: 'meat pork gluten',
  hamburger: 'meat gluten dairy',
  hot_and_sour_soup: 'meat pork egg',
  hot_dog: 'meat pork gluten',
  huevos_rancheros: 'egg dairy',
  hummus: '',
  ice_cream: 'dairy egg',
  lasagna: 'meat gluten dairy egg',
  lobster_bisque: 'seafood dairy',
  lobster_roll_sandwich: 'seafood gluten egg dairy',
  macaroni_and_cheese: 'gluten dairy',
  macarons: 'nuts egg dairy',
  miso_soup: 'seafood',
  mussels: 'seafood',
  nachos: 'meat dairy',
  omelette: 'egg dairy',
  onion_rings: 'gluten egg dairy',
  oysters: 'seafood',
  pad_thai: 'seafood egg nuts',
  paella: 'seafood meat',
  pancakes: 'gluten dairy egg',
  panna_cotta: 'dairy',
  peking_duck: 'meat gluten',
  pho: 'meat',
  pizza: 'gluten dairy',
  pork_chop: 'meat pork',
  poutine: 'meat dairy',
  prime_rib: 'meat',
  pulled_pork_sandwich: 'meat pork gluten',
  ramen: 'meat pork gluten egg',
  ravioli: 'gluten dairy egg',
  red_velvet_cake: 'gluten dairy egg',
  risotto: 'dairy',
  samosa: 'gluten',
  sashimi: 'seafood',
  scallops: 'seafood',
  seaweed_salad: '',
  shrimp_and_grits: 'seafood dairy',
  spaghetti_bolognese: 'meat gluten',
  spaghetti_carbonara: 'meat pork gluten dairy egg',
  spring_rolls: 'meat gluten',
  steak: 'meat',
  strawberry_shortcake: 'gluten dairy egg',
  sushi: 'seafood',
  tacos: 'meat',
  takoyaki: 'seafood gluten egg',
  tiramisu: 'gluten dairy egg',
  tuna_tartare: 'seafood',
  waffles: 'gluten dairy egg',
};

const GROUPS = {
  fried: ['chicken_wings', 'churros', 'donuts', 'fish_and_chips', 'french_fries', 'fried_calamari',
    'onion_rings', 'poutine', 'samosa', 'spring_rolls', 'takoyaki', 'beignets', 'falafel', 'crab_cakes'],
  cake_pastry: ['apple_pie', 'baklava', 'bread_pudding', 'cannoli', 'carrot_cake', 'cheesecake',
    'chocolate_cake', 'cup_cakes', 'red_velvet_cake', 'strawberry_shortcake', 'macarons'],
  creamy_dessert: ['chocolate_mousse', 'creme_brulee', 'ice_cream', 'frozen_yogurt', 'panna_cotta', 'tiramisu'],
  sweet_breakfast: ['french_toast', 'pancakes', 'waffles'],
  egg_breakfast: ['breakfast_burrito', 'eggs_benedict', 'huevos_rancheros', 'omelette', 'croque_madame', 'deviled_eggs'],
  sandwich: ['club_sandwich', 'grilled_cheese_sandwich', 'hamburger', 'hot_dog', 'lobster_roll_sandwich',
    'pulled_pork_sandwich', 'garlic_bread', 'bruschetta', 'pizza'],
  red_meat: ['baby_back_ribs', 'filet_mignon', 'prime_rib', 'steak', 'pork_chop', 'beef_carpaccio',
    'beef_tartare', 'peking_duck'],
  starter: ['foie_gras', 'escargots'],
  pasta_rice: ['gnocchi', 'lasagna', 'macaroni_and_cheese', 'ravioli', 'risotto', 'spaghetti_bolognese',
    'spaghetti_carbonara', 'fried_rice', 'paella', 'pad_thai'],
  creamy_soup: ['clam_chowder', 'lobster_bisque', 'french_onion_soup', 'shrimp_and_grits'],
  broth_soup: ['hot_and_sour_soup', 'miso_soup', 'pho', 'ramen'],
  mexican: ['chicken_quesadilla', 'nachos', 'tacos'],
  asian: ['bibimbap', 'chicken_curry', 'dumplings', 'gyoza', 'sushi'],
  seafood: ['ceviche', 'grilled_salmon', 'mussels', 'oysters', 'sashimi', 'scallops', 'tuna_tartare'],
  salad: ['beet_salad', 'caesar_salad', 'caprese_salad', 'greek_salad', 'seaweed_salad'],
  snack: ['guacamole', 'hummus', 'edamame', 'cheese_plate'],
};

const GROUP_ALTERNATIVES = {
  starter: [
    { name: 'Vegetable crudités', explanation: 'Fresh vegetables instead of a rich, buttery starter.', benefit: 'Much less fat' },
    { name: 'Clear soup', explanation: 'A light broth to start the meal.', benefit: 'Fewer calories' },
    { name: 'Smaller serving', explanation: 'Rich starters are best in small amounts.', benefit: 'Less saturated fat' },
  ],
  fried: [
    { name: 'Oven-baked or air-fried version', explanation: 'The same dish cooked with a fraction of the oil.', benefit: 'Much less fat' },
    { name: 'Grilled equivalent', explanation: 'Grilling skips the batter and deep-frying oil.', benefit: 'Fewer calories' },
    { name: 'Smaller portion with a side salad', explanation: 'Keeps the treat but adds vegetables.', benefit: 'More fibre' },
  ],
  cake_pastry: [
    { name: 'Fresh fruit with Greek yogurt', explanation: 'Naturally sweet, with protein from the yogurt.', benefit: 'Less added sugar' },
    { name: 'Half a slice', explanation: 'Smaller portions keep the taste for half the sugar and fat.', benefit: 'Half the calories' },
    { name: 'Oat-based bake', explanation: 'Oats add fibre and slow down sugar absorption.', benefit: 'More fibre' },
  ],
  creamy_dessert: [
    { name: 'Greek yogurt with berries', explanation: 'Creamy texture with far more protein.', benefit: 'More protein, less sugar' },
    { name: 'Frozen banana "nice cream"', explanation: 'Blended frozen banana with no added sugar.', benefit: 'No added sugar' },
    { name: 'Fruit sorbet', explanation: 'Refreshing and almost fat-free.', benefit: 'Lower fat' },
  ],
  sweet_breakfast: [
    { name: 'Porridge with fruit', explanation: 'Oats release energy slowly and keep you full.', benefit: 'More fibre' },
    { name: 'Wholegrain version with fruit instead of syrup', explanation: 'Swaps refined flour and syrup for whole foods.', benefit: 'Less sugar' },
    { name: 'Greek yogurt parfait', explanation: 'Yogurt, oats and berries in layers.', benefit: 'More protein' },
  ],
  egg_breakfast: [
    { name: 'Poached eggs on wholegrain toast', explanation: 'Keeps the eggs but drops the rich sauces.', benefit: 'Less saturated fat' },
    { name: 'Vegetable-packed omelette', explanation: 'Peppers, spinach and mushrooms add volume.', benefit: 'More fibre and vitamins' },
    { name: 'Skip the processed meat', explanation: 'Bacon and ham add a lot of salt.', benefit: 'Less sodium' },
  ],
  sandwich: [
    { name: 'Wholegrain bread or a lettuce wrap', explanation: 'More fibre, or fewer refined carbs.', benefit: 'More fibre' },
    { name: 'Lean filling (chicken, turkey, beans)', explanation: 'Swaps processed or fatty fillings for lean protein.', benefit: 'Less fat and salt' },
    { name: 'Side salad instead of chips', explanation: 'Cuts the fried side.', benefit: 'Fewer calories' },
  ],
  red_meat: [
    { name: 'Grilled chicken breast', explanation: 'Lean protein with little saturated fat.', benefit: 'Less saturated fat' },
    { name: 'Grilled salmon', explanation: 'Rich in omega-3 fats that support heart health.', benefit: 'Healthier fats' },
    { name: 'Smaller cut with extra vegetables', explanation: 'A palm-sized portion with half a plate of vegetables.', benefit: 'Fewer calories' },
  ],
  pasta_rice: [
    { name: 'Wholewheat pasta or brown rice', explanation: 'Same dish, more fibre.', benefit: 'More fibre' },
    { name: 'Tomato-based sauce instead of cream', explanation: 'Tomato sauces are lighter than cream or cheese.', benefit: 'Less fat' },
    { name: 'Half pasta, half vegetables', explanation: 'Bulk the plate with courgette, spinach or peppers.', benefit: 'Fewer calories' },
  ],
  creamy_soup: [
    { name: 'Broth-based soup', explanation: 'Clear soups skip the cream and butter.', benefit: 'Much less fat' },
    { name: 'Vegetable soup with lentils', explanation: 'Filling and full of fibre.', benefit: 'More fibre and protein' },
    { name: 'Cup instead of a bowl', explanation: 'A smaller serving of the rich version.', benefit: 'Fewer calories' },
  ],
  broth_soup: [
    { name: 'Low-sodium broth', explanation: 'Broths are often very salty.', benefit: 'Less sodium' },
    { name: 'Extra vegetables and lean protein', explanation: 'Add greens and tofu or chicken.', benefit: 'More nutrients' },
    { name: 'Leave some of the broth', explanation: 'Most of the salt is in the liquid.', benefit: 'Less sodium' },
  ],
  mexican: [
    { name: 'Burrito bowl without the tortilla', explanation: 'Beans, rice, salsa and lean protein.', benefit: 'Fewer refined carbs' },
    { name: 'Corn tortillas with grilled fillings', explanation: 'Lighter than fried shells and flour tortillas.', benefit: 'Less fat' },
    { name: 'Salsa and guacamole instead of cheese and sour cream', explanation: 'Fresh toppings rather than dairy-heavy ones.', benefit: 'Less saturated fat' },
  ],
  asian: [
    { name: 'Steamed instead of fried', explanation: 'Steamed dumplings and dishes use little oil.', benefit: 'Less fat' },
    { name: 'Brown rice', explanation: 'More fibre than white rice.', benefit: 'More fibre' },
    { name: 'Extra vegetables, less sauce', explanation: 'Sauces carry most of the salt and sugar.', benefit: 'Less sodium' },
  ],
  seafood: [
    { name: 'Keep it grilled, steamed or raw', explanation: 'Already a healthy choice; avoid butter-heavy sauces.', benefit: 'Keeps fat low' },
    { name: 'Add a side of vegetables or salad', explanation: 'Rounds out the meal.', benefit: 'More fibre' },
    { name: 'Wholegrain side', explanation: 'Brown rice or quinoa for slow-release energy.', benefit: 'More fibre' },
  ],
  salad: [
    { name: 'Dressing on the side', explanation: 'Dressings can double the calories of a salad.', benefit: 'Less fat' },
    { name: 'Add lean protein', explanation: 'Chicken, beans or eggs make it a full meal.', benefit: 'More protein' },
    { name: 'Go easy on cheese and croutons', explanation: 'These add most of the fat and salt.', benefit: 'Fewer calories' },
  ],
  snack: [
    { name: 'Vegetable sticks for dipping', explanation: 'Carrot, cucumber and pepper instead of chips or crackers.', benefit: 'Fewer calories' },
    { name: 'Smaller portion', explanation: 'Nutritious but energy-dense.', benefit: 'Fewer calories' },
    { name: 'Pair with protein', explanation: 'Keeps you full for longer.', benefit: 'More balanced' },
  ],
};

// Dish-specific suggestions that beat the generic group ones
const SPECIFIC_ALTERNATIVES = {
  pizza: [
    { name: 'Cauliflower crust pizza', explanation: 'Swaps the refined flour base for vegetables.', benefit: 'Fewer carbs' },
    { name: 'Veggie flatbread', explanation: 'Thin base piled with vegetables.', benefit: 'More fibre' },
    { name: 'Portobello mushroom pizza', explanation: 'Mushroom caps as the base.', benefit: 'Fewer calories' },
  ],
  hamburger: [
    { name: 'Turkey burger', explanation: 'Leaner mince with less saturated fat.', benefit: 'Leaner protein' },
    { name: 'Veggie or bean burger', explanation: 'Plant-based patty full of fibre.', benefit: 'More fibre' },
    { name: 'Lettuce-wrap burger', explanation: 'Skips the white bun.', benefit: 'Fewer carbs' },
  ],
  french_fries: [
    { name: 'Baked sweet potato fries', explanation: 'Oven-baked with a little oil.', benefit: 'More fibre' },
    { name: 'Courgette fries', explanation: 'Vegetable fries with fewer calories.', benefit: 'Fewer calories' },
    { name: 'Air-fried potatoes', explanation: 'Crispy with a fraction of the oil.', benefit: 'Less fat' },
  ],
  ice_cream: [
    { name: 'Greek yogurt with berries', explanation: 'Creamy with far more protein.', benefit: 'More protein' },
    { name: 'Frozen banana "nice cream"', explanation: 'Blended frozen banana.', benefit: 'No added sugar' },
    { name: 'Sorbet', explanation: 'Fruit-based and almost fat-free.', benefit: 'Lower fat' },
  ],
};

const TAG_LABELS = {
  meat: 'meat', pork: 'pork', seafood: 'fish or seafood', dairy: 'dairy',
  egg: 'egg', gluten: 'gluten', nuts: 'nuts',
};

// Which typical ingredients conflict with each dietary restriction
const RESTRICTION_CONFLICTS = {
  vegetarian: ['meat', 'seafood'],
  vegan: ['meat', 'seafood', 'dairy', 'egg'],
  pescatarian: ['meat'],
  gluten_free: ['gluten'],
  dairy_free: ['dairy'],
  nut_free: ['nuts'],
  halal: ['pork'],
  kosher: ['pork'],
};

export function foodTags(foodClass) {
  return (TAGS[foodClass] || '').split(' ').filter(Boolean);
}

export function foodGroup(foodClass) {
  return Object.keys(GROUPS).find((g) => GROUPS[g].includes(foodClass)) || null;
}

export function getAlternatives(foodClass) {
  if (SPECIFIC_ALTERNATIVES[foodClass]) return SPECIFIC_ALTERNATIVES[foodClass];
  return GROUP_ALTERNATIVES[foodGroup(foodClass)] || GROUP_ALTERNATIVES.snack;
}

/** Restriction warnings for a dish, e.g. ["Usually contains meat (you're vegetarian)"]. */
export function restrictionWarnings(foodClass, restrictions = []) {
  const tags = foodTags(foodClass);
  const warnings = [];
  for (const restriction of restrictions) {
    const conflicts = (RESTRICTION_CONFLICTS[restriction] || []).filter((t) => tags.includes(t));
    if (conflicts.length) {
      const what = conflicts.map((t) => TAG_LABELS[t]).join(' and ');
      warnings.push(`Usually contains ${what}, which doesn't fit your ${restriction.replace('_', '-')} diet.`);
    }
  }
  return warnings;
}

export function conflictsWithRestrictions(foodClass, restrictions = []) {
  return restrictionWarnings(foodClass, restrictions).length > 0;
}
