/**
 * Places a person can pick when the device will not give its location.
 *
 * Every entry carries its own IANA zone, because the clock a prayer time is
 * shown in has to be the clock at the place, not the phone's. The Egyptian
 * governorate capitals come first: that is where this app's people are.
 */
export const CITIES = [
  { id: 'cairo', ar: 'القاهرة', en: 'Cairo', lat: 30.0444, lon: 31.2357, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'giza', ar: 'الجيزة', en: 'Giza', lat: 30.0131, lon: 31.2089, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'alexandria', ar: 'الإسكندرية', en: 'Alexandria', lat: 31.2001, lon: 29.9187, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'mansoura', ar: 'المنصورة', en: 'Mansoura', lat: 31.0409, lon: 31.3785, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'zagazig', ar: 'الزقازيق', en: 'Zagazig', lat: 30.5877, lon: 31.502, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'banha', ar: 'بنها', en: 'Banha', lat: 30.4667, lon: 31.1833, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'shebin', ar: 'شبين الكوم', en: 'Shebin El-Kom', lat: 30.5503, lon: 31.0096, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'tanta', ar: 'طنطا', en: 'Tanta', lat: 30.7865, lon: 31.0004, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'kafr-el-sheikh', ar: 'كفر الشيخ', en: 'Kafr El-Sheikh', lat: 31.1107, lon: 30.9388, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'damietta', ar: 'دمياط', en: 'Damietta', lat: 31.4165, lon: 31.8133, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'port-said', ar: 'بورسعيد', en: 'Port Said', lat: 31.2653, lon: 32.3019, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'ismailia', ar: 'الإسماعيلية', en: 'Ismailia', lat: 30.5965, lon: 32.2715, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'suez', ar: 'السويس', en: 'Suez', lat: 29.9668, lon: 32.5498, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'arish', ar: 'العريش', en: 'Arish', lat: 31.1316, lon: 33.7984, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'sharm', ar: 'شرم الشيخ', en: 'Sharm El-Sheikh', lat: 27.9158, lon: 34.3299, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'damanhour', ar: 'دمنهور', en: 'Damanhour', lat: 31.0341, lon: 30.4682, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'fayoum', ar: 'الفيوم', en: 'Fayoum', lat: 29.3084, lon: 30.8428, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'beni-suef', ar: 'بني سويف', en: 'Beni Suef', lat: 29.0661, lon: 31.0994, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'minya', ar: 'المنيا', en: 'Minya', lat: 28.1099, lon: 30.7503, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'asyut', ar: 'أسيوط', en: 'Asyut', lat: 27.1809, lon: 31.1837, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'sohag', ar: 'سوهاج', en: 'Sohag', lat: 26.5591, lon: 31.6957, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'qena', ar: 'قنا', en: 'Qena', lat: 26.1551, lon: 32.716, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'luxor', ar: 'الأقصر', en: 'Luxor', lat: 25.6872, lon: 32.6396, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'aswan', ar: 'أسوان', en: 'Aswan', lat: 24.0889, lon: 32.8998, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'hurghada', ar: 'الغردقة', en: 'Hurghada', lat: 27.2579, lon: 33.8116, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'kharga', ar: 'الخارجة', en: 'Kharga', lat: 25.451, lon: 30.5464, tz: 'Africa/Cairo', country: 'EG' },
  { id: 'matrouh', ar: 'مطروح', en: 'Matrouh', lat: 31.3543, lon: 27.2373, tz: 'Africa/Cairo', country: 'EG' },

  { id: 'riyadh', ar: 'الرياض', en: 'Riyadh', lat: 24.7136, lon: 46.6753, tz: 'Asia/Riyadh', country: 'SA' },
  { id: 'jeddah', ar: 'جدة', en: 'Jeddah', lat: 21.4858, lon: 39.1925, tz: 'Asia/Riyadh', country: 'SA' },
  { id: 'makkah', ar: 'مكة المكرمة', en: 'Makkah', lat: 21.3891, lon: 39.8579, tz: 'Asia/Riyadh', country: 'SA' },
  { id: 'madinah', ar: 'المدينة المنورة', en: 'Madinah', lat: 24.4672, lon: 39.6111, tz: 'Asia/Riyadh', country: 'SA' },
  { id: 'dammam', ar: 'الدمام', en: 'Dammam', lat: 26.4207, lon: 50.0888, tz: 'Asia/Riyadh', country: 'SA' },
  { id: 'dubai', ar: 'دبي', en: 'Dubai', lat: 25.2048, lon: 55.2708, tz: 'Asia/Dubai', country: 'AE' },
  { id: 'doha', ar: 'الدوحة', en: 'Doha', lat: 25.2854, lon: 51.531, tz: 'Asia/Qatar', country: 'QA' },
  { id: 'kuwait', ar: 'الكويت', en: 'Kuwait City', lat: 29.3759, lon: 47.9774, tz: 'Asia/Kuwait', country: 'KW' },
  { id: 'manama', ar: 'المنامة', en: 'Manama', lat: 26.2285, lon: 50.586, tz: 'Asia/Bahrain', country: 'BH' },
  { id: 'muscat', ar: 'مسقط', en: 'Muscat', lat: 23.588, lon: 58.3829, tz: 'Asia/Muscat', country: 'OM' },
  { id: 'amman', ar: 'عمّان', en: 'Amman', lat: 31.9454, lon: 35.9284, tz: 'Asia/Amman', country: 'JO' },
  { id: 'beirut', ar: 'بيروت', en: 'Beirut', lat: 33.8938, lon: 35.5018, tz: 'Asia/Beirut', country: 'LB' },
  { id: 'damascus', ar: 'دمشق', en: 'Damascus', lat: 33.5138, lon: 36.2765, tz: 'Asia/Damascus', country: 'SY' },
  { id: 'baghdad', ar: 'بغداد', en: 'Baghdad', lat: 33.3152, lon: 44.3661, tz: 'Asia/Baghdad', country: 'IQ' },
  { id: 'khartoum', ar: 'الخرطوم', en: 'Khartoum', lat: 15.5007, lon: 32.5599, tz: 'Africa/Khartoum', country: 'SD' },
  { id: 'tripoli', ar: 'طرابلس', en: 'Tripoli', lat: 32.8872, lon: 13.1913, tz: 'Africa/Tripoli', country: 'LY' },
  { id: 'tunis', ar: 'تونس', en: 'Tunis', lat: 36.8065, lon: 10.1815, tz: 'Africa/Tunis', country: 'TN' },
  { id: 'algiers', ar: 'الجزائر', en: 'Algiers', lat: 36.7538, lon: 3.0588, tz: 'Africa/Algiers', country: 'DZ' },
  { id: 'casablanca', ar: 'الدار البيضاء', en: 'Casablanca', lat: 33.5731, lon: -7.5898, tz: 'Africa/Casablanca', country: 'MA' },
  { id: 'istanbul', ar: 'إسطنبول', en: 'Istanbul', lat: 41.0082, lon: 28.9784, tz: 'Europe/Istanbul', country: 'TR' },
  { id: 'london', ar: 'لندن', en: 'London', lat: 51.5074, lon: -0.1278, tz: 'Europe/London', country: 'GB' },
  { id: 'paris', ar: 'باريس', en: 'Paris', lat: 48.8566, lon: 2.3522, tz: 'Europe/Paris', country: 'FR' },
  { id: 'berlin', ar: 'برلين', en: 'Berlin', lat: 52.52, lon: 13.405, tz: 'Europe/Berlin', country: 'DE' },
];

export const EGYPT = CITIES.filter((c) => c.country === 'EG');
export const ELSEWHERE = CITIES.filter((c) => c.country !== 'EG');

export const cityById = (id) => CITIES.find((c) => c.id === id) || null;

/** Great-circle distance in kilometres, for matching a GPS fix to a known place. */
export const distanceKm = (aLat, aLon, bLat, bLon) => {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLon = (bLon - aLon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/**
 * The known place nearest a GPS fix, within `maxKm`.
 *
 * A phone can sit on the wrong timezone (set by hand, or a stale zone after
 * travel) while its coordinates are right. Matching the fix to a known place
 * gives the prayer times a correct clock to be shown in, which the coordinates
 * alone cannot.
 */
export const nearestCity = (lat, lon, maxKm = 150) => {
  let best = null;
  let bestKm = Infinity;
  for (const city of CITIES) {
    const km = distanceKm(lat, lon, city.lat, city.lon);
    if (km < bestKm) {
      bestKm = km;
      best = city;
    }
  }
  return best && bestKm <= maxKm ? { city: best, km: bestKm } : null;
};

export default CITIES;
