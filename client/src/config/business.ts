/**
 * The one place for business details. Every page, link and search tag reads from here.
 * `null` means "not provided yet": the site shows a clear placeholder instead of guessing.
 * Once the backend is running, the admin dashboard becomes the source for these values.
 */
export type L = { en: string; hi: string };
export type CentreId = 'computer-world' | 'epson' | 'hp';

export interface Centre {
  id: CentreId;
  name: L;
  brand: 'Epson' | 'HP' | null;
  address: L | null;
  landmarkShort: L | null;
  phone: string | null;
  mapsUrl: string | null;
  geo: { lat: number; lng: number } | null;
  hours: { days: L; time: string } | null;
  /** Wording for any authorisation claim. Leave null unless it is documented. */
  authorization: L | null;
}

export const business = {
  name: 'Computer World',
  city: { en: 'Bhind', hi: 'भिंड' } as L,
  phone: '+919907070513',
  whatsapp: '919907070513',
  email: 'computerworldbhind@gmail.com' as string | null,
  social: { facebook: null, instagram: null, youtube: null } as Record<string, string | null>,
  /** Days ahead a customer can book. The backend enforces the real limit. */
  bookingWindowDays: 30,
};

// Epson and store details: Epson India partner directory, checked December 2026.
export const centres: Record<CentreId, Centre> = {
  'computer-world': {
    id: 'computer-world',
    name: { en: 'Computer World', hi: 'कंप्यूटर वर्ल्ड' },
    brand: null,
    address: {
      en: 'No 1, Ater Road, behind Shree Bade Hanuman Mandir, Nawada Bhag, Bhind, Madhya Pradesh 477001',
      hi: 'नं. 1, अटेर रोड, श्री बड़े हनुमान मंदिर के पीछे, नवादा बाग, भिंड, मध्य प्रदेश 477001',
    },
    landmarkShort: { en: 'Ater Road, Nawada Bhag', hi: 'अटेर रोड, नवादा बाग' },
    phone: '+919907070513',
    mapsUrl: 'https://www.google.com/maps/place/26.571377,78.782448',
    geo: { lat: 26.571377, lng: 78.782448 },
    hours: { days: { en: 'Tuesday to Sunday', hi: 'मंगलवार से रविवार' }, time: '10:30 AM – 8:30 PM' },
    authorization: null,
  },
  epson: {
    id: 'epson',
    name: { en: 'Epson Service Centre', hi: 'Epson सर्विस सेंटर' },
    brand: 'Epson',
    address: {
      en: 'Shop No 4, Gwalior Road, in front of Govt Hospital, Bhind, Madhya Pradesh 477001',
      hi: 'दुकान नं. 4, ग्वालियर रोड, शासकीय अस्पताल के सामने, भिंड, मध्य प्रदेश 477001',
    },
    landmarkShort: { en: 'Gwalior Road, opposite Govt Hospital', hi: 'ग्वालियर रोड, शासकीय अस्पताल के सामने' },
    phone: '+919513445311',
    mapsUrl: 'https://maps.google.com/maps?cid=5282672005469116753',
    geo: { lat: 26.5363185, lng: 78.7179049 },
    hours: null,
    authorization: {
      en: "Listed as an Epson Authorised Service Centre in Epson India's partner directory",
      hi: 'Epson India की पार्टनर डायरेक्टरी में अधिकृत सर्विस सेंटर के रूप में सूचीबद्ध',
    },
  },
  hp: {
    id: 'hp',
    name: { en: 'HP Service Centre', hi: 'HP सर्विस सेंटर' },
    brand: 'HP',
    address: null,
    landmarkShort: null,
    phone: null,
    mapsUrl: null,
    geo: null,
    hours: null,
    authorization: null,
  },
};

export const centreIds = Object.keys(centres) as CentreId[];
export const centrePath: Record<CentreId, string> = {
  'computer-world': '/', epson: '/epson-service-center', hp: '/hp-service-center',
};
export const bookingPath = (c: CentreId, service?: string) =>
  `/book-appointment?centre=${c}${service ? `&service=${service}` : ''}`;

export const formatPhone = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
export const waLink = (text: string) => `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(text)}`;
