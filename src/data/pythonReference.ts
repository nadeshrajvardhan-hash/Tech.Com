export type PythonRefCategory =
  | 'Built-in Functions'
  | 'String Methods'
  | 'List Methods'
  | 'Dictionary Methods'
  | 'Tuple Methods'
  | 'Set Methods'
  | 'File Methods'
  | 'Keywords'
  | 'Exceptions'
  | 'Glossary'
  | 'Built-in Modules'
  | 'random Module'
  | 'requests Module'
  | 'statistics Module'
  | 'math Module'
  | 'cmath Module';

export const PYTHON_REF_CATEGORIES: PythonRefCategory[] = [
  'Built-in Functions',
  'String Methods',
  'List Methods',
  'Dictionary Methods',
  'Tuple Methods',
  'Set Methods',
  'File Methods',
  'Keywords',
  'Exceptions',
  'Glossary',
  'Built-in Modules',
  'random Module',
  'requests Module',
  'statistics Module',
  'math Module',
  'cmath Module',
];

export interface PythonRefEntry {
  id: string;
  name: string;
  category: PythonRefCategory;
  description: string;
  syntax: string;
  parameters: { name: string; description: string }[];
  returnValue: string;
  exampleCode: string;
  environmentNote?: string;
  relatedTopic: {
    label: string;
    courseId: string;
    topicId: string;
  };
}

export const PYTHON_REFERENCE_ENTRIES: PythonRefEntry[] = [
  // 1. Built-in Functions
  {
    id: 'builtin-len',
    name: 'len()',
    category: 'Built-in Functions',
    description: 'Returns the total number of items in a container such as a string, list, tuple, set, or dictionary.',
    syntax: 'len(s)',
    parameters: [{ name: 's', description: 'Any sequence or collection implementing __len__().' }],
    returnValue: 'Non-negative integer representing item count.',
    exampleCode: `items = ["Python", "SQL", "AI"]\nprint("Count:", len(items))\nprint("String length:", len("tech.com"))`,
    relatedTopic: { label: 'Built-in Data Types', courseId: 'python-masterclass', topicId: 'pyg-03-01' },
  },
  {
    id: 'builtin-enumerate',
    name: 'enumerate()',
    category: 'Built-in Functions',
    description: 'Wraps an iterable so each step yields an (index, element) pair without manually maintaining a counter.',
    syntax: 'enumerate(iterable, start=0)',
    parameters: [
      { name: 'iterable', description: 'Any sequence, iterator, or object supporting iteration.' },
      { name: 'start', description: 'Optional starting index value (defaults to 0).' },
    ],
    returnValue: 'An enumerate iterator producing (index, value) tuples.',
    exampleCode: `chapters = ["Intro", "Syntax", "Variables"]\nfor idx, title in enumerate(chapters, start=1):\n    print(f"Ch {idx}: {title}")`,
    relatedTopic: { label: 'For Loops & enumerate()', courseId: 'python-masterclass', topicId: 'pyg-07-05' },
  },
  {
    id: 'builtin-zip',
    name: 'zip()',
    category: 'Built-in Functions',
    description: 'Aggregates elements from multiple iterables into aligned tuples, stopping at the shortest input unless strict=True.',
    syntax: 'zip(*iterables, strict=False)',
    parameters: [
      { name: '*iterables', description: 'Two or more iterables to pair element by element.' },
      { name: 'strict', description: 'If True, raises ValueError when input lengths differ.' },
    ],
    returnValue: 'Lazy iterator of tuples.',
    exampleCode: `names = ["Maya", "Ravi", "Lina"]\nscores = [94, 88, 97]\nfor name, score in zip(names, scores):\n    print(f"{name}: {score}")`,
    relatedTopic: { label: 'For Loops & zip()', courseId: 'python-masterclass', topicId: 'pyg-07-05' },
  },
  {
    id: 'builtin-sorted',
    name: 'sorted()',
    category: 'Built-in Functions',
    description: 'Returns a brand-new sorted list from any iterable without mutating the original collection.',
    syntax: 'sorted(iterable, *, key=None, reverse=False)',
    parameters: [
      { name: 'iterable', description: 'Sequence or collection to sort.' },
      { name: 'key', description: 'Optional 1-argument function extracting a comparison key.' },
      { name: 'reverse', description: 'Set True for descending order.' },
    ],
    returnValue: 'New sorted list.',
    exampleCode: `words = ["python", "ai", "database", "api"]\nprint("By length:", sorted(words, key=len))`,
    relatedTopic: { label: 'List Sorting & Copying', courseId: 'python-masterclass', topicId: 'pyg-06-08' },
  },
  {
    id: 'builtin-isinstance',
    name: 'isinstance()',
    category: 'Built-in Functions',
    description: 'Checks whether an object is an instance of a specific class or any subclass in a tuple of types.',
    syntax: 'isinstance(object, classinfo)',
    parameters: [
      { name: 'object', description: 'Value to inspect at runtime.' },
      { name: 'classinfo', description: 'Class, type, or tuple/union of types.' },
    ],
    returnValue: 'Boolean True or False.',
    exampleCode: `for v in [42, 3.14, "hello"]:\n    print(v, "is number:", isinstance(v, (int, float)))`,
    relatedTopic: { label: 'Built-in Data Types', courseId: 'python-masterclass', topicId: 'pyg-03-01' },
  },

  // 2. String Methods
  {
    id: 'str-strip',
    name: 'str.strip()',
    category: 'String Methods',
    description: 'Returns a copy of the string with leading and trailing whitespace (or specified characters) removed.',
    syntax: 'str.strip([chars])',
    parameters: [{ name: 'chars', description: 'Optional set of characters to trim from both ends.' }],
    returnValue: 'New trimmed string.',
    exampleCode: `raw = "   hello python   "\nprint(repr(raw.strip()))\nprint("---title---".strip("-"))`,
    relatedTopic: { label: 'String Methods & Formatting', courseId: 'python-masterclass', topicId: 'pyg-04-07' },
  },
  {
    id: 'str-split',
    name: 'str.split()',
    category: 'String Methods',
    description: 'Splits a string into a list of substrings using a delimiter (defaults to runs of whitespace).',
    syntax: 'str.split(sep=None, maxsplit=-1)',
    parameters: [
      { name: 'sep', description: 'Delimiter string; None splits on arbitrary whitespace.' },
      { name: 'maxsplit', description: 'Maximum number of splits to perform (-1 = unlimited).' },
    ],
    returnValue: 'List of strings.',
    exampleCode: `csv_row = "alice,engineer,hyderabad"\nprint(csv_row.split(","))`,
    relatedTopic: { label: 'String Methods & Formatting', courseId: 'python-masterclass', topicId: 'pyg-04-07' },
  },
  {
    id: 'str-join',
    name: 'str.join()',
    category: 'String Methods',
    description: 'Concatenates an iterable of strings with the calling string inserted between every adjacent pair.',
    syntax: 'separator.join(iterable)',
    parameters: [{ name: 'iterable', description: 'Iterable yielding str items.' }],
    returnValue: 'Single combined string.',
    exampleCode: `tags = ["python", "oop", "sqlite"]\nprint(" | ".join(tags))`,
    relatedTopic: { label: 'String Methods & Formatting', courseId: 'python-masterclass', topicId: 'pyg-04-07' },
  },
  {
    id: 'str-replace',
    name: 'str.replace()',
    category: 'String Methods',
    description: 'Returns a new string with occurrences of an old substring substituted by a new substring.',
    syntax: 'str.replace(old, new[, count])',
    parameters: [
      { name: 'old', description: 'Substring to search for.' },
      { name: 'new', description: 'Replacement text.' },
      { name: 'count', description: 'Optional maximum number of replacements.' },
    ],
    returnValue: 'New string with replacements applied.',
    exampleCode: `slug = "python_masterclass_2026"\nprint(slug.replace("_", "-"))`,
    relatedTopic: { label: 'String Methods & Formatting', courseId: 'python-masterclass', topicId: 'pyg-04-07' },
  },

  // 3. List Methods
  {
    id: 'list-append',
    name: 'list.append()',
    category: 'List Methods',
    description: 'Appends a single element to the end of the list in place in amortized O(1) time.',
    syntax: 'list.append(x)',
    parameters: [{ name: 'x', description: 'Any Python object to append.' }],
    returnValue: 'None (modifies list in place).',
    exampleCode: `queue = ["task-1"]\nqueue.append("task-2")\nprint(queue)`,
    relatedTopic: { label: 'Creating & Updating Lists', courseId: 'python-masterclass', topicId: 'pyg-06-01' },
  },
  {
    id: 'list-pop',
    name: 'list.pop()',
    category: 'List Methods',
    description: 'Removes and returns the element at the specified index (defaults to the last item).',
    syntax: 'list.pop([index])',
    parameters: [{ name: 'index', description: 'Optional index to remove (default -1).' }],
    returnValue: 'The removed item.',
    exampleCode: `stack = [10, 20, 30]\nlast = stack.pop()\nprint("Popped:", last, "Remaining:", stack)`,
    relatedTopic: { label: 'Creating & Updating Lists', courseId: 'python-masterclass', topicId: 'pyg-06-01' },
  },
  {
    id: 'list-sort',
    name: 'list.sort()',
    category: 'List Methods',
    description: 'Sorts the list in place using Timsort (stable O(n log n) algorithm).',
    syntax: 'list.sort(*, key=None, reverse=False)',
    parameters: [
      { name: 'key', description: 'Optional key extractor callable.' },
      { name: 'reverse', description: 'If True, sorts descending.' },
    ],
    returnValue: 'None (mutates the list directly).',
    exampleCode: `scores = [78, 95, 84, 91]\nscores.sort(reverse=True)\nprint("Ranked:", scores)`,
    relatedTopic: { label: 'List Comprehensions & Sorting', courseId: 'python-masterclass', topicId: 'pyg-06-08' },
  },

  // 4. Dictionary Methods
  {
    id: 'dict-get',
    name: 'dict.get()',
    category: 'Dictionary Methods',
    description: 'Safely retrieves the value for a key if present, otherwise returns a fallback default without raising KeyError.',
    syntax: 'dict.get(key, default=None)',
    parameters: [
      { name: 'key', description: 'Hashable lookup key.' },
      { name: 'default', description: 'Value returned when key is absent.' },
    ],
    returnValue: 'Associated value or default.',
    exampleCode: `config = {"theme": "dark"}\nprint("Theme:", config.get("theme"))\nprint("Region:", config.get("region", "us-east"))`,
    relatedTopic: { label: 'Dictionaries & Safe Lookups', courseId: 'python-masterclass', topicId: 'pyg-06-19' },
  },
  {
    id: 'dict-items',
    name: 'dict.items()',
    category: 'Dictionary Methods',
    description: 'Returns a live view object of (key, value) tuple pairs for clean dictionary iteration.',
    syntax: 'dict.items()',
    parameters: [],
    returnValue: 'dict_items view object.',
    exampleCode: `prices = {"coffee": 4.5, "tea": 3.0}\nfor item, cost in prices.items():\n    print(f"{item}: \${cost:.2f}")`,
    relatedTopic: { label: 'Dictionaries & Safe Lookups', courseId: 'python-masterclass', topicId: 'pyg-06-19' },
  },
  {
    id: 'dict-update',
    name: 'dict.update()',
    category: 'Dictionary Methods',
    description: 'Merges keys and values from another mapping or iterable of pairs into the dictionary in place.',
    syntax: 'dict.update([other])',
    parameters: [{ name: 'other', description: 'Mapping or iterable of (key, value) pairs.' }],
    returnValue: 'None.',
    exampleCode: `user = {"name": "Asha", "role": "learner"}\nuser.update({"role": "engineer", "xp": 450})\nprint(user)`,
    relatedTopic: { label: 'Dictionaries & Safe Lookups', courseId: 'python-masterclass', topicId: 'pyg-06-19' },
  },

  // 5. Tuple Methods
  {
    id: 'tuple-count',
    name: 'tuple.count()',
    category: 'Tuple Methods',
    description: 'Counts how many times a given value appears inside an immutable tuple.',
    syntax: 'tuple.count(value)',
    parameters: [{ name: 'value', description: 'Item to count occurrences of.' }],
    returnValue: 'Integer count.',
    exampleCode: `statuses = ("ok", "ok", "retry", "ok")\nprint("OK count:", statuses.count("ok"))`,
    relatedTopic: { label: 'Tuples & Unpacking', courseId: 'python-masterclass', topicId: 'pyg-06-12' },
  },
  {
    id: 'tuple-index',
    name: 'tuple.index()',
    category: 'Tuple Methods',
    description: 'Returns the first index where a specified value occurs, raising ValueError if absent.',
    syntax: 'tuple.index(value[, start[, stop]])',
    parameters: [
      { name: 'value', description: 'Item to search for.' },
      { name: 'start / stop', description: 'Optional slice bounds for the search.' },
    ],
    returnValue: 'Zero-based integer index.',
    exampleCode: `months = ("Jan", "Feb", "Mar", "Apr")\nprint("Index of Mar:", months.index("Mar"))`,
    relatedTopic: { label: 'Tuples & Unpacking', courseId: 'python-masterclass', topicId: 'pyg-06-12' },
  },

  // 6. Set Methods
  {
    id: 'set-intersection',
    name: 'set.intersection()',
    category: 'Set Methods',
    description: 'Returns a new set containing only elements common to all provided sets (also written with &).',
    syntax: 'set.intersection(*others)',
    parameters: [{ name: '*others', description: 'One or more iterables/sets to intersect with.' }],
    returnValue: 'New set of shared elements.',
    exampleCode: `a = {"python", "sql", "git"}\nb = {"python", "docker", "git"}\nprint(sorted(a.intersection(b)))`,
    relatedTopic: { label: 'Sets & Set Operations', courseId: 'python-masterclass', topicId: 'pyg-06-16' },
  },
  {
    id: 'set-difference',
    name: 'set.difference()',
    category: 'Set Methods',
    description: 'Returns a new set containing elements present in the calling set but absent from the others.',
    syntax: 'set.difference(*others)',
    parameters: [{ name: '*others', description: 'Iterables/sets whose elements will be excluded.' }],
    returnValue: 'New set.',
    exampleCode: `required = {"python", "sql", "testing"}\ncompleted = {"python"}\nprint("Remaining:", sorted(required.difference(completed)))`,
    relatedTopic: { label: 'Sets & Set Operations', courseId: 'python-masterclass', topicId: 'pyg-06-16' },
  },

  // 7. File Methods
  {
    id: 'file-read-write',
    name: 'file.write() / file.readlines()',
    category: 'File Methods',
    description: 'Writes UTF-8 text to an open file stream and reads lines back inside a safe with-open context manager.',
    syntax: 'with open(path, mode, encoding="utf-8") as f:',
    parameters: [
      { name: 'path', description: 'File path string or pathlib.Path object.' },
      { name: 'mode', description: '"r" read, "w" write, "a" append, "x" create.' },
    ],
    returnValue: 'File object closed automatically upon exiting the with block.',
    exampleCode: `import tempfile\nfrom pathlib import Path\nwith tempfile.TemporaryDirectory() as tmp:\n    p = Path(tmp) / "log.txt"\n    with open(p, "w", encoding="utf-8") as f:\n        f.write("Event 1\\nEvent 2\\n")\n    with open(p, "r", encoding="utf-8") as f:\n        print([line.strip() for line in f.readlines()])`,
    relatedTopic: { label: 'Python File Handling', courseId: 'python-masterclass', topicId: 'pyg-11-01' },
  },

  // 8. Keywords
  {
    id: 'kw-with',
    name: 'with',
    category: 'Keywords',
    description: 'Invokes a context manager (__enter__ / __exit__) so files, locks, and DB connections always clean up reliably.',
    syntax: 'with expression as target:',
    parameters: [{ name: 'expression', description: 'Object implementing the context manager protocol.' }],
    returnValue: 'Executes suite and guarantees cleanup.',
    exampleCode: `class TimerNote:\n    def __enter__(self):\n        print("Entering block")\n        return "active"\n    def __exit__(self, *exc):\n        print("Exited cleanly")\n\nwith TimerNote() as state:\n    print("State:", state)`,
    relatedTopic: { label: 'Python File Handling', courseId: 'python-masterclass', topicId: 'pyg-11-01' },
  },
  {
    id: 'kw-yield',
    name: 'yield',
    category: 'Keywords',
    description: 'Turns a function into a memory-efficient generator that pauses and emits one value at a time on demand.',
    syntax: 'yield expression',
    parameters: [{ name: 'expression', description: 'Value produced for the next() caller.' }],
    returnValue: 'Pauses generator state until next() resumes execution.',
    exampleCode: `def evens(limit):\n    for n in range(0, limit + 1, 2):\n        yield n\n\nprint(list(evens(10)))`,
    relatedTopic: { label: 'Generators & Recursion', courseId: 'python-masterclass', topicId: 'pyg-08-08' },
  },
  {
    id: 'kw-match',
    name: 'match / case',
    category: 'Keywords',
    description: 'Structural pattern matching statement introduced in Python 3.10 for expressive value and sequence dispatch.',
    syntax: 'match subject:\n    case pattern:\n        ...',
    parameters: [{ name: 'subject', description: 'Value or data structure to match against case clauses.' }],
    returnValue: 'Runs the first matching case block.',
    exampleCode: `point = (0, 5)\nmatch point:\n    case (0, y):\n        print(f"On Y-axis at y={y}")\n    case (x, y):\n        print(f"Point ({x}, {y})")`,
    relatedTopic: { label: 'Pattern Matching (match-case)', courseId: 'python-masterclass', topicId: 'pyg-07-03' },
  },

  // 9. Exceptions
  {
    id: 'exc-valueerror',
    name: 'ValueError',
    category: 'Exceptions',
    description: 'Raised when an operation receives an argument of the right type but an invalid value (e.g., int("abc")).',
    syntax: 'try: ... except ValueError as e:',
    parameters: [{ name: 'message', description: 'Descriptive explanation of the invalid value.' }],
    returnValue: 'Caught via except ValueError.',
    exampleCode: `for raw in ["42", "not_a_number"]:\n    try:\n        print("Parsed:", int(raw))\n    except ValueError as e:\n        print("Invalid input:", e)`,
    relatedTopic: { label: 'Exceptions & Try/Except', courseId: 'python-masterclass', topicId: 'pyg-09-09' },
  },
  {
    id: 'exc-keyerror',
    name: 'KeyError',
    category: 'Exceptions',
    description: 'Raised when looking up a missing key via dictionary bracket indexing d[key].',
    syntax: 'try: val = d[key] except KeyError:',
    parameters: [],
    returnValue: 'Prefer d.get(key, default) when missing keys are expected.',
    exampleCode: `user = {"name": "Nani"}\ntry:\n    print(user["tier"])\nexcept KeyError:\n    print("Missing key handled -> default free")`,
    relatedTopic: { label: 'Dictionaries & Safe Lookups', courseId: 'python-masterclass', topicId: 'pyg-06-19' },
  },

  // 10. Glossary
  {
    id: 'gloss-iterable',
    name: 'Iterable vs Iterator',
    category: 'Glossary',
    description: 'An iterable can return an iterator via iter(obj); an iterator produces items lazily via next(it) until StopIteration.',
    syntax: 'it = iter(iterable); first = next(it)',
    parameters: [],
    returnValue: 'Lazy sequential access with O(1) memory.',
    exampleCode: `nums = [10, 20, 30]\nit = iter(nums)\nprint(next(it), next(it), list(it))`,
    relatedTopic: { label: 'Iterators & Range', courseId: 'python-masterclass', topicId: 'pyg-09-02' },
  },
  {
    id: 'gloss-mutability',
    name: 'Mutable vs Immutable',
    category: 'Glossary',
    description: 'Immutable objects (int, float, str, tuple) cannot be modified after creation; mutable objects (list, dict, set) can change in place.',
    syntax: 'id(obj)',
    parameters: [],
    returnValue: 'Understanding mutability prevents aliasing and default-argument bugs.',
    exampleCode: `a = [1, 2]\nb = a.copy()\nb.append(3)\nprint("Original:", a, "| Copy:", b)`,
    relatedTopic: { label: 'List Copying & Comprehensions', courseId: 'python-masterclass', topicId: 'pyg-06-08' },
  },

  // 11. Built-in Modules
  {
    id: 'mod-json',
    name: 'json (Standard Library)',
    category: 'Built-in Modules',
    description: 'Encodes Python objects to JSON strings (dumps) and parses JSON payloads back into Python dicts/lists (loads).',
    syntax: 'json.dumps(obj) / json.loads(s)',
    parameters: [{ name: 'obj / s', description: 'JSON-serializable object or JSON string.' }],
    returnValue: 'JSON string or Python object.',
    exampleCode: `import json\nencoded = json.dumps({"course": "Python", "chapters": 22})\ndecoded = json.loads(encoded)\nprint(decoded["course"], decoded["chapters"])`,
    relatedTopic: { label: 'Modules, Dates, Math & JSON', courseId: 'python-masterclass', topicId: 'pyg-09-03' },
  },
  {
    id: 'mod-sqlite3',
    name: 'sqlite3 (Standard Library)',
    category: 'Built-in Modules',
    description: 'Full embedded relational SQL database engine built straight into Python—zero external server required.',
    syntax: 'sqlite3.connect(":memory:")',
    parameters: [{ name: 'database', description: 'File path or ":memory:" for ephemeral DB.' }],
    returnValue: 'sqlite3.Connection object.',
    exampleCode: `import sqlite3\ncon = sqlite3.connect(":memory:")\ncon.execute("CREATE TABLE t (k TEXT, v INT)")\ncon.execute("INSERT INTO t VALUES (?, ?)", ("python", 311))\nprint(con.execute("SELECT * FROM t").fetchall())`,
    relatedTopic: { label: 'SQLite & Parameterized SQL', courseId: 'python-masterclass', topicId: 'pyg-18-01' },
  },

  // 12. random Module
  {
    id: 'random-choice',
    name: 'random.choice() & random.randint()',
    category: 'random Module',
    description: 'Generates pseudo-random integers or picks random elements from a non-empty sequence (seedable for reproducible tests).',
    syntax: 'random.seed(n); random.randint(a, b); random.choice(seq)',
    parameters: [
      { name: 'a, b', description: 'Inclusive integer bounds for randint.' },
      { name: 'seq', description: 'Non-empty sequence for choice().' },
    ],
    returnValue: 'Random integer or selected sequence item.',
    exampleCode: `import random\nrandom.seed(42)\nprint("Roll:", random.randint(1, 6))\nprint("Topic:", random.choice(["Lists", "OOP", "SQLite"]))`,
    relatedTopic: { label: 'Modules & Utilities', courseId: 'python-masterclass', topicId: 'pyg-09-03' },
  },

  // 13. requests Module
  {
    id: 'requests-get',
    name: 'requests.get() (HTTP Client Pattern)',
    category: 'requests Module',
    description: 'Popular third-party HTTP library for calling REST APIs cleanly with headers, params, timeouts, and response.json().',
    syntax: 'resp = requests.get(url, params=..., timeout=10); data = resp.json()',
    parameters: [
      { name: 'url', description: 'Target HTTPS endpoint URL.' },
      { name: 'params / headers', description: 'Query parameters and authorization headers.' },
      { name: 'timeout', description: 'Always specify a timeout in seconds to prevent hangs.' },
    ],
    returnValue: 'Response object exposing .status_code, .ok, .text, and .json().',
    environmentNote:
      'External package `requests` is not installed in this isolated sandbox and outbound network access is restricted. The executable snippet below demonstrates request/response URL construction and JSON parsing using Python standard library `urllib.parse` + `json`.',
    exampleCode: `import json\nfrom urllib.parse import urlencode\n\n# Standard-library equivalent of building a requests.get() query\nbase_url = "https://api.example.com/v1/courses"\nquery = urlencode({"category": "python", "limit": 5})\nprint("Prepared URL:", f"{base_url}?{query}")\n\n# Parsing a JSON response body\nraw_body = '{"status": 200, "items": ["Python Masterclass"]}'\nprint("Parsed JSON:", json.loads(raw_body))`,
    relatedTopic: { label: 'Modules, PIP & JSON', courseId: 'python-masterclass', topicId: 'pyg-09-03' },
  },

  // 14. statistics Module
  {
    id: 'stats-summary',
    name: 'statistics.mean() / median() / stdev()',
    category: 'statistics Module',
    description: 'Built-in statistical functions for computing arithmetic mean, median, and sample standard deviation.',
    syntax: 'statistics.mean(data) / statistics.median(data) / statistics.stdev(data)',
    parameters: [{ name: 'data', description: 'Non-empty iterable of real numbers (stdev requires >= 2 values).' }],
    returnValue: 'Float or numeric summary statistic.',
    exampleCode: `import statistics\nscores = [78, 82, 85, 91, 99]\nprint("Mean:", statistics.mean(scores))\nprint("Median:", statistics.median(scores))\nprint("Stdev:", round(statistics.stdev(scores), 2))`,
    relatedTopic: { label: 'Statistics & Distributions', courseId: 'python-masterclass', topicId: 'pyg-16-01' },
  },

  // 15. math Module
  {
    id: 'math-core',
    name: 'math.sqrt() / math.ceil() / math.gcd()',
    category: 'math Module',
    description: 'Standard C-backed mathematical functions for real numbers including roots, rounding, logarithms, and trigonometry.',
    syntax: 'math.sqrt(x), math.ceil(x), math.floor(x), math.gcd(a, b)',
    parameters: [{ name: 'x', description: 'Real number input (sqrt requires x >= 0).' }],
    returnValue: 'Float or integer mathematical result.',
    exampleCode: `import math\nprint("sqrt(144):", math.sqrt(144))\nprint("ceil(4.2):", math.ceil(4.2))\nprint("gcd(48, 18):", math.gcd(48, 18))`,
    relatedTopic: { label: 'Modules, Dates & Math', courseId: 'python-masterclass', topicId: 'pyg-09-03' },
  },

  // 16. cmath Module
  {
    id: 'cmath-core',
    name: 'cmath.sqrt() & cmath.polar()',
    category: 'cmath Module',
    description: 'Complex-number math functions supporting negative square roots and polar-coordinate conversions (magnitude, phase).',
    syntax: 'cmath.sqrt(z), cmath.polar(z), cmath.phase(z)',
    parameters: [{ name: 'z', description: 'Real or complex number (e.g., -9 or 3 + 4j).' }],
    returnValue: 'Complex number or (r, phi) polar tuple.',
    exampleCode: `import cmath\nprint("sqrt(-16):", cmath.sqrt(-16))\nr, phi = cmath.polar(3 + 4j)\nprint(f"Magnitude={r:.1f}, Phase={phi:.3f} rad")`,
    relatedTopic: { label: 'Numbers & Complex Types', courseId: 'python-masterclass', topicId: 'pyg-03-02' },
  },
];
