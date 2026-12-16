import type { GuideChapterEntry } from './python-guide-types';

export const CPP_MASTERY_GUIDE_CHAPTERS: GuideChapterEntry[] = [
  {
    id: 'cppg-ch-01',
    number: 1,
    title: '1. C++ Basics',
    level: 'Beginner',
    description:
      'Get started with C++ history, compiler toolchain, program anatomy, statements, console output with cout, formatting numbers, and single/multi-line comments.',
    topics: [
      {
        id: 'cppg-01-01',
        title: '1.1 C++ HOME, Intro and Get Started',
        summary:
          'Understand what C++ is, why Bjarne Stroustrup created it for high-performance systems, and write/compile your first C++17 Hello World program.',
        notes: [
          'C++ is a compiled, fast, object-oriented and generic programming language created by Bjarne Stroustrup in 1979 as an extension of C.',
          'Used across game engines, operating systems, browsers, database internals, embedded firmware, and real-time trading systems.',
          'Gives low-level memory and pointer control alongside high-level abstractions (classes, templates, STL containers & algorithms).',
          'Compile with g++ -std=c++17 main.cpp -o main and run the resulting machine-code binary.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello, C++17 World!" << "\\n";
    cout << "Compiled directly to native machine code." << "\\n";
    return 0;
}`,
        codeCaption: 'First complete C++17 program with <iostream> and main()',
        environmentNote:
          'This platform compiles and executes your C++ code with g++ -std=c++17 on the backend.',
      },
      {
        id: 'cppg-01-02',
        title: '1.2 C++ Syntax and Statements',
        summary:
          'Learn how #include headers, using namespace std, int main(), semicolons, and curly-brace code blocks structure every C++ program.',
        notes: [
          '#include <iostream> pulls in standard console input/output streams (cout, cin, cerr).',
          'using namespace std; lets you write cout instead of std::cout.',
          'Execution always begins at int main(); returning 0 signals successful completion to the OS.',
          'Every statement ends with a semicolon (;); blocks are enclosed in curly braces { }; whitespace is generally ignored.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    int x = 5;
    int y = 6; // statements end with ;
    {
        int sum = x + y;
        cout << "Sum: " << sum << "\\n";
    }
    return 0;
}`,
        codeCaption: 'Headers, main entry point, statements, and brace-delimited blocks',
      },
      {
        id: 'cppg-01-03',
        title: '1.3 C++ Output, Numbers, New Lines',
        summary:
          'Print text, numbers, arithmetic expressions, escape sequences (\\n, \\t, \\\\, \\"), and fixed-precision decimals using cout and <iomanip>.',
        notes: [
          'cout << sends values to standard output using the insertion operator <<, which can be chained.',
          'Use "\\n" for fast newlines (preferred over endl unless you intentionally need to flush the buffer).',
          'Escape sequences: \\n (newline), \\t (tab), \\\\ (backslash), \\" (double quote).',
          'Include <iomanip> and write cout << fixed << setprecision(2) << value to control decimal formatting.',
        ],
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    cout << "Hello World!\\n";
    cout << "Math: " << 3 << " + " << 3 << " = " << (3 + 3) << "\\n";
    cout << "Line1\\nLine2\\tTabbed\\n";
    cout << fixed << setprecision(2) << 3.14159 << "\\n";
    return 0;
}`,
        codeCaption: 'Chaining cout, escape sequences, and fixed precision with <iomanip>',
      },
      {
        id: 'cppg-01-04',
        title: '1.4 C++ Comments',
        summary:
          'Document C++ code clearly or temporarily disable statements using single-line // and multi-line /* ... */ comments.',
        notes: [
          'Single-line comments start with // and continue to the end of the line.',
          'Multi-line block comments start with /* and end with */.',
          'Comments are stripped by the preprocessor/compiler and carry zero runtime cost.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    // Single-line comment before output
    cout << "Comments explain why, not just what.\\n"; // trailing comment

    /* Multi-line comment:
       useful for longer explanations or temporarily
       disabling a block of statements. */
    cout << "Done!" << "\\n";
    return 0;
}`,
        codeCaption: 'Single-line and multi-line comments in C++',
      },
    ],
  },
  {
    id: 'cppg-ch-02',
    number: 2,
    title: '2. Variables, Input, Data Types',
    level: 'Beginner',
    description:
      'Declare strongly-typed variables and constants, parse structured input streams, and compare sizes and precision of C++ primitive types and std::string.',
    topics: [
      {
        id: 'cppg-02-01',
        title: '2.1 Variables, Multiple Variables, Identifiers, Constants',
        summary:
          'Declare variables with type name = value, follow identifier naming rules, chain declarations, and enforce immutability with const.',
        notes: [
          'Core variable types: int (whole numbers), double/float (decimals), char (single quotes), string (<string>), bool (true/false).',
          'Identifiers start with a letter or underscore (_), contain no spaces, are case-sensitive, and cannot be C++ keywords.',
          'Declare multiple variables together (int a = 5, b = 6, c = 50;) or assign the same value (x = y = z = 50;).',
          'const marks a variable read-only; attempting to reassign it causes a compile-time error.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int myNum = 15;
    double price = 9.99;
    char grade = 'A';
    string lang = "C++";
    bool ready = true;

    int a = 5, b = 6, c = 50;
    const int MINUTES_PER_HOUR = 60;

    int items = 50;
    double total = items * price;
    cout << lang << " grade=" << grade << " items=" << items
         << " total=" << total << " sum=" << (a + b + c + myNum)
         << " mins=" << MINUTES_PER_HOUR << " ready=" << ready << "\\n";
    return 0;
}`,
        codeCaption: 'Variable declaration, constants, and a real-life items * price calculation',
      },
      {
        id: 'cppg-02-02',
        title: '2.2 C++ User Input',
        summary:
          'Extract formatted tokens with the >> extraction operator and read full multi-word lines safely using getline(stream >> ws, var).',
        notes: [
          'Standard interactive console programs read input via cin >> variable (which stops at whitespace).',
          'To read an entire line including spaces after a numeric extraction, flush leading whitespace with getline(cin >> ws, fullName).',
          'Any istream (such as cin or istringstream) shares identical >> and getline() semantics.',
        ],
        code: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    // Using istringstream simulates stdin cleanly in non-interactive sandboxes
    // (Replace fakeCin with cin for interactive terminal programs)
    istringstream fakeCin("42\\nAda Lovelace\\n10 25\\n");

    int x = 0;
    fakeCin >> x;
    cout << "Your number is: " << x << "\\n";

    string fullName;
    getline(fakeCin >> ws, fullName);
    cout << "Full name: " << fullName << "\\n";

    int a = 0, b = 0;
    fakeCin >> a >> b;
    cout << "Pair sum: " << (a + b) << "\\n";
    return 0;
}`,
        codeCaption: 'Stream extraction >> and full-line getline(stream >> ws, var)',
        environmentNote:
          'Because sandboxed execution runs non-interactively, the example uses istringstream so you can immediately run and test >> and getline() without hanging for keyboard input.',
      },
      {
        id: 'cppg-02-03',
        title: '2.3 C++ Data Types',
        summary:
          'Compare sizes and ranges of boolean, char, integer widths, floating-point types, scientific notation, sizeof, boolalpha, and auto type deduction.',
        notes: [
          'Integer widths: short (2B), int (usually 4B), long (4 or 8B), long long (8B), plus unsigned variants for 2x positive range.',
          'Floating-point: float (4B, ~7 digits), double (8B, ~15 digits), long double (extra precision); supports scientific notation like 35e3.',
          'Use sizeof(type) to inspect memory footprint in bytes, boolalpha to print true/false instead of 1/0, and auto for compile-time deduction.',
        ],
        code: `#include <iostream>
#include <iomanip>
#include <string>
using namespace std;

int main() {
    long long big = 9000000000LL;
    unsigned int u = 4000000000U;
    double sci = 35e3; // 35000
    bool isCodingFun = true;
    char code = 65; // ASCII 'A'

    auto num = 5;
    auto text = string("hi");

    cout << "sizeof(int)=" << sizeof(int) << " sizeof(double)=" << sizeof(double) << "\\n";
    cout << boolalpha << "isCodingFun=" << isCodingFun << "\\n";
    cout << "char(65)=" << code << " ascii=" << (int)code << "\\n";
    cout << fixed << setprecision(1) << "sci=" << sci << " big=" << big << " u=" << u << "\\n";
    cout << "auto num=" << num << " text=" << text << "\\n";
    return 0;
}`,
        codeCaption: 'Numeric types, ASCII chars, sizeof(), boolalpha, and auto deduction',
      },
    ],
  },
  {
    id: 'cppg-ch-03',
    number: 3,
    title: '3. Operators and Strings',
    level: 'Beginner',
    description:
      'Perform arithmetic, assignment, comparison, logical, and bitwise operations; convert types safely; manipulate std::string and C-strings; compute math functions and booleans.',
    topics: [
      {
        id: 'cppg-03-01',
        title: '3.1 C++ Operators',
        summary:
          'Master arithmetic, compound assignment, comparison, logical, and bitwise operators along with C++ operator precedence.',
        notes: [
          'Arithmetic operators: +, -, *, /, % (remainder), ++, --. Dividing two ints truncates toward zero; cast one operand to double for decimals.',
          'Compound assignment: +=, -=, *=, /=, %=, &=, |=, ^=, >>=, <<=. Comparison: ==, !=, >, <, >=, <=.',
          'Logical: && (AND), || (OR), ! (NOT). Precedence order: () > ++ -- ! > * / % > + - > comparisons > == != > && > || > =.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    int x = 10, y = 3;
    cout << x + y << " " << x - y << " " << x * y << "\\n"; // 13 7 30
    cout << "int div: " << (x / y) << ", float div: " << (x / (double)y) << ", mod: " << (x % y) << "\\n";

    x += 5;
    cout << "x==y: " << (x == y) << ", x>y: " << (x > y) << "\\n";
    cout << "logical: " << ((x > 3 && x < 100) && !(x < 2)) << "\\n";
    cout << "bitwise 5&3=" << (5 & 3) << " 5|3=" << (5 | 3) << " 1<<3=" << (1 << 3) << "\\n";
    return 0;
}`,
        codeCaption: 'Arithmetic, division rules, logical checks, and bitwise operators',
      },
      {
        id: 'cppg-03-02',
        title: '3.2 C++ Type Conversion',
        summary:
          'Differentiate implicit narrowing/promotion from explicit C-style and preferred static_cast<T>, and convert between numbers and std::string.',
        notes: [
          'Assigning a double to an int implicitly truncates decimals (9.99 -> 9).',
          '5 / 2 performs integer division (2) before assigning to double; write 5 / 2.0 or static_cast<double>(5) / 2 for 2.5.',
          'Prefer C++ named casts such as static_cast<T>(expr) over C-style casts.',
          'Convert numbers to strings with to_string() and parse strings with stoi() / stod().',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int a = 9.99;                         // implicit truncation -> 9
    double b = 5 / 2;                     // 2.0 (int division happened first)
    double c = static_cast<double>(5) / 2; // preferred C++ cast -> 2.5

    string s = to_string(42);
    int n = stoi("123");
    double v = stod("3.14");

    cout << "a=" << a << " b=" << b << " c=" << c << "\\n";
    cout << "str='" << s << "' n+v=" << (n + v) << "\\n";
    return 0;
}`,
        codeCaption: 'Implicit truncation, static_cast<double>, to_string, stoi, and stod',
      },
      {
        id: 'cppg-03-03',
        title: '3.3 C++ Strings',
        summary:
          'Work fluently with std::string methods (length, append, substr, find, replace, insert, erase, push_back) as well as C-style char[] strings.',
        notes: [
          'std::string provides length()/size(), at(), front(), back(), append(), substr(pos, len), find(), replace(), insert(), erase(), and compare().',
          'find() returns string::npos when a substring is not found.',
          'Adding numeric strings ("10" + "20") concatenates to "1020"; convert via stoi() first for numeric addition.',
          'C-style strings are null-terminated char[] arrays managed with <cstring> helpers (strlen, strcpy, strcmp); convert via s.c_str().',
        ],
        code: `#include <iostream>
#include <string>
#include <cstring>
using namespace std;

int main() {
    string s = "Hello";
    string full = string("John").append(" Doe");
    cout << "len=" << s.length() << " first=" << s.front() << " back=" << s.back() << "\\n";

    s[0] = 'J';
    cout << "modified=" << s << " substr=" << s.substr(1, 3) << "\\n";
    cout << "find('lo')=" << s.find("lo") << "\\n";

    s.replace(0, 1, "H");
    s.push_back('!');
    cout << "restored=" << s << " compare('Hello!')=" << s.compare("Hello!") << "\\n";

    string quote = "We are the so-called \\"Vikings\\"";
    char cs[] = "C++";
    cout << full << " | " << quote << " | strlen=" << strlen(cs) << "\\n";
    return 0;
}`,
        codeCaption: 'std::string mutation, slicing, search, escaping, and C-string strlen()',
      },
      {
        id: 'cppg-03-04',
        title: '3.4 C++ Math',
        summary:
          'Compute roots, powers, rounding, trigonometry, logarithms, hypotenuse, and deterministic/seeded pseudo-random numbers using <cmath> and <algorithm>.',
        notes: [
          'max(a, b) and min(a, b) live in <algorithm>; sqrt, pow, round, ceil, floor, abs/fabs, sin, cos, log, exp, hypot, and cbrt live in <cmath>.',
          'hypot(3, 4) returns sqrt(3^2 + 4^2) = 5 without overflow.',
          'Use rand() % range with srand() (or modern <random> engines) for random numbers.',
        ],
        code: `#include <iostream>
#include <cmath>
#include <algorithm>
using namespace std;

int main() {
    cout << "max=" << max(5, 10) << " min=" << min(5, 10) << "\\n";
    cout << "sqrt(64)=" << sqrt(64) << " pow(2,3)=" << pow(2, 3) << "\\n";
    cout << "round/ceil/floor: " << round(2.6) << " " << ceil(1.4) << " " << floor(1.8) << "\\n";
    cout << "hypot(3,4)=" << hypot(3, 4) << " cbrt(27)=" << cbrt(27) << "\\n";
    cout << "abs(-4.7)=" << fabs(-4.7) << " fmod(7,3)=" << fmod(7, 3) << "\\n";
    return 0;
}`,
        codeCaption: 'Core <cmath> and <algorithm> math utilities',
      },
      {
        id: 'cppg-03-05',
        title: '3.5 C++ Booleans',
        summary:
          'Evaluate Boolean variables and relational expressions, format true/false cleanly with boolalpha, and check domain rules like voting eligibility.',
        notes: [
          'bool variables hold true (1) or false (0).',
          'Relational operators (>, <, >=, <=, ==, !=) yield Boolean results directly.',
          'Stream manipulator boolalpha switches output from 1/0 to true/false.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    bool isCodingFun = true;
    bool isFishTasty = false;
    cout << "Numeric: " << isCodingFun << " " << isFishTasty << "\\n";
    cout << boolalpha;
    cout << "Text: " << isCodingFun << " " << isFishTasty << "\\n";

    int age = 20;
    bool canVote = age >= 18;
    cout << "10 > 9: " << (10 > 9) << " | canVote(20): " << canVote << "\\n";
    return 0;
}`,
        codeCaption: 'Boolean expressions, boolalpha formatting, and eligibility check',
      },
    ],
  },
  {
    id: 'cppg-ch-04',
    number: 4,
    title: '4. Control Flow',
    level: 'Beginner',
    description:
      'Branch execution with if/else/ternary and switch, iterate cleanly with while, do/while, for, and range-based loops, control loops with break/continue, and store fixed arrays.',
    topics: [
      {
        id: 'cppg-04-01',
        title: '4.1 If, Else, Else If, Short Hand, Nested',
        summary:
          'Write single, chained, nested, and shorthand ternary conditionals combined with logical operators.',
        notes: [
          'if / else if / else tests conditions top-to-bottom and executes the first true branch.',
          'Ternary conditional syntax: (condition) ? exprIfTrue : exprIfFalse;',
          'Nested if blocks and compound boolean expressions (&&, ||, !) express multi-factor rules.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int time = 22;
    if (time < 10) {
        cout << "Good morning.\\n";
    } else if (time < 20) {
        cout << "Good day.\\n";
    } else {
        cout << "Good evening.\\n";
    }

    string shortMsg = (time < 18) ? "Daytime" : "Evening";
    int age = 20;
    bool hasId = true;
    if (age >= 18) {
        if (hasId) {
            cout << shortMsg << ": Entry allowed\\n";
        }
    }
    return 0;
}`,
        codeCaption: 'If/else-if ladder, ternary operator, and nested authorization guard',
      },
      {
        id: 'cppg-04-02',
        title: '4.2 C++ Switch',
        summary:
          'Dispatch integral or enum values across clean multi-case switch statements using break and default.',
        notes: [
          'switch evaluates an integral, char, or enum expression once and jumps to the matching case.',
          'break prevents fall-through into subsequent case labels; intentional shared cases (case 6: case 7:) can share one handler.',
          'default executes when no case matches.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    int day = 4;
    switch (day) {
        case 1: cout << "Monday\\n"; break;
        case 4: cout << "Thursday\\n"; break;
        case 6:
        case 7: cout << "Weekend\\n"; break;
        default: cout << "Midweek\\n"; break;
    }
    return 0;
}`,
        codeCaption: 'Switch dispatch with grouped weekend cases and default fallback',
      },
      {
        id: 'cppg-04-03',
        title: '4.3 While and Do/While Loops',
        summary:
          'Repeat work based on entry conditions with while or post-test conditions with do/while, including countdown patterns.',
        notes: [
          'while checks the condition before every iteration (may run 0 times).',
          'do { ... } while (cond); checks after running the body, guaranteeing at least one execution.',
          'Always ensure loop variables progress toward termination to avoid infinite loops.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    int i = 0;
    while (i < 4) {
        cout << "i=" << i << " ";
        i++;
    }
    cout << "\\n";

    int j = 5;
    do {
        cout << "do-while ran once with j=" << j << "\\n";
        j++;
    } while (j < 5);

    int countdown = 3;
    while (countdown > 0) {
        cout << countdown-- << "... ";
    }
    cout << "Go!\\n";
    return 0;
}`,
        codeCaption: 'while, guaranteed-once do/while, and countdown loop',
      },
      {
        id: 'cppg-04-04',
        title: '4.4 For Loop, Nested, Foreach',
        summary:
          'Iterate exact counts with for loops, multi-dimensional coordinates with nested loops, and containers/arrays cleanly with range-based for (auto&).',
        notes: [
          'Classic for(init; condition; step) is ideal when the iteration count or index is known.',
          'Nested loops pair outer and inner indices for grids or multiplication tables.',
          'Range-based for (for (int n : arr) or for (auto& n : arr)) reads or modifies every element without off-by-one bugs.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    for (int i = 0; i <= 6; i += 2) {
        cout << i << " ";
    }
    cout << "\\n";

    for (int r = 1; r <= 2; ++r) {
        for (int c = 1; c <= 3; ++c) {
            cout << "(" << r << "," << c << ") ";
        }
    }
    cout << "\\n";

    int nums[] = {10, 20, 30};
    for (auto& n : nums) {
        n *= 2;
    }
    for (int n : nums) {
        cout << n << " ";
    }
    cout << "\\n";
    return 0;
}`,
        codeCaption: 'Stepped for loop, nested loops, and mutating range-based for-each',
      },
      {
        id: 'cppg-04-05',
        title: '4.5 Break and Continue',
        summary:
          'Exit loops early with break or skip directly to the next iteration with continue.',
        notes: [
          'break immediately terminates the innermost enclosing loop or switch.',
          'continue skips the remainder of the current loop body and advances to the next iteration.',
        ],
        code: `#include <iostream>
using namespace std;

int main() {
    cout << "break at 4: ";
    for (int i = 0; i < 8; i++) {
        if (i == 4) break;
        cout << i << " ";
    }
    cout << "\\ncontinue at 4: ";
    for (int i = 0; i < 8; i++) {
        if (i == 4) continue;
        cout << i << " ";
    }
    cout << "\\n";
    return 0;
}`,
        codeCaption: 'Comparing break vs. continue in a for loop',
      },
      {
        id: 'cppg-04-06',
        title: '4.6 C++ Arrays',
        summary:
          'Store fixed-size homogeneous sequences, measure length via sizeof, traverse 2D matrices, and compute aggregate metrics.',
        notes: [
          'Arrays are zero-indexed, contiguous, fixed-size blocks of elements of the same type.',
          'C++ built-in arrays do not perform bounds checking; compute element count via sizeof(arr) / sizeof(arr[0]).',
          'Multidimensional arrays (e.g. int matrix[2][3]) organize tabular data in row-major order.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string cars[4] = {"Volvo", "BMW", "Ford", "Mazda"};
    cars[0] = "Opel";
    cout << "First car: " << cars[0] << "\\n";

    int ages[] = {20, 22, 18, 35, 48};
    int count = sizeof(ages) / sizeof(ages[0]);
    int sum = 0;
    for (int a : ages) sum += a;
    cout << "Count=" << count << " Average=" << (double)sum / count << "\\n";

    int matrix[2][3] = { {1, 2, 3}, {4, 5, 6} };
    cout << "matrix[1][2]=" << matrix[1][2] << "\\n";
    return 0;
}`,
        codeCaption: 'Array indexing, sizeof count, average calculation, and 2D matrix access',
      },
    ],
  },
  {
    id: 'cppg-ch-05',
    number: 5,
    title: '5. Structures, Enums, References, Pointers, Memory',
    level: 'Intermediate',
    description:
      'Model composite records with struct and scoped enums, understand memory addresses, references, pointers, raw new/delete heap lifecycle, and RAII smart pointers.',
    topics: [
      {
        id: 'cppg-05-01',
        title: '5.1 C++ Structures (struct)',
        summary:
          'Bundle related fields of different types into a single named struct type and build arrays of structs.',
        notes: [
          'A struct groups heterogeneous fields under one composite name; unlike class, struct members are public by default.',
          'Initialize structs with brace-init lists (Car c = {"BMW", "X5", 1999};) or assign fields via the dot operator (c.brand = "Ford";).',
          'Structs can also be unnamed for one-off groupings or stored in arrays.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

struct Car {
    string brand;
    string model;
    int year;
};

int main() {
    Car myCar1 = {"BMW", "X5", 1999};
    Car garage[2] = { {"Ford", "Mustang", 1969}, {"Audi", "A4", 2022} };
    cout << myCar1.brand << " " << myCar1.model << " (" << myCar1.year << ")\\n";
    for (const auto& c : garage) {
        cout << c.brand << " " << c.year << "\\n";
    }
    return 0;
}`,
        codeCaption: 'Defining a Car struct and iterating an array of structs',
      },
      {
        id: 'cppg-05-02',
        title: '5.2 C++ Enums',
        summary:
          'Represent named integral constants safely using classic enums and strongly-typed C++11 enum class types.',
        notes: [
          'Unscoped enum assigns sequential integers starting at 0 by default, or custom values.',
          'C++11 enum class avoids name collisions and prevents implicit integer conversions (use static_cast<int>(c) if you need the underlying int).',
          'Works cleanly in switch statements for expressive state machines.',
        ],
        code: `#include <iostream>
using namespace std;

enum Level { LOW = 1, MEDIUM = 5, HIGH = 10 };
enum class Color { Red, Green, Blue };

int main() {
    Level myVar = MEDIUM;
    switch (myVar) {
        case LOW: cout << "Low level\\n"; break;
        case MEDIUM: cout << "Medium level (" << myVar << ")\\n"; break;
        case HIGH: cout << "High level\\n"; break;
    }

    Color c = Color::Green;
    cout << "Color::Green underlying code = " << static_cast<int>(c) << "\\n";
    return 0;
}`,
        codeCaption: 'Unscoped enum vs. strongly-typed C++11 enum class',
      },
      {
        id: 'cppg-05-03',
        title: '5.3 C++ References and Memory Address',
        summary:
          'Create variable aliases with & and inspect hexadecimal memory addresses in RAM.',
        notes: [
          'A reference (string& meal = food;) is an alias to an existing variable — modifying either modifies the exact same memory location.',
          'References must be initialized when declared and cannot be re-bound to a different object later.',
          'The address-of operator &var evaluates to the object’s memory address in hexadecimal.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string food = "Pizza";
    string& meal = food; // alias to food
    meal = "Burger";

    cout << "food=" << food << " meal=" << meal << "\\n";
    cout << "same address? " << (&food == &meal) << " at " << &food << "\\n";
    return 0;
}`,
        codeCaption: 'Creating a reference alias and verifying shared memory address',
      },
      {
        id: 'cppg-05-04',
        title: '5.4 C++ Pointers',
        summary:
          'Store addresses in typed pointers, dereference and mutate targets with *, re-assign safely using nullptr, and walk arrays with pointer arithmetic.',
        notes: [
          'Declare a pointer with Type* ptr = &var; it holds the memory address of var.',
          '*ptr (dereference) accesses or mutates the value stored at that address.',
          'Unlike references, pointers can be re-assigned and set to nullptr ("points to nothing").',
          'Array names decay to pointers to their first element; p + 1 advances by sizeof(element) bytes.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string food = "Pizza";
    string* ptr = &food;
    cout << "before: " << *ptr << "\\n";

    *ptr = "Hamburger";
    cout << "mutated via pointer: food=" << food << "\\n";

    int* np = nullptr;
    int arr[3] = {10, 20, 30};
    int* p = arr;
    cout << "np==nullptr: " << (np == nullptr) << ", *(p+1)=" << *(p + 1) << "\\n";
    return 0;
}`,
        codeCaption: 'Pointer dereference, mutation, nullptr, and pointer arithmetic',
      },
      {
        id: 'cppg-05-05',
        title: '5.5 C++ Memory Management: new, delete, Smart Pointers',
        summary:
          'Contrast stack allocation vs. manual heap new/delete, and adopt RAII smart pointers (unique_ptr, shared_ptr, weak_ptr) from <memory>.',
        notes: [
          'Manual heap memory with new / new[] requires matching delete / delete[] or your program leaks memory.',
          'Modern C++ prefers <memory> smart pointers that free resources automatically when scope exits (RAII).',
          'unique_ptr has exclusive ownership (create with make_unique); shared_ptr tracks reference counts (make_shared); weak_ptr observes without owning.',
        ],
        code: `#include <iostream>
#include <memory>
using namespace std;

int main() {
    int* raw = new int(35);
    int* arr = new int[3]{1, 2, 3};
    cout << "raw=" << *raw << " arr[2]=" << arr[2] << "\\n";
    delete raw;
    delete[] arr;

    unique_ptr<int> u = make_unique<int>(10);
    shared_ptr<int> s1 = make_shared<int>(20);
    shared_ptr<int> s2 = s1;
    weak_ptr<int> w = s1;
    cout << "unique=" << *u << " use_count=" << s1.use_count();
    if (auto locked = w.lock()) {
        cout << " weak=" << *locked;
    }
    cout << "\\n";
    return 0;
}`,
        codeCaption: 'Manual new/delete[] vs. RAII unique_ptr, shared_ptr, and weak_ptr',
      },
    ],
  },
  {
    id: 'cppg-ch-06',
    number: 6,
    title: '6. C++ Functions',
    level: 'Intermediate',
    description:
      'Design modular C++ functions with default parameters, prototypes, pass-by-value vs. reference/const-ref/pointer, overloading, scoping, recursion, and lambdas.',
    topics: [
      {
        id: 'cppg-06-01',
        title: '6.1 Functions, Parameters, Default and Multiple Parameters, Return Values',
        summary:
          'Define reusable functions, forward-declare prototypes before main(), specify default arguments, and return computed results.',
        notes: [
          'C++ requires functions to be declared before they are called — put full definitions above main() or write forward prototypes above main().',
          'Default parameters supply fallback arguments when callers omit trailing arguments.',
          'Functions with void perform actions without returning a value; typed functions return a value with return.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

int multiply(int a, int b); // forward prototype

void greet(string name, int age = 18) {
    cout << name << " is " << age << "\\n";
}

int main() {
    greet("Liam");
    greet("Jenny", 5);
    cout << "multiply(4, 7)=" << multiply(4, 7) << "\\n";
    return 0;
}

int multiply(int a, int b) {
    return a * b;
}`,
        codeCaption: 'Forward prototype, default parameters, and return values',
      },
      {
        id: 'cppg-06-02',
        title: '6.2 Pass By Reference, Arrays, Structures',
        summary:
          'Control copying and mutation by passing values, references (&), const references (const T&), pointers, arrays, and structs.',
        notes: [
          'Pass by value copies the argument so the caller’s variable stays unchanged.',
          'Pass by reference (T&) allows mutating the caller’s original variable; pass by const T& avoids expensive copies safely.',
          'Arrays passed to functions decay to pointers, so pass the element count alongside the array (or use std::vector).',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

struct Car { string brand; int year; };

void swapNums(int& x, int& y) { int tmp = x; x = y; y = tmp; }
void showCar(const Car& c) { cout << c.brand << " (" << c.year << ")\\n"; }
double toFahrenheit(double c) { return c * 9.0 / 5.0 + 32.0; }

int main() {
    int a = 10, b = 20;
    swapNums(a, b);
    cout << "swapped: a=" << a << " b=" << b << "\\n";

    Car car = {"Ford", 1969};
    showCar(car);
    cout << "25C in F = " << toFahrenheit(25.0) << "\\n";
    return 0;
}`,
        codeCaption: 'Pass by reference swap, const struct reference, and temperature helper',
      },
      {
        id: 'cppg-06-03',
        title: '6.3 Function Overloading, Scope, Recursion, Lambda',
        summary:
          'Overload functions by parameter types, understand local vs. global scope, write base-cased recursive functions, and define inline C++ lambdas.',
        notes: [
          'Function overloading lets multiple functions share the same name with distinct parameter lists.',
          'Local variables live only inside their block; global variables live for the entire program.',
          'Recursion solves problems by breaking them into smaller subproblems down to a mandatory base case.',
          'Lambdas ([capture](params){ body }) create concise inline function objects with value [=] or reference [&] captures.',
        ],
        code: `#include <iostream>
using namespace std;

int plusFunc(int x, int y) { return x + y; }
double plusFunc(double x, double y) { return x + y; }

int fact(int n) { return (n <= 1) ? 1 : n * fact(n - 1); }

int main() {
    cout << "overloads: " << plusFunc(8, 5) << " and " << plusFunc(4.3, 6.26) << "\\n";
    cout << "5! = " << fact(5) << "\\n";

    int factor = 3;
    auto times = [factor](int x) { return x * factor; };
    auto incFactor = [&factor]() { factor++; };
    cout << "times(4)=" << times(4) << "\\n";
    incFactor();
    cout << "incremented factor=" << factor << "\\n";
    return 0;
}`,
        codeCaption: 'Overloading, recursive factorial, and value/reference capture lambdas',
      },
    ],
  },
  {
    id: 'cppg-ch-07',
    number: 7,
    title: '7. C++ Classes and OOP',
    level: 'Intermediate',
    description:
      'Build object-oriented designs with classes, constructors/destructors, encapsulation, this pointer, friend functions, inheritance, virtual polymorphism, operator overloading, and templates.',
    topics: [
      {
        id: 'cppg-07-01',
        title: '7.1 C++ OOP, Classes/Objects, Methods',
        summary:
          'Define class blueprints with attributes and methods implemented either inline or outside via the :: scope resolution operator.',
        notes: [
          'A class combines data attributes and member functions (methods) behind access specifiers (public/private/protected).',
          'Methods can be defined directly inside the class body or declared inside and defined outside with ClassName::method().',
          'Always terminate a class declaration with a semicolon ; after the closing brace.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

class MyClass {
public:
    int myNum = 0;
    string myString;
    void inside() { cout << "Inside: " << myString << "\\n"; }
    void outside();
};

void MyClass::outside() {
    cout << "Outside :: myNum=" << myNum << "\\n";
}

int main() {
    MyClass obj;
    obj.myNum = 15;
    obj.myString = "C++ OOP";
    obj.inside();
    obj.outside();
    return 0;
}`,
        codeCaption: 'Class attributes, inline method, and out-of-line :: method definition',
      },
      {
        id: 'cppg-07-02',
        title: '7.2 Constructors, Overloading, Destructors',
        summary:
          'Initialize objects cleanly with overloaded constructors and member initializer lists, and observe automatic RAII destructor cleanup.',
        notes: [
          'Constructors share the class name, have no return type, and run automatically whenever an object is instantiated.',
          'Overload constructors with different parameters and prefer member initializer lists (: brand(b), year(y)) for efficiency.',
          'A destructor (~ClassName()) runs deterministically when an object leaves scope.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

class Car {
public:
    string brand;
    int year;
    Car() : Car("Unknown", 2000) {}
    Car(string b, int y) : brand(b), year(y) {
        cout << "Constructed " << brand << " (" << year << ")\\n";
    }
    ~Car() {
        cout << "Destroyed " << brand << "\\n";
    }
};

int main() {
    Car a;
    Car b("BMW", 1999);
    return 0;
}`,
        codeCaption: 'Delegating constructor, initializer list, and deterministic destructor',
      },
      {
        id: 'cppg-07-03',
        title: '7.3 Access Specifiers, Encapsulation, this Pointer, Friend',
        summary:
          'Protect invariants using private fields, const getters, validating setters returning *this, and trusted friend functions.',
        notes: [
          'Class members default to private; public exposes the interface, while protected exposes members to derived classes.',
          'Encapsulation hides internal state behind validated setters and const getters.',
          'The this pointer points to the current object instance; returning *this enables method chaining.',
          'A friend function is granted explicit access to a class’s private members.',
        ],
        code: `#include <iostream>
using namespace std;

class Employee {
private:
    int salary = 0;
public:
    Employee& setSalary(int salary) {
        if (salary >= 0) this->salary = salary;
        return *this;
    }
    int getSalary() const { return salary; }
    friend void audit(const Employee& e);
};

void audit(const Employee& e) {
    cout << "Audit private salary=" << e.salary << "\\n";
}

int main() {
    Employee emp;
    emp.setSalary(50000);
    cout << "Getter: " << emp.getSalary() << "\\n";
    audit(emp);
    return 0;
}`,
        codeCaption: 'Encapsulation with private salary, this-> pointer chaining, and friend audit()',
      },
      {
        id: 'cppg-07-04',
        title: '7.4 Inheritance (single, multilevel, multiple)',
        summary:
          'Reuse and extend behavior through single, multilevel, and multiple inheritance hierarchies while controlling member visibility.',
        notes: [
          'Single inheritance: class Car : public Vehicle inherits public and protected members of Vehicle.',
          'Multilevel chains (Vehicle -> Car -> Mustang) build specialized hierarchies.',
          'C++ also supports multiple inheritance (class C : public A, public B) and explicit base constructor chaining.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

class Vehicle {
protected:
    int wheels = 4;
public:
    string brand = "Ford";
    void honk() const { cout << "Tuut, tuut! (" << wheels << " wheels)\\n"; }
};

class Car : public Vehicle {
public:
    string model = "Mustang";
};

class Mustang : public Car {
public:
    int year = 2026;
};

int main() {
    Mustang m;
    m.honk();
    cout << m.brand << " " << m.model << " " << m.year << "\\n";
    return 0;
}`,
        codeCaption: 'Protected base members and multilevel inheritance chain',
      },
      {
        id: 'cppg-07-05',
        title: '7.5 Polymorphism, Virtual Functions, Abstract Classes',
        summary:
          'Dispatch derived behavior at runtime through base pointers using virtual, override, virtual destructors, and pure virtual interfaces (= 0).',
        notes: [
          'Mark polymorphic base methods virtual and derived implementations override so base pointers invoke the derived method at runtime.',
          'Always give polymorphic base classes a virtual destructor (~Base() = default;).',
          'A pure virtual function (virtual double area() const = 0;) makes the class abstract so it cannot be instantiated directly.',
        ],
        code: `#include <iostream>
#include <memory>
using namespace std;

class Shape {
public:
    virtual double area() const = 0; // pure virtual (abstract)
    virtual ~Shape() = default;
};

class Circle : public Shape {
    double r;
public:
    explicit Circle(double radius) : r(radius) {}
    double area() const override { return 3.14159 * r * r; }
};

class Rect : public Shape {
    double w, h;
public:
    Rect(double w, double h) : w(w), h(h) {}
    double area() const override { return w * h; }
};

int main() {
    unique_ptr<Shape> s1 = make_unique<Circle>(2.0);
    unique_ptr<Shape> s2 = make_unique<Rect>(3.0, 4.0);
    cout << "Circle area=" << s1->area() << " Rect area=" << s2->area() << "\\n";
    return 0;
}`,
        codeCaption: 'Abstract Shape interface, override methods, and runtime virtual dispatch',
      },
      {
        id: 'cppg-07-06',
        title: '7.6 Operator Overloading and Templates',
        summary:
          'Customize operators (+, ==, <<) for user-defined classes and write type-generic function and class templates.',
        notes: [
          'Operator overloading lets custom classes work naturally with +, ==, and stream insertion <<.',
          'Function templates (template <typename T>) generate type-safe code for any conforming type at compile time.',
          'Class templates (like Box<T>) parameterize data structures over both types and compile-time integer constants.',
        ],
        code: `#include <iostream>
#include <string>
using namespace std;

class Vec {
public:
    int x, y;
    Vec(int x = 0, int y = 0) : x(x), y(y) {}
    Vec operator+(const Vec& o) const { return Vec(x + o.x, y + o.y); }
    friend ostream& operator<<(ostream& os, const Vec& v) {
        return os << "(" << v.x << "," << v.y << ")";
    }
};

template <typename T>
T myMax(T a, T b) { return (a > b) ? a : b; }

template <class T>
class Box {
    T val;
public:
    explicit Box(T v) : val(v) {}
    T get() const { return val; }
};

int main() {
    Vec a(1, 2), b(3, 4);
    cout << "a+b=" << (a + b) << "\\n";
    cout << "max int=" << myMax(3, 7) << " max double=" << myMax(3.5, 1.2) << "\\n";
    Box<string> bs("Generic Box");
    cout << bs.get() << "\\n";
    return 0;
}`,
        codeCaption: 'Overloaded Vec operators (+, <<) paired with function and class templates',
      },
    ],
  },
  {
    id: 'cppg-ch-08',
    number: 8,
    title: '8. Files, Dates, Errors, Exceptions',
    level: 'Intermediate',
    description:
      'Persist and read files with <fstream>, measure wall and steady clocks with <ctime> and <chrono>, debug bugs, handle exceptions safely, and design test-driven programs.',
    topics: [
      {
        id: 'cppg-08-01',
        title: '8.1 C++ Files (fstream)',
        summary:
          'Create, append, and read text files line-by-line or word-by-word using ofstream, ifstream, and open mode flags.',
        notes: [
          'Include <fstream>: ofstream writes files, ifstream reads files, and fstream supports both.',
          'Always verify if (!stream) before reading/writing and close files promptly (or let RAII close on scope exit).',
          'Use ios::app to append instead of overwriting, and ios::binary for raw byte streams.',
        ],
        code: `#include <iostream>
#include <fstream>
#include <string>
using namespace std;

int main() {
    {
        ofstream out("kestrel_demo.txt");
        out << "Line 1: C++ File I/O\\n";
        out.close();

        ofstream log("kestrel_demo.txt", ios::app);
        log << "Line 2: Appended safely\\n";
    }

    ifstream in("kestrel_demo.txt");
    if (!in) {
        cerr << "Cannot open file\\n";
        return 1;
    }
    string line;
    while (getline(in, line)) {
        cout << line << "\\n";
    }
    return 0;
}`,
        codeCaption: 'Writing, appending, and reading a file line by line with <fstream>',
      },
      {
        id: 'cppg-08-02',
        title: '8.2 C++ Date and Time',
        summary:
          'Format calendar timestamps with <ctime> (time, localtime, strftime) and benchmark high-resolution durations with <chrono>.',
        notes: [
          'time(0) yields Unix epoch seconds; localtime() and strftime() convert it into human-readable YYYY-MM-DD HH:MM:SS text.',
          'Prefer std::chrono::steady_clock for measuring elapsed milliseconds because it never jumps backward.',
        ],
        code: `#include <iostream>
#include <ctime>
#include <chrono>
using namespace std;

int main() {
    auto start = chrono::steady_clock::now();

    time_t now = time(0);
    tm* t = localtime(&now);
    char buf[80];
    strftime(buf, sizeof(buf), "%Y-%m-%d %H:%M:%S", t);
    cout << "Timestamp: " << buf << " (epoch=" << now << ")\\n";

    volatile long acc = 0;
    for (int i = 0; i < 100000; i++) acc += i;

    auto end = chrono::steady_clock::now();
    auto ms = chrono::duration_cast<chrono::microseconds>(end - start).count();
    cout << "Loop elapsed: " << ms << " us\\n";
    return 0;
}`,
        codeCaption: 'Formatting wall-clock time via strftime() and timing work with <chrono>',
      },
      {
        id: 'cppg-08-03',
        title: '8.3 C++ Errors and Debugging',
        summary:
          'Distinguish compile-time, linker, runtime, and logic bugs, and debug systematically using warnings, cerr, and <cassert>.',
        notes: [
          'Compile-time errors (syntax/type mismatches) stop compilation — fix the very first compiler error first.',
          'Linker errors report missing symbol definitions; runtime/logic errors happen at execution time (out-of-bounds, division by zero, wrong formula).',
          'Use -Wall -Wextra flags, cerr traces, debuggers (gdb), sanitizers (-fsanitize=address,undefined), and assert() preconditions.',
        ],
        code: `#include <iostream>
#include <cassert>
using namespace std;

int safeDivide(int a, int b) {
    assert(b != 0 && "Divisor must be non-zero");
    return a / b;
}

int main() {
    int x = 24, y = 4;
    cout << "DEBUG x=" << x << " y=" << y << "\\n";
    cerr << "Trace stream OK\\n";
    cout << "safeDivide(24, 4)=" << safeDivide(x, y) << "\\n";
    return 0;
}`,
        codeCaption: 'Defensive assertions (<cassert>) and separate cout/cerr trace streams',
      },
      {
        id: 'cppg-08-04',
        title: '8.4 C++ Exceptions and Input Validation',
        summary:
          'Catch runtime failures cleanly with try/catch and std::exception subclasses, use noexcept, and recover streams during input validation.',
        notes: [
          'try { ... } catch (const std::exception& e) { ... } handles bounds errors (out_of_range), invalid conversions (invalid_argument), and custom runtime_error.',
          'Always prefer catching standard exceptions by const reference (const exception& e).',
          'Mark functions that guarantee not to throw with noexcept.',
          'When stream extraction fails, call stream.clear() then stream.ignore() to recover cleanly.',
        ],
        code: `#include <iostream>
#include <sstream>
#include <stdexcept>
#include <vector>
using namespace std;

int main() {
    try {
        vector<int> v(3);
        cout << v.at(10); // bounds-checked
    } catch (const out_of_range& e) {
        cout << "Caught bounds error cleanly\\n";
    }

    try {
        stoi("abc");
    } catch (const invalid_argument& e) {
        cout << "Caught stoi error: invalid number\\n";
    }

    istringstream input("bad 99 7");
    int n = 0;
    while (true) {
        if (input >> n && n >= 1 && n <= 10) {
            cout << "Validated number: " << n << "\\n";
            break;
        }
        if (input.eof()) break;
        input.clear();
        input.ignore(100, ' ');
    }
    return 0;
}`,
        codeCaption: 'Standard <stdexcept> handling and resilient stream validation recovery',
      },
      {
        id: 'cppg-08-05',
        title: '8.5 Problem Solving and Projects',
        summary:
          'Apply structured problem decomposition: define inputs/outputs, test normal, edge, and invalid cases first, and build mini-projects.',
        notes: [
          'Read the problem carefully, list inputs/outputs, trace steps in plain language, and write expected test cases before finalizing.',
          'Great C++ practice projects: CLI calculator, prime finder, file-backed student record manager, OOP bank account system, and library catalog.',
        ],
        code: `#include <iostream>
#include <cassert>
using namespace std;

bool isEven(int n) { return n % 2 == 0; }

int main() {
    assert(isEven(4) == true);
    assert(isEven(7) == false);
    assert(isEven(0) == true);
    assert(isEven(-6) == true);
    cout << "All problem-solving unit assertions passed! (4, 7, 0, -6)\\n";
    return 0;
}`,
        codeCaption: 'Writing and verifying unit test assertions on edge and normal inputs',
      },
    ],
  },
  {
    id: 'cppg-ch-09',
    number: 9,
    title: '9. C++ Data Structures and STL',
    level: 'Advanced',
    description:
      'Harness the Standard Template Library (vector, list, stack, queue, deque, set, map, unordered_map), iterators, <algorithm> / <numeric> primitives, and namespaces.',
    topics: [
      {
        id: 'cppg-09-01',
        title: '9.1 STL Overview and Vectors',
        summary:
          'Use std::vector for cache-friendly dynamic arrays supporting push_back, insert, erase, bounds-checked at(), 2D grids, and std::sort.',
        notes: [
          'std::vector<T> manages contiguous heap memory dynamically with O(1) amortized push_back and fast random access.',
          'Use .at(i) for bounds-checked indexing, .reserve(n) to pre-allocate capacity, and vector<vector<int>> for 2D grids.',
          'Pair containers with <algorithm> utilities such as std::sort(v.begin(), v.end()).',
        ],
        code: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

int main() {
    vector<string> cars = {"Volvo", "BMW", "Ford"};
    cars.push_back("Tesla");
    cars.insert(cars.begin() + 1, "Audi");
    sort(cars.begin(), cars.end());

    for (const string& c : cars) cout << c << " ";
    cout << "| size=" << cars.size() << "\\n";

    vector<vector<int>> grid(2, vector<int>(3, 7));
    cout << "grid[1][2]=" << grid[1][2] << "\\n";
    return 0;
}`,
        codeCaption: 'Vector operations, sorting, and 2D vector grid initialization',
      },
      {
        id: 'cppg-09-02',
        title: '9.2 List, Stack, Queue, Deque',
        summary:
          'Choose the right sequence adapter or doubly-linked container: std::list, LIFO stack, FIFO queue, max priority_queue, and double-ended deque.',
        notes: [
          'std::list is a doubly-linked list supporting fast splicing, .sort(), .unique(), and .push_front()/.push_back().',
          'stack<T> enforces LIFO (.push, .top, .pop); queue<T> enforces FIFO (.push, .front, .back, .pop).',
          'priority_queue<T> exposes the largest element at .top() in O(log n); deque<T> supports fast insertion/removal at both ends plus random access.',
        ],
        code: `#include <iostream>
#include <list>
#include <stack>
#include <queue>
#include <deque>
using namespace std;

int main() {
    list<int> lst = {3, 1, 2, 1};
    lst.sort(); lst.unique();
    cout << "list front=" << lst.front() << " size=" << lst.size() << "\\n";

    stack<string> st; st.push("A"); st.push("B");
    cout << "stack top=" << st.top() << "\\n";

    queue<string> q; q.push("First"); q.push("Second");
    cout << "queue front=" << q.front() << "\\n";

    priority_queue<int> pq; pq.push(5); pq.push(12); pq.push(9);
    cout << "pq top=" << pq.top() << "\\n";

    deque<int> d = {2, 3}; d.push_front(1); d.push_back(4);
    cout << "deque[0]=" << d[0] << " back=" << d.back() << "\\n";
    return 0;
}`,
        codeCaption: 'STL list, stack, queue, priority_queue, and deque in one comparison',
      },
      {
        id: 'cppg-09-03',
        title: '9.3 Set, Map, Unordered Map, Unordered Set',
        summary:
          'Store sorted unique elements with set/map and achieve average O(1) hash lookups with unordered_set and unordered_map.',
        notes: [
          'std::set keeps unique keys sorted in ascending order (red-black tree, O(log n)); std::map maps sorted keys to values.',
          'std::unordered_set and std::unordered_map use hash tables for average O(1) lookup, insertion, and erasure without maintaining sort order.',
          'Prefer .count(k) or .find(k) before reading map[k] if you do not want a missing key to default-insert an entry.',
        ],
        code: `#include <iostream>
#include <set>
#include <map>
#include <unordered_map>
#include <unordered_set>
using namespace std;

int main() {
    set<int> st = {3, 1, 2, 3};
    cout << "sorted unique set:";
    for (int v : st) cout << " " << v;
    cout << "\\n";

    map<string, int> ages = {{"John", 32}, {"Anna", 25}};
    ages["Tim"] = 40;
    for (const auto& [name, age] : ages) {
        cout << name << "=" << age << " ";
    }
    cout << "\\n";

    unordered_map<string, string> cap = {{"Norway", "Oslo"}, {"India", "Delhi"}};
    unordered_set<int> us = {10, 20, 30};
    cout << "India->" << cap["India"] << " has20=" << us.count(20) << "\\n";
    return 0;
}`,
        codeCaption: 'Ordered set/map vs. hash-based unordered_map and unordered_set',
      },
      {
        id: 'cppg-09-04',
        title: '9.4 Iterators and Algorithms',
        summary:
          'Traverse forward and reverse with iterators and compose sort, binary_search, bounds, transform predicates, and std::accumulate.',
        notes: [
          'Iterators (.begin(), .end(), .rbegin(), .rend()) decouple algorithms from underlying container implementations.',
          '<algorithm> provides sort, reverse, min_element, max_element, count, find, binary_search, lower_bound, all_of, any_of, and replace.',
          'Include <numeric> for std::accumulate to sum ranges cleanly.',
        ],
        code: `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

int main() {
    vector<int> v = {5, 2, 9, 1, 2};
    sort(v.begin(), v.end());
    bool has5 = binary_search(v.begin(), v.end(), 5);
    int total = accumulate(v.begin(), v.end(), 0);
    auto mx = max_element(v.begin(), v.end());

    cout << "sorted:";
    for (auto it = v.begin(); it != v.end(); ++it) cout << " " << *it;
    cout << "\\nhas5=" << has5 << " max=" << *mx << " sum=" << total << "\\n";
    return 0;
}`,
        codeCaption: 'STL iterators paired with sort, binary_search, max_element, and accumulate',
      },
      {
        id: 'cppg-09-05',
        title: '9.5 C++ Namespaces',
        summary:
          'Organize symbols into nested namespaces, resolve collisions explicitly with ::, and declare namespace aliases.',
        notes: [
          'Namespaces prevent naming collisions across large projects and third-party libraries.',
          'Reference symbols explicitly (First::hello()) or selectively import names with using std::cout; rather than polluting headers.',
          'Nested namespaces (namespace Outer::Inner) and aliases keep APIs clean.',
        ],
        code: `#include <iostream>
using namespace std;

namespace First {
    void hello() { cout << "Hello from First\\n"; }
}
namespace Second {
    void hello() { cout << "Hello from Second\\n"; }
}
namespace Outer::Inner {
    int code = 42;
}

int main() {
    First::hello();
    Second::hello();
    namespace OI = Outer::Inner;
    cout << "Nested alias code=" << OI::code << "\\n";
    return 0;
}`,
        codeCaption: 'Resolving colliding names with :: and C++17 nested namespaces',
      },
    ],
  },
  {
    id: 'cppg-ch-10',
    number: 10,
    title: '10. C++ How-To Examples',
    level: 'Intermediate',
    description:
      'Practice classic interview & engineering recipes for numbers, string parsing/algorithms, and array/vector deduplication and statistics.',
    topics: [
      {
        id: 'cppg-10-01',
        title: '10.1 Number Programs',
        summary:
          'Solve essential numeric algorithms: even/odd, reverse digits, Armstrong check, factorial, Fibonacci, Euclidean GCD, and primality testing.',
        notes: [
          'Digit reversal and digit-sum loops use % 10 to peel the last digit and /= 10 to shift right.',
          'std::gcd (C++17 <numeric>) or recursive Euclid computes greatest common divisors in O(log min(a,b)).',
          'Trial division up to i * i <= n checks primality in O(sqrt(n)) time.',
        ],
        code: `#include <iostream>
#include <numeric>
using namespace std;

bool isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++) if (n % i == 0) return false;
    return true;
}

int main() {
    int n = 1234, rev = 0;
    while (n > 0) { rev = rev * 10 + n % 10; n /= 10; }

    int o = 153, t = o, tot = 0;
    while (t > 0) { int d = t % 10; tot += d * d * d; t /= 10; }

    cout << "rev(1234)=" << rev << " 153 Armstrong? " << (tot == o) << "\\n";
    cout << "gcd(48,18)=" << std::gcd(48, 18) << " isPrime(29)=" << isPrime(29) << "\\n";
    return 0;
}`,
        codeCaption: 'Digit reversal, Armstrong verification, C++17 std::gcd, and isPrime',
      },
      {
        id: 'cppg-10-02',
        title: '10.2 String Programs',
        summary:
          'Implement word counting with stringstream, vowel/digit counting, palindrome and anagram checks, CSV splitting, and character frequency maps.',
        notes: [
          'stringstream splits whitespace-delimited words cleanly (while (ss >> w)) or splits on custom delimiters via getline(ss, tok, ",").',
          'Palindromes and anagrams reduce neatly using reverse() and sort() from <algorithm>.',
          'std::map<char, int> counts character frequencies in one pass.',
        ],
        code: `#include <iostream>
#include <sstream>
#include <string>
#include <vector>
#include <map>
#include <algorithm>
using namespace std;

int main() {
    string m = "madam", r = m;
    reverse(r.begin(), r.end());

    string s1 = "listen", s2 = "silent";
    sort(s1.begin(), s1.end());
    sort(s2.begin(), s2.end());

    vector<string> parts;
    stringstream sp("a,b,c");
    string tok;
    while (getline(sp, tok, ',')) parts.push_back(tok);

    map<char, int> freq;
    for (char ch : string("banana")) freq[ch]++;

    cout << "palindrome=" << (m == r) << " anagram=" << (s1 == s2)
         << " splitCount=" << parts.size() << " aCount=" << freq['a'] << "\\n";
    return 0;
}`,
        codeCaption: 'Palindrome, anagram check, delimiter splitting, and frequency counting',
      },
      {
        id: 'cppg-10-03',
        title: '10.3 Array and Vector Programs',
        summary:
          'Compute min/max via C++17 minmax_element structured bindings, merge vectors, deduplicate with sort+unique, and spot duplicates via std::set.',
        notes: [
          'C++17 structured bindings (auto [lo, hi] = minmax_element(...)) unpack pairs directly.',
          'The erase-remove / sort-unique idiom (v.erase(unique(v.begin(), v.end()), v.end())) removes duplicates in place.',
          'seen.insert(x).second returns false whenever x was already present in the set.',
        ],
        code: `#include <iostream>
#include <vector>
#include <set>
#include <algorithm>
using namespace std;

int main() {
    vector<int> v = {5, 3, 9, 1, 3, 5};
    auto [lo, hi] = minmax_element(v.begin(), v.end());
    cout << "min=" << *lo << " max=" << *hi << "\\n";

    set<int> seen;
    cout << "duplicates:";
    for (int x : v) {
        if (!seen.insert(x).second) cout << " " << x;
    }
    cout << "\\n";

    sort(v.begin(), v.end());
    v.erase(unique(v.begin(), v.end()), v.end());
    cout << "unique sorted:";
    for (int x : v) cout << " " << x;
    cout << "\\n";
    return 0;
}`,
        codeCaption: 'C++17 minmax_element structured binding, duplicate detection, and unique()',
      },
    ],
  },
  {
    id: 'cppg-ch-11',
    number: 11,
    title: '11. C++ Reference',
    level: 'Intermediate',
    description:
      'Review core C++ keywords, standard library headers (<vector>, <algorithm>, <map>, <memory>, <stdexcept>), and follow a structured 5-week C++ mastery roadmap.',
    topics: [
      {
        id: 'cppg-11-01',
        title: '11.1 C++ Keywords',
        summary:
          'Survey essential C++ reserved keywords spanning type deduction (auto, constexpr), memory (new, delete, nullptr), OOP (virtual, override, final, friend), and casts.',
        notes: [
          'Type & constant keywords: auto, constexpr, decltype, const, mutable, static, typedef.',
          'Modern safety keywords: nullptr (replaces NULL/0), override, final, explicit, noexcept, static_assert.',
          'Named casts: static_cast, dynamic_cast, const_cast, reinterpret_cast.',
        ],
        code: `#include <iostream>
using namespace std;

constexpr int square(int n) { return n * n; }
static_assert(square(5) == 25, "Compile-time math check");

int main() {
    auto val = square(6);
    const int* ptr = nullptr;
    cout << "constexpr square(6)=" << val << " ptr==nullptr? " << (ptr == nullptr) << "\\n";
    return 0;
}`,
        codeCaption: 'Compile-time constexpr, static_assert, auto, and nullptr keywords in action',
      },
      {
        id: 'cppg-11-02',
        title: '11.2 Library Function Reference',
        summary:
          'Navigate the 18 core C++ Standard Library headers from <iostream> and <string> through <vector>, <algorithm>, <memory>, and <stdexcept>.',
        notes: [
          'Core I/O & text: <iostream>, <iomanip>, <string>, <sstream>, <fstream>, <cctype>, <cstring>.',
          'Math & randomness: <cmath>, <cstdlib>, <random>, <ctime>, <numeric>.',
          'Containers & safety: <vector>, <deque>, <list>, <stack>, <queue>, <set>, <map>, <unordered_map>, <algorithm>, <memory>, <stdexcept>.',
        ],
        code: `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>
#include <random>
using namespace std;

int main() {
    vector<int> nums(6);
    iota(nums.begin(), nums.end(), 1); // 1..6 from <numeric>
    mt19937 rng(42);
    uniform_int_distribution<int> dist(10, 99);
    cout << "iota sum=" << accumulate(nums.begin(), nums.end(), 0)
         << " deterministic random=" << dist(rng) << "\\n";
    return 0;
}`,
        codeCaption: 'Using <numeric> (iota, accumulate) and <random> (mt19937)',
      },
      {
        id: 'cppg-11-03',
        title: '11.3 Study Plan',
        summary:
          'Follow the 5-week C++ mastery schedule from basic syntax and functions through pointers, polymorphism, templates, STL, and file I/O.',
        notes: [
          'Week 1: Syntax, variables, input/output, types, operators, strings, and math -> Build a calculator and unit converter.',
          'Week 2: Conditions, loops, arrays, functions -> Build a guessing game and prime finder.',
          'Week 3: Pointers, references, memory management, structs, classes -> Build student records & bank accounts.',
          'Week 4: Inheritance, polymorphism, templates, operator overloading -> Build a Shape hierarchy & generic stack.',
          'Week 5: STL containers, algorithms, files, exceptions -> Build a word counter & persistent to-do manager.',
        ],
        code: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

struct Milestone { int week; string project; };

int main() {
    vector<Milestone> plan = {
        {1, "Calculator & Unit Converter"},
        {2, "Guessing Game & Prime Finder"},
        {3, "Student Record & Bank Account"},
        {4, "Shape Hierarchy & Generic Stack"},
        {5, "Word Counter & Persistent To-Do"}
    };
    for (const auto& m : plan) {
        cout << "Week " << m.week << ": " << m.project << "\\n";
    }
    return 0;
}`,
        codeCaption: 'Printing all 5 weekly mastery milestones using struct + vector',
      },
    ],
  },
];
