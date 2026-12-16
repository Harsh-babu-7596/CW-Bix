import type { CentreId, L } from './business';

// Slugs match server/src/seed.js. The backend decides which of these are enabled.
export const deviceTypes = ['laptop', 'desktop', 'printer', 'scanner', 'projector', 'monitor', 'network', 'other'] as const;
export type DeviceType = (typeof deviceTypes)[number];

export interface Service { slug: string; name: L; centres: CentreId[]; devices: DeviceType[] }

const G: CentreId = 'computer-world', E: CentreId = 'epson', H: CentreId = 'hp';
const s = (slug: string, en: string, hi: string, centres: CentreId[], devices: DeviceType[]): Service =>
  ({ slug, name: { en, hi }, centres, devices });

export const services: Service[] = [
  s('computer-repair', 'Computer & laptop repair', 'कंप्यूटर और लैपटॉप रिपेयर', [G], ['laptop', 'desktop', 'monitor']),
  s('computer-sales', 'Computer & laptop sales', 'कंप्यूटर और लैपटॉप बिक्री', [G], ['laptop', 'desktop', 'monitor']),
  s('printer-repair', 'Printer repair & servicing', 'प्रिंटर रिपेयर और सर्विस', [G, E, H], ['printer']),
  s('toner-refill', 'Toner & cartridge refilling', 'टोनर और कार्ट्रिज रीफिल', [G, H], ['printer']),
  s('hardware-upgrade', 'Hardware upgrades', 'हार्डवेयर अपग्रेड', [G], ['laptop', 'desktop']),
  s('custom-pc', 'Custom PC assembly', 'कस्टम पीसी असेंबली', [G], ['desktop']),
  s('software-support', 'Software troubleshooting', 'सॉफ्टवेयर समस्या समाधान', [G], ['laptop', 'desktop']),
  s('networking', 'Networking & IT solutions', 'नेटवर्किंग और आईटी समाधान', [G], ['network', 'other']),
  s('epson-inkjet', 'Inkjet printer servicing', 'इंकजेट प्रिंटर सर्विस', [E], ['printer']),
  s('epson-ecotank', 'EcoTank printer servicing', 'EcoTank प्रिंटर सर्विस', [E], ['printer']),
  s('printhead-service', 'Printhead inspection & servicing', 'प्रिंटहेड जाँच और सर्विस', [E], ['printer']),
  s('ink-system', 'Ink system maintenance', 'इंक सिस्टम मेंटेनेंस', [E], ['printer']),
  s('hp-laserjet', 'LaserJet printer servicing', 'LaserJet प्रिंटर सर्विस', [H], ['printer']),
  s('hp-deskjet', 'DeskJet printer servicing', 'DeskJet प्रिंटर सर्विस', [H], ['printer']),
  s('hp-inkjet', 'HP inkjet printer servicing', 'HP इंकजेट प्रिंटर सर्विस', [H], ['printer']),
  s('print-quality', 'Print quality problem', 'प्रिंट क्वालिटी की समस्या', [E, H], ['printer']),
  s('paper-feed', 'Paper jam or feeding issue', 'पेपर जाम या फीडिंग समस्या', [E, H], ['printer']),
  s('connectivity', 'Wi-Fi or connection issue', 'वाई-फाई या कनेक्शन समस्या', [E, H], ['printer', 'scanner', 'projector']),
  s('error-diagnosis', 'Printer error diagnosis', 'प्रिंटर एरर की जाँच', [E, H], ['printer']),
  s('warranty-enquiry', 'Warranty-related enquiry', 'वारंटी संबंधी पूछताछ', [E, H], ['printer', 'scanner', 'projector']),
  s('other-issue', 'Something else / not sure', 'कुछ और / पता नहीं', [G, E, H], [...deviceTypes]),
];

export const servicesFor = (c: CentreId, d?: DeviceType | '') =>
  services.filter((x) => x.centres.includes(c) && (!d || x.devices.includes(d)));
export const devicesFor = (c: CentreId) =>
  c === 'computer-world' ? [...deviceTypes] : c === 'epson' ? (['printer', 'scanner', 'projector'] as DeviceType[]) : (['printer', 'scanner'] as DeviceType[]);
export const serviceBySlug = (slug: string) => services.find((x) => x.slug === slug);

export const productCategories: { slug: string; name: L; note: L }[] = [
  { slug: 'laptops', name: { en: 'Laptops', hi: 'लैपटॉप' }, note: { en: 'For study, office and everyday work. Tell us your use and budget.', hi: 'पढ़ाई, ऑफिस और रोज़ के काम के लिए। अपनी ज़रूरत और बजट बताइए।' } },
  { slug: 'desktops', name: { en: 'Desktop computers', hi: 'डेस्कटॉप कंप्यूटर' }, note: { en: 'Ready-made or assembled to your needs.', hi: 'रेडीमेड या आपकी ज़रूरत के अनुसार असेंबल किए हुए।' } },
  { slug: 'printers', name: { en: 'Printers', hi: 'प्रिंटर' }, note: { en: 'Ink tank, inkjet and laser, for home or a busy office.', hi: 'इंक टैंक, इंकजेट और लेज़र, घर या ऑफिस के लिए।' } },
  { slug: 'monitors', name: { en: 'Monitors', hi: 'मॉनिटर' }, note: { en: 'A bigger or second screen for your desk.', hi: 'आपकी डेस्क के लिए बड़ी या दूसरी स्क्रीन।' } },
  { slug: 'keyboards-mice', name: { en: 'Keyboards & mice', hi: 'कीबोर्ड और माउस' }, note: { en: 'Wired and wireless options.', hi: 'वायर्ड और वायरलेस विकल्प।' } },
  { slug: 'storage-memory', name: { en: 'SSDs & RAM', hi: 'SSD और RAM' }, note: { en: 'We check what fits your machine before you buy.', hi: 'खरीदने से पहले हम जाँचते हैं कि आपकी मशीन में क्या लगेगा।' } },
  { slug: 'networking', name: { en: 'Networking accessories', hi: 'नेटवर्किंग एक्सेसरीज़' }, note: { en: 'Routers, switches, cables and connectors.', hi: 'राउटर, स्विच, केबल और कनेक्टर।' } },
  { slug: 'cartridges-toner', name: { en: 'Cartridges & toner', hi: 'कार्ट्रिज और टोनर' }, note: { en: 'Send your printer model and we will match it.', hi: 'प्रिंटर का मॉडल भेजिए, हम सही कार्ट्रिज बताएँगे।' } },
  { slug: 'peripherals', name: { en: 'Computer peripherals', hi: 'कंप्यूटर पेरिफेरल्स' }, note: { en: 'Webcams, speakers, UPS, pen drives and more.', hi: 'वेबकैम, स्पीकर, UPS, पेन ड्राइव और बहुत कुछ।' } },
];

// Functions as listed on Epson India's partner page. No prices or stock are claimed.
export const epsonPrinters = [
  { model: 'EcoTank L1250', img: 'l1250', does: 'Print, Wi-Fi' },
  { model: 'EcoTank L4260', img: 'l4260', does: 'Print, scan, copy, duplex, Wi-Fi' },
  { model: 'EcoTank L6460', img: 'l6460', does: 'Print, scan, copy, ADF, duplex, Wi-Fi' },
  { model: 'EcoTank L8050', img: 'l8050', does: 'Print, Wi-Fi' },
  { model: 'EcoTank L15150', img: 'l15150', does: 'A3 print, scan, copy, fax, ADF, duplex, Wi-Fi' },
];
