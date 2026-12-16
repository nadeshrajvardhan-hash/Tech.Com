import type { GuideChapterEntry, GuideDifficulty, GuideTopicEntry } from './python-guide-types.ts';

export type { GuideChapterEntry, GuideDifficulty, GuideTopicEntry };

export const SQL_MASTERY_GUIDE_CHAPTERS: GuideChapterEntry[] = [
  {
    id: 'sqg-ch-01',
    number: 1,
    title: '1. SQL Basics',
    description:
      'Query, filter, sort, insert, update, delete, and paginate relational records using the Northwind sample tables.',
    level: 'Beginner',
    topics: [
      {
        id: 'sqg-01-01',
        section: '1.1',
        title: '1.1 SQL HOME and Intro',
        summary:
          'Understand SQL, relational databases (rows, columns, keys), dialects, and the Northwind sample tables used throughout this guide.',
        notes: [
          'SQL (Structured Query Language) is the standard language for storing, manipulating, and retrieving data across MySQL, SQL Server, MS Access, Oracle, PostgreSQL, and SQLite.',
          'A relational database organizes data into tables (rows = records, columns = fields) connected by primary and foreign keys.',
          'Sample Northwind tables pre-loaded in this lab: Customers, Orders, Products, Categories, OrderDetails, Employees, Suppliers, and Shippers.',
        ],
        code: `-- Inspect the pre-loaded Northwind Customers table
SELECT CustomerID, CustomerName, City, Country
FROM Customers
LIMIT 5;`,
        codeCaption: 'Exploring the Northwind Customers table in the SQL Code Lab.',
      },
      {
        id: 'sqg-01-02',
        section: '1.2',
        title: '1.2 SQL Syntax',
        summary:
          'Learn SQL keyword case-insensitivity, semicolon statement termination, and the core DML/DDL command vocabulary.',
        notes: [
          'SQL keywords are not case-sensitive (SELECT and select work identically), though UPPERCASE keywords improve readability.',
          'End SQL statements with a semicolon (;) to separate multiple commands cleanly.',
          'Core SQL commands: SELECT, INSERT INTO, UPDATE, DELETE, CREATE DATABASE, ALTER DATABASE, CREATE TABLE, ALTER TABLE, DROP TABLE, CREATE INDEX, and DROP INDEX.',
        ],
        code: `SELECT * FROM Customers;                 -- get all columns, all rows
select * from customers;                 -- same: keywords are not case-sensitive
SELECT CustomerName, City FROM Customers;`,
        codeCaption: 'Basic SQL statements and keyword case-insensitivity.',
      },
      {
        id: 'sqg-01-03',
        section: '1.3',
        title: '1.3 SQL SELECT',
        summary:
          'Read specific columns, select all columns with *, and evaluate standalone expressions with SELECT.',
        notes: [
          'SELECT column1, column2 FROM table_name retrieves only the columns you need.',
          'SELECT * FROM table_name returns every column in the table.',
          'You can also evaluate computed expressions directly without a table, such as SELECT 2 + 3 AS result;.',
        ],
        code: `SELECT CustomerName, City FROM Customers; -- only two columns
SELECT * FROM Customers LIMIT 5;          -- all columns
SELECT 2 + 3 AS result;                   -- expressions need no table`,
        codeCaption: 'Selecting targeted columns, all columns, and calculated expressions.',
      },
      {
        id: 'sqg-01-04',
        section: '1.4',
        title: '1.4 SQL SELECT DISTINCT',
        summary:
          'Eliminate duplicate rows with DISTINCT and count unique values using COUNT(DISTINCT col).',
        notes: [
          'SELECT DISTINCT returns only unique values for the specified column or combination of columns.',
          'Combine COUNT(DISTINCT Country) to find how many unique categories exist in a column.',
          'Multi-column DISTINCT (Country, City) keeps each unique pair once.',
        ],
        code: `SELECT DISTINCT Country FROM Customers;            -- unique countries
SELECT COUNT(DISTINCT Country) AS UniqueCountries FROM Customers;
SELECT DISTINCT Country, City FROM Customers;      -- unique country+city pairs`,
        codeCaption: 'Removing duplicate countries and counting unique values with DISTINCT.',
      },
      {
        id: 'sqg-01-05',
        section: '1.5',
        title: '1.5 SQL WHERE',
        summary:
          'Filter rows with WHERE using comparison operators (=, >, <, >=, <=, <> / !=) as well as BETWEEN, LIKE, and IN.',
        notes: [
          'WHERE filters records in SELECT, UPDATE, and DELETE statements based on one or more conditions.',
          'Wrap text literals in single quotes (\'Mexico\'); leave numeric values unquoted (1, 30).',
          'Core comparison operators: = (equal), > / <, >= / <=, <> or != (not equal), BETWEEN (range), LIKE (pattern), and IN (list match).',
        ],
        code: `SELECT * FROM Customers WHERE Country = 'Mexico';
SELECT * FROM Customers WHERE CustomerID = 1;
SELECT * FROM Products WHERE Price > 30;`,
        codeCaption: 'Filtering text and numeric columns with WHERE conditions.',
      },
      {
        id: 'sqg-01-06',
        section: '1.6',
        title: '1.6 SQL ORDER BY',
        summary:
          'Sort query results ascending (ASC) or descending (DESC) across one or multiple columns.',
        notes: [
          'ORDER BY sorts output ascending (ASC) by default; add DESC to sort from highest to lowest.',
          'Multi-column sorting (ORDER BY Country ASC, CustomerName DESC) breaks ties using subsequent columns.',
        ],
        code: `SELECT ProductName, Price FROM Products ORDER BY Price;      -- low to high
SELECT ProductName, Price FROM Products ORDER BY Price DESC; -- high to low
SELECT CustomerName, Country FROM Customers ORDER BY Country ASC, CustomerName DESC;`,
        codeCaption: 'Single-column and multi-column sorting with ASC and DESC.',
      },
      {
        id: 'sqg-01-07',
        section: '1.7',
        title: '1.7 SQL AND, OR, NOT',
        summary:
          'Combine boolean filter clauses with AND, OR, NOT, and parentheses to control evaluation precedence.',
        notes: [
          'AND requires all conditions to be true; OR requires at least one condition to be true; NOT reverses a condition.',
          'AND is evaluated before OR — always use parentheses around OR groups when mixing them with AND.',
          'NOT pairs cleanly with LIKE, BETWEEN, and IN (NOT LIKE, NOT BETWEEN, NOT IN).',
        ],
        code: `SELECT * FROM Customers WHERE Country = 'Germany' AND City = 'Berlin';
SELECT * FROM Customers WHERE Country = 'Germany' AND (City = 'Berlin' OR City = 'Stuttgart');
SELECT * FROM Customers WHERE NOT Country = 'Germany' AND City NOT IN ('Paris', 'London');
SELECT * FROM Customers WHERE CustomerID NOT BETWEEN 2 AND 4;`,
        codeCaption: 'Combining AND, OR, NOT, and parentheses in WHERE filters.',
      },
      {
        id: 'sqg-01-08',
        section: '1.8',
        title: '1.8 SQL INSERT INTO',
        summary:
          'Add new single or multi-row records into a table by specifying columns explicitly or supplying all values in order.',
        notes: [
          'Specifying the column list (INSERT INTO table (c1, c2) VALUES (...)) is recommended so inserts stay safe if the schema changes.',
          'Omitting the column list requires supplying values for every column in exact table order.',
          'Insert several rows in one statement by separating value tuples with commas.',
        ],
        code: `CREATE TEMP TABLE NewCustomers (CustomerName TEXT, City TEXT, Country TEXT);

-- Specify columns (recommended)
INSERT INTO NewCustomers (CustomerName, City, Country)
VALUES ('Cardinal', 'Stavanger', 'Norway');

-- Several rows at once
INSERT INTO NewCustomers (CustomerName, City, Country)
VALUES ('Greasy Burger', 'London', 'UK'),
       ('Nordic Roasters', 'Oslo', 'Norway');

SELECT * FROM NewCustomers;`,
        codeCaption: 'Inserting single and multiple rows cleanly with INSERT INTO.',
      },
      {
        id: 'sqg-01-09',
        section: '1.9',
        title: '1.9 SQL NULL Values',
        summary:
          'Test for missing or unknown values accurately using IS NULL and IS NOT NULL instead of =.',
        notes: [
          'NULL represents a missing or unknown value — it is not equal to 0 or an empty string.',
          'Standard equality (= NULL or <> NULL) never matches; always use IS NULL or IS NOT NULL.',
        ],
        code: `SELECT CustomerName, ContactName, Address
FROM Customers
WHERE Address IS NULL;

SELECT CustomerName, ContactName, Address
FROM Customers
WHERE Address IS NOT NULL;`,
        codeCaption: 'Detecting missing vs populated fields with IS NULL and IS NOT NULL.',
      },
      {
        id: 'sqg-01-10',
        section: '1.10',
        title: '1.10 SQL UPDATE',
        summary:
          'Modify existing rows safely with UPDATE ... SET ... WHERE and compute column updates with expressions.',
        notes: [
          'Always include a WHERE clause in UPDATE statements — omitting WHERE updates every single row in the table!',
          'You can update multiple columns in one SET clause or recalculate numeric columns with expressions like Price = Price * 1.10.',
        ],
        code: `CREATE TEMP TABLE DemoProducts AS SELECT ProductID, ProductName, CategoryID, Price FROM Products;

UPDATE DemoProducts
SET Price = ROUND(Price * 1.10, 2)
WHERE CategoryID = 2;

SELECT * FROM DemoProducts ORDER BY ProductID;`,
        codeCaption: 'Safely updating filtered rows using expressions in UPDATE ... SET.',
      },
      {
        id: 'sqg-01-11',
        section: '1.11',
        title: '1.11 SQL DELETE',
        summary:
          'Remove targeted rows with DELETE FROM ... WHERE, and contrast DELETE, TRUNCATE TABLE, and DROP TABLE.',
        notes: [
          'DELETE FROM table WHERE condition deletes only matching rows; omitting WHERE deletes every row while keeping the table structure.',
          'TRUNCATE TABLE removes all rows rapidly while preserving the table schema (in SQLite, DELETE FROM table clears all rows).',
          'DROP TABLE permanently deletes both the table data and the table definition itself.',
        ],
        code: `CREATE TEMP TABLE ScratchCustomers AS SELECT CustomerID, CustomerName, Country FROM Customers;

DELETE FROM ScratchCustomers WHERE CustomerName = 'Alfreds Futterkiste';
SELECT * FROM ScratchCustomers;`,
        codeCaption: 'Deleting specific rows safely without dropping the table.',
      },
      {
        id: 'sqg-01-12',
        section: '1.12',
        title: '1.12 SQL SELECT TOP / LIMIT / FETCH',
        summary:
          'Restrict and paginate result sets using LIMIT/OFFSET (MySQL, PostgreSQL, SQLite), TOP (SQL Server), and FETCH FIRST (Oracle/standard).',
        notes: [
          'MySQL, PostgreSQL, and SQLite use LIMIT n [OFFSET m] at the end of the query.',
          'SQL Server / MS Access use SELECT TOP n (or TOP 50 PERCENT); Oracle 12c+ / ANSI SQL use FETCH FIRST n ROWS ONLY (old Oracle used WHERE ROWNUM <= n).',
          'Pair ORDER BY with LIMIT to build top-N rankings such as the 5 most expensive products.',
        ],
        code: `-- MySQL / PostgreSQL / SQLite
SELECT * FROM Customers LIMIT 3;
SELECT * FROM Customers LIMIT 3 OFFSET 2;             -- skip 2 rows
SELECT ProductName, Price FROM Products ORDER BY Price DESC LIMIT 5; -- 5 most expensive
-- SQL Server: SELECT TOP 3 * FROM Customers;
-- Standard SQL / Oracle 12c+: SELECT * FROM Customers FETCH FIRST 3 ROWS ONLY;`,
        codeCaption: 'Limiting row counts and computing Top-N results across SQL dialects.',
      },
    ],
  },
  {
    id: 'sqg-ch-02',
    number: 2,
    title: '2. Functions, Pattern Matching, Joins',
    description:
      'Summarize datasets with aggregates, match text patterns, combine tables with every JOIN type and UNION, group with HAVING, and master subqueries, CASE, NULL functions, stored procedures, and operators.',
    level: 'Intermediate',
    topics: [
      {
        id: 'sqg-02-01',
        section: '2.1',
        title: '2.1 Aggregate Functions',
        summary:
          'Summarize many rows into a single metric with MIN, MAX, COUNT, SUM, and AVG while understanding how they treat NULLs.',
        notes: [
          'Aggregate functions compute one value across a set of rows: MIN, MAX, COUNT, SUM, and AVG.',
          'All aggregate functions ignore NULL values automatically except COUNT(*), which counts every row including NULLs.',
        ],
        code: `SELECT
  COUNT(*) AS ProductCount,
  MIN(Price) AS MinPrice,
  MAX(Price) AS MaxPrice,
  ROUND(AVG(Price), 2) AS AvgPrice,
  ROUND(SUM(Price), 2) AS TotalCatalogPrice
FROM Products;`,
        codeCaption: 'Summarizing the Products table with all five core aggregate functions.',
      },
      {
        id: 'sqg-02-02',
        section: '2.2',
        title: '2.2 SQL MIN() and MAX()',
        summary:
          'Find smallest and largest values across an entire table, filtered subsets, or grouped categories.',
        notes: [
          'MIN(col) returns the lowest value and MAX(col) returns the highest value.',
          'Combine MIN/MAX with AS aliases, WHERE filters, and GROUP BY to compute per-category extremes.',
        ],
        code: `SELECT MIN(Price) AS SmallestPrice, MAX(Price) AS LargestPrice FROM Products;
SELECT MIN(Price) AS Cat1Min, MAX(Price) AS Cat1Max FROM Products WHERE CategoryID = 1;
SELECT CategoryID, MAX(Price) AS MaxPrice FROM Products GROUP BY CategoryID;`,
        codeCaption: 'Finding overall, filtered, and per-category MIN and MAX prices.',
      },
      {
        id: 'sqg-02-03',
        section: '2.3',
        title: '2.3 SQL COUNT(), SUM(), AVG()',
        summary:
          'Count rows or non-NULL values, sum quantities or expressions, and compare rows against AVG() subqueries.',
        notes: [
          'COUNT(*) counts all rows; COUNT(col) counts only non-NULL values; COUNT(DISTINCT col) counts unique values.',
          'SUM(Quantity) totals a column and accepts inline expressions like SUM(Quantity * 10).',
          'AVG(Price) computes the arithmetic mean and is commonly used inside a subquery to find above-average rows.',
        ],
        code: `SELECT COUNT(*) AS TotalProducts, COUNT(ProductName) AS NamedProducts FROM Products;
SELECT OrderID, SUM(Quantity) AS TotalQty FROM OrderDetails GROUP BY OrderID;
SELECT ProductName, Price FROM Products
WHERE Price > (SELECT AVG(Price) FROM Products)
ORDER BY Price DESC;`,
        codeCaption: 'Using COUNT, SUM with GROUP BY, and an above-average AVG() subquery.',
      },
      {
        id: 'sqg-02-04',
        section: '2.4',
        title: '2.4 SQL LIKE and Wildcards',
        summary:
          'Search text patterns using LIKE, NOT LIKE, % (zero or more chars), and _ (single char), plus dialect wildcards.',
        notes: [
          'Standard SQL LIKE wildcards: % matches any sequence of 0 or more characters; _ matches exactly one character.',
          'Examples: \'a%\' (starts with a), \'%a\' (ends with a), \'%or%\' (contains "or"), \'_r%\' (2nd letter is r), \'a__%\' (starts with a, length >= 3).',
          'Dialect note: MS Access uses *, ?, #; SQL Server also supports character sets like [bsp]%, [a-c]%, and [!bsp]%.',
        ],
        code: `SELECT CustomerName, City FROM Customers WHERE CustomerName LIKE 'a%';     -- starts with a
SELECT CustomerName, City FROM Customers WHERE CustomerName LIKE '%or%';   -- contains "or"
SELECT CustomerName, City FROM Customers WHERE CustomerName LIKE '_r%';    -- 2nd letter is r
SELECT CustomerName, City FROM Customers WHERE CustomerName NOT LIKE 'a%';`,
        codeCaption: 'Pattern matching customer names with % and _ wildcards.',
      },
      {
        id: 'sqg-02-05',
        section: '2.5',
        title: '2.5 SQL IN and BETWEEN',
        summary:
          'Match discrete value lists or subqueries with IN / NOT IN and inclusive numeric, text, or date ranges with BETWEEN.',
        notes: [
          'IN (\'Germany\', \'France\', \'UK\') is a clean shorthand for multiple OR equality checks and also accepts a subquery like IN (SELECT Country FROM Suppliers).',
          'BETWEEN low AND high is inclusive on both endpoints and works on numbers, text (alphabetical order), and ISO dates.',
        ],
        code: `SELECT CustomerName, Country FROM Customers WHERE Country IN ('Germany', 'France', 'UK');
SELECT CustomerName, Country FROM Customers WHERE Country IN (SELECT Country FROM Suppliers);
SELECT ProductName, Price FROM Products WHERE Price BETWEEN 10 AND 20 ORDER BY Price;
SELECT OrderID, OrderDate FROM Orders WHERE OrderDate BETWEEN '1996-07-01' AND '1996-07-31';`,
        codeCaption: 'Filtering with IN lists, IN subqueries, and inclusive BETWEEN ranges.',
      },
      {
        id: 'sqg-02-06',
        section: '2.6',
        title: '2.6 SQL Aliases',
        summary:
          'Rename output columns and tables temporarily using AS, quoted aliases with spaces, and string concatenation.',
        notes: [
          'Column aliases (AS AliasName) make result headers readable; wrap aliases containing spaces in double quotes ("My Great Customers").',
          'Standard SQL/SQLite concatenates text with ||, while MySQL and SQL Server use CONCAT(a, b, c).',
          'Short table aliases (Customers AS c, Orders AS o) keep multi-table joins concise and unambiguous.',
        ],
        code: `SELECT CustomerID AS ID, CustomerName AS "My Great Customers",
       COALESCE(Address, 'N/A') || ', ' || City || ', ' || Country AS FullAddress
FROM Customers;

SELECT o.OrderID, c.CustomerName
FROM Customers AS c
INNER JOIN Orders AS o ON c.CustomerID = o.CustomerID;`,
        codeCaption: 'Column aliases, quoted aliases, string concatenation, and table aliases.',
      },
      {
        id: 'sqg-02-07',
        section: '2.7',
        title: '2.7 SQL Joins (overview)',
        summary:
          'Understand how JOIN combines rows across related tables via primary/foreign keys and compare all six join types.',
        notes: [
          'A JOIN matches rows across two or more tables using a related key column (typically a primary key to a foreign key).',
          'Join types: INNER (matching rows in both), LEFT (all left + matches), RIGHT (all right + matches), FULL (all rows from both), SELF (table joined to itself), and CROSS JOIN (every combination).',
        ],
        code: `SELECT Orders.OrderID, Customers.CustomerName, Orders.OrderDate
FROM Orders
INNER JOIN Customers ON Orders.CustomerID = Customers.CustomerID;`,
        codeCaption: 'Joining Orders to Customers on their shared CustomerID key.',
      },
      {
        id: 'sqg-02-08',
        section: '2.8',
        title: '2.8 SQL INNER JOIN',
        summary:
          'Return only rows with matching keys in both tables and chain multiple INNER JOIN clauses across three tables.',
        notes: [
          'INNER JOIN (or simply JOIN) keeps only pairs of rows where the ON condition matches in both tables.',
          'You can join three or more tables sequentially, such as Orders -> Customers -> Shippers.',
        ],
        code: `-- Join two tables
SELECT Orders.OrderID, Customers.CustomerName
FROM Orders
INNER JOIN Customers ON Orders.CustomerID = Customers.CustomerID;

-- Join three tables
SELECT Orders.OrderID, Customers.CustomerName, Shippers.ShipperName
FROM Orders
INNER JOIN Customers ON Orders.CustomerID = Customers.CustomerID
INNER JOIN Shippers ON Orders.ShipperID = Shippers.ShipperID;`,
        codeCaption: 'Two-table and three-table INNER JOIN queries.',
      },
      {
        id: 'sqg-02-09',
        section: '2.9',
        title: '2.9 SQL LEFT JOIN',
        summary:
          'Keep every row from the left table with NULLs for unmatched right rows, and detect unmatched entities with WHERE right.key IS NULL.',
        notes: [
          'LEFT JOIN returns all rows from the left table plus matching rows from the right table; missing right columns become NULL.',
          'Adding WHERE Orders.OrderID IS NULL is the classic anti-join pattern to find customers who have never placed an order.',
        ],
        code: `-- All customers and their orders (NULL if none)
SELECT Customers.CustomerName, Orders.OrderID
FROM Customers
LEFT JOIN Orders ON Customers.CustomerID = Orders.CustomerID
ORDER BY Customers.CustomerName;

-- Customers who never ordered
SELECT Customers.CustomerName
FROM Customers
LEFT JOIN Orders ON Customers.CustomerID = Orders.CustomerID
WHERE Orders.OrderID IS NULL;`,
        codeCaption: 'Preserving all left-table rows and finding customers with no orders.',
      },
      {
        id: 'sqg-02-10',
        section: '2.10',
        title: '2.10 SQL RIGHT JOIN',
        summary:
          'Return all rows from the right table plus matching rows from the left table (leaving unmatched left columns NULL).',
        notes: [
          'RIGHT JOIN mirrors LEFT JOIN by preserving every row in the right table, even when no matching row exists on the left.',
          'Orders RIGHT JOIN Employees returns every employee, including those with zero orders assigned.',
        ],
        code: `SELECT Orders.OrderID, Employees.LastName, Employees.FirstName
FROM Orders
RIGHT JOIN Employees ON Orders.EmployeeID = Employees.EmployeeID
ORDER BY Orders.OrderID;`,
        codeCaption: 'Listing all employees with their orders via RIGHT JOIN.',
      },
      {
        id: 'sqg-02-11',
        section: '2.11',
        title: '2.11 SQL FULL (OUTER) JOIN',
        summary:
          'Include all rows from both tables with NULLs on whichever side has no match, plus the MySQL LEFT JOIN UNION RIGHT JOIN workaround.',
        notes: [
          'FULL OUTER JOIN returns every matched row plus unmatched rows from both the left and right tables.',
          'MySQL does not support FULL OUTER JOIN directly; emulate it by combining LEFT JOIN and RIGHT JOIN with UNION.',
        ],
        code: `-- Standard FULL OUTER JOIN
SELECT Customers.CustomerName, Orders.OrderID
FROM Customers
FULL OUTER JOIN Orders ON Customers.CustomerID = Orders.CustomerID
ORDER BY Customers.CustomerName;

-- MySQL-compatible workaround using UNION
SELECT c.CustomerName, o.OrderID FROM Customers c LEFT JOIN Orders o ON c.CustomerID = o.CustomerID
UNION
SELECT c.CustomerName, o.OrderID FROM Customers c RIGHT JOIN Orders o ON c.CustomerID = o.CustomerID;`,
        codeCaption: 'FULL OUTER JOIN and the portable UNION emulation pattern.',
      },
      {
        id: 'sqg-02-12',
        section: '2.12',
        title: '2.12 SQL Self JOIN',
        summary:
          'Join a table to itself using distinct aliases to compare peer rows (same city) or hierarchies (employee -> manager), plus CROSS JOIN.',
        notes: [
          'A Self JOIN references the same table twice under different aliases (A and B, or e and m).',
          'Use A.CustomerID <> B.CustomerID AND A.City = B.City to find pairs of customers in the same city.',
          'CROSS JOIN produces the Cartesian product of every combination of rows from two tables.',
        ],
        code: `-- Customers from the same city
SELECT A.CustomerName AS Customer1, B.CustomerName AS Customer2, A.City
FROM Customers A, Customers B
WHERE A.CustomerID < B.CustomerID AND A.City = B.City
ORDER BY A.City;

-- Employee and manager from the same table
SELECT e.FirstName || ' ' || e.LastName AS Employee,
       m.FirstName || ' ' || m.LastName AS Manager
FROM Employees e
LEFT JOIN Employees m ON e.ManagerID = m.EmployeeID;`,
        codeCaption: 'Finding same-city customer pairs and employee-manager hierarchies via Self JOIN.',
      },
      {
        id: 'sqg-02-13',
        section: '2.13',
        title: '2.13 SQL UNION and UNION ALL',
        summary:
          'Stack rows vertically from two or more compatible SELECT queries with UNION (deduplicated) or UNION ALL (keeps duplicates, faster).',
        notes: [
          'Each SELECT inside a UNION must return the exact same number of columns with compatible data types in the same order.',
          'UNION removes duplicate rows automatically; UNION ALL keeps all duplicates and avoids the deduplication cost.',
          'Add a literal label column (\'Customer\' AS Type vs \'Supplier\') to identify each row’s source table.',
        ],
        code: `SELECT City FROM Customers
UNION
SELECT City FROM Suppliers
ORDER BY City;

SELECT 'Customer' AS Type, ContactName, City, Country FROM Customers
UNION ALL
SELECT 'Supplier', ContactName, City, Country FROM Suppliers
ORDER BY Country, Type;`,
        codeCaption: 'Combining Customer and Supplier cities and labeling combined sources.',
      },
      {
        id: 'sqg-02-14',
        section: '2.14',
        title: '2.14 SQL GROUP BY and HAVING',
        summary:
          'Group rows for per-group aggregation with GROUP BY, filter groups after aggregation with HAVING, and master SQL clause order.',
        notes: [
          'WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY (e.g. HAVING COUNT(CustomerID) > 1).',
          'Standard SQL clause order: SELECT -> FROM / JOIN -> WHERE -> GROUP BY -> HAVING -> ORDER BY -> LIMIT / TOP.',
        ],
        code: `SELECT Country, COUNT(CustomerID) AS CustomerCount
FROM Customers
GROUP BY Country
ORDER BY CustomerCount DESC;

SELECT Shippers.ShipperName, COUNT(Orders.OrderID) AS NumberOfOrders
FROM Orders
LEFT JOIN Shippers ON Orders.ShipperID = Shippers.ShipperID
GROUP BY Shippers.ShipperName
HAVING COUNT(Orders.OrderID) >= 1;`,
        codeCaption: 'Grouping counts by country and shipper with HAVING filters.',
      },
      {
        id: 'sqg-02-15',
        section: '2.15',
        title: '2.15 SQL EXISTS',
        summary:
          'Test whether a correlated subquery returns at least one matching row using EXISTS and NOT EXISTS.',
        notes: [
          'EXISTS evaluates to TRUE as soon as the subquery finds a single matching row (short-circuiting efficiently).',
          'NOT EXISTS finds parent records that have zero matching child rows (e.g. suppliers with no listed products).',
        ],
        code: `SELECT SupplierName FROM Suppliers
WHERE EXISTS (
  SELECT 1 FROM Products
  WHERE Products.SupplierID = Suppliers.SupplierID AND Price < 20
);

SELECT SupplierName FROM Suppliers
WHERE NOT EXISTS (
  SELECT 1 FROM Products
  WHERE Products.SupplierID = Suppliers.SupplierID
);`,
        codeCaption: 'Filtering suppliers using EXISTS and NOT EXISTS correlated subqueries.',
      },
      {
        id: 'sqg-02-16',
        section: '2.16',
        title: '2.16 SQL ANY and ALL',
        summary:
          'Compare a value against a subquery’s results using ANY (at least one match) and ALL (matches every value), plus portable equivalents.',
        notes: [
          'ANY is TRUE if the comparison holds for at least one value returned by the subquery (e.g. Price > ANY (...) equals Price > (SELECT MIN(...))).',
          'ALL is TRUE only if the comparison holds for every value returned by the subquery (e.g. Price > ALL (...) equals Price > (SELECT MAX(...))).',
          'Dialect note: MySQL/PostgreSQL/SQL Server support ANY/ALL natively; in SQLite use IN / MIN / MAX equivalents as shown.',
        ],
        code: `-- Standard SQL (MySQL/PG/SQL Server):
-- WHERE ProductID = ANY (SELECT ProductID FROM OrderDetails WHERE Quantity = 10)
-- WHERE Price > ALL (SELECT Price FROM Products WHERE CategoryID = 1)

-- Portable SQLite-runnable equivalents:
SELECT ProductName, Price FROM Products
WHERE ProductID IN (SELECT ProductID FROM OrderDetails WHERE Quantity >= 10);

SELECT ProductName, Price FROM Products
WHERE Price > (SELECT MAX(Price) FROM Products WHERE CategoryID = 1);`,
        codeCaption: 'ANY and ALL semantics with portable SQLite-compatible equivalents.',
      },
      {
        id: 'sqg-02-17',
        section: '2.17',
        title: '2.17 SQL SELECT INTO and INSERT INTO SELECT',
        summary:
          'Create new tables from query results (SELECT INTO / CREATE TABLE AS SELECT) and copy rows into existing tables with INSERT INTO SELECT.',
        notes: [
          'SQL Server / MS Access use SELECT * INTO NewTable FROM OldTable to create a new backup table; MySQL, PostgreSQL, and SQLite use CREATE TABLE NewTable AS SELECT * FROM OldTable.',
          'INSERT INTO TargetTable (cols) SELECT cols FROM SourceTable appends matching query results into an already-existing table.',
        ],
        code: `-- Create a new backup table from a query (MySQL / PostgreSQL / SQLite)
CREATE TEMP TABLE CustomersGermany AS
SELECT CustomerName, Country FROM Customers WHERE Country = 'Germany';

-- Copy additional rows into an existing table with INSERT INTO SELECT
INSERT INTO CustomersGermany (CustomerName, Country)
SELECT SupplierName, Country FROM Suppliers WHERE Country = 'Germany';

SELECT * FROM CustomersGermany;`,
        codeCaption: 'Creating tables from queries and appending rows via INSERT INTO SELECT.',
      },
      {
        id: 'sqg-02-18',
        section: '2.18',
        title: '2.18 SQL CASE',
        summary:
          'Add conditional if/else logic inside SELECT projections and ORDER BY clauses using searched and simple CASE expressions.',
        notes: [
          'CASE evaluates WHEN conditions top-to-bottom and returns the THEN result of the first true match (or ELSE, or NULL if ELSE is omitted).',
          'Use CASE inside ORDER BY to sort conditionally (e.g. fall back to Country when City is NULL).',
          'Simple CASE (CASE Country WHEN \'UK\' THEN \'Britain\' ELSE Country END) matches one column against discrete values.',
        ],
        code: `SELECT OrderID, Quantity,
  CASE
    WHEN Quantity > 30 THEN 'The quantity is greater than 30'
    WHEN Quantity = 30 THEN 'The quantity is 30'
    ELSE 'The quantity is under 30'
  END AS QuantityText
FROM OrderDetails;

SELECT CustomerName, City,
  CASE Country WHEN 'UK' THEN 'Britain' ELSE Country END AS DisplayCountry
FROM Customers
ORDER BY (CASE WHEN City IS NULL THEN Country ELSE City END);`,
        codeCaption: 'Searched CASE, simple CASE, and conditional ORDER BY sorting.',
      },
      {
        id: 'sqg-02-19',
        section: '2.19',
        title: '2.19 SQL NULL Functions',
        summary:
          'Replace NULLs cleanly in calculations using standard COALESCE(), dialect helpers (IFNULL, ISNULL, NVL), and NULLIF().',
        notes: [
          'Arithmetic involving NULL yields NULL; replace missing numbers with 0 using standard COALESCE(col, 0) (first non-NULL value).',
          'Dialect equivalents: IFNULL(a, b) in MySQL/SQLite, ISNULL(a, b) in SQL Server, NVL(a, b) in Oracle.',
          'NULLIF(a, b) returns NULL when a equals b (very useful to guard against divide-by-zero).',
        ],
        code: `SELECT ProductName,
       Price,
       COALESCE(Unit, 'Standard Pack') AS DisplayUnit,
       IFNULL(Price, 0) * 10 AS TenUnitEstimate
FROM Products
LIMIT 6;

SELECT NULLIF(5, 5) AS EqualReturnsNull, COALESCE(NULL, NULL, 'fallback') AS FirstNonNull;`,
        codeCaption: 'Handling NULL values safely with COALESCE, IFNULL, and NULLIF.',
      },
      {
        id: 'sqg-02-20',
        section: '2.20',
        title: '2.20 SQL Stored Procedures',
        summary:
          'Understand how stored procedures encapsulate reusable, parameterized SQL routines in SQL Server (CREATE PROCEDURE / EXEC) and MySQL (DELIMITER / CALL).',
        notes: [
          'A stored procedure is saved SQL code stored inside the database server that applications can invoke repeatedly with parameters.',
          'SQL Server creates procedures with CREATE PROCEDURE Name @Param type AS ... GO and runs them with EXEC Name @Param = value.',
          'MySQL temporarily changes the statement delimiter (DELIMITER //), defines CREATE PROCEDURE Name(IN param type) BEGIN ... END //, and runs via CALL Name(value).',
        ],
        code: `-- SQL Server syntax:
-- CREATE PROCEDURE SelectAllCustomers @City nvarchar(30) AS
--   SELECT * FROM Customers WHERE City = @City;
-- EXEC SelectAllCustomers @City = 'London';

-- MySQL syntax:
-- DELIMITER //
-- CREATE PROCEDURE GetByCity(IN cityName VARCHAR(50))
-- BEGIN SELECT * FROM Customers WHERE City = cityName; END //
-- DELIMITER ;
-- CALL GetByCity('London');

-- Equivalent parameterized query preview in SQLite:
SELECT CustomerName, City, Country FROM Customers WHERE City = 'London';`,
        codeCaption: 'Stored procedure syntax for SQL Server & MySQL plus an executable query.',
        environmentNote:
          'SQLite does not support server-side stored procedures; SQL Server and MySQL syntax are shown in comments alongside the live equivalent query.',
      },
      {
        id: 'sqg-02-21',
        section: '2.21',
        title: '2.21 SQL Comments',
        summary:
          'Annotate queries and temporarily disable clauses using single-line (-- ) and multi-line/inline (/* ... */) SQL comments.',
        notes: [
          'Two dashes (-- comment) comment out everything from -- to the end of the line.',
          'Block comments (/* ... */) span multiple lines or comment out part of a single line cleanly.',
        ],
        code: `-- Single-line comment
SELECT * FROM Customers LIMIT 3; -- comment at end of line

/* Multi-line
   comment explaining the query */
SELECT CustomerName, /* City, */ Country FROM Customers LIMIT 5;`,
        codeCaption: 'Single-line, multi-line, and inline SQL comments.',
      },
      {
        id: 'sqg-02-22',
        section: '2.22',
        title: '2.22 SQL Operators',
        summary:
          'Review all five SQL operator groups: Arithmetic, Bitwise, Comparison, Compound, and Logical operators.',
        notes: [
          'Arithmetic (+ - * / %), Bitwise (& | ^), Comparison (= > < >= <= <>), Compound (+= -= *= /= %= &= ^= |*=), and Logical (ALL, AND, ANY, BETWEEN, EXISTS, IN, LIKE, NOT, OR, SOME).',
        ],
        code: `SELECT 30 + 20 AS AddRes, 30 - 20 AS SubRes, 30 * 20 AS MulRes, 30 / 20 AS DivRes, 30 % 20 AS ModRes;
SELECT ProductName, Price, CategoryID FROM Products WHERE Price >= 20 AND NOT CategoryID = 3;`,
        codeCaption: 'Evaluating arithmetic and logical operators in SQL queries.',
      },
    ],
  },
  {
    id: 'sqg-ch-03',
    number: 3,
    title: '3. SQL Database (DDL and Constraints)',
    description:
      'Design reliable relational schemas with DDL commands, constraints, indexes, auto-increment keys, dates, views, SQL injection prevention, prepared statements, and database hosting.',
    level: 'Intermediate',
    topics: [
      {
        id: 'sqg-03-01',
        section: '3.1',
        title: '3.1 CREATE DATABASE, DROP DATABASE, BACKUP',
        summary:
          'Manage whole databases with CREATE DATABASE, SHOW DATABASES, USE, DROP DATABASE, SQL Server BACKUP DATABASE, and mysqldump.',
        notes: [
          'CREATE DATABASE testDB creates a new database; DROP DATABASE testDB permanently removes it and all its tables.',
          'MySQL uses SHOW DATABASES and USE testDB to inspect and select databases, and mysqldump -u root -p testDB > testDB.sql for backups.',
          'SQL Server supports full backups (BACKUP DATABASE testDB TO DISK = ...) and incremental differential backups (WITH DIFFERENTIAL).',
        ],
        code: `-- Server-level DDL reference (MySQL / SQL Server):
-- CREATE DATABASE testDB;
-- SHOW DATABASES;   USE testDB;   DROP DATABASE testDB;
-- BACKUP DATABASE testDB TO DISK = 'D:\\backups\\testDB.bak' WITH DIFFERENTIAL;

-- Inspect tables currently inside this SQLite database:
SELECT name AS TableName FROM sqlite_master WHERE type = 'table' ORDER BY name;`,
        codeCaption: 'Database lifecycle DDL commands and inspecting current SQLite tables.',
      },
      {
        id: 'sqg-03-02',
        section: '3.2',
        title: '3.2 CREATE TABLE and DROP TABLE',
        summary:
          'Define new tables with typed columns, clone tables via CREATE TABLE AS SELECT, and safely drop tables with DROP TABLE IF EXISTS.',
        notes: [
          'CREATE TABLE defines table columns and types; CREATE TABLE TestTable AS SELECT ... copies both structure and data.',
          'DROP TABLE IF EXISTS avoids errors if a table does not exist, while TRUNCATE TABLE removes rows while keeping the table schema.',
        ],
        code: `DROP TABLE IF EXISTS Persons;
CREATE TABLE Persons (
  PersonID INT,
  LastName VARCHAR(255),
  FirstName VARCHAR(255),
  Address VARCHAR(255),
  City VARCHAR(255)
);

INSERT INTO Persons VALUES (1, 'Hansen', 'Ola', 'Timoteivn 10', 'Sandnes');
SELECT * FROM Persons;`,
        codeCaption: 'Creating, populating, and querying a new Persons table.',
      },
      {
        id: 'sqg-03-03',
        section: '3.3',
        title: '3.3 ALTER TABLE',
        summary:
          'Evolve existing table schemas by adding, dropping, renaming, or modifying columns and renaming tables across SQL dialects.',
        notes: [
          'ALTER TABLE tbl ADD col type adds a column; DROP COLUMN removes a column; RENAME COLUMN old TO new renames it.',
          'Changing a column’s type differs by dialect: SQL Server uses ALTER COLUMN, MySQL/Oracle use MODIFY COLUMN, and PostgreSQL uses ALTER COLUMN col TYPE new_type.',
          'Rename an entire table with ALTER TABLE OldName RENAME TO NewName.',
        ],
        code: `DROP TABLE IF EXISTS DemoClients;
CREATE TABLE DemoClients (ID INT, Name VARCHAR(100));
ALTER TABLE DemoClients ADD COLUMN Email VARCHAR(255);
ALTER TABLE DemoClients RENAME COLUMN Email TO ContactEmail;
INSERT INTO DemoClients VALUES (1, 'Acme Corp', 'hello@acme.example');
SELECT * FROM DemoClients;`,
        codeCaption: 'Adding and renaming columns with ALTER TABLE.',
      },
      {
        id: 'sqg-03-04',
        section: '3.4',
        title: '3.4 SQL Constraints',
        summary:
          'Enforce data integrity directly in the database with NOT NULL, UNIQUE, PRIMARY KEY, FOREIGN KEY, CHECK, DEFAULT, and INDEX.',
        notes: [
          'Constraints guarantee that invalid, duplicate, or orphaned data can never enter a table.',
          'The core constraint types are NOT NULL, UNIQUE, PRIMARY KEY, FOREIGN KEY, CHECK, DEFAULT, and CREATE INDEX.',
        ],
        code: `DROP TABLE IF EXISTS ConstrainedPersons;
CREATE TABLE ConstrainedPersons (
  ID INT NOT NULL PRIMARY KEY,
  Name VARCHAR(255) NOT NULL,
  Age INT CHECK (Age >= 18),
  City VARCHAR(255) DEFAULT 'Sandnes',
  Email VARCHAR(255) UNIQUE
);

INSERT INTO ConstrainedPersons (ID, Name, Age, Email) VALUES (1, 'Nora', 24, 'nora@example.com');
SELECT * FROM ConstrainedPersons;`,
        codeCaption: 'Combining PRIMARY KEY, NOT NULL, CHECK, DEFAULT, and UNIQUE in one schema.',
      },
      {
        id: 'sqg-03-05',
        section: '3.5',
        title: '3.5 NOT NULL',
        summary:
          'Require mandatory column values by declaring NOT NULL during CREATE TABLE or via dialect ALTER TABLE commands.',
        notes: [
          'NOT NULL rejects any INSERT or UPDATE that leaves the column NULL.',
          'Add or remove NOT NULL later using ALTER TABLE ... MODIFY col type NOT NULL (MySQL) or ALTER COLUMN (SQL Server).',
        ],
        code: `DROP TABLE IF EXISTS StaffDemo;
CREATE TABLE StaffDemo (
  ID INT NOT NULL,
  LastName VARCHAR(255) NOT NULL,
  Age INT
);
INSERT INTO StaffDemo VALUES (1, 'Davolio', 34), (2, 'Fuller', NULL);
SELECT * FROM StaffDemo;`,
        codeCaption: 'Enforcing required fields with NOT NULL while keeping optional fields nullable.',
      },
      {
        id: 'sqg-03-06',
        section: '3.6',
        title: '3.6 UNIQUE',
        summary:
          'Prevent duplicate values on single columns or multi-column combinations with named UNIQUE constraints.',
        notes: [
          'UNIQUE ensures all non-NULL values in a column (or combination of columns) are distinct.',
          'Use CONSTRAINT UC_Person UNIQUE (ID, LastName) to name composite uniqueness rules for easy maintenance.',
        ],
        code: `DROP TABLE IF EXISTS UniquePersons;
CREATE TABLE UniquePersons (
  ID INT NOT NULL,
  LastName VARCHAR(255),
  CONSTRAINT UC_Person UNIQUE (ID, LastName)
);
INSERT INTO UniquePersons VALUES (1, 'Hansen'), (2, 'Svendson');
SELECT * FROM UniquePersons;`,
        codeCaption: 'Enforcing a named composite UNIQUE constraint across two columns.',
      },
      {
        id: 'sqg-03-07',
        section: '3.7',
        title: '3.7 PRIMARY KEY',
        summary:
          'Uniquely identify every row in a table using a single-column or composite PRIMARY KEY.',
        notes: [
          'A PRIMARY KEY is both UNIQUE and NOT NULL; each table may have only ONE primary key.',
          'Composite primary keys combine multiple columns: CONSTRAINT PK_Person PRIMARY KEY (ID, LastName).',
        ],
        code: `DROP TABLE IF EXISTS PkPersons;
CREATE TABLE PkPersons (
  ID INT NOT NULL,
  LastName VARCHAR(255) NOT NULL,
  CONSTRAINT PK_Person PRIMARY KEY (ID, LastName)
);
INSERT INTO PkPersons VALUES (1, 'Hansen'), (1, 'Pettersen');
SELECT * FROM PkPersons;`,
        codeCaption: 'Defining a composite PRIMARY KEY to uniquely identify rows.',
      },
      {
        id: 'sqg-03-08',
        section: '3.8',
        title: '3.8 FOREIGN KEY',
        summary:
          'Link child rows to parent primary keys with FOREIGN KEY references and configure ON DELETE CASCADE, SET NULL, or RESTRICT.',
        notes: [
          'A FOREIGN KEY points to the PRIMARY KEY of another table and prevents invalid references (referential integrity).',
          'Referential actions control what happens when a parent row is deleted or updated: ON DELETE CASCADE, SET NULL, or RESTRICT.',
        ],
        code: `PRAGMA foreign_keys = ON;
DROP TABLE IF EXISTS DemoOrders;
DROP TABLE IF EXISTS DemoPeople;

CREATE TABLE DemoPeople (PersonID INT PRIMARY KEY, Name VARCHAR(100) NOT NULL);
CREATE TABLE DemoOrders (
  OrderID INT PRIMARY KEY,
  OrderNumber INT NOT NULL,
  PersonID INT,
  CONSTRAINT FK_PersonOrder FOREIGN KEY (PersonID) REFERENCES DemoPeople(PersonID)
    ON DELETE CASCADE ON UPDATE CASCADE
);

INSERT INTO DemoPeople VALUES (1, 'Ola');
INSERT INTO DemoOrders VALUES (10, 77895, 1);
SELECT p.Name, o.OrderNumber FROM DemoPeople p JOIN DemoOrders o ON p.PersonID = o.PersonID;`,
        codeCaption: 'Enforcing referential integrity with FOREIGN KEY and ON DELETE CASCADE.',
      },
      {
        id: 'sqg-03-09',
        section: '3.9',
        title: '3.9 CHECK',
        summary:
          'Validate domain rules on column values automatically using inline or named CHECK constraints.',
        notes: [
          'CHECK rejects any row where the boolean predicate evaluates to FALSE (e.g. CHECK (Age >= 18 AND City = \'Sandnes\')).',
          'Named CHECK constraints (CONSTRAINT CHK_Person CHECK (...)) can be dropped cleanly in ALTER TABLE.',
        ],
        code: `DROP TABLE IF EXISTS CheckedPersons;
CREATE TABLE CheckedPersons (
  ID INT NOT NULL,
  Age INT,
  City VARCHAR(255),
  CONSTRAINT CHK_Person CHECK (Age >= 18 AND City = 'Sandnes')
);
INSERT INTO CheckedPersons VALUES (1, 22, 'Sandnes');
SELECT * FROM CheckedPersons;`,
        codeCaption: 'Validating age and city rules with a named CHECK constraint.',
      },
      {
        id: 'sqg-03-10',
        section: '3.10',
        title: '3.10 DEFAULT',
        summary:
          'Supply automatic fallback literals or timestamps (CURRENT_DATE / GETDATE()) when INSERT omits a column.',
        notes: [
          'DEFAULT fills in a standard value such as \'Sandnes\' or CURRENT_DATE whenever a column is omitted during INSERT.',
          'SQL Server uses GETDATE() for default timestamps, while standard SQL, PostgreSQL, MySQL, and SQLite use CURRENT_DATE / CURRENT_TIMESTAMP.',
        ],
        code: `DROP TABLE IF EXISTS DefaultOrders;
CREATE TABLE DefaultOrders (
  ID INT NOT NULL PRIMARY KEY,
  City VARCHAR(255) DEFAULT 'Sandnes',
  OrderDate DATE DEFAULT CURRENT_DATE
);
INSERT INTO DefaultOrders (ID) VALUES (1);
SELECT * FROM DefaultOrders;`,
        codeCaption: 'Populating omitted columns automatically via DEFAULT values.',
      },
      {
        id: 'sqg-03-11',
        section: '3.11',
        title: '3.11 CREATE INDEX',
        summary:
          'Accelerate WHERE, JOIN, and ORDER BY lookups with single-column, composite, and UNIQUE indexes while balancing write overhead.',
        notes: [
          'An index speeds up read queries dramatically (like a book index) while adding slight overhead to INSERT/UPDATE writes.',
          'Create single, composite (LastName, FirstName), or UNIQUE indexes on frequently filtered or joined columns.',
          'Drop syntax by dialect: DROP INDEX idx (PG/Oracle/SQLite), ALTER TABLE t DROP INDEX idx (MySQL), DROP INDEX t.idx (SQL Server).',
        ],
        code: `DROP TABLE IF EXISTS IndexedPersons;
CREATE TABLE IndexedPersons (ID INT PRIMARY KEY, LastName TEXT, FirstName TEXT, Email TEXT);
CREATE INDEX idx_lastname ON IndexedPersons (LastName);
CREATE INDEX idx_pname ON IndexedPersons (LastName, FirstName);
CREATE UNIQUE INDEX uidx_email ON IndexedPersons (Email);

SELECT name, tbl_name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'IndexedPersons';`,
        codeCaption: 'Creating single, composite, and unique indexes and verifying them in sqlite_master.',
      },
      {
        id: 'sqg-03-12',
        section: '3.12',
        title: '3.12 AUTO INCREMENT',
        summary:
          'Generate sequential surrogate primary keys automatically across MySQL, SQL Server, PostgreSQL, Oracle, and SQLite.',
        notes: [
          'MySQL: INT NOT NULL AUTO_INCREMENT; SQL Server: INT IDENTITY(1,1); PostgreSQL: SERIAL; Oracle 12c+: GENERATED BY DEFAULT AS IDENTITY; SQLite: INTEGER PRIMARY KEY AUTOINCREMENT.',
          'Omit the auto-increment column during INSERT so the database assigns the next unique ID automatically.',
        ],
        code: `DROP TABLE IF EXISTS AutoPersons;
CREATE TABLE AutoPersons (
  ID INTEGER PRIMARY KEY AUTOINCREMENT,
  LastName VARCHAR(255) NOT NULL
);
INSERT INTO AutoPersons (LastName) VALUES ('Lars'), ('Nora'), ('Mina');
SELECT * FROM AutoPersons;`,
        codeCaption: 'Auto-generating primary keys with INTEGER PRIMARY KEY AUTOINCREMENT.',
      },
      {
        id: 'sqg-03-13',
        section: '3.13',
        title: '3.13 SQL Dates',
        summary:
          'Store ISO dates/timestamps cleanly, compare safely with half-open ranges, and format or extract date parts.',
        notes: [
          'Standard date formats: DATE (YYYY-MM-DD), DATETIME/TIMESTAMP (YYYY-MM-DD HH:MI:SS), TIME, and YEAR (MySQL).',
          'A time component breaks exact equality checks (= \'2008-11-11\'), so always use half-open ranges: OrderDate >= \'2008-11-11\' AND OrderDate < \'2008-11-12\'.',
          'Standard CURRENT_TIMESTAMP works across dialects; SQLite uses strftime() and julianday(), MySQL uses NOW()/DATE_ADD/DATEDIFF/DATE_FORMAT, and SQL Server uses GETDATE().',
        ],
        code: `SELECT CURRENT_TIMESTAMP AS NowUTC;
SELECT OrderID, OrderDate,
       strftime('%Y', OrderDate) AS OrderYear,
       strftime('%m', OrderDate) AS OrderMonth
FROM Orders
WHERE OrderDate >= '1996-07-01' AND OrderDate < '1996-08-01';`,
        codeCaption: 'Safe date range filtering and year/month extraction.',
      },
      {
        id: 'sqg-03-14',
        section: '3.14',
        title: '3.14 SQL Views',
        summary:
          'Save reusable virtual tables with CREATE VIEW to simplify complex queries, encapsulate logic, and restrict data access.',
        notes: [
          'A view is a saved SELECT query treated like a virtual table — it always reflects live underlying data.',
          'Create views for recurring reports like Brazil Customers or Products Above Average Price, and remove them with DROP VIEW.',
        ],
        code: `DROP VIEW IF EXISTS ProductsAboveAveragePrice;
CREATE VIEW ProductsAboveAveragePrice AS
SELECT ProductName, Price
FROM Products
WHERE Price > (SELECT AVG(Price) FROM Products);

SELECT * FROM ProductsAboveAveragePrice ORDER BY Price DESC;`,
        codeCaption: 'Creating and querying a live SQL View.',
      },
      {
        id: 'sqg-03-15',
        section: '3.15',
        title: '3.15 SQL Injection',
        summary:
          'Understand how string-concatenated SQL enables tautology (1=1), batch DROP, and login-bypass attacks, and how to prevent them.',
        notes: [
          'SQL injection occurs when untrusted user input is concatenated directly into a SQL string (e.g. "SELECT * FROM Users WHERE UserId = " + input).',
          'An attacker supplying "105 OR 1=1" returns all rows; "\' OR \'1\'=\'1" bypasses logins; "105; DROP TABLE Suppliers" attempts destructive batch execution.',
          'Prevent injection strictly with parameterized queries / prepared statements, input validation, and least-privilege database accounts.',
        ],
        code: `-- NEVER build queries by string concatenation!
-- Vulnerable: "SELECT * FROM Customers WHERE CustomerID = " + userInput
-- If userInput is "1 OR 1=1", the DB runs:
SELECT CustomerID, CustomerName, Country
FROM Customers
WHERE CustomerID = 1 OR 1 = 1; -- returns EVERY customer!`,
        codeCaption: 'Demonstrating why unsanitized OR 1=1 input leaks every row.',
      },
      {
        id: 'sqg-03-16',
        section: '3.16',
        title: '3.16 SQL Parameters and Prepared Statements',
        summary:
          'Bind user input strictly as data placeholders (?, %s, :name, @name) and compile reusable prepared statements safely.',
        notes: [
          'Placeholders ensure the database parser treats user input strictly as literal data, never as executable SQL syntax.',
          'Syntax by ecosystem: Python sqlite3 uses ?, MySQL connector uses %s, PHP PDO uses :city, SQL Server/C# uses @City, and pure MySQL supports PREPARE / EXECUTE / DEALLOCATE PREPARE.',
          'Prepared statements also improve performance by compiling the execution plan once and reusing it across calls.',
        ],
        code: `-- Parameterized query patterns across languages:
-- Python sqlite3:  cur.execute("SELECT * FROM Customers WHERE City = ?", (user_input,))
-- PHP PDO:         $stmt = $pdo->prepare("SELECT * FROM Customers WHERE City = :city");
-- SQL Server / C#: cmd.CommandText = "SELECT * FROM Customers WHERE City = @City";
-- MySQL SQL:       PREPARE stmt FROM 'SELECT * FROM Customers WHERE Country = ?';

-- Safe single-value lookup preview:
SELECT CustomerName, City, Country FROM Customers WHERE Country = 'Germany';`,
        codeCaption: 'Safe parameter placeholder conventions across SQL ecosystems.',
      },
      {
        id: 'sqg-03-17',
        section: '3.17',
        title: '3.17 SQL Hosting',
        summary:
          'Understand production database hosting components: RDBMS servers, backend runtimes, managed cloud SQL services, backups, and SSL.',
        notes: [
          'A database-driven web app combines an RDBMS server (PostgreSQL, MySQL, SQL Server), a server-side runtime (Node.js, Python, PHP, ASP.NET), and a host.',
          'Managed cloud options include Google Cloud SQL, AWS RDS, and Azure SQL, as well as shared MySQL hosting.',
          'Production essentials: automated backups, encrypted SSL/TLS connections, strong credentials, and least-privilege accounts.',
        ],
        code: `-- Quick schema health audit query useful on any hosted SQL database
SELECT type, COUNT(*) AS ObjectCount
FROM sqlite_master
GROUP BY type
ORDER BY type;`,
        codeCaption: 'Auditing database object counts (tables, views, indexes).',
      },
    ],
  },
  {
    id: 'sqg-ch-04',
    number: 4,
    title: '4. SQL Data Types and Quick Reference',
    description:
      'Compare SQL data types across MySQL and SQL Server, review all SQL keywords, explore MySQL/SQL Server/MS Access function libraries, and keep a 22-command SQL cheat sheet handy.',
    level: 'Intermediate',
    topics: [
      {
        id: 'sqg-04-01',
        section: '4.1',
        title: '4.1 SQL Data Types',
        summary:
          'Choose accurate Integer, Decimal, Text, Date/Time, Binary, and Boolean/JSON types across MySQL and SQL Server, and convert types with CAST().',
        notes: [
          'Integers: TINYINT, SMALLINT, MEDIUMINT (MySQL), INT, BIGINT, BIT (SQL Server).',
          'Decimals: DECIMAL(p,s) / NUMERIC(p,s) for exact financial precision (p = total digits, s = decimals), FLOAT/DOUBLE/REAL for approximate values.',
          'Text & Time: CHAR(n) fixed-length, VARCHAR(n) variable-length, TEXT, DATE (YYYY-MM-DD), DATETIME/TIMESTAMP; convert types explicitly with CAST(expr AS type).',
        ],
        code: `SELECT CAST('123' AS INTEGER) AS ParsedInt,
       ProductName,
       CAST(Price AS TEXT) AS PriceText
FROM Products
LIMIT 5;`,
        codeCaption: 'Converting between text and numeric types with CAST().',
      },
      {
        id: 'sqg-04-02',
        section: '4.2',
        title: '4.2 SQL Keywords Reference',
        summary:
          'Complete A-to-Z reference of SQL keywords from ADD and ALL through UNION, UNIQUE, UPDATE, VALUES, VIEW, and WHERE.',
        notes: [
          'Querying & filtering: SELECT, DISTINCT, FROM, WHERE, AND, OR, NOT, IN, BETWEEN, LIKE, IS NULL, ORDER BY, ASC, DESC, LIMIT/TOP/ROWNUM, AS, CASE.',
          'Joining & grouping: JOIN, INNER JOIN, LEFT JOIN, RIGHT JOIN, FULL OUTER JOIN, UNION, UNION ALL, GROUP BY, HAVING, EXISTS, ANY, ALL.',
          'Writing & DDL: INSERT INTO, VALUES, UPDATE, SET, DELETE, TRUNCATE TABLE, CREATE/ALTER/DROP (DATABASE, TABLE, COLUMN, CONSTRAINT, INDEX, VIEW, PROCEDURE), PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE, CHECK, DEFAULT, BACKUP DATABASE, EXEC.',
        ],
        code: `-- Combining several core SQL keywords in one clean analytical query
SELECT DISTINCT c.Country,
       COUNT(o.OrderID) AS TotalOrders
FROM Customers c
LEFT JOIN Orders o ON c.CustomerID = o.CustomerID
WHERE c.Country IS NOT NULL
GROUP BY c.Country
ORDER BY TotalOrders DESC, c.Country ASC;`,
        codeCaption: 'Applying DISTINCT, LEFT JOIN, IS NOT NULL, GROUP BY, and ORDER BY together.',
      },
      {
        id: 'sqg-04-03',
        section: '4.3',
        title: '4.3 MySQL Functions',
        summary:
          'Explore MySQL’s String, Numeric, Date, and Advanced function groups with everyday formatting and calculation examples.',
        notes: [
          'String: CONCAT, CONCAT_WS, UPPER/LOWER, LENGTH/CHAR_LENGTH, SUBSTRING, LEFT/RIGHT, TRIM, REPLACE, REVERSE, INSTR, LPAD, REPEAT, SUBSTRING_INDEX, FORMAT.',
          'Numeric: ABS, CEIL/FLOOR, ROUND, TRUNCATE, MOD, DIV, POWER, SQRT, RAND, GREATEST, LEAST.',
          'Date & Advanced: NOW, CURDATE, DATEDIFF, DATE_ADD, DATE_FORMAT, STR_TO_DATE, LAST_DAY, IF, IFNULL, COALESCE, NULLIF, CAST, CONVERT, VERSION, LAST_INSERT_ID.',
        ],
        code: `-- Portable string, numeric, and NULL functions (SQLite-runnable subset of MySQL examples):
SELECT UPPER('sql') AS Up, LOWER('SQL') AS Low, LENGTH('hello') AS Len,
       SUBSTR('W3Schools', 3, 5) AS Sub, TRIM(' hi ') AS Trimmed,
       REPLACE('SQL Tutorial', 'SQL', 'HTML') AS Replaced;

SELECT ABS(-5) AS AbsVal, ROUND(3.14159, 2) AS Rounded,
       IFNULL(NULL, 'default') AS SafeVal, COALESCE(NULL, NULL, 'x') AS FirstVal, NULLIF(1, 1) AS NullCheck;`,
        codeCaption: 'Working string, numeric, and NULL-handling function examples.',
      },
      {
        id: 'sqg-04-04',
        section: '4.4',
        title: '4.4 SQL Server Functions',
        summary:
          'Review SQL Server (T-SQL) String, Numeric, Date, and Advanced functions including CHARINDEX, LEN, DATEADD, DATEDIFF, FORMAT, IIF, and ISNULL.',
        notes: [
          'String: LEN, CHARINDEX, SUBSTRING, LEFT/RIGHT, REPLICATE, REPLACE, STUFF, TRIM, CONCAT, + concatenation, UPPER/LOWER.',
          'Date: GETDATE, SYSDATETIME, DATEADD, DATEDIFF, DATEPART, DATENAME, FORMAT, ISDATE.',
          'Advanced: IIF(cond, yes, no), ISNULL(a, b), COALESCE, CAST, CONVERT, NULLIF, ISNUMERIC, SQUARE.',
        ],
        code: `-- SQL Server T-SQL reference:
-- SELECT LEN('hello'), CHARINDEX('or', 'World'), SUBSTRING('SQL Server', 1, 3);
-- SELECT DATEADD(day, 7, GETDATE()), IIF(5 > 3, 'yes', 'no'), ISNULL(NULL, 'x');

-- Live SQLite equivalents demonstrating the same operations:
SELECT LENGTH('hello') AS LenVal,
       INSTR('World', 'or') AS PosVal,
       SUBSTR('SQL Server', 1, 3) AS Prefix,
       IIF(5 > 3, 'yes', 'no') AS InlineIf,
       COALESCE(NULL, 'x') AS NullFallback;`,
        codeCaption: 'SQL Server T-SQL functions paired with runnable SQLite equivalents.',
      },
      {
        id: 'sqg-04-05',
        section: '4.5',
        title: '4.5 MS Access Functions',
        summary:
          'Review MS Access String (& concat, Mid, UCase, InStr), Numeric (Abs, Round, Sqr), Date (#date#, DateAdd, DateDiff), and IIf/Format helpers.',
        notes: [
          'MS Access concatenates strings with &, wraps date literals with #2026-01-01#, and uses Mid(), UCase(), LCase(), Len(), and InStr().',
          'Conditional expressions use IIf(Price > 20, "High", "Low") and Format(Price, "Currency").',
        ],
        code: `-- MS Access syntax reference:
-- SELECT FirstName & " " & LastName AS FullName FROM Employees;
-- SELECT Format(Price, "Currency"), Round(Price, 1), IIf(Price > 20, "High", "Low") FROM Products;

-- Live SQLite equivalent on Northwind tables:
SELECT FirstName || ' ' || LastName AS FullName FROM Employees;
SELECT ProductName, ROUND(Price, 1) AS RoundedPrice, IIF(Price > 20, 'High', 'Low') AS PriceTier
FROM Products LIMIT 6;`,
        codeCaption: 'MS Access syntax reference alongside runnable SQLite queries.',
      },
      {
        id: 'sqg-04-06',
        section: '4.6',
        title: '4.6 SQL Quick Reference',
        summary:
          'Keep every essential SQL statement syntax (SELECT through Constraints) in one 22-command cheat sheet.',
        notes: [
          'DQL: SELECT, SELECT DISTINCT, WHERE, ORDER BY, AND/OR/NOT, LIKE/IN/BETWEEN, Aliases (AS), JOIN (INNER/LEFT/RIGHT/FULL), UNION [ALL], GROUP BY / HAVING, EXISTS / ANY / ALL, CASE.',
          'DML: INSERT INTO, UPDATE ... SET ... WHERE, DELETE FROM ... WHERE, SELECT INTO / INSERT INTO SELECT.',
          'DDL & Integrity: CREATE/DROP DATABASE, CREATE/ALTER/DROP TABLE, CREATE/DROP INDEX, CREATE/DROP VIEW, TRUNCATE TABLE, and Constraints (NOT NULL, UNIQUE, PRIMARY KEY, FOREIGN KEY, CHECK, DEFAULT).',
        ],
        code: `-- Quick reference showcase: JOIN + GROUP BY + HAVING + CASE + ORDER BY + LIMIT
SELECT c.CategoryName,
       COUNT(p.ProductID) AS ProductCount,
       ROUND(AVG(p.Price), 2) AS AvgPrice,
       CASE WHEN AVG(p.Price) >= 25 THEN 'Premium' ELSE 'Standard' END AS Segment
FROM Categories c
INNER JOIN Products p ON c.CategoryID = p.CategoryID
GROUP BY c.CategoryName
HAVING COUNT(p.ProductID) >= 1
ORDER BY AvgPrice DESC
LIMIT 5;`,
        codeCaption: 'All-in-one query combining the core SQL Quick Reference clauses.',
      },
    ],
  },
  {
    id: 'sqg-ch-05',
    number: 5,
    title: '5. SQL Practice: Putting It All Together',
    description:
      'Build a complete mini-database from scratch, run multi-clause analytical queries, and follow a 5-week SQL mastery study plan.',
    level: 'Beginner',
    topics: [
      {
        id: 'sqg-05-01',
        section: '5.1',
        title: '5.1 Build a Small Database (run this to practice)',
        summary:
          'Create a mini Customers & Orders database with foreign keys, seed sample rows, and run LEFT JOIN, GROUP BY/HAVING, subquery, and CASE analytics.',
        notes: [
          'Builds two clean practice tables (PracticeCustomers and PracticeOrders) linked by a FOREIGN KEY.',
          'Query 1: Total spent per customer including customers with zero orders via LEFT JOIN and COALESCE(SUM(Amount), 0).',
          'Query 2-4: Countries with >1 customer (GROUP BY/HAVING), customers exceeding average order total (subquery), and order size tiers (CASE).',
        ],
        code: `DROP TABLE IF EXISTS PracticeOrders;
DROP TABLE IF EXISTS PracticeCustomers;

CREATE TABLE PracticeCustomers (
  CustomerID INT PRIMARY KEY, CustomerName VARCHAR(50) NOT NULL,
  City VARCHAR(50), Country VARCHAR(50));
CREATE TABLE PracticeOrders (
  OrderID INT PRIMARY KEY, CustomerID INT, OrderDate DATE, Amount DECIMAL(8,2),
  FOREIGN KEY (CustomerID) REFERENCES PracticeCustomers(CustomerID));

INSERT INTO PracticeCustomers VALUES
  (1,'Alfreds','Berlin','Germany'),
  (2,'Ana','Mexico City','Mexico'),
  (3,'Antonio','Mexico City','Mexico'),
  (4,'Berglund','Lulea','Sweden');
INSERT INTO PracticeOrders VALUES
  (101,1,'2026-01-05',250.00),
  (102,1,'2026-02-11',80.50),
  (103,2,'2026-02-20',120.00),
  (104,3,'2026-03-02',60.00);

-- Total spent per customer (including those with no orders), highest first
SELECT c.CustomerName, COALESCE(SUM(o.Amount), 0) AS Total, COUNT(o.OrderID) AS Orders
FROM PracticeCustomers c
LEFT JOIN PracticeOrders o ON c.CustomerID = o.CustomerID
GROUP BY c.CustomerName
ORDER BY Total DESC;`,
        codeCaption: 'End-to-end executable SQL mini-database and revenue summary query.',
      },
      {
        id: 'sqg-05-02',
        section: '5.2',
        title: '5.2 Study Plan',
        summary:
          'Follow the structured 5-week SQL Mastery study roadmap from SELECT fundamentals to schema design and injection-safe CRUD apps.',
        notes: [
          'Week 1: SELECT, DISTINCT, WHERE, ORDER BY, AND/OR/NOT, INSERT, UPDATE, DELETE, LIMIT — Practice: Query the sample tables 20 times.',
          'Week 2: Aggregates, LIKE, IN, BETWEEN, aliases, GROUP BY, HAVING — Practice: Report sales per country.',
          'Week 3: All JOINs, UNION, EXISTS, ANY/ALL, CASE, subqueries — Practice: Find customers with no orders.',
          'Week 4: CREATE/ALTER/DROP, constraints, indexes, views, dates — Practice: Design a library database.',
          'Week 5: Stored procedures, parameters, injection safety, functions — Practice: Build a CRUD app with prepared statements. Tip for mastery: run every query yourself in SQLite, MySQL, or PostgreSQL, change the conditions, and predict the result before pressing run.',
        ],
        code: `-- Practice capstone: label every order by size tier and check countries with >1 customer
SELECT OrderID, CustomerID, OrderDate,
       CASE WHEN OrderID >= 10250 THEN 'Recent' ELSE 'Early' END AS Batch
FROM Orders
ORDER BY OrderDate DESC;`,
        codeCaption: 'Reviewing your 5-week SQL Mastery practice routine.',
      },
    ],
  },
];
