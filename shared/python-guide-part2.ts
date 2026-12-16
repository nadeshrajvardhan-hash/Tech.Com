import type { GuideChapterEntry } from './python-guide-types.ts';

export const PYTHON_GUIDE_PART_2: GuideChapterEntry[] = [
  // =========================================================================
  // 8. Functions (Pages 25-27)
  // =========================================================================
  {
    id: 'pyg-ch08',
    number: 8,
    title: '8. Functions',
    description:
      'Reusable functions, argument modes, *args/**kwargs, LEGB scope, decorators, lambdas, recursion, and generators.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-08-01',
        section: '8.1',
        title: '8.1 Python Functions',
        summary:
          'Define reusable functions with def, docstrings, return values, pass, and multiple tuple returns.',
        notes: [
          'A function is a reusable block of code, run only when called. Defined with def. Can take parameters (placeholders) and return a value with return.',
          'Without return it gives None. Use pass for an empty function. A docstring (first string) documents it.',
        ],
        code: `def my_function():
    print("Hello from a function")
my_function()

def add(a, b):
    """Return the sum of a and b."""
    return a + b
print(add(3, 4))  # 7

def empty():
    pass

def min_max(nums):
    return min(nums), max(nums)  # returns a tuple
lo, hi = min_max([4, 1, 9])
print(lo, hi)`,
        codeCaption: 'Defining functions, docstrings, return statements, and tuple returns.',
      },
      {
        id: 'pyg-08-02',
        section: '8.2',
        title: '8.2 Python Arguments',
        summary:
          'Use positional, keyword, default, positional-only (/), and keyword-only (*) parameters safely.',
        notes: [
          'Parameters are names in the definition; arguments are values passed. Supported: positional, keyword (key=value), default values, positional-only (before /) and keyword-only (after *).',
          'Avoid mutable default arguments like lst=[] — default to None and initialize inside the function.',
        ],
        code: `def greet(fname, lname="Doe"):          # default value
    print(fname, lname)
greet("Tobias", "Refsnes")              # positional
greet(lname="Refsnes", fname="Tobias")  # keyword (order free)
greet("Emil")                           # uses default

def only_pos(a, b, /): return a + b     # positional-only
def only_kw(*, a, b): return a + b      # keyword-only
print(only_pos(1, 2), only_kw(a=1, b=2))

def add_item(x, lst=None):              # avoid mutable default [] !
    lst = lst or []
    lst.append(x)
    return lst
print(add_item("a"), add_item("b"))`,
        codeCaption: 'Positional, keyword, default, / and * parameters, and safe None defaults.',
      },
      {
        id: 'pyg-08-03',
        section: '8.3',
        title: '8.3 Python *args and **kwargs',
        summary:
          'Accept arbitrary positional and keyword arguments and unpack iterables/dicts into function calls.',
        notes: [
          '*args collects any number of positional arguments into a tuple; **kwargs collects any number of keyword arguments into a dict.',
          'You can also unpack lists with *nums and dicts with **opts when calling a function.',
        ],
        code: `def my_sum(*args):                      # any number of positional args -> tuple
    return sum(args)
print(my_sum(1, 2, 3))                  # 6

def show(**kwargs):                     # any keyword args -> dict
    for k, v in kwargs.items():
        print(k, v)
show(name="Nani", age=20)

def mix(a, *args, **kwargs):
    print(a, args, kwargs)
mix(1, 2, 3, x=4)                       # 1 (2, 3) {'x': 4}

nums = [1, 2, 3]
print(my_sum(*nums))                    # unpack list into args
opts = {"name": "A"}
show(**opts)                            # unpack dict into kwargs`,
        codeCaption: 'Arbitrary arguments with *args and **kwargs plus argument unpacking.',
      },
      {
        id: 'pyg-08-04',
        section: '8.4',
        title: '8.4 Python Scope',
        summary:
          'Apply the LEGB scope rule (Local, Enclosing, Global, Built-in) with global and nonlocal.',
        notes: [
          'LEGB rule: Local, Enclosing, Global, Built-in. A variable made in a function is local.',
          'Use global to change a global variable and nonlocal to change a variable of the enclosing function.',
        ],
        code: `x = 300                      # global
def outer():
    x = 200                  # enclosing
    def inner():
        nonlocal x
        x = 400              # changes outer's x
    inner()
    print(x)                 # 400
outer()
print(x)                     # 300`,
        codeCaption: 'Nested scope resolution with the nonlocal keyword.',
      },
      {
        id: 'pyg-08-05',
        section: '8.5',
        title: '8.5 Python Decorators',
        summary:
          'Wrap functions to extend behavior using @decorator syntax, functools.wraps, and parameterized decorators.',
        notes: [
          'A decorator wraps a function to add behavior without changing its code. @decorator above def is shorthand for f = decorator(f).',
          'Use functools.wraps to preserve the original function name and metadata.',
        ],
        code: `import functools

def changecase(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs).upper()
    return wrapper

@changecase
def greet(name):
    return f"hello {name}"
print(greet("nani"))                    # HELLO NANI

def repeat(n):                          # decorator with arguments
    def deco(f):
        def w(*a, **k):
            for _ in range(n):
                f(*a, **k)
        return w
    return deco

@repeat(3)
def hi():
    print("hi")
hi()`,
        codeCaption: 'Simple decorators with @functools.wraps and decorator factories.',
      },
      {
        id: 'pyg-08-06',
        section: '8.6',
        title: '8.6 Python Lambda',
        summary:
          'Write concise single-expression anonymous functions for map, filter, sorted, and closures.',
        notes: [
          'A lambda is a small anonymous function: lambda arguments: expression (one expression only).',
          'Often used with map, filter, sorted, or returned from closure factories.',
        ],
        code: `x = lambda a, b: a * b
print(x(5, 6))                                                # 30
nums = [1, 2, 3, 4]
print(list(map(lambda n: n * 2, nums)))                       # [2, 4, 6, 8]
print(list(filter(lambda n: n % 2 == 0, nums)))               # [2, 4]
print(sorted(["bb", "a", "ccc"], key=lambda s: len(s)))
def make_mult(n):
    return lambda a: a * n
double = make_mult(2)
print(double(11))                                             # 22`,
        codeCaption: 'Lambda expressions with map(), filter(), sorted(), and closures.',
      },
      {
        id: 'pyg-08-07',
        section: '8.7',
        title: '8.7 Python Recursion',
        summary:
          'Solve self-similar problems with recursive functions, base cases, and awareness of recursion depth limits.',
        notes: [
          'A recursive function calls itself and needs a base case to stop.',
          'Python limits recursion depth (default about 1000; see sys.setrecursionlimit).',
        ],
        code: `def factorial(n):
    if n <= 1:
        return 1               # base case
    return n * factorial(n - 1)
print(factorial(5))            # 120

def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
print([fib(i) for i in range(8)])  # [0, 1, 1, 2, 3, 5, 8, 13]`,
        codeCaption: 'Recursive factorial and Fibonacci implementations.',
      },
      {
        id: 'pyg-08-08',
        section: '8.8',
        title: '8.8 Python Generators',
        summary:
          'Produce values lazily with yield, generator expressions (), next(), and yield from.',
        notes: [
          'A generator produces values lazily with yield, one at a time, saving memory. Calling it returns an iterator.',
          'Generator expressions use parentheses (), and yield from delegates to another iterable.',
        ],
        code: `def count_up(n):
    i = 1
    while i <= n:
        yield i                  # pause here, resume next time
        i += 1
for v in count_up(3):
    print(v)                     # 1 2 3

g = count_up(2)
print(next(g), next(g))          # 1 2
squares = (x * x for x in range(5))  # generator expression
print(sum(squares))              # 30
def delegate():
    yield from [1, 2, 3]         # yield from another iterable
print(list(delegate()))`,
        codeCaption: 'Lazy evaluation with yield, generator expressions, and yield from.',
      },
    ],
  },

  // =========================================================================
  // 9. Arrays, Iterators, Modules (Pages 28-31)
  // =========================================================================
  {
    id: 'pyg-ch09',
    number: 9,
    title: '9. Arrays, Iterators, Modules',
    description:
      'Arrays, custom iterators, modules, dates, math, JSON, regular expressions, PIP, exception handling, formatting, None, input, and virtual environments.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-09-01',
        section: '9.1',
        title: '9.1 Python Arrays',
        summary:
          'Use Python lists as dynamic arrays and the standard library array module for typed arrays.',
        notes: [
          'Python has no built-in array type; lists are used as arrays. For typed arrays use the array module, or NumPy for numerical work.',
          'Lists support all array operations: index, len, append, pop, remove, sort, reverse etc.',
        ],
        code: `cars = ["Ford", "Volvo", "BMW"]
cars[0] = "Toyota"; print(len(cars))
cars.append("Honda"); cars.pop(1); cars.remove("BMW")
for x in cars:
    print(x)

from array import array
a = array("i", [1, 2, 3])     # typed integer array
a.append(4)
print(a[0], a.tolist())`,
        codeCaption: 'Lists as arrays and compact typed arrays via array.array.',
      },
      {
        id: 'pyg-09-02',
        section: '9.2',
        title: '9.2 Python Iterators',
        summary:
          'Understand iter(), next(), StopIteration, and build custom iterators with __iter__ and __next__.',
        notes: [
          'An iterable (list, tuple, dict, set, str) can produce an iterator.',
          'An iterator implements __iter__() and __next__() and raises StopIteration when finished. for uses this protocol automatically.',
        ],
        code: `mytuple = ("apple", "banana")
it = iter(mytuple)
print(next(it), next(it))      # apple banana

class Numbers:
    def __iter__(self):
        self.a = 1
        return self
    def __next__(self):
        if self.a > 3:
            raise StopIteration
        x = self.a
        self.a += 1
        return x

for n in Numbers():
    print(n)                   # 1 2 3`,
        codeCaption: 'Built-in iter()/next() and a custom iterator class.',
      },
      {
        id: 'pyg-09-03',
        section: '9.3',
        title: '9.3 Python Modules',
        summary:
          'Organize and import reusable code files using import, as aliases, from...import, dir(), and __main__.',
        notes: [
          'A module is a file of code you can import. Save functions in mymodule.py, then import mymodule.',
          'Use as for an alias, from ... import ... for chosen names, dir() to list contents. Built-in modules include math, random, datetime, os, sys, json, re.',
        ],
        code: `# mymodule.py
# def greeting(name): print("Hello,", name)
# person1 = {"name": "John", "age": 36}

# import mymodule
# mymodule.greeting("Jonathan")
# import mymodule as mx          # alias
# from mymodule import person1   # import part

import platform
print(platform.system(), dir(platform)[:5])

if __name__ == "__main__":       # true only when run directly
    print("running as script")`,
        codeCaption: 'Importing modules, inspecting with dir(), and the __main__ guard.',
      },
      {
        id: 'pyg-09-04',
        section: '9.4',
        title: '9.4 Python Dates',
        summary:
          'Work with datetime.now(), custom dates, timedelta arithmetic, and strftime() format codes.',
        notes: [
          'Use the datetime module for current timestamps, specific dates, and timedelta date math.',
          'Key strftime() format codes: %a/%A (weekday short/full), %w (weekday 0-6), %d (day 01-31), %b/%B (month short/full), %m (month 01-12), %y/%Y (year short/full), %H/%I (hour 24h/12h), %p (AM/PM), %M (minute), %S (second), %f (microsecond), %j (day of year), %U (week number).',
        ],
        code: `import datetime
x = datetime.datetime.now()
print(x)
print(x.year, x.strftime("%A"))
d = datetime.datetime(2020, 5, 17)
print(d.strftime("%B %d, %Y"))     # May 17, 2020
delta = datetime.timedelta(days=7)
print(x + delta)`,
        codeCaption: 'Creating, formatting, and shifting dates with datetime.',
      },
      {
        id: 'pyg-09-05',
        section: '9.5',
        title: '9.5 Python Math',
        summary:
          'Use built-in math helpers (min, max, abs, pow, round) and the math module (sqrt, ceil, floor, gcd, log).',
        notes: [
          'Python includes built-in numeric functions (min, max, abs, pow, round) plus the math module for roots, rounding, constants (pi, e), factorials, GCD, trigonometry, and logarithms.',
        ],
        code: `print(min(5, 10, 25), max(5, 10, 25))                  # 5 25
print(abs(-7.25), pow(4, 3), round(3.14159, 2))        # 7.25 64 3.14
import math
print(math.sqrt(64), math.ceil(1.4), math.floor(1.4))  # 8.0 2 1
print(math.pi, math.e, math.factorial(5), math.gcd(12, 18))
print(math.sin(math.pi / 2), math.log(100, 10))        # 1.0 2.0`,
        codeCaption: 'Built-in numeric functions and the math standard library.',
      },
      {
        id: 'pyg-09-06',
        section: '9.6',
        title: '9.6 Python JSON',
        summary:
          'Parse and serialize JSON strings and files with json.loads, json.dumps, json.load, and json.dump.',
        notes: [
          'JSON is a text format for exchanging data. json.loads parses a JSON string to Python, json.dumps converts Python to a JSON string; load/dump work with files.',
          'Type mapping: dict-object, list/tuple-array, str-string, int/float-number, True-true, False-false, None-null.',
        ],
        code: `import json
x = '{ "name":"John", "age":30, "city":"New York"}'
y = json.loads(x)                                       # JSON -> dict
print(y["age"])                                         # 30

data = {"name": "John", "age": 30, "pets": None, "ok": True}
s = json.dumps(data)                                    # dict -> JSON string
print(s)
print(json.dumps(data, indent=4, sort_keys=True))       # pretty print`,
        codeCaption: 'Parsing JSON strings and pretty-printing serialized Python dicts.',
      },
      {
        id: 'pyg-09-07',
        section: '9.7',
        title: '9.7 Python RegEx',
        summary:
          'Search, split, substitute, validate, and capture text patterns with Python re module.',
        notes: [
          'Regular expressions (module re) search text patterns. Functions: findall, search, split, sub, match.',
          'Metacharacters: [] set, . any char, ^ start, $ end, * 0+, + 1+, ? 0/1, {n} exactly n, | or, () group, \\d digit, \\w word char, \\s whitespace, \\b word boundary.',
        ],
        code: `import re
txt = "The rain in Spain"
print(re.findall("ai", txt))                     # ['ai', 'ai']
x = re.search(r"\\bS\\w+", txt)                    # first match object
print(x.group(), x.span(), x.start())            # Spain (12, 17) 12
print(re.split(r"\\s", txt))                      # ['The', 'rain', 'in', 'Spain']
print(re.sub(r"\\s", "_", txt))                   # The_rain_in_Spain
print(re.match(r"The", txt) is not None)         # True (match anchors at start)
email = r"^[\\w.]+@[\\w.]+\\.\\w+$"
print(bool(re.match(email, "a.b@mail.com")))     # True
m = re.search(r"(\\d+)-(\\d+)", "tel 12-345")
print(m.group(1), m.group(2))`,
        codeCaption: 'Pattern matching, regex validation, and capture groups with re.',
      },
      {
        id: 'pyg-09-08',
        section: '9.8',
        title: '9.8 Python PIP',
        summary:
          'Install, pin, list, freeze, and uninstall third-party PyPI packages using pip.',
        notes: [
          'PIP is the package manager for Python (packages from PyPI).',
          'Essential commands: pip --version, pip install requests, pip install requests==2.31.0, pip uninstall requests, pip list, pip freeze > requirements.txt, pip install -r requirements.txt.',
        ],
        code: `# Run in terminal:
# pip --version
# pip install requests                 # install
# pip install requests==2.31.0         # specific version
# pip uninstall requests
# pip list                             # installed packages
# pip freeze > requirements.txt        # save list
# pip install -r requirements.txt      # install from list

import importlib.metadata
print("Installed packages sample:", [d.metadata["Name"] for d in list(importlib.metadata.distributions())[:5]])`,
        codeCaption: 'PIP package management workflow and inspecting installed packages.',
        environmentNote:
          'PIP commands run in a terminal shell; this sandbox inspects installed distributions via importlib.metadata.',
      },
      {
        id: 'pyg-09-09',
        section: '9.9',
        title: '9.9 Python Try...Except',
        summary:
          'Handle runtime errors gracefully with try, except, else, finally, raise, and custom exceptions.',
        notes: [
          'Handle errors so the program does not crash. try runs code, except handles errors (can name the error type), else runs if no error, finally always runs (cleanup).',
          'raise throws an exception yourself, and subclassing Exception creates custom exceptions.',
        ],
        code: `try:
    print(undefined_var)                      # NameError
except NameError:
    print("x is not defined")
except Exception as e:                        # any other error
    print("Error:", e)
else:
    print("no errors")
finally:
    print("always runs")

try:
    n = int("abc")
except (ValueError, TypeError) as e:          # multiple types
    print(e)

age = -1
if age < 0:
    try:
        raise ValueError("age cannot be negative")
    except ValueError as e:
        print(e)

class MyError(Exception):
    pass                                      # custom exception`,
        codeCaption: 'Structured exception handling, raising errors, and custom Exception classes.',
      },
      {
        id: 'pyg-09-10',
        section: '9.10',
        title: '9.10 Python String Formatting',
        summary:
          'Master alignment, numeric padding, binary/hex, thousands separators, percentages, debug =, and format().',
        notes: [
          'f-strings support rich format mini-language specifiers: alignment (> < ^), precision (.2f), zero-padding (05d), hex (x), binary (b), commas (,), percentages (.0%), scientific notation (e), repr (!r), and self-documenting expressions (name=).',
        ],
        code: `name, price, n = "Pen", 3.14159, 255
print(f"{name:>10}|{name:<10}|{name:^10}")     # align right/left/center
print(f"{price:.2f} {n:05d} {n:x} {n:b}")      # 3.14 00255 ff 11111111
print(f"{1234567:,} {0.25:.0%} {12345.678:e}") # 1,234,567 25% 1.234568e+04
print(f"{name!r} {name=}")                     # 'Pen' name='Pen'
print("{:.3f} {}".format(price, name))
print("%s costs %.1f" % (name, price))         # old % style
print("{a} {b}".format(a=1, b=2))`,
        codeCaption: 'Advanced f-string specifiers, str.format(), and legacy % formatting.',
      },
      {
        id: 'pyg-09-11',
        section: '9.11',
        title: '9.11 Python None',
        summary:
          'Represent missing values with None, check with is None, and understand implicit None returns.',
        notes: [
          'None represents the absence of a value (type NoneType). It is falsy. Compare with is None, not == None.',
          'Functions without a return statement return None automatically.',
        ],
        code: `x = None
print(x is None, bool(x))  # True False
def f():
    pass
print(f())                 # None
def find(l, v):
    return l.index(v) if v in l else None
print(find([10, 20], 20), find([10, 20], 99))`,
        codeCaption: 'Testing None with is None and returning None on lookup misses.',
      },
      {
        id: 'pyg-09-12',
        section: '9.12',
        title: '9.12 Python User Input',
        summary:
          'Read user input as strings with input() and convert numeric inputs with int() or float().',
        notes: [
          'input(prompt) pauses execution and always returns a string. Convert to int or float before performing arithmetic.',
        ],
        code: `# Interactive terminal version:
# username = input("Enter username: ")   # always returns a string
# age = int(input("Age: "))              # convert for numbers

# Simulated input for non-interactive Code Lab:
username = "Nani"
age = int("20")
print("Hello,", username)
print(f"Next year you will be {age + 1}")`,
        codeCaption: 'Reading string input and casting numeric values safely.',
      },
      {
        id: 'pyg-09-13',
        section: '9.13',
        title: '9.13 Python VirtualEnv',
        summary:
          'Isolate per-project dependencies cleanly using python -m venv.',
        notes: [
          'A virtual environment isolates packages per project so different projects never conflict on library versions.',
          'Workflow: Create (python -m venv myenv), Activate (Windows: myenv\\Scripts\\activate; Mac/Linux: source myenv/bin/activate), Install (pip install requests), Leave (deactivate).',
        ],
        code: `# Create:   python -m venv myenv
# Activate: Windows:   myenv\\Scripts\\activate
#           Mac/Linux: source myenv/bin/activate
# Install:  pip install requests   (only inside this env)
# Leave:    deactivate

import sys
print("Active Python executable:", sys.executable)`,
        codeCaption: 'Creating, activating, and deactivating isolated virtual environments.',
        environmentNote:
          'Virtual environment commands are run in your local terminal shell.',
      },
    ],
  },

  // =========================================================================
  // 10. Object-Oriented Programming (Classes) (Pages 32-35)
  // =========================================================================
  {
    id: 'pyg-ch10',
    number: 10,
    title: '10. Object-Oriented Programming (Classes)',
    description:
      'OOP pillars, classes/objects, __init__, self, properties, methods, dunder magic methods, inheritance, polymorphism, encapsulation, inner classes, dataclasses, and ABCs.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-10-01',
        section: '10.1',
        title: '10.1 Python OOP',
        summary:
          'Understand objects, classes, and the four pillars: encapsulation, inheritance, polymorphism, and abstraction.',
        notes: [
          'OOP organizes code around objects that combine data (properties/attributes) and behavior (methods).',
          'Four pillars: encapsulation (hide data), inheritance (reuse a parent), polymorphism (same name, different behavior), abstraction (hide complexity). A class is the blueprint; an object is an instance of it.',
        ],
        code: `class Dog:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return f"{self.name} says Woof!"

pet = Dog("Buddy")
print(pet.speak())`,
        codeCaption: 'Blueprint (class) and instance (object) combining data and behavior.',
      },
      {
        id: 'pyg-10-02',
        section: '10.2',
        title: '10.2 Classes and Objects',
        summary:
          'Define a class, instantiate objects, update attributes, and delete properties or objects.',
        notes: [
          'Define classes with the class keyword. Instantiate an object by calling the class like a function, then read, modify, or delete properties using dot notation.',
        ],
        code: `class MyClass:
    x = 5               # class property

p1 = MyClass()          # create object
print(p1.x)             # 5
p1.x = 10               # change property
print(p1.x)             # 10
del p1.x                # delete property (falls back to class value)
print(p1.x)             # 5
del p1                  # delete object`,
        codeCaption: 'Creating objects, mutating properties, and deleting attributes.',
      },
      {
        id: 'pyg-10-03',
        section: '10.3',
        title: '10.3 The __init__() Method',
        summary:
          'Initialize object state automatically upon creation using the __init__ constructor.',
        notes: [
          '__init__ is the constructor: it runs automatically when an object is created and sets initial values. It can have default values.',
        ],
        code: `class Person:
    def __init__(self, name, age=0):
        self.name = name
        self.age = age

p1 = Person("Emil", 36)
print(p1.name, p1.age)  # Emil 36`,
        codeCaption: 'Initializing instance attributes with __init__().',
      },
      {
        id: 'pyg-10-04',
        section: '10.4',
        title: '10.4 The self Parameter',
        summary:
          'Reference the current instance inside methods via the explicit first parameter self.',
        notes: [
          'self is a reference to the current instance, used to access its properties and methods. It must be the first parameter of instance methods (any name works, self is the convention).',
        ],
        code: `class Person:
    def __init__(self, name):
        self.name = name
    def myfunc(self):
        print("Hello my name is " + self.name)

Person("John").myfunc()  # Hello my name is John`,
        codeCaption: 'Accessing instance state through self.',
      },
      {
        id: 'pyg-10-05',
        section: '10.5',
        title: '10.5 Class Properties',
        summary:
          'Distinguish shared class attributes vs per-instance attributes and use hasattr/getattr/setattr/__dict__.',
        notes: [
          'Class properties are shared across all instances; instance properties live on each individual object.',
          'Python also provides dynamic attribute reflection with hasattr(), getattr(), setattr(), and __dict__.',
        ],
        code: `class Person:
    species = "human"               # class property (shared by all objects)
    def __init__(self, name):
        self.name = name            # instance property (own copy)

a = Person("A"); b = Person("B")
Person.species = "homo sapiens"     # changes for all
print(a.species, b.name)
print(hasattr(a, "name"), getattr(a, "name"))
setattr(a, "age", 20)
print(a.__dict__)                   # {'name': 'A', 'age': 20}`,
        codeCaption: 'Class vs instance properties and attribute introspection.',
      },
      {
        id: 'pyg-10-06',
        section: '10.6',
        title: '10.6 Class Methods',
        summary:
          'Compare instance methods (self), @classmethod (cls), and @staticmethod utility methods.',
        notes: [
          'Instance methods get self. @classmethod gets the class (cls) and is often an alternative constructor.',
          '@staticmethod gets neither self nor cls and acts as a plain utility function grouped inside the class.',
        ],
        code: `class Circle:
    count = 0
    def __init__(self, r):
        self.r = r
        Circle.count += 1
    def area(self):
        return 3.14159 * self.r ** 2  # instance method
    @classmethod
    def unit(cls):
        return cls(1)                 # class method
    @staticmethod
    def is_valid(r):
        return r > 0                  # static method

print(Circle(2).area(), Circle.unit().r, Circle.is_valid(-1))`,
        codeCaption: 'Instance methods, @classmethod constructors, and @staticmethod helpers.',
      },
      {
        id: 'pyg-10-07',
        section: '10.7',
        title: '10.7 Magic (Dunder) Methods',
        summary:
          'Customize printing, equality, operators, len, membership, and callability with dunder methods.',
        notes: [
          'Special methods with double underscores customize built-in behavior.',
          'Common dunders: __str__ (readable text for print), __repr__ (developer text), __eq__ (==), __add__ (+), __len__ (len), __lt__ (<), __contains__ (in), __call__ (call object like a function).',
        ],
        code: `class Vec:
    def __init__(self, x, y): self.x, self.y = x, y
    def __str__(self): return f"Vec({self.x}, {self.y})"         # print / str()
    def __repr__(self): return f"Vec({self.x!r}, {self.y!r})"    # debugging
    def __eq__(self, o): return self.x == o.x and self.y == o.y  # ==
    def __add__(self, o): return Vec(self.x + o.x, self.y + o.y) # +
    def __len__(self): return 2                                  # len()
    def __lt__(self, o): return self.x < o.x                     # <
    def __contains__(self, v): return v in (self.x, self.y)      # in
    def __call__(self, k): return Vec(self.x * k, self.y * k)    # obj(k)

a, b = Vec(1, 2), Vec(3, 4)
print(a + b)                # Vec(4, 6)
print(a == b, a < b)        # False True
print(len(a), 2 in a)       # 2 True
print(a(10))                # Vec(10, 20)`,
        codeCaption: 'Overloading operators and built-ins on a custom Vec class.',
      },
      {
        id: 'pyg-10-08',
        section: '10.8',
        title: '10.8 Inheritance',
        summary:
          'Reuse and extend parent classes using class Child(Parent), super(), isinstance, issubclass, and MRO.',
        notes: [
          'A child (derived) class inherits properties and methods from a parent (base) class: class Child(Parent).',
          'super() calls the parent. Child methods override parent methods. Multiple inheritance: class C(A, B) (MRO decides lookup order).',
        ],
        code: `class Person:
    def __init__(self, fname):
        self.fname = fname
    def printname(self):
        print(self.fname)

class Student(Person):
    def __init__(self, fname, year):
        super().__init__(fname)      # call parent constructor
        self.year = year
    def welcome(self):
        print("Welcome", self.fname, "class of", self.year)

s = Student("Mike", 2026)
s.printname()
s.welcome()
print(isinstance(s, Person), issubclass(Student, Person))  # True True
print(Student.__mro__)                                     # method resolution order`,
        codeCaption: 'Single inheritance, super().__init__(), and MRO inspection.',
      },
      {
        id: 'pyg-10-09',
        section: '10.9',
        title: '10.9 Polymorphism',
        summary:
          'Invoke the same method name across different types via duck typing and method overriding.',
        notes: [
          'Polymorphism means the same method or function name produces different behavior depending on the object.',
          'Works with built-in functions like len(), unrelated classes sharing a method name, and inheritance method overriding.',
        ],
        code: `print(len("Hello"), len([1, 2, 3]), len({"a": 1}))  # len() works on many types

class Car:
    def move(self): print("Drive!")
class Boat:
    def move(self): print("Sail!")
class Plane:
    def move(self): print("Fly!")

for x in (Car(), Boat(), Plane()):
    x.move()                                         # Drive! Sail! Fly!

class Animal:
    def speak(self): return "..."
class Dog(Animal):
    def speak(self): return "Woof"                   # overriding
print(Dog().speak())`,
        codeCaption: 'Polymorphism across functions, duck-typed classes, and overriding.',
      },
      {
        id: 'pyg-10-10',
        section: '10.10',
        title: '10.10 Encapsulation',
        summary:
          'Protect internal state with _protected, __private name mangling, and validated @property getters/setters.',
        notes: [
          'Restrict direct access to data. A single underscore _x means protected (convention). A double underscore __x is private (name-mangled).',
          'Use getters/setters or @property to enforce validation rules cleanly.',
        ],
        code: `class Account:
    def __init__(self, balance):
        self.__balance = balance                # private
    @property
    def balance(self):
        return self.__balance                   # getter
    @balance.setter
    def balance(self, v):
        if v < 0:
            raise ValueError("negative")
        self.__balance = v                      # setter with validation
    def deposit(self, amt):
        self.__balance += amt

a = Account(100)
a.deposit(50)
print(a.balance)                                # 150
a.balance = 200
# print(a.__balance) -> AttributeError
print(a._Account__balance)                      # 200 (mangled name, still reachable)`,
        codeCaption: 'Private attributes and validated @property getters/setters.',
      },
      {
        id: 'pyg-10-11',
        section: '10.11',
        title: '10.11 Inner Classes',
        summary:
          'Nest helper classes inside an outer class and instantiate them via self or Outer.Inner.',
        notes: [
          'An inner class is defined inside another class when the helper logically belongs exclusively to the outer class.',
        ],
        code: `class Outer:
    def __init__(self):
        self.name = "outer"
        self.inner = self.Inner()  # create inner object
    class Inner:
        def hello(self):
            print("Hello from inner class")

o = Outer()
o.inner.hello()
i = Outer.Inner()                  # or create directly
i.hello()`,
        codeCaption: 'Defining and instantiating nested inner classes.',
      },
      {
        id: 'pyg-10-12',
        section: '10.12',
        title: '10.12 Bonus: dataclass, abstract class',
        summary:
          'Eliminate boilerplate with @dataclass and enforce interfaces using ABC and @abstractmethod.',
        notes: [
          '@dataclass automatically generates __init__, __repr__, and __eq__ from type annotations.',
          'Abstract base classes (ABC + @abstractmethod) define required contracts that subclasses must implement; abstract classes cannot be instantiated directly.',
        ],
        code: `from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int = 0

print(Point(1, 2))                  # Point(x=1, y=2)

from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self): ...

class Sq(Shape):
    def __init__(self, s):
        self.s = s
    def area(self):
        return self.s ** 2

print(Sq(3).area())                 # 9 (Shape() itself cannot be created)`,
        codeCaption: 'Modern Python @dataclass and ABC abstract interfaces.',
      },
    ],
  },

  // =========================================================================
  // 11. File Handling (Page 36)
  // =========================================================================
  {
    id: 'pyg-ch11',
    number: 11,
    title: '11. File Handling',
    description:
      'Opening, reading, writing, appending, deleting files with context managers, file methods, pathlib, shutil, and CSV.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-11-01',
        section: '11.1',
        title: '11.1 File Handling, Read, Write, Delete',
        summary:
          'Master open() modes (r, a, w, x, t, b), with statements, file methods, pathlib, shutil, and csv.',
        notes: [
          'open(filename, mode) returns a file object. Modes: r read (default, error if missing), a append, w write (overwrites), x create (error if exists); add t text (default) or b binary. Always close files: best way is the with statement.',
          'File methods: close(), fileno(), flush(), isatty(), read(n), readable(), readline(), readlines(), seek(pos), seekable(), tell(), truncate(), writable(), write(s), writelines(l).',
          'Use os, pathlib, shutil for directory/copy checks and csv.writer / csv.reader for tabular CSV files.',
        ],
        code: `import os, pathlib, csv

# Write / Append
with open("demofile.txt", "w") as f:
    f.write("Hello File!\\nSecond line\\n")
with open("demofile.txt", "a") as f:
    f.write("Now the file has more content!\\n")

# Read
with open("demofile.txt") as f:
    print(f.read(5))                # first 5 chars
    f.seek(0)
    print(f.readline().strip())     # one line
    f.seek(0)
    print(f.readlines())            # list of lines

# CSV & Pathlib
with open("p.csv", "w", newline="") as f:
    csv.writer(f).writerow(["name", "age"])
print("Exists:", pathlib.Path("demofile.txt").exists())

# Delete cleanly
for fname in ("demofile.txt", "p.csv"):
    if os.path.exists(fname):
        os.remove(fname)`,
        codeCaption: 'Writing, appending, seeking, reading, CSV I/O, and deleting files safely.',
      },
    ],
  },

  // =========================================================================
  // 12. Python Turtle (Graphics) (Page 37)
  // =========================================================================
  {
    id: 'pyg-ch12',
    number: 12,
    title: '12. Python Turtle (Graphics)',
    description:
      'Drawing vector graphics with Python standard turtle module: movement, pen colors, shapes, fills, events, and animations.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-12-01',
        section: '12.1',
        title: '12.1 Turtle Intro, Move and Turn',
        summary:
          'Control a turtle graphics pen on a canvas with forward, backward, left, and right.',
        notes: [
          'The turtle module draws graphics by controlling a turtle pen on a canvas. It ships with Python.',
          'Core motion commands: forward(dist) / fd(), backward(dist) / bk(), right(angle) / rt(), left(angle) / lt(), and turtle.done() to keep the window open.',
        ],
        code: `# Run locally in desktop Python (requires GUI window):
# import turtle
# t = turtle.Turtle()
# t.forward(100)       # move (fd)
# t.backward(50)       # (bk)
# t.right(90)          # turn clockwise (rt)
# t.left(45)           # turn counter-clockwise (lt)
# t.forward(100)
# turtle.done()        # keep window open

# Headless coordinate simulation in Code Lab:
import math
x, y, heading = 0.0, 0.0, 0.0
for action, val in [("fd", 100), ("bk", 50), ("rt", 90), ("lt", 45), ("fd", 100)]:
    if action == "fd":
        x += val * math.cos(math.radians(heading))
        y += val * math.sin(math.radians(heading))
    elif action == "bk":
        x -= val * math.cos(math.radians(heading))
        y -= val * math.sin(math.radians(heading))
    elif action == "rt":
        heading -= val
    elif action == "lt":
        heading += val
print(f"Final Turtle position: ({x:.1f}, {y:.1f}), heading={heading} deg")`,
        codeCaption: 'Turtle movement commands with a headless position simulation.',
        environmentNote:
          'Turtle opens a native desktop window locally; the Code Lab simulates coordinates headlessly.',
      },
      {
        id: 'pyg-12-02',
        section: '12.2',
        title: '12.2 Pen, Position, Colors',
        summary:
          'Lift/lower the pen, jump with goto(), customize pensize, colors, speed, and canvas background.',
        notes: [
          'Use penup() / pendown() to reposition without drawing, goto(x, y) to jump to coordinates, pensize() for stroke width, pencolor()/color() (including hex colors like #ff8800), speed(0..10), setheading(), home(), and bgcolor().',
        ],
        code: `# Desktop Python turtle example:
# import turtle
# t = turtle.Turtle()
# t.penup(); t.goto(-100, 50); t.pendown()  # move without drawing
# t.pensize(5)                              # line width
# t.pencolor("red")                         # or t.color("red", "yellow")
# t.speed(5)                                # 1 slow ... 10 fast, 0 instant
# print(t.position(), t.xcor(), t.ycor(), t.heading())
# t.setheading(90); t.home()                # point up; return to (0,0)
# turtle.bgcolor("black")
# t.color("#ff8800")                        # hex colors work
print("Pen configured: size=5, color=#ff8800, bg=black, home=(0, 0)")`,
        codeCaption: 'Configuring turtle pen state, coordinates, heading, and hex colors.',
        environmentNote: 'Turtle GUI commands require a desktop display; run locally to view the canvas.',
      },
      {
        id: 'pyg-12-03',
        section: '12.3',
        title: '12.3 Shapes, Fill, Text',
        summary:
          'Draw circles, dots, filled polygons, stamped sprites, and styled canvas text.',
        notes: [
          'Customize cursor shape (arrow, circle, square, triangle, classic), draw circle(r) and dot(size, color), fill closed shapes with begin_fill()/fillcolor()/end_fill(), and render labels with write().',
        ],
        code: `# Desktop Python turtle example:
# import turtle
# t = turtle.Turtle()
# t.shape("turtle")                         # arrow, circle, square, triangle, classic
# t.circle(50)                              # circle radius 50
# t.dot(20, "blue")                         # filled dot
# t.begin_fill(); t.fillcolor("green")
# for _ in range(4):
#     t.forward(80); t.left(90)             # square
# t.end_fill()
# t.write("Hello", font=("Arial", 16, "bold"))
# t.stamp(); t.hideturtle(); t.clear()
print("Drawn filled green 80x80 square + radius-50 circle + text 'Hello'")`,
        codeCaption: 'Drawing filled shapes, circles, dots, and text with Turtle.',
        environmentNote: 'Turtle GUI commands require a desktop display; run locally to view the canvas.',
      },
      {
        id: 'pyg-12-04',
        section: '12.4',
        title: '12.4 Events, Animation, Projects',
        summary:
          'Bind keyboard/mouse events, animate smoothly with tracer(0)/ontimer(), and draw colorful spirals.',
        notes: [
          'Use screen.listen() with screen.onkey() and screen.onclick() for interactive controls.',
          'For smooth animation, disable auto-redraw with screen.tracer(0), call screen.update() manually, and schedule frames with screen.ontimer().',
        ],
        code: `# Desktop Python turtle interactive & spiral project:
# import turtle
# screen = turtle.Screen()
# t = turtle.Turtle()
# screen.listen()
# screen.onkey(lambda: t.forward(20), "Up")     # key events
# screen.onkey(lambda: t.left(20), "Left")
# screen.onclick(lambda x, y: t.goto(x, y))     # mouse click
# screen.tracer(0)
# def loop():
#     t.forward(2); screen.update()
#     screen.ontimer(loop, 20)
# loop()
# t.speed(0)
# for i in range(100):
#     t.color("red" if i % 2 else "blue")
#     t.forward(i * 3); t.left(91)
# turtle.done()
steps = [(i, "red" if i % 2 else "blue", i * 3) for i in range(5)]
print("Spiral first 5 steps:", steps)`,
        codeCaption: 'Event binding, manual animation loop, and colorful spiral project.',
        environmentNote: 'Turtle event loops require a desktop display; run locally for interactive graphics.',
      },
    ],
  },

  // =========================================================================
  // 13. Python Tkinter (GUI) (Pages 38-39)
  // =========================================================================
  {
    id: 'pyg-ch13',
    number: 13,
    title: '13. Python Tkinter (GUI)',
    description:
      'Building desktop GUI apps with Tkinter: widgets, pack/grid/place layouts, events, dialogs, ttk, menus, timers, and a To-Do List project.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-13-01',
        section: '13.1',
        title: '13.1 Tkinter Intro, Label, Button, Entry',
        summary:
          'Build a desktop root window with Label, Entry text box, Button callbacks, and mainloop().',
        notes: [
          "Tkinter is Python's standard GUI toolkit. Create a root window (tk.Tk()), add widgets (Label, Entry, Button), and call mainloop() to run the event loop.",
        ],
        code: `# Run locally in desktop Python:
# import tkinter as tk
# root = tk.Tk()
# root.title("My App"); root.geometry("300x200")
# label = tk.Label(root, text="Hello", font=("Arial", 14), fg="blue")
# label.pack(pady=5)
# entry = tk.Entry(root, width=20); entry.pack()
# def clicked():
#     label.config(text="Hi " + entry.get())
#     entry.delete(0, tk.END)
# button = tk.Button(root, text="Click me", command=clicked); button.pack()
# root.mainloop()
print("Tkinter app structure: Tk() -> Label + Entry + Button(command=clicked) -> mainloop()")`,
        codeCaption: 'Core Tkinter window, Label, Entry, and Button event callback.',
        environmentNote: 'Tkinter requires a native desktop display; run locally to launch the GUI window.',
      },
      {
        id: 'pyg-13-02',
        section: '13.2',
        title: '13.2 Layout: pack, grid, place',
        summary:
          'Position widgets cleanly using pack(), grid(row, column), and exact-pixel place(x, y).',
        notes: [
          'Tkinter has three geometry managers: pack() (flow side-by-side/top-down), grid() (rows and columns), and place() (exact x, y pixel coordinates).',
          'Never mix pack() and grid() inside the same parent container.',
        ],
        code: `# import tkinter as tk
# root = tk.Tk()
# tk.Label(root, text="A", bg="red").pack(side="left", fill="y")      # pack
# tk.Label(root, text="Name").grid(row=0, column=0, padx=5)           # grid (rows/cols)
# tk.Entry(root).grid(row=0, column=1)
# tk.Label(root, text="Fixed").place(x=50, y=80)                      # exact pixels
# # Do not mix pack and grid in the same container.
print("Geometry managers: pack (flow), grid (table rows/cols), place (x, y pixels)")`,
        codeCaption: 'Comparing pack, grid, and place layout managers in Tkinter.',
        environmentNote: 'Tkinter requires a native desktop display; run locally to test layouts.',
      },
      {
        id: 'pyg-13-03',
        section: '13.3',
        title: '13.3 Events, Check/Radio, Messagebox',
        summary:
          'Handle keyboard/mouse bindings, IntVar/StringVar check & radio buttons, and messagebox dialogs.',
        notes: [
          'Bind low-level events with root.bind("<Key>", ...) and root.bind("<Button-1>", ...).',
          'Use tk.IntVar() / tk.StringVar() with Checkbutton and Radiobutton, and tkinter.messagebox (showinfo, showwarning, showerror, askyesno, askokcancel) for dialogs.',
        ],
        code: `# import tkinter as tk
# from tkinter import messagebox
# root = tk.Tk()
# root.bind("<Key>", lambda e: print("key:", e.char))
# root.bind("<Button-1>", lambda e: print("click", e.x, e.y))
# var = tk.IntVar()
# tk.Checkbutton(root, text="Agree", variable=var).pack()
# choice = tk.StringVar(value="A")
# tk.Radiobutton(root, text="A", variable=choice, value="A").pack()
# tk.Radiobutton(root, text="B", variable=choice, value="B").pack()
# tk.Button(root, text="Show", command=lambda:
#     messagebox.showinfo("Info", f"checked={var.get()} choice={choice.get()}")).pack()
# root.mainloop()
print("Tkinter bindings ready: <Key>, <Button-1>, Checkbutton, Radiobutton, messagebox")`,
        codeCaption: 'Event bindings, linked Tkinter variables, and messagebox dialogs.',
        environmentNote: 'Tkinter requires a native desktop display; run locally to test interactive dialogs.',
      },
      {
        id: 'pyg-13-04',
        section: '13.4',
        title: '13.4 Listbox, Text, Canvas, ttk, Menu, Timers',
        summary:
          'Build rich apps with Listbox, multiline Text, Canvas drawing, ttk widgets, Menus, and after() timers.',
        notes: [
          'Advanced Tkinter components: Listbox for selectable lists, Text for multiline editors, Canvas for shapes/lines, ttk.Combobox & ttk.Progressbar for native themed widgets, tk.Menu for app menu bars, and root.after(ms, func) for non-blocking timers.',
        ],
        code: `# import tkinter as tk
# from tkinter import ttk
# root = tk.Tk()
# lb = tk.Listbox(root); lb.insert(tk.END, "One", "Two"); lb.pack()
# txt = tk.Text(root, height=4); txt.insert("1.0", "hello"); txt.pack()
# cv = tk.Canvas(root, width=200, height=100, bg="white"); cv.pack()
# cv.create_rectangle(10, 10, 80, 60, fill="orange")
# combo = ttk.Combobox(root, values=["a", "b"]); combo.pack()
# bar = ttk.Progressbar(root, length=150, value=40); bar.pack()
# menu = tk.Menu(root); root.config(menu=menu)
# file = tk.Menu(menu, tearoff=0); menu.add_cascade(label="File", menu=file)
# file.add_command(label="Exit", command=root.destroy)
# n = 0
# def tick():
#     global n; n += 1; root.title(f"Ticks {n}")
#     root.after(1000, tick)
# tick(); root.mainloop()
print("Advanced Tkinter widgets: Listbox, Text, Canvas, ttk, Menu, root.after() timer")`,
        codeCaption: 'Rich Tkinter widgets, ttk themed controls, menus, and timers.',
        environmentNote: 'Tkinter requires a native desktop display; run locally to launch the GUI window.',
      },
      {
        id: 'pyg-13-05',
        section: '13.5',
        title: '13.5 Tkinter Project: To-Do List',
        summary:
          'Assemble a complete interactive desktop To-Do List app with add and delete actions.',
        notes: [
          'Combine Entry, Listbox, and Button callbacks to build a working To-Do List GUI application. Iterate reversed(lb.curselection()) when deleting multiple selected items so indices do not shift.',
        ],
        code: `# Desktop Tkinter To-Do List:
# import tkinter as tk
# root = tk.Tk(); root.title("To-Do")
# entry = tk.Entry(root, width=30); entry.pack(pady=5)
# lb = tk.Listbox(root, width=40, height=10); lb.pack()
# def add():
#     if entry.get().strip():
#         lb.insert(tk.END, entry.get()); entry.delete(0, tk.END)
# def remove():
#     for i in reversed(lb.curselection()): lb.delete(i)
# tk.Button(root, text="Add", command=add).pack(side="left", padx=10)
# tk.Button(root, text="Delete", command=remove).pack(side="left")
# root.mainloop()

# Headless logic test:
tasks = []
def add_task(text):
    if text.strip():
        tasks.append(text.strip())
def remove_indices(indices):
    for i in reversed(indices):
        tasks.pop(i)

add_task("Learn Python")
add_task("Build Tkinter App")
remove_indices([0])
print("Remaining tasks:", tasks)`,
        codeCaption: 'Complete Tkinter To-Do List app plus testable task-list logic.',
        environmentNote: 'Run the commented Tkinter section locally to display the desktop To-Do window.',
      },
    ],
  },

  // =========================================================================
  // 14. Python Matplotlib (Page 40)
  // =========================================================================
  {
    id: 'pyg-ch14',
    number: 14,
    title: '14. Python Matplotlib',
    description:
      'Data visualization with matplotlib.pyplot: line plots, markers, styling, labels, grids, subplots, scatter, bars, histograms, and pie charts.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-14-01',
        section: '14.1',
        title: '14.1 Intro, Get Started, Pyplot',
        summary:
          'Plot coordinates with matplotlib.pyplot (plt), display figures with show(), and export with savefig().',
        notes: [
          'Matplotlib is the main plotting library. Install: pip install matplotlib. Most plots use the pyplot submodule imported as plt.',
          "plt.show() displays the figure; plt.savefig('f.png') saves it to disk.",
        ],
        code: `try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np
    xpoints = np.array([0, 6])
    ypoints = np.array([0, 250])
    plt.plot(xpoints, ypoints)        # line from (0,0) to (6,250)
    print("Matplotlib plot created:", list(xpoints), "->", list(ypoints))
except ImportError as e:
    print("Install matplotlib & numpy locally:", e)`,
        codeCaption: 'Creating your first pyplot line chart.',
      },
      {
        id: 'pyg-14-02',
        section: '14.2',
        title: '14.2 Plotting, Markers, Line',
        summary:
          'Customize point markers, colors, format strings ("o:r"), dashed/dotted lines, and multi-line charts.',
        notes: [
          'Pass a single y array and x defaults to 0, 1, 2, 3.... Customize points with marker, ms (size), mec (edge color), mfc (face color), or format strings like "o:r" (marker, line, color).',
          'Customize lines with linestyle (solid, dotted, dashed, dashdot), color, and linewidth, or call plt.plot() multiple times to overlay lines.',
        ],
        code: `try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np
    y = np.array([3, 8, 1, 10])
    plt.plot(y, marker="o", ms=10, mec="r", mfc="y")
    plt.plot(y, "o:r")
    plt.plot(y, linestyle="dashed", color="green", linewidth=3)
    plt.plot([1, 4, 2, 6])
    print("Styled multi-line chart configured for y =", y.tolist())
except ImportError as e:
    print("Install matplotlib & numpy locally:", e)`,
        codeCaption: 'Markers, format strings, line styles, and multiple series.',
      },
      {
        id: 'pyg-14-03',
        section: '14.3',
        title: '14.3 Labels, Grid, Subplot',
        summary:
          'Add titles, axis labels, styled gridlines, and multi-panel subplot layouts with suptitle().',
        notes: [
          'Annotate charts with plt.title(), plt.xlabel(), plt.ylabel(), and plt.grid(axis="y", ...).',
          'Use plt.subplot(rows, cols, index) to arrange multiple plots in one figure and plt.suptitle() for the shared title.',
        ],
        code: `try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np
    x = np.array([80, 85, 90, 95, 100])
    y = np.array([240, 250, 260, 270, 280])
    plt.subplot(1, 2, 1); plt.plot(x, y); plt.title("Sports Watch Data", loc="left")
    plt.xlabel("Average Pulse"); plt.ylabel("Calorie Burnage")
    plt.grid(axis="y", color="green", linestyle="--", linewidth=0.5)
    plt.subplot(1, 2, 2); plt.plot(y, x); plt.title("B")
    plt.suptitle("Two plots")
    print("Configured 1x2 subplot figure with grid and labels")
except ImportError as e:
    print("Install matplotlib & numpy locally:", e)`,
        codeCaption: 'Axis labels, gridlines, and 1x2 subplot figures.',
      },
      {
        id: 'pyg-14-04',
        section: '14.5',
        title: '14.5 Scatter, Bars, Histograms, Pie Charts',
        summary:
          'Build scatter plots, vertical/horizontal bar charts, histograms, and exploded pie charts with legends.',
        notes: [
          'Matplotlib supports rich chart types: plt.scatter() (custom colors, sizes, alpha), plt.bar() / plt.barh(), plt.hist() for distributions, and plt.pie() with labels, explode, autopct, shadow, startangle, and plt.legend().',
        ],
        code: `try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import numpy as np
    x = np.array([5, 7, 8, 7, 2]); y = np.array([99, 86, 87, 88, 111])
    colors = np.array(["red", "green", "blue", "gold", "black"])
    plt.scatter(x, y, c=colors, s=[50, 80, 100, 60, 40], alpha=0.5)
    plt.figure()
    plt.bar(["A", "B", "C"], [3, 8, 1], color="hotpink", width=0.5)
    plt.figure()
    data = np.random.normal(170, 10, 250)
    plt.hist(data, bins=15)
    plt.figure()
    plt.pie([35, 25, 25, 15], labels=["Apples", "Bananas", "Cherries", "Dates"],
            explode=[0.2, 0, 0, 0], autopct="%1.1f%%", shadow=True, startangle=90)
    plt.legend(title="Fruits")
    print("Created scatter, bar, histogram, and pie charts successfully")
except ImportError as e:
    print("Install matplotlib & numpy locally:", e)`,
        codeCaption: 'Scatter, bar, histogram, and pie charts in Matplotlib.',
      },
    ],
  },
];
