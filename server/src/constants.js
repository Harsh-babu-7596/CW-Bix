export const STATUSES = ['requested', 'confirmed', 'received', 'diagnosing', 'awaiting_approval',
  'awaiting_parts', 'repairing', 'ready', 'completed', 'cancelled'];
export const DEVICE_TYPES = ['laptop', 'desktop', 'printer', 'scanner', 'projector', 'monitor', 'network', 'other'];
export const WARRANTY = ['unknown', 'yes', 'no'];
export const ENQUIRY_TOPICS = ['general', 'product', 'computer', 'epson', 'hp', 'appointment'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'closed'];
export const ORDER_STATUSES = ['placed', 'ready', 'collected', 'cancelled'];
/** Most pieces of one product in one online order. The website reads it from /api/site. */
export const MAX_PER_ITEM = 5;
