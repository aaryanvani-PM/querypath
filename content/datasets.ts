/**
 * Original, deterministic datasets used across QueryPath.
 * Every setup string creates a fresh SQLite database.
 */

export const BOOKSTORE_SETUP = `
CREATE TABLE authors (
  author_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT
);

CREATE TABLE books (
  book_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES authors(author_id),
  genre TEXT NOT NULL,
  price REAL NOT NULL CHECK (price >= 0),
  published_year INTEGER
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books(book_id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  order_date TEXT NOT NULL
);

INSERT INTO authors (author_id, name, country) VALUES
  (1, 'Mira Chen', 'US'),
  (2, 'Tomas Oliveira', 'Brazil'),
  (3, 'Nadia Rahman', 'UK'),
  (4, 'Elias Novak', 'Czechia'),
  (5, 'Sofia Grant', 'Canada');

INSERT INTO books (book_id, title, author_id, genre, price, published_year) VALUES
  (1, 'The Quiet Algorithm', 1, 'Technology', 24.00, 2022),
  (2, 'Salt & Circuit', 1, 'Fiction', 16.50, 2020),
  (3, 'Maps of Small Things', 2, 'Essays', 18.00, 2021),
  (4, 'Midnight in the Archive', 3, 'Mystery', 15.00, 2023),
  (5, 'Practical Curiosity', 4, 'Technology', 28.00, 2024),
  (6, 'A Garden of Signals', 3, 'Fiction', 17.25, 2019),
  (7, 'North of the River', 5, 'Fiction', 14.00, 2018),
  (8, 'Data for Dreamers', 2, 'Technology', 22.00, 2023),
  (9, 'The Last Cartographer', 5, 'Mystery', 19.50, 2022),
  (10, 'Tiny Habitats', 4, 'Essays', 16.00, NULL);

INSERT INTO orders (order_id, book_id, quantity, order_date) VALUES
  (1, 1, 2, '2025-01-12'),
  (2, 4, 1, '2025-01-15'),
  (3, 2, 3, '2025-01-21'),
  (4, 8, 1, '2025-02-02'),
  (5, 6, 2, '2025-02-08'),
  (6, 3, 1, '2025-02-14'),
  (7, 5, 1, '2025-02-20'),
  (8, 10, 4, '2025-03-01'),
  (9, 7, 1, '2025-03-05'),
  (10, 2, 1, '2025-03-11');
`;

export const CAFE_SETUP = `
CREATE TABLE cafes (
  cafe_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  rating REAL NOT NULL,
  price_tier TEXT NOT NULL,
  seats INTEGER NOT NULL,
  has_wifi INTEGER NOT NULL,
  opened_year INTEGER NOT NULL,
  signature_drink TEXT NOT NULL
);

INSERT INTO cafes (cafe_id, name, neighborhood, rating, price_tier, seats, has_wifi, opened_year, signature_drink) VALUES
  (1, 'Driftwood Coffee', 'Harbor District', 4.7, '$$', 32, 1, 2018, 'Honey oat latte'),
  (2, 'The Daily Grind', 'Old Town', 3.9, '$', 24, 0, 2012, 'Drip coffee'),
  (3, 'Cedar & Steam', 'Harbor District', 4.5, '$$', 40, 1, 2021, 'Maple cortado'),
  (4, 'Lantern House', 'Midtown', 4.2, '$$', 28, 1, 2016, 'Cardamom latte'),
  (5, 'Bluebird Espresso', 'Old Town', 4.8, '$', 18, 0, 2019, 'Espresso tonic'),
  (6, 'Moss & Bean', 'Riverside', 4.4, '$$$', 46, 1, 2020, 'Matcha cloud'),
  (7, 'Corner Cup', 'Midtown', 3.6, '$', 20, 1, 2010, 'House blend'),
  (8, 'Paper Kite Cafe', 'Riverside', 4.6, '$$', 30, 1, 2022, 'Lavender latte'),
  (9, 'Golden Hour', 'Harbor District', 4.1, '$$$', 52, 1, 2015, 'Affogato'),
  (10, 'Nook & Cranny', 'Old Town', 4.3, '$$', 22, 0, 2017, 'Mocha'),
  (11, 'Daybreak Roasters', 'Midtown', 4.9, '$$', 36, 1, 2023, 'Filter flight'),
  (12, 'The Reading Room', 'Riverside', 4.0, '$', 26, 1, 2014, 'Chai latte'),
  (13, 'Parkside Pour', 'Harbor District', 3.8, '$', 16, 0, 2013, 'Cold brew'),
  (14, 'Juniper Brew', 'Riverside', 4.55, '$$', 34, 1, 2024, 'Rosemary latte');
`;

export const SHOP_SETUP = `
CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  signup_date TEXT NOT NULL,
  loyalty_tier TEXT NOT NULL
);

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  unit_price REAL NOT NULL,
  unit_cost REAL NOT NULL
);

CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL,
  channel TEXT NOT NULL
);

CREATE TABLE order_items (
  order_item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

CREATE TABLE marketing_spend (
  spend_id INTEGER PRIMARY KEY,
  channel TEXT NOT NULL,
  month TEXT NOT NULL,
  spend REAL NOT NULL
);

INSERT INTO customers (customer_id, first_name, last_name, city, state, signup_date, loyalty_tier) VALUES
  (1, 'Ava', 'Thompson', 'Portland', 'OR', '2024-11-05', 'Gold'),
  (2, 'Liam', 'Chen', 'Seattle', 'WA', '2025-01-12', 'Silver'),
  (3, 'Maya', 'Patel', 'Austin', 'TX', '2025-02-20', 'Bronze'),
  (4, 'Noah', 'Williams', 'Denver', 'CO', '2024-09-18', 'Gold'),
  (5, 'Sofia', 'Ramirez', 'San Diego', 'CA', '2025-03-02', 'Silver'),
  (6, 'Ethan', 'Brooks', 'Chicago', 'IL', '2025-03-15', 'Bronze'),
  (7, 'Priya', 'Nair', 'Atlanta', 'GA', '2024-12-01', 'Silver'),
  (8, 'Lucas', 'Martin', 'Boston', 'MA', '2025-04-09', 'Bronze'),
  (9, 'Harper', 'Davis', 'Nashville', 'TN', '2024-10-22', 'Gold'),
  (10, 'Kenji', 'Sato', 'Seattle', 'WA', '2025-04-28', 'Bronze'),
  (11, 'Olivia', 'Grant', 'Portland', 'OR', '2025-05-05', 'Bronze');

INSERT INTO products (product_id, product_name, category, unit_price, unit_cost) VALUES
  (1, 'Pour-Over Kettle', 'Kitchen', 48.00, 21.00),
  (2, 'Ceramic Mug Set', 'Kitchen', 32.00, 11.50),
  (3, 'Linen Apron', 'Kitchen', 38.00, 14.00),
  (4, 'Waffle Throw Blanket', 'Home', 68.00, 26.00),
  (5, 'Amber Candle', 'Home', 24.00, 8.00),
  (6, 'Canvas Storage Bin', 'Home', 28.00, 10.00),
  (7, 'Weekend Tote', 'Accessories', 54.00, 19.00),
  (8, 'Wool Socks', 'Accessories', 18.00, 6.00),
  (9, 'Travel Journal', 'Stationery', 22.00, 7.00),
  (10, 'Brass Desk Lamp', 'Home', 86.00, 34.00),
  (11, 'Cedar Cutting Board', 'Kitchen', 42.00, 16.00);

INSERT INTO orders (order_id, customer_id, order_date, status, channel) VALUES
  (1001, 1, '2025-03-04', 'completed', 'organic'),
  (1002, 2, '2025-03-06', 'completed', 'paid_search'),
  (1003, 3, '2025-03-10', 'completed', 'social'),
  (1004, 4, '2025-03-15', 'completed', 'email'),
  (1005, 5, '2025-03-21', 'cancelled', 'paid_search'),
  (1006, 1, '2025-04-02', 'completed', 'email'),
  (1007, 6, '2025-04-05', 'completed', 'organic'),
  (1008, 7, '2025-04-11', 'completed', 'paid_search'),
  (1009, 8, '2025-04-18', 'refunded', 'social'),
  (1010, 2, '2025-04-22', 'completed', 'organic'),
  (1011, 9, '2025-04-29', 'completed', 'email'),
  (1012, 4, '2025-05-03', 'completed', 'paid_search'),
  (1013, 5, '2025-05-09', 'completed', 'social'),
  (1014, 3, '2025-05-14', 'completed', 'organic'),
  (1015, 10, '2025-05-20', 'pending', 'paid_search'),
  (1016, 7, '2025-05-24', 'completed', 'email'),
  (1017, 9, '2025-05-28', 'completed', 'organic'),
  (1018, 2, '2025-05-30', 'completed', 'social');

INSERT INTO order_items (order_item_id, order_id, product_id, quantity, unit_price) VALUES
  (1, 1001, 1, 2, 48.00),
  (2, 1001, 2, 1, 32.00),
  (3, 1002, 4, 1, 68.00),
  (4, 1002, 8, 3, 18.00),
  (5, 1003, 3, 1, 38.00),
  (6, 1003, 9, 2, 22.00),
  (7, 1004, 10, 1, 86.00),
  (8, 1004, 5, 2, 24.00),
  (9, 1005, 7, 1, 54.00),
  (10, 1006, 2, 2, 32.00),
  (11, 1006, 5, 3, 24.00),
  (12, 1007, 6, 2, 28.00),
  (13, 1007, 1, 1, 48.00),
  (14, 1008, 4, 1, 68.00),
  (15, 1008, 8, 2, 18.00),
  (16, 1009, 10, 1, 86.00),
  (17, 1010, 9, 1, 22.00),
  (18, 1010, 3, 2, 38.00),
  (19, 1011, 4, 1, 68.00),
  (20, 1011, 5, 1, 24.00),
  (21, 1011, 7, 1, 54.00),
  (22, 1012, 10, 1, 86.00),
  (23, 1012, 6, 1, 28.00),
  (24, 1013, 7, 1, 54.00),
  (25, 1013, 8, 2, 18.00),
  (26, 1014, 1, 1, 48.00),
  (27, 1014, 9, 1, 22.00),
  (28, 1015, 5, 2, 24.00),
  (29, 1016, 2, 1, 32.00),
  (30, 1016, 3, 1, 38.00),
  (31, 1016, 4, 1, 68.00),
  (32, 1017, 10, 1, 86.00),
  (33, 1017, 6, 2, 28.00),
  (34, 1018, 1, 1, 48.00),
  (35, 1018, 7, 1, 54.00),
  (36, 1018, 8, 1, 18.00);

INSERT INTO marketing_spend (spend_id, channel, month, spend) VALUES
  (1, 'paid_search', '2025-03', 1200.00),
  (2, 'paid_search', '2025-04', 1500.00),
  (3, 'paid_search', '2025-05', 1700.00),
  (4, 'social', '2025-03', 800.00),
  (5, 'social', '2025-04', 900.00),
  (6, 'social', '2025-05', 1100.00),
  (7, 'email', '2025-03', 300.00),
  (8, 'email', '2025-04', 350.00),
  (9, 'email', '2025-05', 400.00),
  (10, 'organic', '2025-03', 0.00),
  (11, 'organic', '2025-04', 0.00),
  (12, 'organic', '2025-05', 0.00);
`;

export const GROWTH_SETUP = `
CREATE TABLE funnel_steps (
  step TEXT PRIMARY KEY,
  step_order INTEGER NOT NULL
);

INSERT INTO funnel_steps (step, step_order) VALUES
  ('visited', 1),
  ('signed_up', 2),
  ('added_to_cart', 3),
  ('started_checkout', 4),
  ('purchased', 5);

CREATE TABLE funnel_events (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT NOT NULL,
  step TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  source TEXT NOT NULL
);

WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 30)
INSERT INTO funnel_events (visitor_id, step, occurred_at, source)
SELECT printf('V%03d', n), 'visited', '2025-05-01', CASE WHEN n % 3 = 0 THEN 'paid' ELSE 'organic' END FROM seq;

WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 18)
INSERT INTO funnel_events (visitor_id, step, occurred_at, source)
SELECT printf('V%03d', n), 'signed_up', '2025-05-01', CASE WHEN n % 3 = 0 THEN 'paid' ELSE 'organic' END FROM seq;

WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 12)
INSERT INTO funnel_events (visitor_id, step, occurred_at, source)
SELECT printf('V%03d', n), 'added_to_cart', '2025-05-02', CASE WHEN n % 3 = 0 THEN 'paid' ELSE 'organic' END FROM seq;

WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 8)
INSERT INTO funnel_events (visitor_id, step, occurred_at, source)
SELECT printf('V%03d', n), 'started_checkout', '2025-05-02', CASE WHEN n % 3 = 0 THEN 'paid' ELSE 'organic' END FROM seq;

WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 5)
INSERT INTO funnel_events (visitor_id, step, occurred_at, source)
SELECT printf('V%03d', n), 'purchased', '2025-05-03', CASE WHEN n % 3 = 0 THEN 'paid' ELSE 'organic' END FROM seq;

CREATE TABLE subscription_activity (
  subscriber_id INTEGER NOT NULL,
  signup_month TEXT NOT NULL,
  activity_month TEXT NOT NULL,
  month_number INTEGER NOT NULL,
  active INTEGER NOT NULL,
  mrr REAL NOT NULL,
  PRIMARY KEY (subscriber_id, activity_month)
);

WITH RECURSIVE
  ids(id) AS (SELECT 1 UNION ALL SELECT id + 1 FROM ids WHERE id < 30),
  offsets(month_number) AS (SELECT 0 UNION ALL SELECT month_number + 1 FROM offsets WHERE month_number < 3),
  base AS (
    SELECT
      id,
      CASE WHEN id <= 10 THEN '2025-01' WHEN id <= 20 THEN '2025-02' ELSE '2025-03' END AS signup_month,
      month_number
    FROM ids CROSS JOIN offsets
  )
INSERT INTO subscription_activity (subscriber_id, signup_month, activity_month, month_number, active, mrr)
SELECT
  id,
  signup_month,
  substr(date(signup_month || '-01', '+' || month_number || ' months'), 1, 7),
  month_number,
  CASE
    WHEN month_number = 0 THEN 1
    WHEN month_number = 1 THEN CASE WHEN id % 10 = 0 THEN 0 ELSE 1 END
    WHEN month_number = 2 THEN CASE WHEN id % 10 IN (0, 8, 9) THEN 0 ELSE 1 END
    ELSE CASE WHEN id % 10 IN (1, 2, 3) THEN 1 ELSE 0 END
  END,
  CASE id % 3 WHEN 0 THEN 299.0 WHEN 1 THEN 99.0 ELSE 199.0 END
FROM base;

CREATE TABLE experiment_users (
  user_id INTEGER PRIMARY KEY,
  variant TEXT NOT NULL,
  device TEXT NOT NULL,
  converted INTEGER NOT NULL,
  revenue REAL NOT NULL
);

WITH RECURSIVE ids(id) AS (SELECT 1 UNION ALL SELECT id + 1 FROM ids WHERE id < 40)
INSERT INTO experiment_users (user_id, variant, device, converted, revenue)
SELECT
  id,
  CASE WHEN id <= 20 THEN 'control' ELSE 'treatment' END,
  CASE WHEN id % 2 = 0 THEN 'desktop' ELSE 'mobile' END,
  CASE
    WHEN id <= 20 AND id IN (1, 4, 6, 9, 11, 15, 18) THEN 1
    WHEN id > 20 AND id IN (21, 23, 25, 27, 28, 31, 33, 35, 37, 39) THEN 1
    ELSE 0
  END,
  CASE
    WHEN id <= 20 AND id IN (1, 4, 6, 9, 11, 15, 18) THEN 29.0 + (id % 4) * 10
    WHEN id > 20 AND id IN (21, 23, 25, 27, 28, 31, 33, 35, 37, 39) THEN 39.0 + (id % 4) * 10
    ELSE 0.0
  END
FROM ids;
`;

export const LIBRARY_SETUP = `
CREATE TABLE authors (
  author_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL
);

CREATE TABLE books (
  book_id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  author_id INTEGER NOT NULL REFERENCES authors(author_id),
  genre TEXT NOT NULL,
  published_year INTEGER NOT NULL,
  copies_total INTEGER NOT NULL
);

CREATE TABLE members (
  member_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  joined_on TEXT NOT NULL,
  city TEXT NOT NULL,
  membership_type TEXT NOT NULL
);

CREATE TABLE loans (
  loan_id INTEGER PRIMARY KEY,
  book_id INTEGER NOT NULL REFERENCES books(book_id),
  member_id INTEGER NOT NULL REFERENCES members(member_id),
  loan_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  returned_date TEXT,
  fine_cents INTEGER NOT NULL DEFAULT 0
);

INSERT INTO authors (author_id, name, country) VALUES
  (1, 'Uzma Malik', 'Pakistan'),
  (2, 'Jonas Berg', 'Sweden'),
  (3, 'Camille Laurent', 'France'),
  (4, 'Theo Okafor', 'Nigeria'),
  (5, 'Hana Mori', 'Japan'),
  (6, 'Isabel Cruz', 'Mexico');

INSERT INTO books (book_id, title, author_id, genre, published_year, copies_total) VALUES
  (1, 'The Cartographer''s Apprentice', 1, 'Fiction', 2019, 5),
  (2, 'Small Data, Big Questions', 2, 'Nonfiction', 2021, 4),
  (3, 'A Short History of Rain', 3, 'Fiction', 2018, 3),
  (4, 'The Night Market', 4, 'Mystery', 2020, 6),
  (5, 'Paper Lanterns', 5, 'Poetry', 2017, 2),
  (6, 'Salt Roads', 6, 'Nonfiction', 2022, 4),
  (7, 'The Glass Observatory', 2, 'Fiction', 2023, 5),
  (8, 'Letters to the Harbor', 3, 'Fiction', 2016, 3),
  (9, 'Codebreakers of the River', 4, 'History', 2019, 4),
  (10, 'The Last Tea House', 5, 'Fiction', 2021, 5),
  (11, 'Field Notes from Tomorrow', 1, 'Nonfiction', 2024, 2),
  (12, 'Midnight in Oaxaca', 6, 'Mystery', 2020, 4);

INSERT INTO members (member_id, full_name, email, joined_on, city, membership_type) VALUES
  (1, 'Amara Okafor', 'amara.okafor@example.com', '2023-01-15', 'Portland', 'Premium'),
  (2, 'Ben Castillo', 'ben.castillo@example.com', '2023-04-02', 'Austin', 'Basic'),
  (3, 'Chloe Park', 'chloe.park@example.com', '2023-09-19', 'Seattle', 'Premium'),
  (4, 'Devon Reed', 'devon.reed@example.com', '2024-02-11', 'Portland', 'Student'),
  (5, 'Elena Rossi', 'elena.rossi@example.com', '2024-05-27', 'Denver', 'Basic'),
  (6, 'Farah Ahmed', 'farah.ahmed@example.com', '2024-08-03', 'Austin', 'Premium'),
  (7, 'Gavin Liu', 'gavin.liu@example.com', '2024-11-14', 'Seattle', 'Student'),
  (8, 'Hannah Cole', 'hannah.cole@example.com', '2025-01-09', 'Portland', 'Basic'),
  (9, 'Idris Bello', 'idris.bello@example.com', '2025-02-18', 'Denver', 'Premium'),
  (10, 'Jules Martin', 'jules.martin@example.com', '2025-03-22', 'Seattle', 'Student');

INSERT INTO loans (loan_id, book_id, member_id, loan_date, due_date, returned_date, fine_cents) VALUES
  (1, 1, 1, '2025-04-01', '2025-04-15', '2025-04-12', 0),
  (2, 4, 2, '2025-04-03', '2025-04-17', '2025-04-20', 150),
  (3, 2, 3, '2025-04-05', '2025-04-19', '2025-04-18', 0),
  (4, 7, 4, '2025-04-08', '2025-04-22', '2025-04-22', 0),
  (5, 10, 5, '2025-04-10', '2025-04-24', '2025-04-29', 250),
  (6, 3, 6, '2025-04-12', '2025-04-26', '2025-04-25', 0),
  (7, 5, 7, '2025-04-15', '2025-04-29', NULL, 0),
  (8, 12, 8, '2025-04-18', '2025-05-02', '2025-05-01', 0),
  (9, 6, 1, '2025-04-21', '2025-05-05', '2025-05-07', 100),
  (10, 9, 9, '2025-04-24', '2025-05-08', NULL, 0),
  (11, 1, 3, '2025-05-01', '2025-05-15', '2025-05-14', 0),
  (12, 4, 10, '2025-05-03', '2025-05-17', '2025-05-19', 100),
  (13, 8, 6, '2025-05-06', '2025-05-20', '2025-05-20', 0),
  (14, 2, 2, '2025-05-10', '2025-05-24', '2025-05-30', 300),
  (15, 10, 4, '2025-05-14', '2025-05-28', NULL, 0),
  (16, 7, 9, '2025-05-18', '2025-06-01', '2025-06-01', 0),
  (17, 4, 1, '2025-05-25', '2025-06-08', NULL, 0),
  (18, 1, 6, '2025-06-01', '2025-06-15', '2025-06-13', 0),
  (19, 5, 8, '2025-06-03', '2025-06-17', NULL, 0),
  (20, 9, 3, '2025-06-05', '2025-06-19', '2025-06-21', 100);
`;

/** Combined schema used for the final Harbor Goods growth-strategy capstone. */
export const CAPSTONE_SETUP = `${SHOP_SETUP}\n${GROWTH_SETUP}`;

export const ALL_DATASETS: Record<string, { label: string; sql: string }> = {
  bookstore: { label: "Readwell Bookstore", sql: BOOKSTORE_SETUP },
  cafes: { label: "Neighborhood Cafés", sql: CAFE_SETUP },
  shop: { label: "Harbor Goods", sql: SHOP_SETUP },
  growth: { label: "Harbor Goods Growth Data", sql: GROWTH_SETUP },
  library: { label: "Riverbend Library", sql: LIBRARY_SETUP },
  capstone: { label: "Harbor Goods — Complete Dataset", sql: CAPSTONE_SETUP },
};

export type DatasetId = keyof typeof ALL_DATASETS;
