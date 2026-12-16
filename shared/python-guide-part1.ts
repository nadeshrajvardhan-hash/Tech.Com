import type { GuideChapterEntry } from './python-guide-types.ts';

export const PYTHON_GUIDE_PART_1: GuideChapterEntry[] = [
  // =========================================================================
  // 1. Getting Started (Pages 7-8)
  // =========================================================================
  {
    id: 'pyg-ch01',
    number: 1,
    title: '1. Getting Started',
    description:
      'Python introduction, setup, syntax, indentation, statements, print output, numbers, and comments.',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-01-01',
        section: '1.1',
        title: '1.1 Python HOME and Introduction',
        summary:
          'Learn what Python is, its history, real-world domains, and run your first Hello World program.',
        notes: [
          'Python is a popular, high-level, interpreted programming language created by Guido van Rossum (first released 1991).',
          'It is used for web development (server side), software development, mathematics, automation/scripting, data science, AI/ML and cyber security. It runs on Windows, Mac, Linux and more, has a simple English-like syntax, lets you write programs in fewer lines than most languages, and works as procedural, object-oriented or functional style. Python 3 is the current version.',
        ],
        code: `print("Hello, World!")  # your first program
# Output: Hello, World!`,
        codeCaption: 'Your first Python 3 program using print().',
      },
      {
        id: 'pyg-01-02',
        section: '1.2',
        title: '1.2 Python Get Started',
        summary:
          'Install Python, verify your version, and run code via interpreter, script files, or an IDE.',
        notes: [
          'Install Python from python.org. Check the version in a terminal with python --version.',
          'You can run code in three ways: (1) the interactive interpreter (type python, then lines of code), (2) a file such as myfile.py run with python myfile.py, or (3) an IDE/editor like VS Code, PyCharm or Jupyter.',
        ],
        code: `import sys
print("Python version:", sys.version.split()[0])

# --- Terminal ---
# python --version     -> Python 3.12.x
# python myfile.py     -> runs the file

# Interactive interpreter
# >>> print("Hello")
# Hello
# >>> exit()           # leave the interpreter`,
        codeCaption: 'Checking the Python version and running scripts.',
      },
      {
        id: 'pyg-01-03',
        section: '1.3',
        title: '1.3 Python Syntax',
        summary:
          'Understand how Python uses consistent whitespace indentation instead of curly braces to define blocks.',
        notes: [
          'Python uses indentation (spaces at the start of a line) to define blocks of code. Other languages use braces.',
          'The number of spaces is up to you (4 is the standard) but it must be consistent inside one block. Missing or wrong indentation raises IndentationError.',
        ],
        code: `if 5 > 2:
    print("Five is greater than two!")  # indented block

# Wrong (error):
# if 5 > 2:
# print("Five")   -> IndentationError: expected an indented block

# Same block must use the same indentation
if 5 > 2:
    print("Five")
    print("still inside the if")`,
        codeCaption: 'Consistent 4-space indentation inside Python code blocks.',
      },
      {
        id: 'pyg-01-04',
        section: '1.4',
        title: '1.4 Python Statements',
        summary:
          'Execute sequential statements, multi-statement lines, backslash continuations, and multi-line brackets.',
        notes: [
          'A statement is one instruction the interpreter executes. A program is a list of statements run top to bottom.',
          'Each statement normally ends at the end of the line. You can put several statements on one line with a semicolon, and split one statement over several lines using a backslash or by using brackets (), [], {}.',
        ],
        code: `x = 5
y = 10
print(x + y)

a = 1; b = 2; print(a + b)  # multiple statements on one line (not recommended)

total = 1 + 2 + 3 + \\
    4 + 5  # line continuation with backslash
print(total)

names = ["Ann",  # brackets allow natural multi-line
         "Bob",
         "Cara"]
print(names)`,
        codeCaption: 'Single-line, multi-statement, and multi-line Python statements.',
      },
      {
        id: 'pyg-01-05',
        section: '1.5',
        title: '1.5 Python Output (print)',
        summary:
          'Display text and multiple values with print(), sep, end, escape newlines, and blank lines.',
        notes: [
          'print() sends text to the screen. Text goes in quotes (single or double). You can print many values separated by commas (a space is added between them).',
          'Parameters: sep (separator, default space), end (what ends the line, default newline), file (where to print).',
        ],
        code: `print("Hello World")
print('Single quotes also work')
print("Name:", "Nani", "Age:", 20)  # Name: Nani Age: 20
print("A", "B", "C", sep="-")       # A-B-C
print("Same line", end=" ")
print("continues")                  # Same line continues
print("Line1\\nLine2")               # \\n = new line
print()                             # blank line`,
        codeCaption: 'Formatting output with print(), sep, and end.',
      },
      {
        id: 'pyg-01-06',
        section: '1.6',
        title: '1.6 Print Numbers',
        summary:
          'Print numeric values and math expressions directly, and safely combine numbers with strings.',
        notes: [
          'Numbers are printed without quotes. You can do math directly inside print().',
          'Mixing numbers and text with + causes a TypeError; use commas, f-strings or str().',
        ],
        code: `print(3)                  # 3
print(3 + 4)              # 7
print(10 / 4)             # 2.5
print("Total:", 3 + 4)    # Total: 7
# print("Total: " + 7)    -> TypeError
print("Total: " + str(7)) # Total: 7`,
        codeCaption: 'Printing numbers, expressions, and combining numbers with text.',
      },
      {
        id: 'pyg-01-07',
        section: '1.7',
        title: '1.7 Python Comments',
        summary:
          'Document code with single-line # comments and triple-quoted docstrings.',
        notes: [
          'Comments explain code and are ignored by Python. A single-line comment starts with #.',
          'Python has no real multi-line comment, but a triple-quoted string that is not assigned to anything acts like one (it is also how docstrings are written).',
        ],
        code: `# This is a comment
print("Hello")  # comment at end of line

# Multi-line comment using
# several hash lines

"""
This is a multiline string used
as a comment / docstring
"""
print("Done")`,
        codeCaption: 'Single-line comments, inline comments, and multiline docstrings.',
      },
    ],
  },

  // =========================================================================
  // 2. Variables (Pages 9-10)
  // =========================================================================
  {
    id: 'pyg-ch02',
    number: 2,
    title: '2. Variables',
    description:
      'Creating variables, naming rules, multiple assignment, outputting variables, and global scope.',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-02-01',
        section: '2.1',
        title: '2.1 Python Variables',
        summary:
          'Assign values to variables dynamically, inspect types with type(), and understand case sensitivity.',
        notes: [
          'A variable is a name that refers to a value. Python has no command to declare a variable: it is created the moment you assign a value.',
          'Variables do not need a type and can change type later. Use type() to see the type. Strings can use single or double quotes. Variable names are case-sensitive (a and A differ).',
        ],
        code: `x = 5               # int
y = "John"          # str
print(x, y)
x = "Sally"         # now x is a str (type changed)
print(type(x))      # <class 'str'>

x = str(3)          # '3'
y = int(3)          # 3
z = float(3)        # 3.0
print(x, y, z)

a = 4
A = "Sally"         # different variable (case-sensitive)
print(a, A)`,
        codeCaption: 'Dynamic variable assignment, type casting, and case sensitivity.',
      },
      {
        id: 'pyg-02-02',
        section: '2.2',
        title: '2.2 Variable Names',
        summary:
          'Follow legal identifier rules and Python snake_case naming conventions.',
        notes: [
          'Rules: must start with a letter or underscore; cannot start with a number; can contain only letters, digits and underscore; case-sensitive; cannot be a Python keyword.',
          'Styles: camelCase (myVarName), PascalCase (MyVarName), snake_case (my_var_name — the Python convention).',
        ],
        code: `myvar = "John"
my_var = "John"
_my_var = "John"
myVar = "John"
MYVAR = "John"
myvar2 = "John"
print(myvar, my_var, _my_var, myVar, MYVAR, myvar2)

# Illegal:
# 2myvar = "John"   # starts with number
# my-var = "John"   # hyphen not allowed
# my var = "John"   # space not allowed`,
        codeCaption: 'Legal Python variable names and illegal identifier examples.',
      },
      {
        id: 'pyg-02-03',
        section: '2.3',
        title: '2.3 Assign Multiple Values',
        summary:
          'Assign multiple values in one line, bind one value to multiple names, and unpack collections.',
        notes: [
          'Assign many variables in one line, give several variables the same value, or unpack a collection into variables.',
        ],
        code: `x, y, z = "Orange", "Banana", "Cherry"  # many values to many variables
print(x, y, z)
x = y = z = "Orange"                     # one value to many variables
print(x, y, z)

fruits = ["apple", "banana", "cherry"]
a, b, c = fruits                         # unpacking
print(a, b, c)                           # apple banana cherry`,
        codeCaption: 'Multiple assignment, chained assignment, and list unpacking.',
      },
      {
        id: 'pyg-02-04',
        section: '2.4',
        title: '2.4 Output Variables',
        summary:
          'Output variables cleanly using print() commas and the + operator for strings and numbers.',
        notes: [
          'Use print() with commas, or + for strings of the same type. For numbers + adds; mixing str and int with + is an error.',
        ],
        code: `x = "awesome"
print("Python is " + x)  # Python is awesome
print("Python is", x)    # Python is awesome

a = "Python is "
b = "awesome"
print(a + b)

n1 = 5; n2 = 10
print(n1 + n2)           # 15
print("Sum:", n1 + n2)   # Sum: 15`,
        codeCaption: 'Printing variables with commas and concatenation.',
      },
      {
        id: 'pyg-02-05',
        section: '2.5',
        title: '2.5 Global Variables',
        summary:
          'Distinguish global vs local variables and modify globals from inside functions with the global keyword.',
        notes: [
          'Variables created outside functions are global and usable everywhere. A variable with the same name inside a function is a separate local variable.',
          'Use the global keyword to create or modify a global from inside a function.',
        ],
        code: `x = "awesome"
def myfunc():
    print("Python is " + x)  # reads the global
myfunc()

def func2():
    x = "fantastic"          # local, different variable
    print(x)
func2(); print(x)            # fantastic / awesome

def func3():
    global x
    x = "changed"            # modifies global x
func3(); print(x)            # changed`,
        codeCaption: 'Reading global variables, local shadowing, and the global keyword.',
      },
    ],
  },

  // =========================================================================
  // 3. Data Types, Numbers and Casting (Page 11)
  // =========================================================================
  {
    id: 'pyg-ch03',
    number: 3,
    title: '3. Data Types, Numbers and Casting',
    description:
      'Built-in Python data type categories, numeric types (int, float, complex), and constructor casting.',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-03-01',
        section: '3.1',
        title: '3.1 Python Data Types',
        summary:
          'Explore all built-in Python type categories: Text, Numeric, Sequence, Mapping, Set, Boolean, Binary, and None.',
        notes: [
          'Every value in Python has a type. Built-in categories: Text (str), Numeric (int, float, complex), Sequence (list, tuple, range), Mapping (dict), Set (set, frozenset), Boolean (bool), Binary (bytes, bytearray, memoryview), and None (NoneType).',
        ],
        code: `x = "Hello";              print(type(x))  # <class 'str'>
x = 20;                   print(type(x))  # <class 'int'>
x = 20.5;                 print(type(x))  # <class 'float'>
x = 1j;                   print(type(x))  # <class 'complex'>
x = ["a", "b"];           print(type(x))  # <class 'list'>
x = ("a", "b");           print(type(x))  # <class 'tuple'>
x = range(6);             print(type(x))  # <class 'range'>
x = {"name": "A"};        print(type(x))  # <class 'dict'>
x = {"a", "b"};           print(type(x))  # <class 'set'>
x = frozenset({"a"});     print(type(x))  # <class 'frozenset'>
x = True;                 print(type(x))  # <class 'bool'>
x = b"Hello";             print(type(x))  # <class 'bytes'>
x = bytearray(5);         print(type(x))  # <class 'bytearray'>
x = memoryview(bytes(5)); print(type(x))  # <class 'memoryview'>
x = None;                 print(type(x))  # <class 'NoneType'>`,
        codeCaption: 'Inspecting all 15 built-in Python data types with type().',
      },
      {
        id: 'pyg-03-02',
        section: '3.2',
        title: '3.2 Python Numbers',
        summary:
          'Work with arbitrary-precision integers, floating-point scientific notation, complex numbers, and random numbers.',
        notes: [
          'Three numeric types: int (whole numbers, unlimited length), float (decimals, also scientific notation with e/E) and complex (written with j as the imaginary part).',
          'Use the built-in random module to generate random numbers.',
        ],
        code: `x = 1; y = 2800000000000000000000; z = -3255522
print(type(x), type(y), type(z))
x = 1.10; y = 1.0; z = -35.59
x = 35e3; y = 12E4; z = -87.7e100    # scientific notation
print(x, y)
x = 3+5j; y = 5j; z = -5j            # complex
print(x.real, x.imag)                # 3.0 5.0

import random
print(random.randrange(1, 10))       # random int from 1 to 9`,
        codeCaption: 'int, float scientific notation, complex numbers, and random.randrange().',
      },
      {
        id: 'pyg-03-03',
        section: '3.3',
        title: '3.3 Python Casting',
        summary:
          'Convert between types explicitly using int(), float(), str(), and bool().',
        notes: [
          'Casting converts one type into another using constructor functions: int(), float(), str(), bool() etc.',
          'int() truncates floats and parses numeric strings; float() parses ints/strings; str() converts almost anything to text.',
        ],
        code: `x = int(1);    y = int(2.8);    z = int("3")      # 1 2 3
print(x, y, z)
x = float(1);  y = float(2.8);  z = float("3")    # 1.0 2.8 3.0
print(x, y, z)
x = str("s1"); y = str(2);      z = str(3.0)      # 's1' '2' '3.0'
print(x, y, z)
print(int("12") + 3)                              # 15
# int("abc")   -> ValueError`,
        codeCaption: 'Explicit type conversion with int(), float(), and str().',
      },
    ],
  },

  // =========================================================================
  // 4. Strings (Pages 12-14)
  // =========================================================================
  {
    id: 'pyg-ch04',
    number: 4,
    title: '4. Strings',
    description:
      'String indexing, slicing, built-in modification methods, concatenation, f-strings, escape sequences, and method reference.',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-04-01',
        section: '4.1',
        title: '4.1 Python Strings',
        summary:
          'Create single, double, and multi-line Unicode strings, index characters, check length, and test substrings.',
        notes: [
          'A string is a sequence of characters in single or double quotes. Triple quotes allow multi-line strings.',
          'Strings are arrays of characters (Unicode), so you can index them. len() returns the length and in / not in checks for a substring. Strings are immutable.',
        ],
        code: `a = "Hello"
b = 'World'
c = """Multi-line
string"""
print(a[1])              # e  (index starts at 0)
for ch in "abc":         # loop through characters
    print(ch)
print(len(a))            # 5
print("ell" in a)        # True
print("xyz" not in a)    # True`,
        codeCaption: 'String creation, indexing, looping, len(), and membership tests.',
      },
      {
        id: 'pyg-04-02',
        section: '4.2',
        title: '4.2 Slicing Strings',
        summary:
          'Extract substrings using [start:end:step], negative indexing, and string reversal.',
        notes: [
          'Slice with [start:end:step]: start is included, end is excluded. Omit start for beginning, omit end for the end.',
          'Negative indexes count from the right (-1 is the last character). Use [::-1] to reverse a string.',
        ],
        code: `b = "Hello, World!"
print(b[2:5])      # llo
print(b[:5])       # Hello
print(b[2:])       # llo, World!
print(b[-5:-2])    # orl
print(b[::2])      # Hlo ol!  (every 2nd)
print(b[::-1])     # !dlroW ,olleH  (reverse)`,
        codeCaption: 'Positive, negative, stepped, and reversed string slicing.',
      },
      {
        id: 'pyg-04-03',
        section: '4.3',
        title: '4.3 Modify Strings',
        summary:
          'Transform strings immutably using upper(), lower(), strip(), replace(), and split().',
        notes: [
          'Strings have many built-in methods; they return new strings (the original is unchanged).',
        ],
        code: `a = " Hello, World! "
print(a.upper())            # HELLO, WORLD!
print(a.lower())            # hello, world!
print(a.strip())            # Hello, World!  (removes spaces both ends)
print(a.replace("H", "J"))  # Jello, World!
print(a.split(","))         # [' Hello', ' World! ']`,
        codeCaption: 'Core string transformation methods.',
      },
      {
        id: 'pyg-04-04',
        section: '4.4',
        title: '4.4 Concatenate Strings',
        summary: 'Combine and repeat strings with + and *.',
        notes: [
          'Use + to join strings together and * to repeat a string multiple times.',
        ],
        code: `a = "Hello"; b = "World"
print(a + b)        # HelloWorld
print(a + " " + b)  # Hello World
print(a * 3)        # HelloHelloHello  (repeat)`,
        codeCaption: 'Joining and repeating strings with + and *.',
      },
      {
        id: 'pyg-04-05',
        section: '4.5',
        title: '4.5 Format Strings',
        summary:
          'Interpolate variables, expressions, and precision formatters with f-strings and str.format().',
        notes: [
          'Mixing str and int with + fails. Use f-strings (prefix f, values in {}), which can hold expressions, format specifiers and function calls.',
          'str.format() uses {} placeholders with arguments, and supports index numbers.',
        ],
        code: `age = 36
txt = f"My name is John, I am {age}"        # f-string
print(txt)
price = 59
print(f"The price is {price:.2f} dollars")  # 59.00
print(f"2 + 3 = {2 + 3}")                   # expression
print(f"{'hi'.upper()}")                    # HI

txt = "My name is John, I am {}".format(age)
t2 = "I want {0} pieces of item {1}".format(3, 567)
t3 = "I want {1} of {0}".format("apples", 4)
print(txt, "|", t2, "|", t3)`,
        codeCaption: 'f-strings with format specifiers and str.format().',
      },
      {
        id: 'pyg-04-06',
        section: '4.6',
        title: '4.6 Escape Characters',
        summary:
          'Insert quotes, newlines, tabs, backslashes, octal, and hex characters using backslash escapes.',
        notes: [
          'A backslash \\ lets you insert characters that are illegal in a string.',
          'Escape codes: \\\' (single quote), \\" (double quote), \\\\ (backslash), \\n (new line), \\r (carriage return), \\t (tab), \\b (backspace), \\ooo (octal value), \\xhh (hex value).',
        ],
        code: `txt = "We are the so-called \\"Vikings\\" from the north."
print(txt)                    # We are the so-called "Vikings" from the north.
print("Hello\\tWorld")         # tab
print("C:\\\\Users\\\\Nani")       # C:\\Users\\Nani
print("\\x48\\x65\\x6c\\x6c\\x6f") # Hello`,
        codeCaption: 'Using escape sequences in Python string literals.',
      },
      {
        id: 'pyg-04-07',
        section: '4.7',
        title: '4.7 String Methods (summary)',
        summary:
          'Complete reference of Python string methods for case, searching, validation, joining, and padding.',
        notes: [
          'All string methods return new values without mutating the original string.',
          'Key methods: capitalize(), casefold(), center(w), count(x), encode(), endswith(x), expandtabs(), find(x), format(), format_map(), index(x), isalnum(), isalpha(), isascii(), isdecimal(), isdigit(), isidentifier(), islower(), isnumeric(), isprintable(), isspace(), istitle(), isupper(), join(it), ljust(w)/rjust(w), lower()/upper(), lstrip()/rstrip()/strip(), maketrans()/translate(), partition()/rpartition(), replace(a,b), rfind()/rindex(), split()/rsplit(), splitlines(), startswith(x), swapcase(), title(), zfill(n).',
        ],
        code: `s = "python is fun"
print(s.capitalize())            # Python is fun
print(s.title())                 # Python Is Fun
print(s.count("n"))              # 2
print(s.find("is"))              # 7
print(s.startswith("py"))        # True
print("-".join(["a", "b"]))      # a-b
print("7".zfill(3))              # 007
print("a,b,c".partition(","))    # ('a', ',', 'b,c')
print("Hi".center(10, "*"))      # ****Hi****
print("abc123".isalnum())        # True`,
        codeCaption: 'Practical tour of built-in Python string methods.',
      },
    ],
  },

  // =========================================================================
  // 5. Booleans and Operators (Pages 15-17)
  // =========================================================================
  {
    id: 'pyg-ch05',
    number: 5,
    title: '5. Booleans and Operators',
    description:
      'Truthiness, arithmetic, assignment & walrus, ternary, comparison, logical, identity, membership, bitwise operators, and precedence.',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-05-01',
        section: '5.1',
        title: '5.1 Python Booleans',
        summary:
          'Evaluate True/False expressions, truthiness rules with bool(), and type checking with isinstance().',
        notes: [
          'A bool is True or False. Comparisons return booleans.',
          'bool(x) evaluates a value: almost everything is True; False are False, None, 0, empty "", (), [], {} and objects whose __len__ returns 0. isinstance(x, type) checks a type.',
        ],
        code: `print(10 > 9)                            # True
print(10 == 9)                           # False
print(bool("Hello"))                     # True
print(bool(""))                          # False
print(bool(0), bool([]), bool(None))     # False False False
print(bool([1]), bool(-1))               # True True
x = 200
print(isinstance(x, int))                # True

def myFunction():
    return True
if myFunction():
    print("YES!")`,
        codeCaption: 'Boolean comparisons, truthy/falsy values, and isinstance().',
      },
      {
        id: 'pyg-05-02',
        section: '5.2',
        title: '5.2 Python Operators',
        summary:
          'Overview of Python operator groups: arithmetic, assignment, comparison, logical, identity, membership, and bitwise.',
        notes: [
          'Operators combine values and variables into expressions.',
          'Python organizes operators into 7 groups: arithmetic, assignment, comparison, logical, identity, membership, and bitwise.',
        ],
        code: `# Quick preview of operator categories
a, b = 10, 3
print("Arithmetic:", a + b, a // b, a ** b)
print("Comparison:", a > b, a == b)
print("Logical:", a > 5 and b < 5)
print("Membership:", "p" in "python")`,
        codeCaption: 'Overview of Python operator families.',
      },
      {
        id: 'pyg-05-03',
        section: '5.3',
        title: '5.3 Arithmetic Operators',
        summary:
          'Perform +, -, *, /, %, **, and // floor division (including negative floor behavior).',
        notes: [
          'Arithmetic operators: + (Addition), - (Subtraction), * (Multiplication), / (Float division), % (Modulus / remainder), ** (Exponent), // (Floor division).',
          'Note that floor division // rounds toward minus infinity (e.g., -15 // 4 == -4).',
        ],
        code: `x, y = 15, 4
print(x + y, x - y, x * y)  # 19 11 60
print(x / y)                # 3.75
print(x % y)                # 3
print(x ** y)               # 50625
print(x // y)               # 3
print(-15 // 4)             # -4 (floors toward minus infinity)`,
        codeCaption: 'All seven Python arithmetic operators.',
      },
      {
        id: 'pyg-05-04',
        section: '5.4',
        title: '5.4 Assignment Operators',
        summary:
          'Use compound assignment operators (+=, -=, *=, //=, **=, bitwise) and the walrus operator :=.',
        notes: [
          'Compound assignment operators modify and rebind a variable concisely (x += 3 means x = x + 3).',
          'The walrus operator := assigns a value inside an expression (e.g., inside an if or while condition).',
        ],
        code: `x = 5
x += 3       # x = x + 3  -> 8
x -= 3       # 5
x *= 3       # 15
x /= 3       # 5.0
x %= 3       # 2.0
x //= 2      # 1.0
x **= 2      # 1.0
print(x)
x = 5; x &= 3; x |= 3; x ^= 3; x >>= 1; x <<= 2  # bitwise assignments
print(x)

# Walrus operator := assigns inside an expression
if (n := len("hello")) > 3:
    print(n)  # 5`,
        codeCaption: 'Compound assignment operators and the walrus := expression.',
      },
      {
        id: 'pyg-05-05',
        section: '5.5',
        title: '5.5 Ternary Operator',
        summary:
          'Write concise conditional expressions: value_if_true if condition else value_if_false.',
        notes: [
          'A one-line if/else expression: value_if_true if condition else value_if_false.',
          'Ternary expressions can also be chained for multiple outcomes.',
        ],
        code: `age = 20
status = "adult" if age >= 18 else "minor"
print(status)                                # adult
a, b = 3, 7
print("A" if a > b else "=" if a == b else "B")  # B (chained)`,
        codeCaption: 'Single and chained ternary conditional expressions.',
      },
      {
        id: 'pyg-05-06',
        section: '5.6',
        title: '5.6 Comparison Operators',
        summary:
          'Compare values with ==, !=, >, <, >=, <= and Python chained comparisons.',
        notes: [
          'Comparison operators: == (Equal), != (Not equal), > (Greater than), < (Less than), >= (Greater or equal), <= (Less or equal).',
          'Python supports chained comparisons such as 1 < x < 10.',
        ],
        code: `x, y = 5, 3
print(x == y, x != y, x > y, x < y, x >= y, x <= y)
# False True True False True False
print(1 < x < 10)  # True (chained comparison)`,
        codeCaption: 'Standard and chained comparisons in Python.',
      },
      {
        id: 'pyg-05-07',
        section: '5.7',
        title: '5.7 Logical Operators',
        summary: 'Combine boolean conditions using and, or, and not.',
        notes: [
          'and returns True if both conditions are true; or returns True if at least one is true; not reverses the boolean result.',
        ],
        code: `x = 5
print(x > 3 and x < 10)       # True  (both true)
print(x > 3 or x < 4)         # True  (at least one)
print(not (x > 3 and x < 10)) # False (reverses)`,
        codeCaption: 'Combining boolean expressions with and, or, and not.',
      },
      {
        id: 'pyg-05-08',
        section: '5.8',
        title: '5.8 Identity Operators',
        summary:
          'Understand the difference between is / is not (object identity) and == (value equality).',
        notes: [
          'is checks if two names point to the SAME object in memory; == checks equal values.',
          'Use is / is not when comparing against None or testing object identity.',
        ],
        code: `x = ["apple", "banana"]
y = ["apple", "banana"]
z = x
print(x is z)      # True  (same object)
print(x is y)      # False (equal but different objects)
print(x == y)      # True
print(x is not y)  # True`,
        codeCaption: 'Object identity (is) vs value equality (==).',
      },
      {
        id: 'pyg-05-09',
        section: '5.9',
        title: '5.9 Membership Operators',
        summary:
          'Test presence in lists, strings, and dictionary keys with in and not in.',
        notes: [
          'in returns True if a value exists in a sequence or collection; not in returns True if it does not. On dictionaries, in checks keys.',
        ],
        code: `x = ["apple", "banana"]
print("banana" in x)        # True
print("pineapple" not in x) # True
print("a" in "cat")         # True
print("k" in {"k": 1})      # True (checks keys)`,
        codeCaption: 'Membership tests across lists, strings, and dicts.',
      },
      {
        id: 'pyg-05-10',
        section: '5.10',
        title: '5.10 Bitwise Operators',
        summary:
          'Manipulate individual binary bits using &, |, ^, ~, <<, and >>.',
        notes: [
          'Bitwise operators: & (AND: 1 if both bits 1), | (OR: 1 if one bit 1), ^ (XOR: 1 if only one bit 1), ~ (NOT: inverts bits), << (Left shift: add zeros), >> (Right shift).',
        ],
        code: `print(6 & 3)    # 2   (110 & 011 = 010)
print(6 | 3)    # 7
print(6 ^ 3)    # 5
print(~6)       # -7
print(3 << 2)   # 12
print(12 >> 2)  # 3`,
        codeCaption: 'Bitwise AND, OR, XOR, NOT, and bit-shift operations.',
      },
      {
        id: 'pyg-05-11',
        section: '5.11',
        title: '5.11 Operator Precedence',
        summary:
          'Predict exact evaluation order from parentheses and exponentiation down to logical operators.',
        notes: [
          'Order from highest to lowest: parentheses (), exponent **, unary +x -x ~x, * / // %, + -, shifts << >>, &, ^, |, comparisons/in/is, not, and, or.',
          'Equal precedence evaluates left to right (except **, which evaluates right to left).',
        ],
        code: `print(100 + 5 * 3)    # 115 (multiply first)
print((100 + 5) * 3)  # 315
print(5 + 4 - 7 + 3)  # 5   (left to right)
print(2 ** 3 ** 2)    # 512 (right to left)`,
        codeCaption: 'Operator precedence and right-to-left exponentiation.',
      },
    ],
  },

  // =========================================================================
  // 6. Collections: Lists, Tuples, Sets, Dictionaries (Pages 18-22)
  // =========================================================================
  {
    id: 'pyg-ch06',
    number: 6,
    title: '6. Collections: Lists, Tuples, Sets, Dictionaries',
    description:
      'Complete mastery of Python built-in collections: Lists, Tuples, Sets, Frozensets, and Dictionaries with all operations and methods.',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-06-01',
        section: '6.1',
        title: '6.1 Python Lists',
        summary:
          'Create ordered, mutable lists allowing duplicates and mixed data types.',
        notes: [
          'A list stores many items in one variable. It is ordered, changeable (mutable), and allows duplicates.',
          'Created with [] or list(). Items can be of any type and mixed.',
        ],
        code: `thislist = ["apple", "banana", "cherry", "apple"]
print(thislist)               # ['apple', 'banana', 'cherry', 'apple']
print(len(thislist))          # 4
mixed = [1, "hi", True, 3.5]
print(mixed, type(thislist))  # <class 'list'>
newlist = list(("a", "b"))    # constructor
print(newlist)`,
        codeCaption: 'Creating lists with literals and the list() constructor.',
      },
      {
        id: 'pyg-06-02',
        section: '6.2',
        title: '6.2 Access List Items',
        summary:
          'Index, slice, reverse-index, and check membership on Python lists.',
        notes: [
          'Use zero-based positive indices, negative indices from the end, slices [start:end], and in to check if an item exists.',
        ],
        code: `l = ["apple", "banana", "cherry", "orange", "kiwi"]
print(l[1])          # banana
print(l[-1])         # kiwi
print(l[2:4])        # ['cherry', 'orange']
print(l[:2])         # ['apple', 'banana']
print(l[-3:])        # ['cherry', 'orange', 'kiwi']
print("apple" in l)  # True`,
        codeCaption: 'Indexing, slicing, and membership testing on lists.',
      },
      {
        id: 'pyg-06-03',
        section: '6.3',
        title: '6.3 Change List Items',
        summary:
          'Modify single items, replace slices of different lengths, and insert without replacing.',
        notes: [
          'Assign directly to an index or slice to update items in place. Replacing a slice with more items grows the list automatically.',
        ],
        code: `l = ["apple", "banana", "cherry"]
l[1] = "blackcurrant"
l[1:3] = ["mango", "melon"]   # replace a range
l[1:2] = ["x", "y", "z"]      # more items than replaced -> list grows
l.insert(2, "watermelon")     # insert without replacing
print(l)`,
        codeCaption: 'Mutating list items by index, slice, and insert().',
      },
      {
        id: 'pyg-06-04',
        section: '6.4',
        title: '6.4 Add List Items',
        summary:
          'Append single elements, insert at an index, and extend lists with iterables.',
        notes: [
          'Use append() to add at the end, insert(i, x) to insert at an index, and extend(iterable) or += to append multiple items.',
        ],
        code: `l = ["apple", "banana"]
l.append("orange")             # add at end
l.insert(1, "kiwi")            # add at index
l.extend(["mango", "pawpaw"])  # add any iterable
l += ["grape"]                 # same as extend
print(l)`,
        codeCaption: 'Adding elements to lists with append, insert, and extend.',
      },
      {
        id: 'pyg-06-05',
        section: '6.5',
        title: '6.5 Remove List Items',
        summary:
          'Delete items by value with remove(), by index with pop() or del, and empty lists with clear().',
        notes: [
          'remove(val) deletes the first matching element, pop(i) removes and returns index i (default last), del deletes by index/slice, and clear() empties the list.',
        ],
        code: `l = ["apple", "banana", "cherry", "banana"]
l.remove("banana")  # removes first match
print(l.pop(1))     # removes index 1 (no arg -> last)
del l[0]            # delete by index
print(l)
l.clear()           # empty the list
print(l)
# del l             # delete whole list`,
        codeCaption: 'Removing elements with remove(), pop(), del, and clear().',
      },
      {
        id: 'pyg-06-06',
        section: '6.6',
        title: '6.6 Loop Lists',
        summary:
          'Iterate over lists with for, range(len()), while, list comprehensions, and enumerate().',
        notes: [
          'Loop directly over elements with for x in l, or pair indices and items cleanly using enumerate(l, start=1).',
        ],
        code: `l = ["apple", "banana", "cherry"]
for x in l:
    print(x)
for i in range(len(l)):
    print(i, l[i])
i = 0
while i < len(l):
    print(l[i])
    i += 1
[print(x) for x in l]                 # list comprehension loop
for i, x in enumerate(l, start=1):
    print(i, x)`,
        codeCaption: 'Five ways to iterate over Python lists.',
      },
      {
        id: 'pyg-06-07',
        section: '6.7',
        title: '6.7 List Comprehension',
        summary:
          'Construct transformed and filtered lists concisely with [expression for item in iterable if condition].',
        notes: [
          'Short syntax to build a new list: [expression for item in iterable if condition].',
          'Supports inline conditional expressions (if/else before for) and nested loops.',
        ],
        code: `fruits = ["apple", "banana", "cherry", "kiwi", "mango"]
newlist = [x for x in fruits if "a" in x]                  # ['apple','banana','mango']
squares = [x ** 2 for x in range(5)]                       # [0,1,4,9,16]
upper = [x.upper() for x in fruits]
labels = ["even" if n % 2 == 0 else "odd" for n in range(4)]
pairs = [(a, b) for a in range(2) for b in range(2)]       # nested loops
print(newlist)
print(squares)
print(labels, pairs)`,
        codeCaption: 'Filtering, mapping, conditionals, and nested list comprehensions.',
      },
      {
        id: 'pyg-06-08',
        section: '6.8',
        title: '6.8 Sort Lists',
        summary:
          'Sort lists in place with sort(reverse=..., key=...) or return a new sorted list with sorted().',
        notes: [
          'list.sort() sorts in place (ascending by default). Use reverse=True for descending and key=func (like str.lower or len) for custom sorting.',
          'sorted(iterable) returns a new sorted list without modifying the original.',
        ],
        code: `l = [100, 50, 65, 82, 23]
l.sort()                      # ascending (in place)
print(l)
l.sort(reverse=True)          # descending
print(l)
names = ["banana", "Orange", "kiwi"]
names.sort(key=str.lower)     # case-insensitive
print(names)
names.sort(key=len)           # by length
print(names)
l.reverse()                   # reverse order
new = sorted(l)               # returns new list, keeps original
print(new)`,
        codeCaption: 'In-place sort(), custom keys, reverse(), and sorted().',
      },
      {
        id: 'pyg-06-09',
        section: '6.9',
        title: '6.9 Copy Lists',
        summary:
          'Avoid aliasing bugs by creating shallow copies (.copy(), list(), [:]) and deep copies (copy.deepcopy).',
        notes: [
          'list2 = list1 does NOT copy: both names refer to the same list.',
          'Use .copy(), list() or slicing [:] for a shallow copy. Use copy.deepcopy for nested lists.',
        ],
        code: `a = ["apple", "banana"]
b = a.copy()                   # or list(a) or a[:]
b.append("cherry")
print("a:", a, "b:", b)

import copy
deep = copy.deepcopy([[1, 2], [3]])
print(deep)`,
        codeCaption: 'Shallow copying vs deep copying nested lists.',
      },
      {
        id: 'pyg-06-10',
        section: '6.10',
        title: '6.10 Join Lists',
        summary: 'Combine lists using +, extend(), or loop appending.',
        notes: [
          'a + b creates a brand-new joined list, while a.extend(b) mutates a in place.',
        ],
        code: `a = ["a", "b"]; b = [1, 2]
print(a + b)           # ['a', 'b', 1, 2]
a.extend(b)            # appends in place
print(a)
c = ["x"]
for x in b:
    c.append(x)
print(c)`,
        codeCaption: 'Joining lists with +, extend(), and iteration.',
      },
      {
        id: 'pyg-06-11',
        section: '6.11',
        title: '6.11 List Methods',
        summary:
          'Quick reference of all 11 built-in Python list methods.',
        notes: [
          'Built-in list methods: append(x) add item at end, clear() remove all items, copy() return a copy, count(x) number of items equal to x, extend(it) add items of iterable at end, index(x) index of first x, insert(i,x) insert x at index i, pop(i) remove & return item at i (default last), remove(x) remove first x, reverse() reverse order, sort() sort the list.',
        ],
        code: `nums = [3, 1, 4, 1, 5]
nums.append(9)
print("count(1):", nums.count(1), "index(4):", nums.index(4))
nums.insert(0, 2)
nums.remove(1)
nums.sort()
print("sorted:", nums)
nums.reverse()
print("reversed:", nums)`,
        codeCaption: 'Using built-in list methods together.',
      },
      {
        id: 'pyg-06-12',
        section: '6.12',
        title: '6.12 Python Tuples',
        summary:
          'Create ordered, immutable tuples including single-item tuples with trailing commas.',
        notes: [
          'A tuple is ordered, unchangeable (immutable) and allows duplicates. Written with ().',
          'A one-item tuple needs a trailing comma: ("a",). Faster and safer than lists for fixed data.',
        ],
        code: `t = ("apple", "banana", "cherry")
one = ("apple",)         # tuple (comma!) - ("apple") is a str
print(len(t), type(t), type(one))   # 3 <class 'tuple'> <class 'tuple'>
x = tuple(("a", "b"))    # constructor
print(x)`,
        codeCaption: 'Tuple creation, single-item comma rule, and tuple() constructor.',
      },
      {
        id: 'pyg-06-13',
        section: '6.13',
        title: '6.13 Access, Update, Unpack, Loop, Join Tuples',
        summary:
          'Index, slice, convert-and-update, star-unpack, iterate, and concatenate tuples.',
        notes: [
          'Tuples support indexing, slicing, membership (in), iteration, and joining with + or *.',
          'To modify a tuple, convert it to a list, update it, and convert back with tuple(). Use * during unpacking to capture remaining items.',
        ],
        code: `t = ("apple", "banana", "cherry", "orange")
print(t[1], t[-1], t[1:3])   # banana orange ('banana', 'cherry')
print("apple" in t)          # True

# UPDATE: convert to list, change, convert back
x = list(t); x[1] = "kiwi"; x.append("pear"); t = tuple(x)
print(t)

# UNPACK
fruits = ("apple", "banana", "cherry")
(a, b, c) = fruits
green, *tropic, red = ("apple", "mango", "papaya", "cherry")  # * collects
print(tropic)                # ['mango', 'papaya']

# LOOP
for item in t:
    print(item)

# JOIN
print(("a", "b") + (1, 2))   # ('a', 'b', 1, 2)
print(("a", "b") * 2)        # ('a', 'b', 'a', 'b')`,
        codeCaption: 'Tuple indexing, workaround updates, asterisk unpacking, and joining.',
      },
      {
        id: 'pyg-06-14',
        section: '6.14',
        title: '6.14 Tuple Methods',
        summary: 'Use count(x) and index(x) on immutable tuples.',
        notes: [
          'Because tuples are immutable, they have two built-in methods: count(x) returns how many times x appears, and index(x) returns the position of the first occurrence of x.',
        ],
        code: `t = (1, 3, 7, 8, 7, 5, 4, 6, 8, 5)
print("count(7):", t.count(7))  # 2
print("index(8):", t.index(8))  # 3`,
        codeCaption: 'count() and index() methods on a tuple.',
      },
      {
        id: 'pyg-06-15',
        section: '6.15',
        title: '6.15 Python Sets',
        summary:
          'Store unique, unordered elements with sets and initialize empty sets with set().',
        notes: [
          'A set is unordered, unindexed, items are unique (duplicates ignored) and items cannot be changed, though you can add/remove items.',
          'Written with {}; an empty set must be set() (since {} creates an empty dict).',
        ],
        code: `s = {"apple", "banana", "cherry", "apple"}
print(s)                 # duplicates removed; order may vary
print(len(s), type(s))
e = set()                # empty set
s2 = set(("a", "b"))     # constructor
print(e, s2)`,
        codeCaption: 'Creating sets, deduplication, and empty set() constructor.',
      },
      {
        id: 'pyg-06-16',
        section: '6.16',
        title: '6.16 Set Operations: Access, Add, Remove, Loop, Join',
        summary:
          'Add, discard, remove, and combine sets using union (|), intersection (&), difference (-), and symmetric difference (^).',
        notes: [
          'Sets have no index access; loop or check membership with in. Use remove() (raises KeyError if missing) or discard() (no error if missing).',
          'Set algebra: | / union() (all items), & / intersection() (common items), - / difference() (only in first), ^ / symmetric_difference() (not in both).',
        ],
        code: `s = {"apple", "banana", "cherry"}
for x in s:
    print(x)
print("banana" in s)

s.add("orange")                   # add one item
s.update(["mango", "grapes"])     # add many (any iterable)
s.remove("banana")                # KeyError if missing
s.discard("banana")               # no error if missing
x = s.pop()                       # removes a random item
s.clear()

a = {"a", "b", "c"}; b = {"c", "d"}
print(a | b, a.union(b))                 # all items
print(a & b, a.intersection(b))          # common: {'c'}
print(a - b, a.difference(b))            # {'a', 'b'}
print(a ^ b, a.symmetric_difference(b))  # not in both`,
        codeCaption: 'Modifying sets and applying union, intersection, difference, and symmetric difference.',
      },
      {
        id: 'pyg-06-17',
        section: '6.17',
        title: '6.17 Frozenset and Set Methods',
        summary:
          'Create immutable hashable frozensets and review all built-in set methods.',
        notes: [
          'A frozenset is an immutable set: you cannot add or remove items, but it is hashable (can be a dict key or inside another set).',
          'Set methods: add(), clear(), copy(), difference() / -, difference_update(), discard(), intersection() / &, intersection_update(), isdisjoint(), issubset() / <=, issuperset() / >=, pop(), remove(), symmetric_difference() / ^, symmetric_difference_update(), union() / |, update().',
        ],
        code: `fs = frozenset(["apple", "banana"])
# fs.add("x") -> AttributeError
print({fs: "ok"})

a = {1, 2}; b = {1, 2, 3}
print("issubset:", a.issubset(b), "issuperset:", b.issuperset(a), "isdisjoint:", a.isdisjoint({4, 5}))`,
        codeCaption: 'Using frozenset as a dictionary key and set predicate methods.',
      },
      {
        id: 'pyg-06-18',
        section: '6.18',
        title: '6.18 Python Dictionaries',
        summary:
          'Store ordered, mutable key-value pairs with unique immutable keys.',
        notes: [
          'A dictionary stores key: value pairs. Since Python 3.7 it is ordered, changeable, and keys must be unique (a duplicate key overwrites).',
          'Keys must be immutable (str, int, tuple).',
        ],
        code: `car = {"brand": "Ford", "model": "Mustang", "year": 1964}
print(car["brand"])       # Ford
print(len(car), type(car))
d = dict(name="John", age=36)  # constructor
print(d)`,
        codeCaption: 'Creating dictionaries with braces and the dict() constructor.',
      },
      {
        id: 'pyg-06-19',
        section: '6.19',
        title: '6.19 Access, Change, Add, Remove Items',
        summary:
          'Safely access with get(), inspect keys/values/items, update entries, and pop or delete keys.',
        notes: [
          'car.get(key, default) safely returns a default value when a key is missing without raising KeyError.',
          'Use update() to modify or insert multiple pairs, pop(key) to remove a specific key, popitem() to remove the last inserted pair, and clear() to empty the dictionary.',
        ],
        code: `car = {"brand": "Ford", "model": "Mustang", "year": 1964}
print(car.get("model"))                  # Mustang (None if missing, no error)
print(car.get("color", "n/a"))           # default value
print(list(car.keys()), list(car.values()), list(car.items()))

car["year"] = 2020                       # change
car.update({"year": 2021, "color": "red"})  # change/add many
car["owner"] = "Nani"                    # add

car.pop("model")                         # remove key
car.popitem()                            # remove last inserted
del car["brand"]
print(car)
car.clear()
print(car)`,
        codeCaption: 'Reading, updating, and removing dictionary items.',
      },
      {
        id: 'pyg-06-20',
        section: '6.20',
        title: '6.20 Loop, Copy and Nested Dictionaries',
        summary:
          'Iterate over keys/values/items, copy dictionaries safely, and traverse nested dictionaries.',
        notes: [
          'Iterate over keys directly, values via .values(), or both via .items(). Copy a dictionary using .copy() or dict(d).',
          'Nested dictionaries hold child dictionaries as values, accessible via chained indexing like family["child2"]["name"].',
        ],
        code: `car = {"brand": "Ford", "model": "Mustang"}
for k in car:
    print(k, car[k])
for v in car.values():
    print(v)
for k, v in car.items():
    print(k, v)

copy1 = car.copy()   # or dict(car)
print(copy1)

family = {
    "child1": {"name": "Emil", "year": 2004},
    "child2": {"name": "Tobias", "year": 2007},
}
print(family["child2"]["name"])  # Tobias
for cid, info in family.items():
    for k, v in info.items():
        print(cid, k, v)`,
        codeCaption: 'Looping, shallow copying, and traversing nested dictionaries.',
      },
      {
        id: 'pyg-06-21',
        section: '6.21',
        title: '6.21 Dictionary Methods',
        summary:
          'Complete reference of Python dictionary methods plus dict comprehensions.',
        notes: [
          'Dictionary methods: clear(), copy(), fromkeys(keys, v), get(k, d), items(), keys(), pop(k), popitem(), setdefault(k, d), update(d), values().',
          'Dictionary comprehensions build dictionaries compactly: {n: n*n for n in range(4)}.',
        ],
        code: `print(dict.fromkeys(["a", "b"], 0))          # {'a': 0, 'b': 0}
d = {}
d.setdefault("x", []).append(1)              # {'x': [1]}
print(d)
squares = {n: n * n for n in range(4)}       # dict comprehension
print(squares)`,
        codeCaption: 'fromkeys(), setdefault(), and dictionary comprehension.',
      },
    ],
  },

  // =========================================================================
  // 7. Control Flow (Pages 23-24)
  // =========================================================================
  {
    id: 'pyg-ch07',
    number: 7,
    title: '7. Control Flow',
    description:
      'Conditional branching (if/elif/else), shorthand conditionals, structural match-case, while loops, for loops, and range().',
    level: 'Beginner',
    topics: [
      {
        id: 'pyg-07-01',
        section: '7.1',
        title: '7.1 If, Elif, Else',
        summary:
          'Branch execution with if, elif, else, logical operators, nested conditions, and pass.',
        notes: [
          'Conditions use comparison and logical operators. Indentation defines the block. elif = else-if, else catches everything else.',
          'Use pass as a placeholder inside an empty block to avoid a SyntaxError.',
        ],
        code: `a, b = 33, 200
if b > a:
    print("b is greater than a")
elif a == b:
    print("a and b are equal")
else:
    print("a is greater than b")

if a > 10 and b > 100:
    print("both")            # logical operators
if a > 10:
    if b > 100:              # nested if
        print("nested")
if b > a:
    pass                     # pass avoids empty-block error`,
        codeCaption: 'Conditional branching with if, elif, else, nesting, and pass.',
      },
      {
        id: 'pyg-07-02',
        section: '7.2',
        title: '7.2 Shorthand If / If-Else',
        summary: 'Write single-line if and one-line if/else statements.',
        notes: [
          'If you have only one statement to execute, you can place it on the same line as if, or write a one-line conditional expression.',
        ],
        code: `if 5 > 2: print("Five is greater")       # one-line if
print("A") if 2 > 5 else print("B")      # one-line if/else`,
        codeCaption: 'One-line if and shorthand if-else expressions.',
      },
      {
        id: 'pyg-07-03',
        section: '7.3',
        title: '7.3 Python Match',
        summary:
          'Use structural pattern matching (match/case) with OR patterns, destructuring, guards, and default _.',
        notes: [
          'match (Python 3.10+) is a cleaner alternative to long if/elif chains (structural pattern matching).',
          '_ is the default case. Use | to match several values and if guards for extra conditions.',
        ],
        code: `day = 4
match day:
    case 1: print("Monday")
    case 4: print("Thursday")
    case 6 | 7: print("Weekend")         # combine values
    case _: print("Other")               # default

point = (0, 5)
match point:
    case (0, y): print("on y axis at", y)  # pattern + capture
    case (x, 0): print("on x axis")

n = 15
match n:
    case x if x > 10: print("big")       # guard`,
        codeCaption: 'Structural pattern matching with match, |, tuple unpacking, and guards.',
      },
      {
        id: 'pyg-07-04',
        section: '7.4',
        title: '7.4 While Loops',
        summary:
          'Repeat code while a condition holds, controlling flow with break, continue, and loop-else.',
        notes: [
          'A while loop repeats while a condition is True. break stops the loop, continue skips to the next iteration, and else runs when the loop ends normally (no break).',
        ],
        code: `i = 1
while i < 6:
    print(i)
    i += 1

i = 1
while i < 6:
    if i == 3:
        break          # stop at 3
    i += 1

i = 0
while i < 6:
    i += 1
    if i == 3:
        continue       # skip 3
    print(i)

i = 1
while i < 3:
    print(i)
    i += 1
else:
    print("i is no longer < 3")`,
        codeCaption: 'While loops with break, continue, and else.',
      },
      {
        id: 'pyg-07-05',
        section: '7.5',
        title: '7.5 For Loops',
        summary:
          'Iterate over any iterable with for loops, range(), break, continue, else, nested loops, and pass.',
        notes: [
          'A for loop iterates over any iterable (list, tuple, dict, set, string, range). It supports break, continue, else, nested loops and pass.',
        ],
        code: `for x in ["apple", "banana", "cherry"]:
    print(x)
for x in "banana":
    print(x)                             # loop through string

for x in ["apple", "banana", "cherry"]:
    if x == "banana":
        break

for x in range(2, 30, 10):
    print(x)                             # 2, 12, 22
else:
    print("Finished")                    # runs if no break

for x in [0, 1]:
    for y in ["red", "big"]:
        print(x, y)                      # nested loops

for x in [0, 1]:
    pass                                 # empty body`,
        codeCaption: 'For loops over iterables, strings, ranges, and nested loops.',
      },
      {
        id: 'pyg-07-06',
        section: '7.6',
        title: '7.6 Python Range',
        summary:
          'Generate lazy integer sequences using range(stop), range(start, stop), and range(start, stop, step).',
        notes: [
          'range() generates immutable numeric sequences lazily. It supports positive or negative steps, len(), and fast membership testing with in.',
        ],
        code: `print(list(range(5)))             # [0, 1, 2, 3, 4]
print(list(range(2, 6)))          # [2, 3, 4, 5]
print(list(range(0, 10, 3)))      # [0, 3, 6, 9]
print(list(range(10, 0, -2)))     # [10, 8, 6, 4, 2]
print(len(range(5)), 3 in range(5))`,
        codeCaption: 'Exploring range() arguments, negative steps, len(), and membership.',
      },
    ],
  },
];
