import type { GuideChapterEntry, GuideDifficulty, GuideTopicEntry } from './python-guide-types.ts';

export type { GuideChapterEntry, GuideDifficulty, GuideTopicEntry };

export const JAVA_MASTERY_GUIDE_CHAPTERS: GuideChapterEntry[] = [
  {
    id: 'jvg-ch-01',
    number: 1,
    title: '1. Java Basics',
    description:
      'Start writing Java from scratch: understand JDK/JRE/JVM, file-to-class structure, syntax rules, console output methods, and code comments.',
    level: 'Beginner',
    topics: [
      {
        id: 'jvg-01-01',
        section: '1.1',
        title: '1.1 Java HOME, Intro and Get Started',
        summary:
          'Understand what Java is, how javac compiles source code into JVM bytecode, and how JDK, JRE, and JVM work together.',
        notes: [
          'Java was created by James Gosling at Sun Microsystems in 1995 (now Oracle) and powers Android apps, desktop/web applications, servers, games, and big data.',
          'Java is object-oriented, free, secure, fast, and platform-independent: source code (.java) compiles via javac into bytecode (.class) that runs on any JVM ("write once, run anywhere").',
          'JDK provides development tools (compiler and debugger), JRE provides libraries to run apps, and JVM executes bytecode.',
        ],
        code: `// Install JDK, then check:  java -version    javac -version
// Main.java
public class Main {
  public static void main(String[] args) {
    System.out.println("Hello World");
  }
}
// Compile: javac Main.java    Run: java Main    (Java 11+: java Main.java)`,
        codeCaption: 'Your first Java program and JDK compilation workflow.',
      },
      {
        id: 'jvg-01-02',
        section: '1.2',
        title: '1.2 Java Syntax and Statements',
        summary:
          'Learn class-to-filename matching, case sensitivity, the main() entry point, semicolons, and curly-brace code blocks.',
        notes: [
          'The file name must match the public class name exactly (Main.java -> public class Main) because Java is case-sensitive.',
          'Every standalone Java application begins execution inside public static void main(String[] args).',
          'Each statement ends with a semicolon (;), and code blocks are grouped inside curly braces { }.',
        ],
        code: `public class Main {                         // class name = file name
  public static void main(String[] args) {  // entry point
    System.out.println("Hello World");      // a statement ends with ;
    int x = 5; int y = 6;                   // several statements
    System.out.println(x + y);              // 11
  }
}`,
        codeCaption: 'Core Java syntax rules: class, main method, statements, and blocks.',
      },
      {
        id: 'jvg-01-03',
        section: '1.3',
        title: '1.3 Java Output',
        summary:
          'Display text, numbers, escape sequences, and formatted strings using println(), print(), and printf().',
        notes: [
          'System.out.println() prints text and appends a newline; System.out.print() stays on the same line.',
          'System.out.printf() prints formatted output using specifiers like %.2f (decimals), %s (strings), %d (integers), and %n (platform newline).',
          'Numbers print without quotes and support arithmetic expressions directly inside print calls.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    System.out.println("Hello World!");
    System.out.println("I am learning Java");
    System.out.print("Hello "); System.out.print("World!\\n");  // same line
    System.out.println(3 + 3);                                  // 6
    System.out.println("Line1\\nLine2\\tTabbed");
    System.out.printf("Pi = %.2f, name = %s, count = %d%n", 3.14159, "Nani", 7);
  }
}`,
        codeCaption: 'Printing lines, inline text, arithmetic, escape characters, and printf formatting.',
      },
      {
        id: 'jvg-01-04',
        section: '1.4',
        title: '1.4 Java Comments',
        summary:
          'Document Java programs cleanly with single-line comments (//), multi-line comments (/* ... */), and Javadoc comments (/** ... */).',
        notes: [
          'Use // for single-line explanations or inline notes at the end of a statement.',
          'Use /* ... */ to comment out multi-line blocks or longer explanations.',
          'Use /** ... */ (Javadoc) above classes and methods so documentation generators can extract API docs.',
        ],
        code: `public class Main {
  /** Javadoc comment: describes a class or method */
  public static void main(String[] args) {
    // single-line comment
    System.out.println("Hello"); // comment at end of line
    /* multi-line
       comment */
  }
}`,
        codeCaption: 'Single-line, multi-line, and Javadoc comments in Java.',
      },
    ],
  },
  {
    id: 'jvg-ch-02',
    number: 2,
    title: '2. Variables, Data Types, Operators',
    description:
      'Declare strongly typed variables and constants, master Java primitives and non-primitives, convert types safely, and apply Java operators.',
    level: 'Beginner',
    topics: [
      {
        id: 'jvg-02-01',
        section: '2.1',
        title: '2.1 Java Variables',
        summary:
          'Declare typed variables (String, int, float, char, boolean), reassign values, and lock constants with final.',
        notes: [
          'Every Java variable must be declared with a type: type name = value;.',
          'You can declare a variable first and assign a value later, or overwrite its value unless marked final.',
          'Use final (by convention with UPPER_CASE names like final int DAYS = 7) to define unchangeable constants.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    String name = "John";
    int myNum = 15;
    float myFloat = 5.99f;
    char myLetter = 'D';
    boolean myBool = true;
    int x; x = 10;              // declare first, assign later
    x = 20;                     // overwrite
    final int DAYS = 7;         // constant: cannot be changed (use UPPER_CASE)
    System.out.println(name + " " + myNum + " " + myFloat + " " + myLetter + " " + myBool + " " + x + " " + DAYS);
  }
}`,
        codeCaption: 'Declaring variables, overwriting values, and defining final constants.',
      },
      {
        id: 'jvg-02-02',
        section: '2.2',
        title: '2.2 Print, Multiple Variables, Identifiers',
        summary:
          'Combine variables in print statements, declare multiple variables together, and follow Java identifier and camelCase rules.',
        notes: [
          'The + operator concatenates Strings with other values and adds numeric variables.',
          'Declare multiple variables of the same type in one line (int p = 1, q = 2, r = 3;) or assign one value to many (x = y = z = 50;).',
          'Identifiers may contain letters, digits, _ and $, must start with a letter, _ or $, are case-sensitive, cannot use reserved words, and follow camelCase by convention.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    String name = "John";
    System.out.println("Hello " + name);      // + joins text
    int a = 5, b = 6;
    System.out.println(a + b);                // 11
    int x, y, z; x = y = z = 50;              // same value to many
    int p = 1, q = 2, r = 3;                  // many in one line
    int minutesPerHour = 60;                  // camelCase is the convention
    int studentAge = 20;
    // Real-life: store an item, price and total
    int items = 5; double price = 9.99; double total = items * price;
    System.out.println("Total: " + total);
  }
}`,
        codeCaption: 'Combining variables, multi-variable declarations, and real-world totals.',
      },
      {
        id: 'jvg-02-03',
        section: '2.3',
        title: '2.3 Java Data Types',
        summary:
          'Compare all 8 primitive types (byte, short, int, long, float, double, boolean, char), non-primitives, wrappers, and Java 10+ var.',
        notes: [
          'Java has 8 primitive types: byte (1B: -128..127), short (2B: -32,768..32,767), int (4B: ~-2.1B..2.1B), long (8B, end with L), float (4B, end with f), double (8B, default decimal), boolean (true/false), and char (2B, single character or ASCII value).',
          'Non-primitive (reference) types include String, Arrays, Classes, Interfaces, and wrapper objects (like Integer) and start with a capital letter with built-in methods.',
          'Since Java 10, var lets the compiler infer local variable types automatically from the initializer.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    byte b = 100; short s = 5000; int i = 100000;
    long big = 15000000000L;                  // L suffix
    float f = 5.75f; double d = 19.99d;       // f / d suffix
    double sci = 12E4;                        // scientific notation
    boolean isJavaFun = true, isFishTasty = false;
    char grade = 'B'; char a65 = 65;          // 65 -> 'A'
    String text = "Hello";                    // non-primitive (capital S), has methods
    Integer boxed = 5;                        // wrapper object
    // var keyword (Java 10+): compiler infers the type
    var number = 10; var msg = "Hi";
    System.out.println(b + " " + s + " " + i + " " + big + " " + f + " " + d + " " + sci);
    System.out.println(isJavaFun + " " + isFishTasty + " " + grade + " " + a65 + " " + text + " " + boxed + " " + number + " " + msg);
  }
}`,
        codeCaption: 'Java primitive types, wrappers, scientific notation, and var inference.',
      },
      {
        id: 'jvg-02-04',
        section: '2.4',
        title: '2.4 Type Casting',
        summary:
          'Convert between numeric types via automatic widening or manual narrowing casts, and parse between numbers and Strings.',
        notes: [
          'Widening casting is automatic from smaller to larger types: byte -> short -> char -> int -> long -> float -> double.',
          'Narrowing casting is manual by placing the target type in parentheses like (int) d and may truncate decimals or lose precision.',
          'Convert between numbers and Strings using String.valueOf(), Integer.parseInt(), and Double.parseDouble().',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    int myInt = 9;
    double myDouble = myInt;                  // widening: 9.0
    double d = 9.78;
    int n = (int) d;                          // narrowing: 9 (decimals cut off)
    int maxScore = 500, userScore = 423;
    double pct = (double) userScore / maxScore * 100; // 84.6
    String s = String.valueOf(10);            // int -> String
    int parsed = Integer.parseInt("123");     // String -> int
    double pd = Double.parseDouble("3.14");
    System.out.println(myDouble + " " + n + " " + pct + " " + s + " " + parsed + " " + pd);
  }
}`,
        codeCaption: 'Widening, narrowing, percentage calculation, and String-number parsing.',
      },
      {
        id: 'jvg-02-05',
        section: '2.5',
        title: '2.5 Java Operators',
        summary:
          'Use Arithmetic, Assignment, Comparison, Logical, and Bitwise operators while respecting operator precedence.',
        notes: [
          'Arithmetic (+ - * / % ++ --), Assignment (= += -= *= /= %= &= |= ^= >>= <<=), Comparison (== != > < >= <=), Logical (&& || !), and Bitwise (& | ^ ~ << >> >>>).',
          'Integer division (10 / 3 -> 3) discards the fractional part; include a floating-point operand (10 / 3.0) for decimal division.',
          'Precedence order: () -> ++ -- ! -> * / % -> + - -> < > <= >= -> == != -> && -> || -> =.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    int x = 10, y = 3;
    System.out.println(x + y);                // 13
    System.out.println(x / y);                // 3 (int division cuts decimals)
    System.out.println(x % y);                // 1 (remainder)
    System.out.println(10 / 3.0);             // 3.3333333333333335
    x++; ++x; x--;                            // increment / decrement
    x += 5; x *= 2;                           // assignment shortcuts
    System.out.println(x == y);               // false
    System.out.println(x > 3 && x < 100);     // true (AND)
    System.out.println(x > 3 || x < 2);       // true (OR)
    System.out.println(!(x > 3));             // false (NOT)
    System.out.println(2 + 3 * 4);            // 14
  }
}`,
        codeCaption: 'Java operator groups, integer vs decimal division, and precedence.',
      },
    ],
  },
  {
    id: 'jvg-ch-03',
    number: 3,
    title: '3. Strings and Math',
    description:
      'Manipulate immutable Strings, build text efficiently with StringBuilder, compute with Java Math, and evaluate Boolean expressions.',
    level: 'Beginner',
    topics: [
      {
        id: 'jvg-03-01',
        section: '3.1',
        title: '3.1 Java Strings',
        summary:
          'Work with immutable String objects and essential methods including length, substring, replace, split, join, and equals.',
        notes: [
          'A Java String is an immutable object — every method returns a new String rather than modifying the original.',
          'Always compare String content using .equals() or .equalsIgnoreCase(), never == (which compares object references).',
          'Key methods: length(), toUpperCase(), toLowerCase(), indexOf(), charAt(), substring(), replace(), contains(), trim(), compareTo(), split(), String.join(), and isEmpty().',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    String txt = "Hello World";
    System.out.println(txt.length());                 // 11
    System.out.println(txt.toUpperCase());            // HELLO WORLD
    System.out.println(txt.toLowerCase());
    System.out.println(txt.indexOf("World"));         // 6
    System.out.println(txt.charAt(0));                // H
    System.out.println(txt.substring(6));             // World
    System.out.println(txt.substring(0, 5));          // Hello
    System.out.println(txt.replace("World", "Java"));
    System.out.println(txt.contains("lo"));           // true
    System.out.println(" hi ".trim());                // hi
    System.out.println(txt.equals("Hello World"));    // true
    System.out.println("a".equalsIgnoreCase("A"));    // true
    System.out.println("b".compareTo("a"));           // 1
    String[] parts = "a,b,c".split(",");              // [a, b, c]
    System.out.println(String.join("-", parts));      // a-b-c
    System.out.println("".isEmpty());                 // true
  }
}`,
        codeCaption: 'Essential Java String inspection, transformation, and comparison methods.',
      },
      {
        id: 'jvg-03-02',
        section: '3.2',
        title: '3.2 Concatenation, Numbers and Strings, Special Characters',
        summary:
          'Join Strings with + and concat(), handle number-to-string coercion, escape special characters, and format text cleanly.',
        notes: [
          'Adding two numbers computes a sum (10 + 20 -> 30), while adding a String and a number concatenates text ("10" + 20 -> "1020").',
          'Escape special characters inside quotes using \\", \\\', \\\\, \\n (newline), \\r (carriage return), \\t (tab), and \\b (backspace).',
          'Use String.format() for formatted templates and Java 15+ triple-quoted text blocks (""") for multi-line strings.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    String first = "John", last = "Doe";
    System.out.println(first + " " + last);           // John Doe
    System.out.println(first.concat(last));           // JohnDoe
    System.out.println(10 + 20);                      // 30 (numbers add)
    System.out.println("10" + "20");                  // 1020 (text joins)
    System.out.println("10" + 20);                    // 1020 (number becomes text)
    String txt = "We are the so-called \\"Vikings\\" from the north.";
    String path = "C:\\\\Users"; String sq = "It\\'s";
    String f = String.format("%s is %d years", "Nani", 20);
    System.out.println(txt);
    System.out.println(path + " | " + sq + " | " + f);
  }
}`,
        codeCaption: 'Concatenation rules, escape characters, and String.format().',
      },
      {
        id: 'jvg-03-03',
        section: '3.3',
        title: '3.3 StringBuilder',
        summary:
          'Build and mutate text efficiently in place using StringBuilder instead of creating repeated String objects.',
        notes: [
          'Because String is immutable, repeated + concatenation inside loops allocates many temporary objects.',
          'StringBuilder mutates characters in place via append(), insert(), replace(), delete(), reverse(), and setCharAt().',
          'Call toString() when finished to produce the final immutable String.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    StringBuilder sb = new StringBuilder("Hello");
    sb.append(" World").append("!");          // Hello World!
    sb.insert(5, ",");                        // Hello, World!
    sb.replace(0, 5, "Hi");                   // Hi, World!
    sb.delete(2, 3);                          // Hi World!
    sb.reverse();                             // !dlroW iH
    sb.setCharAt(0, '?');
    System.out.println(sb.toString() + " length=" + sb.length());
  }
}`,
        codeCaption: 'Chaining in-place mutations with StringBuilder.',
      },
      {
        id: 'jvg-03-04',
        section: '3.4',
        title: '3.4 Java Math',
        summary:
          'Perform numeric, rounding, trigonometric, logarithmic, and random calculations with java.lang.Math.',
        notes: [
          'Math provides max, min, sqrt, abs, pow, round, ceil, floor, and cbrt without requiring any import.',
          'Generate an integer in 0..100 with (int)(Math.random() * 101).',
          'Constants Math.PI and Math.E pair with sin, log, log10, floorMod, hypot, toRadians, and overflow-safe addExact.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    System.out.println(Math.max(5, 10));      // 10
    System.out.println(Math.min(5, 10));      // 5
    System.out.println(Math.sqrt(64));        // 8.0
    System.out.println(Math.abs(-4.7));       // 4.7
    System.out.println(Math.pow(2, 3));       // 8.0
    System.out.println(Math.round(2.6));      // 3
    System.out.println(Math.ceil(4.1));       // 5.0
    System.out.println(Math.floor(4.9));      // 4.0
    System.out.println(Math.cbrt(27));        // 3.0
    int r = (int)(Math.random() * 101);       // random 0..100
    System.out.println("random=" + r + " hypot=" + Math.hypot(3, 4));
  }
}`,
        codeCaption: 'Common Math operations, rounding methods, and random integers.',
      },
      {
        id: 'jvg-03-05',
        section: '3.5',
        title: '3.5 Java Booleans',
        summary:
          'Store true/false values and evaluate comparison and logical expressions that drive program decisions.',
        notes: [
          'The boolean primitive stores only true or false.',
          'Comparison expressions like x > y, x == 10, and 20 >= 18 evaluate directly to boolean values.',
          'Combine conditions with && (AND), || (OR), and ! (NOT) for real-life checks such as age eligibility.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    boolean isJavaFun = true, isFishTasty = false;
    System.out.println(isJavaFun);            // true
    System.out.println(10 > 9);               // true (expression)
    int x = 10, y = 9;
    System.out.println(x > y);                // true
    System.out.println(x == 10 && y < 20);    // true
    boolean canVote = 20 >= 18;               // real-life: age check
    System.out.println("canVote=" + canVote + " tasty=" + isFishTasty);
  }
}`,
        codeCaption: 'Boolean variables, comparison expressions, and age-check logic.',
      },
    ],
  },
  {
    id: 'jvg-ch-04',
    number: 4,
    title: '4. Control Flow',
    description:
      'Steer execution with if/else, ternary expressions, switch statements and expressions, while/for/for-each loops, break/continue, and arrays.',
    level: 'Beginner',
    topics: [
      {
        id: 'jvg-04-01',
        section: '4.1',
        title: '4.1 If, Else, Else If, Short Hand, Nested',
        summary:
          'Branch code execution with if / else if / else, ternary expressions, nested checks, and compound logical conditions.',
        notes: [
          'Use if, else if, and else to evaluate mutually exclusive branches from top to bottom.',
          'The ternary operator (condition) ? exprTrue : exprFalse provides a concise single-expression conditional.',
          'Combine conditions with && and || or nest if blocks for dependent checks such as age and ID verification.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    int time = 22;
    if (time < 10) {
      System.out.println("Good morning.");
    } else if (time < 20) {
      System.out.println("Good day.");
    } else {
      System.out.println("Good evening.");    // printed
    }
    String result = (time < 18) ? "Good day." : "Good evening.";
    System.out.println(result);
    int age = 20; boolean hasId = true;
    if (age >= 18) { if (hasId) System.out.println("Entry allowed"); }
    int score = 85;
    if (score >= 90) System.out.println("A"); else if (score >= 80) System.out.println("B");
  }
}`,
        codeCaption: 'Conditional branching, ternary operator, nested if, and grade evaluation.',
      },
      {
        id: 'jvg-04-02',
        section: '4.2',
        title: '4.2 Java Switch',
        summary:
          'Select among multiple discrete cases using classic switch/case/break/default and modern Java 14+ arrow switch expressions.',
        notes: [
          'Classic switch compares a value against case labels; break prevents fall-through into the next case, and default handles unmatched values.',
          'Multiple case labels can be grouped together (case 6: case 7:) to share one action.',
          'Java 14+ arrow switch expressions (case 1, 7 -> "Weekend";) return values directly with no fall-through.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    int day = 4;
    switch (day) {
      case 1: System.out.println("Monday"); break;
      case 4: System.out.println("Thursday"); break;
      case 6: case 7: System.out.println("Weekend"); break; // grouped cases
      default: System.out.println("Looking forward to the weekend");
    }
    String name = switch (day) {              // switch expression
      case 1, 7 -> "Weekend";
      case 2, 3, 4, 5, 6 -> "Weekday";
      default -> "Unknown";
    };
    System.out.println(name);
  }
}`,
        codeCaption: 'Classic switch statements and modern arrow switch expressions.',
      },
      {
        id: 'jvg-04-03',
        section: '4.3',
        title: '4.3 While and Do/While Loops',
        summary:
          'Repeat code while a condition remains true, and contrast pre-check while loops with post-check do/while loops.',
        notes: [
          'A while loop evaluates its condition before entering the body, so it runs zero times if the condition is initially false.',
          'A do/while loop runs its body first and checks the condition afterward, guaranteeing at least one execution.',
          'Always update the loop variable inside the loop body to avoid infinite loops.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    int i = 0;
    while (i < 5) { System.out.println(i); i++; }       // checks first

    int j = 0;
    do { System.out.println(j); j++; } while (j < 5);   // runs at least once

    // Real-life: countdown
    int countdown = 3;
    while (countdown > 0) { System.out.println(countdown); countdown--; }
    System.out.println("Happy New Year!!");
  }
}`,
        codeCaption: 'Pre-test while loops, post-test do/while loops, and a countdown.',
      },
      {
        id: 'jvg-04-04',
        section: '4.4',
        title: '4.4 For Loop, Nested, For-Each',
        summary:
          'Iterate with counted for loops, nested 2D loops, and enhanced for-each loops over arrays and collections.',
        notes: [
          'A for loop combines initialization, condition, and update in one header: for (int i = 0; i < 5; i++).',
          'Nested for loops run the entire inner loop for each step of the outer loop.',
          'The enhanced for-each loop (for (String car : cars)) cleanly reads every element without managing an index.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    for (int i = 0; i < 5; i++) { System.out.println(i); }
    for (int i = 0; i <= 10; i = i + 2) System.out.println(i); // even numbers
    for (int i = 1; i <= 2; i++) {                             // nested loops
      for (int j = 1; j <= 3; j++) System.out.println(i + " " + j);
    }
    String[] cars = {"Volvo", "BMW", "Ford"};
    for (String car : cars) System.out.println(car);           // for-each
    int sum = 0; for (int n = 1; n <= 5; n++) sum += n;        // sum 1..5 = 15
    System.out.println("sum = " + sum);
  }
}`,
        codeCaption: 'Standard for loops, nested iteration, for-each traversal, and accumulation.',
      },
      {
        id: 'jvg-04-05',
        section: '4.5',
        title: '4.5 Break and Continue',
        summary:
          'Exit loops early with break, skip individual iterations with continue, and exit nested loops using labeled breaks.',
        notes: [
          'break terminates the enclosing loop (or switch) immediately.',
          'continue skips the rest of the current iteration and jumps straight to the next iteration check.',
          'A labeled break (break outer;) exits directly out of a named outer loop from inside a nested loop.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    for (int i = 0; i < 10; i++) {
      if (i == 4) break;                      // leave the loop
      System.out.println("break: " + i);      // 0 1 2 3
    }
    for (int i = 0; i < 6; i++) {
      if (i == 4) continue;                   // skip this iteration
      System.out.println("cont: " + i);
    }
    outer: for (int i = 0; i < 3; i++)        // labeled break
      for (int j = 0; j < 3; j++) { if (j == 1) break outer; }
  }
}`,
        codeCaption: 'Using break, continue, and labeled break to control loop execution.',
      },
      {
        id: 'jvg-04-06',
        section: '4.6',
        title: '4.6 Java Arrays',
        summary:
          'Store fixed-size homogeneous sequences, traverse 1D and 2D arrays, and use java.util.Arrays helpers.',
        notes: [
          'Arrays hold fixed-size collections of a single type; indices start at 0 and .length returns the element count.',
          'Multidimensional arrays (int[][] grid) represent rows and columns accessed via grid[row][col].',
          'java.util.Arrays offers sort(), fill(), toString(), copyOf(), and equals() for common array tasks.',
        ],
        code: `import java.util.Arrays;

public class Main {
  public static void main(String[] args) {
    String[] cars = {"Volvo", "BMW", "Ford"};
    int[] myNum = {10, 20, 30, 40};
    int[] nums = new int[5];                  // 5 zeros
    cars[0] = "Opel";                         // change an element
    System.out.println(cars[0] + " " + cars.length);
    int[][] grid = { {1, 2, 3}, {4, 5, 6} };  // multidimensional
    System.out.println(grid[1][2]);           // 6
    Arrays.sort(myNum); Arrays.fill(nums, 7);
    int total = 0, max = myNum[0];
    for (int n : myNum) { total += n; if (n > max) max = n; }
    System.out.println("avg = " + (double) total / myNum.length + " max = " + max);
  }
}`,
        codeCaption: '1D and 2D arrays, Arrays utility methods, and computing average and maximum.',
      },
    ],
  },
  {
    id: 'jvg-ch-05',
    number: 5,
    title: '5. Methods',
    description:
      'Organize reusable logic into methods with typed parameters, return values, varargs, overloading, lexical scope, and recursion.',
    level: 'Beginner',
    topics: [
      {
        id: 'jvg-05-01',
        section: '5.1',
        title: '5.1 Java Methods, Parameters, Return Values',
        summary:
          'Define static and returning methods, pass parameters and varargs, and call methods cleanly from main().',
        notes: [
          'A method is declared inside a class as: modifier returnType name(params) { }.',
          'void indicates no return value; static means the method belongs to the class and can be called without creating an object.',
          'Varargs (int... nums) lets a method accept zero or more arguments of the same type as an array.',
        ],
        code: `public class Main {
  static void myMethod() { System.out.println("I just got executed!"); }
  static void greet(String name, int age) {   // parameters
    System.out.println(name + " is " + age);
  }
  static int plus(int x, int y) { return x + y; }  // return value
  static double avg(int... nums) {                 // varargs
    int s = 0; for (int n : nums) s += n; return (double) s / nums.length;
  }
  public static void main(String[] args) {
    myMethod(); myMethod();
    greet("Liam", 5);
    int z = plus(5, 3); System.out.println(z);     // 8
    System.out.println(avg(1, 2, 3, 4));           // 2.5
  }
}`,
        codeCaption: 'Defining void methods, parameterized methods, return values, and varargs.',
      },
      {
        id: 'jvg-05-02',
        section: '5.2',
        title: '5.2 Method Overloading',
        summary:
          'Define multiple methods with the same name but distinct parameter counts or types so Java picks the right overload at compile time.',
        notes: [
          'Method overloading lets related operations share a clear name like plusMethod while handling int and double inputs separately.',
          'Overloaded methods must differ in the number or types of parameters; differing only by return type is not enough.',
        ],
        code: `public class Main {
  static int plusMethod(int x, int y) { return x + y; }
  static double plusMethod(double x, double y) { return x + y; }

  public static void main(String[] args) {
    System.out.println(plusMethod(8, 5));         // 13
    System.out.println(plusMethod(4.3, 6.26));    // 10.56
  }
}`,
        codeCaption: 'Overloading plusMethod for both int and double parameters.',
      },
      {
        id: 'jvg-05-03',
        section: '5.3',
        title: '5.3 Java Scope and Recursion',
        summary:
          'Understand method, block, and loop variable scope, and solve self-similar problems using recursion with a clear base case.',
        notes: [
          'Method-scope variables are usable after declaration inside the method; block-scope and loop variables exist only inside their enclosing { }.',
          'Recursion occurs when a method calls itself on a smaller subproblem (such as sum(k) or fact(n)).',
          'Every recursive method must include a terminating base case; otherwise infinite recursion triggers StackOverflowError.',
        ],
        code: `public class Main {
  static int sum(int k) { return (k > 0) ? k + sum(k - 1) : 0; }      // recursion
  static int fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }     // 5! = 120

  public static void main(String[] args) {
    int x = 100;                              // method scope
    { int y = 50; System.out.println(x + y); } // block scope
    for (int i = 0; i < 3; i++) { }           // i only exists inside the loop
    System.out.println("sum(10)=" + sum(10) + " fact(5)=" + fact(5));
  }
}`,
        codeCaption: 'Method/block/loop scope and recursive sum and factorial functions.',
      },
    ],
  },
  {
    id: 'jvg-ch-06',
    number: 6,
    title: '6. Object-Oriented Programming',
    description:
      'Design modular Java software with classes, objects, constructors, this, modifiers, encapsulation, packages, inheritance, polymorphism, interfaces, enums, Scanner, and java.time.',
    level: 'Intermediate',
    topics: [
      {
        id: 'jvg-06-01',
        section: '6.1',
        title: '6.1 Java OOP, Classes and Objects',
        summary:
          'Model real-world entities with classes as blueprints and create independent object instances using new.',
        notes: [
          'OOP structures code around objects combining data (attributes/fields) and behavior (methods) for clarity and DRY reuse.',
          'A class is the template; each object created with new has its own independent copy of instance attributes.',
          'Mark fields final when they should never be modified after initialization.',
        ],
        code: `public class Main {
  int x = 5;                                  // class attribute (field)
  public static void main(String[] args) {
    Main myObj = new Main();                  // create object
    System.out.println(myObj.x);              // 5
    myObj.x = 25;                             // modify attribute
    Main a = new Main(), b = new Main();      // many objects, separate data
    final int K = 3;                          // final: cannot be modified
    System.out.println(myObj.x + " " + a.x + " " + b.x + " " + K);
  }
}`,
        codeCaption: 'Creating objects with new and updating instance attributes.',
      },
      {
        id: 'jvg-06-02',
        section: '6.2',
        title: '6.2 Class Attributes, Methods, static vs public',
        summary:
          'Distinguish static class-level methods from public instance methods and invoke methods across classes.',
        notes: [
          'A static method belongs to the class and can be called directly without instantiating an object.',
          'An instance (non-static public) method requires an object reference (m.myPublicMethod()) to execute.',
          'Separate domain classes (like Car with speed and fullThrottle()) organize attributes and behaviors cleanly.',
        ],
        code: `public class Main {
  static void myStaticMethod() { System.out.println("Static: no object needed"); }
  public void myPublicMethod() { System.out.println("Public: needs an object"); }

  public static void main(String[] args) {
    myStaticMethod();
    Main m = new Main();
    m.myPublicMethod();
  }
}`,
        codeCaption: 'Comparing static methods and instance methods.',
      },
      {
        id: 'jvg-06-03',
        section: '6.3',
        title: '6.3 Constructors',
        summary:
          'Initialize new objects automatically with no-argument and parameterized constructors, including constructor overloading.',
        notes: [
          'A constructor has the exact same name as its class and has no return type (not even void).',
          'If you write no constructors, Java supplies a default no-argument constructor automatically.',
          'You can overload constructors with different parameter lists to support flexible object creation.',
        ],
        code: `public class Main {
  int modelYear; String modelName;
  public Main() { modelYear = 2000; modelName = "Unknown"; }               // no-arg
  public Main(int year, String name) { modelYear = year; modelName = name; } // with params

  public static void main(String[] args) {
    Main a = new Main();
    Main b = new Main(1969, "Mustang");
    System.out.println(a.modelYear + " " + a.modelName);
    System.out.println(b.modelYear + " " + b.modelName); // 1969 Mustang
  }
}`,
        codeCaption: 'Overloaded no-arg and parameterized constructors.',
      },
      {
        id: 'jvg-06-04',
        section: '6.4',
        title: '6.4 The this Keyword',
        summary:
          'Use this to disambiguate instance fields from parameters, return the current object, and chain constructors.',
        notes: [
          'this.x = x distinguishes the instance field x from a constructor or method parameter of the same name.',
          'Returning this enables fluent method chaining on the current object.',
          'this(10) inside one constructor delegates initialization to another overloaded constructor in the same class.',
        ],
        code: `public class Main {
  int x;
  public Main(int x) { this.x = x; }          // this.x = field, x = parameter
  Main self() { return this; }                // return current object
  Main() { this(10); }                        // call another constructor

  public static void main(String[] args) {
    Main a = new Main();
    Main b = new Main(42);
    System.out.println(a.self().x + " " + b.x);
  }
}`,
        codeCaption: 'Disambiguating fields, returning this, and constructor chaining.',
      },
      {
        id: 'jvg-06-05',
        section: '6.5',
        title: '6.5 Java Modifiers',
        summary:
          'Control visibility with access modifiers (public, protected, default, private) and behavior with non-access modifiers (final, static, abstract, transient, synchronized, volatile).',
        notes: [
          'Access modifiers: public (everywhere), protected (same package + subclasses), default/none (same package only), private (only inside its own class).',
          'Non-access modifiers: final (cannot change/override/inherit), static (belongs to class), abstract (cannot instantiate / bodyless method), transient (skip serialization), synchronized (one thread at a time), volatile (always read from main memory).',
        ],
        code: `public class Main {
  final int x = 10;                           // final attribute
  static int count = 0;                       // shared by all objects
  public int pub = 1; protected int prot = 2; int def = 3; private int priv = 4;

  public static void main(String[] args) {
    Main m = new Main();
    count++;
    System.out.println("x=" + m.x + " count=" + count + " priv=" + m.priv);
  }
}`,
        codeCaption: 'Using access and non-access modifiers on class fields.',
      },
      {
        id: 'jvg-06-06',
        section: '6.6',
        title: '6.6 Encapsulation (getters and setters)',
        summary:
          'Protect internal state by making fields private and exposing controlled public getter and setter methods with validation.',
        notes: [
          'Encapsulation hides sensitive fields with private so external code cannot mutate them into invalid states.',
          'Expose read access via getField() and validated write access via setField(newValue).',
          'Accessing a private field directly from another class produces a compile-time error.',
        ],
        code: `public class Main {
  private String name;                        // hidden
  public String getName() { return name; }    // getter
  public void setName(String newName) {       // setter with validation
    if (newName != null && !newName.isEmpty()) this.name = newName;
  }

  public static void main(String[] args) {
    Main p = new Main();
    p.setName("John");
    System.out.println(p.getName());
  }
}`,
        codeCaption: 'Encapsulating a private field with getter and validated setter.',
      },
      {
        id: 'jvg-06-07',
        section: '6.7',
        title: '6.7 Packages and API',
        summary:
          'Import built-in Java API classes and packages and organize your own classes into named packages.',
        notes: [
          'Import a single class (import java.util.Scanner;) or an entire package (import java.util.*;).',
          'Declare user-defined packages with package mypack; as the first line of the file, compile with javac -d ., and run via java mypack.MyPackageClass.',
          'Core built-in API packages include java.lang (auto-imported), java.util, java.io, java.time, and java.nio.',
        ],
        code: `import java.util.Scanner;                     // import one class
import java.util.*;                           // import whole package
// package mypack;                            // user-defined package (first line of file)
// Compile into a package: javac -d . MyPackageClass.java
// Run:                    java mypack.MyPackageClass
// Built-in API packages: java.lang (auto), java.util, java.io, java.time, java.nio ...

public class Main {
  public static void main(String[] args) {
    System.out.println("java.util.List ready via built-in Java API");
  }
}`,
        codeCaption: 'Importing built-in API packages and organizing user-defined packages.',
      },
      {
        id: 'jvg-06-08',
        section: '6.8',
        title: '6.8 Inheritance and the super Keyword',
        summary:
          'Reuse and extend parent class fields and methods with extends, invoke parent constructors and methods via super, and block inheritance with final.',
        notes: [
          'A subclass inherits fields and methods from a superclass using extends (an IS-A relationship); Java supports single class inheritance.',
          'Use super() to call the parent constructor and super.method() to invoke an overridden parent method.',
          'Marking a class final prevents any other class from extending it.',
        ],
        code: `class Vehicle {
  protected String brand = "Ford";
  public void honk() { System.out.println("Tuut, tuut!"); }
}

public class Main extends Vehicle {
  private String modelName = "Mustang";
  Main() { super(); }                         // parent constructor
  public void honk() { super.honk(); System.out.println("(car)"); } // override + super

  public static void main(String[] args) {
    Main myCar = new Main();
    myCar.honk();
    System.out.println(myCar.brand + " " + myCar.modelName);
  }
}`,
        codeCaption: 'Extending a superclass and delegating with super() and super.honk().',
      },
      {
        id: 'jvg-06-09',
        section: '6.9',
        title: '6.9 Polymorphism',
        summary:
          'Override parent methods in subclasses so a parent reference dispatches the right subclass implementation at runtime.',
        notes: [
          'Polymorphism ("many forms") lets a parent reference (Animal) hold child instances (Pig, Dog) and invoke the overridden method dynamically at runtime.',
          'Annotate overridden methods with @Override so the compiler verifies the signature.',
          'Java pattern matching with instanceof (if (a1 instanceof Pig p)) safely narrows types when needed.',
        ],
        code: `class Animal { public void animalSound() { System.out.println("The animal makes a sound"); } }
class Pig extends Animal { @Override public void animalSound() { System.out.println("The pig says: wee wee"); } }
class Dog extends Animal { @Override public void animalSound() { System.out.println("The dog says: bow wow"); } }

public class Main {
  public static void main(String[] args) {
    Animal[] zoo = { new Pig(), new Dog() };
    for (Animal a : zoo) a.animalSound();
  }
}`,
        codeCaption: 'Runtime polymorphism over an array of Animal subclass objects.',
      },
      {
        id: 'jvg-06-10',
        section: '6.10',
        title: '6.10 Inner Classes',
        summary:
          'Nest helper classes inside an outer class using member inner classes (which access outer fields) and static nested classes.',
        notes: [
          'A non-static inner class (class InnerClass) can directly access fields and methods of its enclosing outer instance.',
          'Instantiate a member inner class from an outer instance via outer.new InnerClass().',
          'A static nested class (static class StaticNested) does not require an instance of the outer class.',
        ],
        code: `class OuterClass {
  int x = 10;
  class InnerClass { int y = 5; int sum() { return x + y; } } // can use outer members
  static class StaticNested { int z = 1; }                    // no outer object needed
}

public class Main {
  public static void main(String[] args) {
    OuterClass outer = new OuterClass();
    OuterClass.InnerClass in = outer.new InnerClass();
    OuterClass.StaticNested sn = new OuterClass.StaticNested();
    System.out.println("sum=" + in.sum() + " z=" + sn.z);     // 15, 1
  }
}`,
        codeCaption: 'Accessing outer members from an inner class and instantiating a static nested class.',
      },
      {
        id: 'jvg-06-11',
        section: '6.11',
        title: '6.11 Abstraction, Interface, Anonymous, Enum',
        summary:
          'Define contracts with abstract classes and interfaces, create one-off anonymous classes, and model fixed constant sets with enums.',
        notes: [
          'An abstract class cannot be instantiated directly and may mix abstract (bodyless) methods with normal concrete methods.',
          'An interface defines a contract implemented via implements; a class can implement multiple interfaces, and interfaces can include default and static methods.',
          'An enum represents a fixed set of named constants (with values(), ordinal(), name(), valueOf(), and optional fields/constructors).',
        ],
        code: `abstract class Animal {
  public abstract void animalSound();
  public void sleep() { System.out.println("Zzz"); }
}
interface Runner { void run(); }
enum Level { LOW, MEDIUM, HIGH }
enum Size {
  SMALL("S"), LARGE("L");
  private final String code;
  Size(String code) { this.code = code; }
  public String getCode() { return code; }
}

public class Main {
  public static void main(String[] args) {
    Animal a = new Animal() { public void animalSound() { System.out.println("anon sound"); } };
    a.animalSound(); a.sleep();
    for (Level l : Level.values()) System.out.println(l);
    System.out.println(Size.LARGE.getCode());
  }
}`,
        codeCaption: 'Abstract classes, interfaces, anonymous subclasses, and enums with constructors.',
      },
      {
        id: 'jvg-06-12',
        section: '6.12',
        title: '6.12 User Input and Date',
        summary:
          'Read typed console input with java.util.Scanner and format or manipulate dates and times with java.time.',
        notes: [
          'Scanner reads user input via nextLine(), nextInt(), nextDouble(), nextBoolean(), nextLong(), and next() — close it when done.',
          'java.time provides LocalDate, LocalTime, LocalDateTime, and DateTimeFormatter.ofPattern() for immutable date/time operations.',
          'Use LocalDate.of(), plusDays(), getDayOfWeek(), isLeapYear(), and LocalDate.parse() for calendar calculations.',
        ],
        code: `import java.time.*;
import java.time.format.DateTimeFormatter;

public class Main {
  public static void main(String[] args) {
    // Scanner sc = new Scanner(System.in); String name = sc.nextLine(); sc.close();
    LocalDate d = LocalDate.now();            // e.g. 2026-12-14
    LocalTime t = LocalTime.now();
    LocalDateTime dt = LocalDateTime.now();
    DateTimeFormatter f = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss");
    System.out.println("Formatted: " + dt.format(f));
    System.out.println("Next week: " + LocalDate.of(2026, 12, 31).plusDays(7));
    System.out.println("Day: " + d.getDayOfWeek() + " Leap: " + d.isLeapYear() + " Time: " + t);
  }
}`,
        codeCaption: 'Working with LocalDate, LocalTime, LocalDateTime, and DateTimeFormatter.',
      },
    ],
  },
  {
    id: 'jvg-ch-07',
    number: 7,
    title: '7. Errors, Debugging, Exceptions',
    description:
      'Diagnose compile-time, runtime, and logical bugs, handle exceptions cleanly with try/catch/finally and try-with-resources, and apply structured problem solving.',
    level: 'Intermediate',
    topics: [
      {
        id: 'jvg-07-01',
        section: '7.1',
        title: '7.1 Java Errors and Debugging',
        summary:
          'Distinguish compile-time, runtime, and logical errors and debug systematically using trace prints, stack traces, and breakpoints.',
        notes: [
          'Compile-time errors (missing semicolons, mismatched types) stop compilation before the program runs.',
          'Runtime exceptions (like divide by zero -> ArithmeticException) crash execution while running.',
          'Logical errors compile and run without crashing but produce incorrect results (e.g. a + b / 2 instead of (a + b) / 2); trace values with System.out.println or an IDE debugger.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    // Compile-time: int x = "hello";   -> incompatible types
    // Runtime:      int y = 5 / 0;     -> ArithmeticException: / by zero
    double a = 10, b = 20;
    double wrongAvg = a + b / 2;        // 20.0 (logical bug)
    double rightAvg = (a + b) / 2;      // 15.0 (fixed)
    System.out.println("DEBUG wrong=" + wrongAvg + " right=" + rightAvg);
  }
}`,
        codeCaption: 'Identifying compile-time, runtime, and logical errors with debug tracing.',
      },
      {
        id: 'jvg-07-02',
        section: '7.2',
        title: '7.2 Exceptions: try, catch, finally, throw, throws',
        summary:
          'Handle runtime failures safely with try/catch/finally, raise custom errors with throw, and declare checked exceptions with throws.',
        notes: [
          'Wrap risky code in try, recover inside catch, and put guaranteed cleanup in finally (which always executes).',
          'Use throw new ExceptionType("message") to raise an exception explicitly, and throws in a method signature to declare checked exceptions.',
          'Create custom exceptions by extending Exception and calling super(message).',
        ],
        code: `public class Main {
  static void checkAge(int age) {
    if (age < 18) throw new ArithmeticException("Access denied - You must be at least 18");
  }

  public static void main(String[] args) {
    try {
      int[] myNumbers = {1, 2, 3};
      System.out.println(myNumbers[10]);      // ArrayIndexOutOfBoundsException
    } catch (Exception e) {
      System.out.println("Something went wrong: " + e.getMessage());
    } finally {
      System.out.println("The 'try catch' is finished."); // always runs
    }
  }
}`,
        codeCaption: 'Handling array bounds errors with try/catch/finally and validating with throw.',
      },
      {
        id: 'jvg-07-03',
        section: '7.3',
        title: '7.3 Multiple Exceptions and try-with-resources',
        summary:
          'Catch specific exceptions before general ones, combine handlers with multi-catch (|), and auto-close resources with try-with-resources.',
        notes: [
          'Order catch blocks from most specific to most general — catch (Exception e) must always come last.',
          'Multi-catch (catch (NumberFormatException | ArithmeticException e)) handles unrelated exception types cleanly in one block.',
          'try-with-resources automatically closes AutoCloseable objects like Scanner or FileReader when the block exits.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    try {
      String s = null;
      System.out.println(s.length());
      Integer.parseInt("abc");
    } catch (NullPointerException e) {
      System.out.println("null!");
    } catch (NumberFormatException | ArithmeticException e) {
      System.out.println("bad number");       // multi-catch
    } catch (Exception e) {
      System.out.println("other");            // general catch goes LAST
    }
  }
}`,
        codeCaption: 'Ordered catch blocks, multi-catch syntax, and automatic resource closing.',
      },
      {
        id: 'jvg-07-04',
        section: '7.4',
        title: '7.4 Problem Solving and Projects',
        summary:
          'Follow the 5-step problem-solving workflow, write edge-case test assertions before coding, and practice with real Java mini-projects.',
        notes: [
          '5-step method: (1) understand the problem, (2) list inputs and outputs, (3) plan logic in pseudocode, (4) write small code steps, (5) test normal, edge, and invalid inputs.',
          'Write expected test cases first (e.g. evenOrOdd: 4 -> Even, 7 -> Odd, 0 -> Even, -2 -> Even).',
          'Recommended projects: calculator, to-do list, number guessing game, bank account system, student manager, and library system.',
        ],
        code: `public class Main {
  static String evenOrOdd(int n) { return n % 2 == 0 ? "Even" : "Odd"; }

  public static void main(String[] args) {
    // tests covering normal, odd, zero, and negative edge cases
    System.out.println(
      evenOrOdd(4).equals("Even") + " " +
      evenOrOdd(7).equals("Odd") + " " +
      evenOrOdd(0) + " " +
      evenOrOdd(-2)
    );
  }
}`,
        codeCaption: 'Testing normal and edge cases cleanly before expanding into full projects.',
      },
    ],
  },
  {
    id: 'jvg-ch-08',
    number: 8,
    title: '8. File Handling and I/O Streams',
    description:
      'Create, write, append, read, inspect, and delete files using java.io.File, Scanner, byte streams, buffered character streams, and java.nio.file.Files.',
    level: 'Intermediate',
    topics: [
      {
        id: 'jvg-08-01',
        section: '8.1',
        title: '8.1 Create, Write, Read, Delete Files',
        summary:
          'Manage files and folders with java.io.File, write or append text with FileWriter, and read lines with Scanner.',
        notes: [
          'File.createNewFile() creates a file if missing; FileWriter(path) overwrites and FileWriter(path, true) appends.',
          'Read text line by line using try (Scanner r = new Scanner(new File("filename.txt"))).',
          'Inspect metadata with exists(), length(), getAbsolutePath(), and canRead(); manage folders with mkdir() and delete().',
        ],
        code: `import java.io.*;
import java.util.Scanner;

public class Main {
  public static void main(String[] args) throws IOException {
    File f = new File("filename.txt");
    if (f.createNewFile()) System.out.println("Created: " + f.getName());
    try (FileWriter w = new FileWriter("filename.txt")) { w.write("Files in Java are fun!\\n"); }
    try (FileWriter w = new FileWriter("filename.txt", true)) { w.write("appended line\\n"); }
    try (Scanner r = new Scanner(f)) {
      while (r.hasNextLine()) System.out.println(r.nextLine());
    }
    System.out.println(f.exists() + " " + f.length() + " " + f.canRead());
    if (f.delete()) System.out.println("Deleted " + f.getName());
  }
}`,
        codeCaption: 'Full file lifecycle: create, overwrite, append, read, inspect, and delete.',
      },
      {
        id: 'jvg-08-02',
        section: '8.2',
        title: '8.2 I/O Streams: FileInputStream, FileOutputStream, BufferedReader, BufferedWriter',
        summary:
          'Choose byte streams for binary data and buffered character streams for fast text I/O, plus modern Files.readString().',
        notes: [
          'Streams process data as a continuous flow: InputStream/OutputStream handle raw bytes (binary data), while Reader/Writer handle text characters.',
          'BufferedReader (readLine()) and BufferedWriter (write(), newLine()) buffer disk I/O for much higher throughput.',
          'For concise file reading in modern Java, java.nio.file.Files.readString(Path.of("log.txt")) loads the entire text in one call.',
        ],
        code: `import java.io.*;

public class Main {
  public static void main(String[] args) throws IOException {
    try (FileOutputStream out = new FileOutputStream("data.bin")) {
      out.write("Hello".getBytes());
    }
    try (FileInputStream in = new FileInputStream("data.bin")) {
      int b; while ((b = in.read()) != -1) System.out.print((char) b); // Hello
      System.out.println();
    }
    try (BufferedWriter bw = new BufferedWriter(new FileWriter("log.txt"))) {
      bw.write("Line 1"); bw.newLine(); bw.write("Line 2");
    }
    try (BufferedReader br = new BufferedReader(new FileReader("log.txt"))) {
      String line; while ((line = br.readLine()) != null) System.out.println(line);
    }
  }
}`,
        codeCaption: 'Writing and reading binary files with byte streams and text files with buffered streams.',
      },
    ],
  },
  {
    id: 'jvg-ch-09',
    number: 9,
    title: '9. Data Structures (Collections)',
    description:
      'Master the Java Collections Framework: ArrayList, LinkedList, HashSet, TreeSet, LinkedHashSet, HashMap, TreeMap, LinkedHashMap, Iterators, and Collections algorithms.',
    level: 'Intermediate',
    topics: [
      {
        id: 'jvg-09-01',
        section: '9.1',
        title: '9.1 Collections Framework, List, ArrayList, LinkedList',
        summary:
          'Store ordered, type-safe sequences with ArrayList and LinkedList, sort lists, and create immutable lists with List.of().',
        notes: [
          'The Collections Framework (java.util) provides List (ordered, duplicates allowed), Set (unique), Map (key-value), and Queue/Deque.',
          'Generics (<String>, <Integer>) enforce type safety and use wrapper classes rather than primitives.',
          'ArrayList provides fast indexed random access; LinkedList provides fast addFirst/addLast and removeFirst/removeLast operations.',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    ArrayList<String> cars = new ArrayList<>();
    cars.add("Volvo"); cars.add("BMW"); cars.add(0, "Ford");
    cars.set(1, "Opel"); cars.remove("BMW");
    System.out.println(cars.get(0) + " size=" + cars.size() + " hasOpel=" + cars.contains("Opel"));
    Collections.sort(cars);                   // sort A-Z
    cars.sort(Comparator.reverseOrder());     // Z-A
    ArrayList<Integer> nums = new ArrayList<>(List.of(33, 15, 20, 34));
    System.out.println("max=" + Collections.max(nums) + " min=" + Collections.min(nums));
    LinkedList<String> ll = new LinkedList<>(List.of("a", "b"));
    ll.addFirst("start"); ll.addLast("end");
    System.out.println(ll);
  }
}`,
        codeCaption: 'ArrayList, LinkedList, sorting, and Collections min/max utilities.',
      },
      {
        id: 'jvg-09-02',
        section: '9.2',
        title: '9.2 Set: HashSet, TreeSet, LinkedHashSet',
        summary:
          'Store unique elements with HashSet (fastest), TreeSet (sorted), and LinkedHashSet (insertion-ordered), and compute set operations.',
        notes: [
          'HashSet ignores duplicates and offers O(1) average lookup with no guaranteed order.',
          'TreeSet keeps elements sorted and adds navigation helpers like first(), last(), floor(), and ceiling().',
          'LinkedHashSet preserves insertion order; use retainAll (intersection), addAll (union), and removeAll (difference) for set math.',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    HashSet<String> h = new HashSet<>();
    h.add("Volvo"); h.add("BMW"); h.add("Volvo"); // duplicate ignored
    System.out.println(h.contains("BMW") + " " + h.size());
    TreeSet<Integer> ts = new TreeSet<>(List.of(5, 1, 3)); // sorted
    System.out.println(ts + " first=" + ts.first() + " floor(4)=" + ts.floor(4) + " ceiling(4)=" + ts.ceiling(4));
    Set<Integer> a = new HashSet<>(List.of(1, 2, 3)), b = new HashSet<>(List.of(2, 3, 4));
    a.retainAll(b);                           // intersection [2, 3]
    System.out.println("intersection=" + a);
  }
}`,
        codeCaption: 'Comparing HashSet, TreeSet, and set intersection with retainAll().',
      },
      {
        id: 'jvg-09-03',
        section: '9.3',
        title: '9.3 Map: HashMap, TreeMap, LinkedHashMap',
        summary:
          'Map keys to values with HashMap, TreeMap, and LinkedHashMap using getOrDefault, putIfAbsent, entrySet, merge, and computeIfAbsent.',
        notes: [
          'HashMap stores key-value pairs with fast average lookup; putting an existing key overwrites its previous value.',
          'Iterate maps cleanly with keySet(), values(), entrySet(), or forEach((k, v) -> ...), and update counts with merge() and computeIfAbsent().',
          'TreeMap keeps entries sorted by key, while LinkedHashMap preserves insertion order.',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    HashMap<String, Integer> ages = new HashMap<>();
    ages.put("John", 32); ages.put("Anna", 25); ages.put("John", 33); // overwrites
    System.out.println(ages.get("John") + " " + ages.containsKey("Anna") + " " + ages.getOrDefault("Zed", 0));
    ages.putIfAbsent("Tim", 40);
    ages.merge("Tim", 1, Integer::sum);
    ages.computeIfAbsent("Eve", k -> 21);
    TreeMap<String, Integer> sorted = new TreeMap<>(ages); // sorted by key
    sorted.forEach((k, v) -> System.out.println(k + ":" + v));
  }
}`,
        codeCaption: 'HashMap updates, safe defaults, merge(), and key-sorted TreeMap iteration.',
      },
      {
        id: 'jvg-09-04',
        section: '9.4',
        title: '9.4 Iterator and Algorithms',
        summary:
          'Safely remove elements while traversing with Iterator or removeIf(), and apply built-in Collections algorithms.',
        notes: [
          'Removing elements directly inside a for-each loop throws ConcurrentModificationException; use Iterator.remove() or list.removeIf(predicate).',
          'java.util.Collections includes sort, reverse, shuffle, swap, frequency, binarySearch (requires sorted list), max, min, and unmodifiableList.',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    ArrayList<Integer> nums = new ArrayList<>(List.of(12, 8, 2, 23));
    Iterator<Integer> it = nums.iterator();
    while (it.hasNext()) { int n = it.next(); if (n < 10) it.remove(); } // safe removal
    nums.removeIf(n -> n > 20);
    nums.add(5); nums.add(18);
    Collections.sort(nums);
    int pos = Collections.binarySearch(nums, 12);
    System.out.println("sorted=" + nums + " posOf12=" + pos + " freq=" + Collections.frequency(nums, 12));
  }
}`,
        codeCaption: 'Safe Iterator removal, removeIf(), sorting, and binarySearch().',
      },
    ],
  },
  {
    id: 'jvg-ch-10',
    number: 10,
    title: '10. Java Advanced',
    description:
      'Level up with wrapper classes, generics, annotations, regular expressions, multithreading, lambdas, Optional, custom sorting, and Streams.',
    level: 'Advanced',
    topics: [
      {
        id: 'jvg-10-01',
        section: '10.1',
        title: '10.1 Wrapper Classes and Generics',
        summary:
          'Leverage autoboxing/unboxing with wrapper classes and write reusable type-safe generic classes, methods, and bounded type parameters.',
        notes: [
          'Wrapper classes (Integer, Double, Character, Boolean) wrap primitives into objects for Collections and utility methods like Integer.parseInt() and Integer.MAX_VALUE.',
          'Generic classes (class Box<T>) and generic methods (<T> void print(T item)) enforce compile-time type safety without duplicating code.',
          'Bounded type parameters (<T extends Comparable<T>>) restrict generics to types supporting required contracts like compareTo().',
        ],
        code: `class Box<T> {
  private T value;
  Box(T v) { value = v; }
  T get() { return value; }
}

public class Main {
  static <T> void print(T item) { System.out.println(item); }
  static <T extends Comparable<T>> T max(T a, T b) { return a.compareTo(b) > 0 ? a : b; }

  public static void main(String[] args) {
    Integer myInt = 5;                        // autoboxing
    int x = myInt;                            // unboxing
    Box<String> b1 = new Box<>("hi");
    Box<Integer> b2 = new Box<>(x);
    print(b1.get());
    print(max(b2.get(), 12));
  }
}`,
        codeCaption: 'Autoboxing, generic Box<T>, generic methods, and bounded Comparable max().',
      },
      {
        id: 'jvg-10-02',
        section: '10.2',
        title: '10.2 Annotations and RegEx',
        summary:
          'Use standard annotations (@Override, @Deprecated, @SuppressWarnings, @FunctionalInterface) and match or replace text patterns with java.util.regex.',
        notes: [
          'Annotations attach metadata checked by the compiler (@Override, @FunctionalInterface) or tooling (@Deprecated, @SuppressWarnings).',
          'Pattern.compile() and Matcher.find() search text with flags like Pattern.CASE_INSENSITIVE.',
          'String shortcuts .matches() and .replaceAll() support character classes [a-z], \\d, \\w, quantifiers (* + ? {n,m}), and anchors (^ $).',
        ],
        code: `import java.util.regex.*;

public class Main {
  @FunctionalInterface interface Calc { int run(int a, int b); }

  public static void main(String[] args) {
    Pattern p = Pattern.compile("w3schools", Pattern.CASE_INSENSITIVE);
    Matcher m = p.matcher("Visit W3Schools!");
    System.out.println(m.find());                               // true
    System.out.println("abc123".matches("[a-z]+\\\\d+"));       // true
    System.out.println("a1b22".replaceAll("\\\\d+", "#"));      // a#b#
    Calc add = (a, b) -> a + b;
    System.out.println("add=" + add.run(4, 6));
  }
}`,
        codeCaption: 'FunctionalInterface annotation and Pattern/Matcher regular expressions.',
      },
      {
        id: 'jvg-10-03',
        section: '10.3',
        title: '10.3 Threads',
        summary:
          'Run concurrent tasks by extending Thread or implementing Runnable, wait with join(), and protect shared state with synchronized.',
        notes: [
          'A thread is a separate path of execution; implementing Runnable is preferred over extending Thread so your class remains free to extend another class.',
          'Always call t.start() (not t.run()) to launch a new OS thread, and call t.join() to wait for completion.',
          'Mark shared mutators synchronized to prevent race conditions; use ExecutorService thread pools in production.',
        ],
        code: `class Counter {
  private int c = 0;
  public synchronized void inc() { c++; }     // thread-safe
  public int get() { return c; }
}

public class Main {
  public static void main(String[] args) throws InterruptedException {
    Counter counter = new Counter();
    Runnable task = () -> {
      for (int i = 0; i < 100; i++) counter.inc();
      System.out.println("Done on " + Thread.currentThread().getName());
    };
    Thread t1 = new Thread(task);
    Thread t2 = new Thread(task);
    t1.start(); t2.start();
    t1.join(); t2.join();
    System.out.println("Total count = " + counter.get());
  }
}`,
        codeCaption: 'Running Runnable threads, joining completion, and synchronizing a shared counter.',
      },
      {
        id: 'jvg-10-04',
        section: '10.4',
        title: '10.4 Lambda, Optional, Advanced Sorting',
        summary:
          'Write concise lambdas and method references, avoid NullPointerException with Optional, sort objects with Comparator, and process collections with Streams.',
        notes: [
          'Lambda syntax (params) -> expression powers functional interfaces like Runnable, Function<T,R>, and Predicate<T>, alongside method references like System.out::println.',
          'Optional<T> models possibly absent values cleanly with isPresent(), orElse(), map(), and ifPresent().',
          'Sort custom objects with Comparator.comparing(), reversed(), and thenComparing(), and chain Streams with .filter().map().collect().',
        ],
        code: `import java.util.*;
import java.util.function.*;
import java.util.stream.*;

class Car { String brand; int year; Car(String b, int y) { brand = b; year = y; } }

public class Main {
  public static void main(String[] args) {
    ArrayList<Integer> nums = new ArrayList<>(List.of(5, 9, 8, 1));
    Function<Integer, Integer> sq = x -> x * x;
    System.out.println("sq(4)=" + sq.apply(4));
    Optional<String> opt = Optional.of("Hi");
    opt.map(String::toUpperCase).ifPresent(System.out::println);
    List<Car> cars = new ArrayList<>(List.of(new Car("BMW", 2018), new Car("Audi", 2020)));
    cars.sort(Comparator.comparing((Car c) -> c.brand).thenComparingInt(c -> c.year));
    List<Integer> doubled = nums.stream().filter(n -> n > 2).map(n -> n * 2).collect(Collectors.toList());
    System.out.println("firstCar=" + cars.get(0).brand + " doubled=" + doubled);
  }
}`,
        codeCaption: 'Lambdas, Optional, Comparator sorting, and Stream pipelines.',
      },
    ],
  },
  {
    id: 'jvg-ch-11',
    number: 11,
    title: '11. Java How-To Examples',
    description:
      'Practice classic interview and everyday Java programs across numbers, math, strings, arrays, and collections.',
    level: 'Intermediate',
    topics: [
      {
        id: 'jvg-11-01',
        section: '11.1',
        title: '11.1 Numbers and Math Programs',
        summary:
          'Solve essential numeric exercises: swap, even/odd, reverse integer, sum of digits, Armstrong number, factorial, Fibonacci, GCD, and prime check.',
        notes: [
          'Extract digits from an integer in a loop using n % 10 and n /= 10 to reverse numbers, sum digits, or test Armstrong numbers (e.g. 153).',
          'Implement Euclidean GCD recursively: gcd(a, b) = (b == 0) ? a : gcd(b, a % b).',
          'Test primality in O(sqrt(n)) time by checking divisors i where i * i <= n.',
        ],
        code: `public class Main {
  static int gcd(int a, int b) { return b == 0 ? a : gcd(b, a % b); }
  static boolean prime(int n) {
    if (n < 2) return false;
    for (int i = 2; i * i <= n; i++) if (n % i == 0) return false;
    return true;
  }

  public static void main(String[] args) {
    int n = 1234, rev = 0; while (n > 0) { rev = rev * 10 + n % 10; n /= 10; }
    int orig = 153, t = orig, tot = 0;
    while (t > 0) { int d = t % 10; tot += d * d * d; t /= 10; }
    long f = 1; for (int i = 2; i <= 5; i++) f *= i;
    System.out.println("rev=" + rev + " armstrong=" + (tot == orig) + " 5!=" + f + " gcd=" + gcd(48, 18) + " prime(29)=" + prime(29));
  }
}`,
        codeCaption: 'Classic numeric algorithms: reverse, Armstrong, factorial, GCD, and prime test.',
      },
      {
        id: 'jvg-11-02',
        section: '11.2',
        title: '11.2 String Programs',
        summary:
          'Practice word counting, vowel/digit counting, reversing, palindrome checks, anagram detection, whitespace removal, and character frequency maps.',
        notes: [
          'Count words cleanly with text.trim().split("\\\\s+").length and strip characters using replaceAll().',
          'Reverse strings with new StringBuilder(s).reverse().toString() to check palindromes in one line.',
          'Detect anagrams by sorting both char[] arrays with Arrays.sort() and comparing via Arrays.equals(), and count character frequencies with HashMap.getOrDefault().',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    String text = "How are you doing";
    int words = text.split("\\\\s+").length;  // 4
    String rev = new StringBuilder("Hello").reverse().toString(); // olleH
    boolean pal = "madam".equals(new StringBuilder("madam").reverse().toString());
    char[] c1 = "listen".toCharArray(), c2 = "silent".toCharArray();
    Arrays.sort(c1); Arrays.sort(c2);
    boolean anagram = Arrays.equals(c1, c2);  // true
    Map<Character, Integer> freq = new HashMap<>();
    for (char ch : "banana".toCharArray()) freq.put(ch, freq.getOrDefault(ch, 0) + 1);
    System.out.println("words=" + words + " rev=" + rev + " pal=" + pal + " anagram=" + anagram + " freq=" + freq);
  }
}`,
        codeCaption: 'Word count, palindrome, anagram check, and character frequency map.',
      },
      {
        id: 'jvg-11-03',
        section: '11.3',
        title: '11.3 Array and Collection Programs',
        summary:
          'Compute sums, averages, min/max, second largest, array merging, deduplication, duplicate detection, shuffling, and collection loops.',
        notes: [
          'Arrays.stream(a) gives one-line .sum(), .average().orElse(0), and .distinct().toArray().',
          'After Arrays.sort(a), a[0] is min, a[a.length - 1] is max, and a[a.length - 2] is the second largest element.',
          'Track duplicates in O(n) time by checking if (!seen.add(n)) on a HashSet.',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    int[] a = {5, 3, 9, 1};
    int total = Arrays.stream(a).sum();
    double avg = Arrays.stream(a).average().orElse(0);
    Arrays.sort(a);
    int min = a[0], max = a[a.length - 1], second = a[a.length - 2];
    Set<Integer> seen = new HashSet<>();
    List<Integer> dups = new ArrayList<>();
    for (int n : new int[]{1, 2, 2, 3, 3}) if (!seen.add(n)) dups.add(n);
    System.out.println("total=" + total + " avg=" + avg + " min=" + min + " max=" + max + " second=" + second + " dups=" + dups);
  }
}`,
        codeCaption: 'Array aggregation, second largest element, and duplicate detection with HashSet.',
      },
    ],
  },
  {
    id: 'jvg-ch-12',
    number: 12,
    title: '12. Java Reference',
    description:
      'Complete quick reference for Java keywords, standard library methods, built-in errors and exceptions, and a structured 5-week study plan.',
    level: 'Beginner',
    topics: [
      {
        id: 'jvg-12-01',
        section: '12.1',
        title: '12.1 Java Keywords',
        summary:
          'Review every reserved Java keyword grouped by types, control flow, OOP, modifiers, exceptions, modules, and concurrency.',
        notes: [
          'Types & declarations: boolean, byte, char, short, int, long, float, double, class, interface, enum, extends, implements, var, void, new.',
          'Control flow & exceptions: if, else, switch, case, default, for, while, do, break, continue, return, try, catch, finally, throw, throws, assert.',
          'Modifiers & concurrency: public, protected, private, static, final, abstract, super, this, instanceof, import, package, synchronized, volatile, transient, native, strictfp, module/exports/requires (plus unused reserved const, goto).',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    String[] groups = {
      "Primitives: boolean, byte, char, short, int, long, float, double",
      "Control: if/else, switch/case/default, for/while/do, break/continue, return",
      "OOP: class, interface, enum, extends, implements, new, super, this, instanceof",
      "Exceptions: try, catch, finally, throw, throws"
    };
    for (String g : groups) System.out.println(g);
  }
}`,
        codeCaption: 'Core Java keyword categories at a glance.',
      },
      {
        id: 'jvg-12-02',
        section: '12.2',
        title: '12.2 Common Method Reference',
        summary:
          'Quick-reference summary of the most-used methods across String, StringBuilder, Math, Integer, Character, Arrays, Collections, Maps, Sets, File I/O, java.time, Optional, and Regex.',
        notes: [
          'Text & Math: String (charAt, compareTo, concat, contains, equals, format, indexOf, isEmpty, join, length, matches, replace, split, substring, trim), StringBuilder (append, insert, replace, delete, reverse, toString), Math (abs, ceil, floor, max, min, pow, random, round, sqrt).',
          'Collections & Utilities: Arrays (asList, copyOf, equals, fill, sort, toString, stream, binarySearch), ArrayList/LinkedList, HashMap/TreeMap (getOrDefault, putIfAbsent, merge, computeIfAbsent, entrySet), HashSet/TreeSet, Collections (sort, reverse, shuffle, frequency, binarySearch), Comparator.',
          'I/O, Time & Modern APIs: Scanner, File, BufferedReader/BufferedWriter, LocalDate/LocalDateTime/DateTimeFormatter, Enum, Optional (of, ofNullable, map, orElse, ifPresent), Random, System/Thread, Pattern/Matcher.',
        ],
        code: `import java.util.*;

public class Main {
  public static void main(String[] args) {
    System.out.println("String: " + "java".toUpperCase() + " len=" + "java".length());
    System.out.println("Math: max=" + Math.max(4, 9) + " sqrt=" + Math.sqrt(81));
    int[] arr = {4, 1, 3}; Arrays.sort(arr);
    System.out.println("Arrays: " + Arrays.toString(arr));
    Optional<String> opt = Optional.ofNullable(null);
    System.out.println("Optional: " + opt.orElse("fallback"));
  }
}`,
        codeCaption: 'Sampling high-frequency methods from String, Math, Arrays, and Optional.',
      },
      {
        id: 'jvg-12-03',
        section: '12.3',
        title: '12.3 Errors and Exceptions',
        summary:
          'Recognize Java’s 18 most common built-in exceptions and errors and know immediately what causes each one.',
        notes: [
          'Index & null errors: NullPointerException (using null reference), ArrayIndexOutOfBoundsException (bad array index), StringIndexOutOfBoundsException (bad string index), NegativeArraySizeException.',
          'Math, parsing & argument errors: ArithmeticException (divide by zero), NumberFormatException (invalid text-to-number conversion), InputMismatchException (Scanner wrong type), IllegalArgumentException, IllegalStateException.',
          'Collections, I/O, threads & classloading: ConcurrentModificationException, FileNotFoundException, IOException, InterruptedException, ClassNotFoundException / NoClassDefFoundError, ClassFormatError, NoSuchFieldException / NoSuchMethodException, TypeNotPresentException, RuntimeException.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    try {
      int parsed = Integer.parseInt("not-a-number");
      System.out.println(parsed);
    } catch (NumberFormatException e) {
      System.out.println("Caught NumberFormatException: invalid numeric text");
    }
  }
}`,
        codeCaption: 'Catching and diagnosing a common built-in Java exception.',
      },
      {
        id: 'jvg-12-04',
        section: '12.4',
        title: '12.4 Study Plan',
        summary:
          'Follow a focused 5-week Java mastery schedule pairing weekly concepts with hands-on projects.',
        notes: [
          'Week 1: Syntax, variables, types, operators, strings, math — Practice: Calculator, temperature converter.',
          'Week 2: if/switch, loops, arrays, methods — Practice: Number guessing game, prime finder.',
          'Week 3: Classes, constructors, encapsulation, inheritance, polymorphism, interfaces — Practice: Bank account, library system.',
          'Week 4: Exceptions, files, collections (List/Set/Map) — Practice: To-do app saved to a file.',
          'Week 5: Generics, lambda, streams, threads, regex — Practice: Word counter, concurrent downloader. Tip for mastery: compile and run every example, change values, break it on purpose and read the exception, then build a small project per chapter.',
        ],
        code: `public class Main {
  public static void main(String[] args) {
    String[] weeks = {
      "Week 1: Syntax, variables, types, operators, strings, math -> Calculator",
      "Week 2: if/switch, loops, arrays, methods -> Number guessing game",
      "Week 3: OOP (classes, encapsulation, inheritance, interfaces) -> Bank account",
      "Week 4: Exceptions, files, collections -> File-backed To-do app",
      "Week 5: Generics, lambda, streams, threads, regex -> Word counter"
    };
    for (String w : weeks) System.out.println(w);
  }
}`,
        codeCaption: 'Your structured 5-week Java Mastery roadmap.',
      },
    ],
  },
];
