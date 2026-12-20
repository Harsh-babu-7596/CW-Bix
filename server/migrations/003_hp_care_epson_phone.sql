-- New name and number, only where the shop has not already changed them in the admin area.
UPDATE service_centers SET name_en = 'HP Care', name_hi = 'HP केयर' WHERE slug = 'hp' AND name_en = 'HP Service Centre';
UPDATE service_centers SET phone = '+919243503404' WHERE slug = 'epson' AND phone = '+919513445311';
