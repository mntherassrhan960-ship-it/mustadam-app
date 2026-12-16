// صور محاصيل رئيسية حقيقية مرخصة تجارياً (المصادر في assets/crops/CREDITS.json).
export const CROP_IMAGES: Record<string, any> = {
  olive: require('../assets/crops/olive.jpg'),
  tomato: require('../assets/crops/tomato.jpg'),
  cucumber: require('../assets/crops/cucumber.jpg'),
  potato: require('../assets/crops/potato.jpg'),
  onion: require('../assets/crops/onion.jpg'),
  pepper: require('../assets/crops/pepper.jpg'),
  citrus: require('../assets/crops/citrus.jpg'),
  grapes: require('../assets/crops/grapes.jpg'),
  eggplant: require('../assets/crops/eggplant.jpg'),
  watermelon: require('../assets/crops/watermelon.jpg'),
  datepalm: require('../assets/crops/datepalm.jpg'),
  apple: require('../assets/crops/apple.jpg'),
};
export const cropImage = (id?: string) => (id && CROP_IMAGES[id]) || require('../assets/hero.jpg');
