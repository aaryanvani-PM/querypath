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
