-- Compatible with MySQL 8+ and MariaDB 10.4+. All DATETIME values are UTC.
CREATE TABLE admins (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE admin_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  admin_id INT UNSIGNED NOT NULL,
  csrf_token CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_session_expiry (expires_at),
  CONSTRAINT fk_session_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone CHAR(10) NOT NULL,
  email VARCHAR(150) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_customer (phone, name),
  KEY idx_customer_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE service_centers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(40) NOT NULL UNIQUE,
  name_en VARCHAR(120) NOT NULL,
  name_hi VARCHAR(120) NOT NULL,
  brand VARCHAR(40) NULL,
  address_en VARCHAR(300) NULL,
  address_hi VARCHAR(300) NULL,
  phone VARCHAR(20) NULL,
  maps_url VARCHAR(500) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  authorization_note VARCHAR(200) NULL,
  hours_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  slot_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  slot_capacity SMALLINT UNSIGNED NOT NULL DEFAULT 2,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE services (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name_en VARCHAR(120) NOT NULL,
  name_hi VARCHAR(120) NOT NULL,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order SMALLINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE service_center_services (
  center_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (center_id, service_id),
  CONSTRAINT fk_scs_center FOREIGN KEY (center_id) REFERENCES service_centers(id) ON DELETE CASCADE,
  CONSTRAINT fk_scs_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE service_device_types (
  service_id INT UNSIGNED NOT NULL,
  device_type VARCHAR(20) NOT NULL,
  PRIMARY KEY (service_id, device_type),
  CONSTRAINT fk_sdt_service FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE business_hours (
  center_id INT UNSIGNED NOT NULL,
  weekday TINYINT UNSIGNED NOT NULL COMMENT '0 = Sunday',
  opens TIME NULL,
  closes TIME NULL,
  is_closed TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (center_id, weekday),
  CONSTRAINT fk_hours_center FOREIGN KEY (center_id) REFERENCES service_centers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE blocked_dates (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  center_id INT UNSIGNED NULL COMMENT 'NULL = every centre',
  blocked_on DATE NOT NULL,
  reason VARCHAR(150) NULL,
  KEY idx_blocked (blocked_on, center_id),
  CONSTRAINT fk_blocked_center FOREIGN KEY (center_id) REFERENCES service_centers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per centre/date/time. Locked FOR UPDATE while booking, which is what prevents overbooking.
CREATE TABLE appointment_slots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  center_id INT UNSIGNED NOT NULL,
  slot_date DATE NOT NULL COMMENT 'Asia/Kolkata calendar date',
  slot_time TIME NOT NULL COMMENT 'Asia/Kolkata clock time',
  UNIQUE KEY uq_slot (center_id, slot_date, slot_time),
  KEY idx_slot_date (slot_date),
  CONSTRAINT fk_slot_center FOREIGN KEY (center_id) REFERENCES service_centers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE appointments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(16) NOT NULL UNIQUE,
  request_key CHAR(36) NULL UNIQUE COMMENT 'Stops double submission',
  customer_id INT UNSIGNED NOT NULL,
  center_id INT UNSIGNED NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  slot_id INT UNSIGNED NOT NULL,
  source VARCHAR(10) NOT NULL DEFAULT 'web',
  status VARCHAR(20) NOT NULL DEFAULT 'requested',
  device_type VARCHAR(20) NOT NULL,
  brand VARCHAR(60) NOT NULL,
  model VARCHAR(80) NULL,
  serial_number VARCHAR(80) NULL,
  problem TEXT NOT NULL,
  warranty VARCHAR(10) NOT NULL DEFAULT 'unknown',
  customer_notes TEXT NULL,
  consent_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_appt_slot_status (slot_id, status),
  KEY idx_appt_status (status),
  KEY idx_appt_center (center_id, status),
  CONSTRAINT fk_appt_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_appt_center FOREIGN KEY (center_id) REFERENCES service_centers(id),
  CONSTRAINT fk_appt_service FOREIGN KEY (service_id) REFERENCES services(id),
  CONSTRAINT fk_appt_slot FOREIGN KEY (slot_id) REFERENCES appointment_slots(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE appointment_status_history (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL,
  public_note VARCHAR(500) NULL COMMENT 'Customer can read this',
  admin_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_history (appointment_id, id),
  CONSTRAINT fk_history_appt FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  CONSTRAINT fk_history_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Kept apart from public history so it can never be returned by the tracking API.
CREATE TABLE internal_notes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  appointment_id INT UNSIGNED NOT NULL,
  admin_id INT UNSIGNED NULL,
  note TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notes (appointment_id, id),
  CONSTRAINT fk_note_appt FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
  CONSTRAINT fk_note_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE repair_jobs (
  appointment_id INT UNSIGNED PRIMARY KEY,
  estimated_cost DECIMAL(10,2) NULL,
  final_charge DECIMAL(10,2) NULL,
  received_at DATETIME NULL,
  completed_at DATETIME NULL,
  CONSTRAINT fk_job_appt FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE product_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(60) NOT NULL UNIQUE,
  name_en VARCHAR(80) NOT NULL,
  name_hi VARCHAR(80) NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  brand VARCHAR(60) NULL,
  description_en VARCHAR(500) NULL,
  description_hi VARCHAR(500) NULL,
  image_url VARCHAR(300) NULL,
  price DECIMAL(10,2) NULL COMMENT 'NULL = ask for price',
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_product_cat (category_id, enabled, sort_order),
  CONSTRAINT fk_product_cat FOREIGN KEY (category_id) REFERENCES product_categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE customer_enquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone CHAR(10) NOT NULL,
  email VARCHAR(150) NULL,
  topic VARCHAR(20) NOT NULL DEFAULT 'general',
  product_id INT UNSIGNED NULL,
  message TEXT NOT NULL,
  status VARCHAR(10) NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_enquiry (status, id),
  CONSTRAINT fk_enquiry_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE business_settings (
  setting_key VARCHAR(40) PRIMARY KEY,
  setting_value TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
