// Only inserts what is missing, so edits made in the admin dashboard are never overwritten.
// Contact details come from Epson India's partner directory (checked December 2026).
// Anything not found there is NULL and shows up as "to be provided" in the dashboard.

export const CENTERS = [
  { slug: 'computer-world', name_en: 'Computer World — General Services', name_hi: 'कंप्यूटर वर्ल्ड — सामान्य सेवाएँ', brand: null,
    address_en: 'No 1, Ater Road, behind Shree Bade Hanuman Mandir, Nawada Bhag, Bhind, Madhya Pradesh 477001',
    address_hi: 'नं. 1, अटेर रोड, श्री बड़े हनुमान मंदिर के पीछे, नवादा बाग, भिंड, मध्य प्रदेश 477001',
    phone: '+919907070513', maps_url: 'https://www.google.com/maps/place/26.571377,78.782448',
    latitude: 26.571377, longitude: 78.782448, authorization_note: null, hours_confirmed: 1 },
  { slug: 'epson', name_en: 'Epson Service Centre', name_hi: 'एप्सन सर्विस सेंटर', brand: 'Epson',
    address_en: 'Shop No 4, Gwalior Road, in front of Govt Hospital, Bhind, Madhya Pradesh 477001',
    address_hi: 'दुकान नं. 4, ग्वालियर रोड, शासकीय अस्पताल के सामने, भिंड, मध्य प्रदेश 477001',
    phone: '+919513445311', maps_url: 'https://maps.google.com/maps?cid=5282672005469116753',
    latitude: 26.5363185, longitude: 78.7179049,
    authorization_note: "Listed as an Epson Authorised Service Centre in Epson India's partner directory", hours_confirmed: 0 },
  { slug: 'hp', name_en: 'HP Service Centre', name_hi: 'एचपी सर्विस सेंटर', brand: 'HP',
    address_en: null, address_hi: null, phone: null, maps_url: null, latitude: null, longitude: null,
    authorization_note: null, hours_confirmed: 0 },
];

// slug, English, Hindi, centres, device types, shown on the home page
const G = 'computer-world', E = 'epson', H = 'hp';
export const SERVICES = [
  ['computer-repair', 'Computer & laptop repair', 'कंप्यूटर और लैपटॉप रिपेयर', [G], ['laptop', 'desktop', 'monitor'], 1],
  ['computer-sales', 'Computer & laptop sales', 'कंप्यूटर और लैपटॉप बिक्री', [G], ['laptop', 'desktop', 'monitor'], 1],
  ['printer-repair', 'Printer repair & servicing', 'प्रिंटर रिपेयर और सर्विस', [G, E, H], ['printer'], 1],
  ['toner-refill', 'Toner & cartridge refilling', 'टोनर और कार्ट्रिज रीफिल', [G, H], ['printer'], 1],
  ['hardware-upgrade', 'Hardware upgrades', 'हार्डवेयर अपग्रेड', [G], ['laptop', 'desktop'], 1],
  ['custom-pc', 'Custom PC assembly', 'कस्टम पीसी असेंबली', [G], ['desktop'], 1],
  ['software-support', 'Software troubleshooting', 'सॉफ्टवेयर समस्या समाधान', [G], ['laptop', 'desktop'], 1],
  ['networking', 'Networking & IT solutions', 'नेटवर्किंग और आईटी समाधान', [G], ['network', 'other'], 1],
  ['epson-inkjet', 'Inkjet printer servicing', 'इंकजेट प्रिंटर सर्विस', [E], ['printer'], 0],
  ['epson-ecotank', 'EcoTank printer servicing', 'EcoTank प्रिंटर सर्विस', [E], ['printer'], 0],
  ['printhead-service', 'Printhead inspection & servicing', 'प्रिंटहेड जाँच और सर्विस', [E], ['printer'], 0],
  ['ink-system', 'Ink system maintenance', 'इंक सिस्टम मेंटेनेंस', [E], ['printer'], 0],
  ['hp-laserjet', 'LaserJet printer servicing', 'LaserJet प्रिंटर सर्विस', [H], ['printer'], 0],
  ['hp-deskjet', 'DeskJet printer servicing', 'DeskJet प्रिंटर सर्विस', [H], ['printer'], 0],
  ['hp-inkjet', 'HP inkjet printer servicing', 'एचपी इंकजेट प्रिंटर सर्विस', [H], ['printer'], 0],
  ['print-quality', 'Print quality problem', 'प्रिंट क्वालिटी की समस्या', [E, H], ['printer'], 0],
  ['paper-feed', 'Paper jam or feeding issue', 'पेपर जाम या फीडिंग समस्या', [E, H], ['printer'], 0],
  ['connectivity', 'Wi-Fi or connection issue', 'वाई-फाई या कनेक्शन समस्या', [E, H], ['printer', 'scanner', 'projector'], 0],
  ['error-diagnosis', 'Printer error diagnosis', 'प्रिंटर एरर की जाँच', [E, H], ['printer'], 0],
  ['warranty-enquiry', 'Warranty-related enquiry', 'वारंटी संबंधी पूछताछ', [E, H], ['printer', 'scanner', 'projector'], 0],
  ['other-issue', 'Something else / not sure', 'कुछ और / पता नहीं', [G, E, H],
    ['laptop', 'desktop', 'printer', 'scanner', 'projector', 'monitor', 'network', 'other'], 0],
];

export const CATEGORIES = [
  ['laptops', 'Laptops', 'लैपटॉप'], ['desktops', 'Desktop computers', 'डेस्कटॉप कंप्यूटर'], ['printers', 'Printers', 'प्रिंटर'],
  ['monitors', 'Monitors', 'मॉनिटर'], ['keyboards-mice', 'Keyboards & mice', 'कीबोर्ड और माउस'], ['storage-memory', 'SSDs & RAM', 'एसएसडी और रैम'],
  ['networking', 'Networking accessories', 'नेटवर्किंग एक्सेसरीज़'], ['cartridges-toner', 'Cartridges & toner', 'कार्ट्रिज और टोनर'],
  ['peripherals', 'Computer peripherals', 'कंप्यूटर पेरिफेरल्स'],
];

// Functions as listed on Epson India's partner page. No prices or stock are claimed.
export const PRODUCTS = [
  ['Epson EcoTank L1250', 'l1250', 'Colour ink tank printer. Print, Wi-Fi.', 'कलर इंक टैंक प्रिंटर। प्रिंट, वाई-फाई।'],
  ['Epson EcoTank L4260', 'l4260', 'Colour ink tank printer. Print, scan, copy, duplex, Wi-Fi.', 'कलर इंक टैंक प्रिंटर। प्रिंट, स्कैन, कॉपी, डुप्लेक्स, वाई-फाई।'],
  ['Epson EcoTank L6460', 'l6460', 'Colour ink tank printer. Print, scan, copy with ADF, duplex, Wi-Fi.', 'कलर इंक टैंक प्रिंटर। प्रिंट, स्कैन, ADF के साथ कॉपी, डुप्लेक्स, वाई-फाई।'],
  ['Epson EcoTank L8050', 'l8050', 'Colour ink tank printer. Print, Wi-Fi.', 'कलर इंक टैंक प्रिंटर। प्रिंट, वाई-फाई।'],
  ['Epson EcoTank L15150', 'l15150', 'A3 colour ink tank printer. Print, scan, copy, fax with ADF, duplex, Wi-Fi.', 'A3 कलर इंक टैंक प्रिंटर। प्रिंट, स्कैन, कॉपी, ADF के साथ फैक्स, डुप्लेक्स, वाई-फाई।'],
  ['Epson EcoTank M1100', 'm1100', 'Monochrome ink tank printer.', 'मोनोक्रोम इंक टैंक प्रिंटर।'],
  ['Epson EcoTank M2140', 'm2140', 'Monochrome ink tank printer.', 'मोनोक्रोम इंक टैंक प्रिंटर।'],
  ['Epson EcoTank M15180', 'm15180', 'Monochrome ink tank printer.', 'मोनोक्रोम इंक टैंक प्रिंटर।'],
];

const SETTINGS = {
  business_name: 'Computer World', phone: '+919907070513', whatsapp: '919907070513', email: 'computerworldbhind@gmail.com',
  facebook_url: '', instagram_url: '', youtube_url: '',
  booking_window_days: '30', min_notice_minutes: '60', auto_confirm: '0',
};

export async function seed(conn) {
  for (const [k, v] of Object.entries(SETTINGS)) {
    await conn.query('INSERT IGNORE INTO business_settings (setting_key, setting_value) VALUES (?, ?)', [k, v]);
  }
  const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM service_centers');
  if (n > 0) return;
  await conn.beginTransaction();
  try {
    const ids = {};
    for (const c of CENTERS) {
      const [r] = await conn.query('INSERT INTO service_centers SET ?', [c]);
      ids[c.slug] = r.insertId;
      // Tue-Sun 10:30-20:30 is the published listing for the Nawada Bhag store. The other two start
      // with the same hours so booking works, and stay marked unconfirmed until the owner checks them.
      for (let d = 0; d < 7; d++) {
        await conn.query('INSERT INTO business_hours (center_id, weekday, opens, closes, is_closed) VALUES (?,?,?,?,?)',
          [r.insertId, d, '10:30', '20:30', d === 1 ? 1 : 0]);
      }
    }
    for (const [i, [slug, en, hi, centers, devices, featured]] of SERVICES.entries()) {
      const [r] = await conn.query('INSERT INTO services SET ?', [{ slug, name_en: en, name_hi: hi, featured, sort_order: i }]);
      for (const c of centers) await conn.query('INSERT INTO service_center_services VALUES (?, ?)', [ids[c], r.insertId]);
      for (const d of devices) await conn.query('INSERT INTO service_device_types VALUES (?, ?)', [r.insertId, d]);
    }
    let printers;
    for (const [i, [slug, en, hi]] of CATEGORIES.entries()) {
      const [r] = await conn.query('INSERT INTO product_categories SET ?', [{ slug, name_en: en, name_hi: hi, sort_order: i }]);
      if (slug === 'printers') printers = r.insertId;
    }
    for (const [i, [name, img, en, hi]] of PRODUCTS.entries()) {
      await conn.query('INSERT INTO products SET ?', [{ category_id: printers, name, brand: 'Epson',
        description_en: en, description_hi: hi, image_url: `/images/products/${img}.webp`, sort_order: i }]);
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  }
}
