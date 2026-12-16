import { executeSql, generateId, getDb, persistDatabase, queryAll, queryOne } from './db.ts';
import { executeNotebookCode } from './runtime.ts';
import type {
  ClassroomExercise,
  InteractiveDiagramConfig,
  NotebookCell,
  NotebookLanguage,
  TopicWorkspaceConfig,
  VideoLearningAsset,
  VisualLearningAsset,
  WorkspaceMode,
} from './classroom-types.ts';

// High-fidelity educational visual diagram assets covering every major tutorial chapter
const VISUAL_IMAGES = {
  pythonIntroSyntax: '/src/assets/images/visual_python_intro_syntax_1797242301314.jpg',
  pythonVariables: '/src/assets/images/visual_python_variables_1796977590114.jpg',
  pythonStrings: '/src/assets/images/visual_python_strings_slicing_1797242310334.jpg',
  pythonCollections: '/src/assets/images/visual_python_collections_1797242304886.jpg',
  pythonControlFlow: '/src/assets/images/visual_python_control_flow_1797242338917.jpg',
  pythonFunctions: '/src/assets/images/visual_python_functions_1796977593675.jpg',
  pythonOop: '/src/assets/images/visual_python_oop_classes_1797242335251.jpg',
  pythonDsa: '/src/assets/images/visual_python_dsa_structures_1797242309095.jpg',
  sqlJoins: '/src/assets/images/visual_sql_joins_1796977591948.jpg',
  fastapiArch: '/src/assets/images/visual_fastapi_architecture_1796977594222.jpg',
  mlPipeline: '/src/assets/images/visual_ml_pipeline_1796977594305.jpg',
};

type ClassroomDomain =
  | 'sql'
  | 'fastapi'
  | 'ml'
  | 'oop'
  | 'dsa'
  | 'files'
  | 'functions'
  | 'strings'
  | 'collections'
  | 'control_flow'
  | 'variables'
  | 'intro_syntax'
  | 'js'
  | 'cpp'
  | 'html'
  | 'css';

function safeJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function detectDomain(
  technology: string,
  courseTitle: string,
  chapterTitle: string,
  topicTitle: string,
  description: string
): ClassroomDomain {
  const focus = `${chapterTitle} ${topicTitle}`.toLowerCase();
  const blob = `${technology} ${courseTitle} ${chapterTitle} ${topicTitle} ${description}`.toLowerCase();

  if (
    technology.toLowerCase().includes('sql') ||
    focus.includes('sqlite') ||
    focus.includes('mysql') ||
    focus.includes('mongodb') ||
    focus.includes('database') ||
    focus.includes('sql') ||
    focus.includes('join')
  ) {
    return 'sql';
  }
  if (
    focus.includes('dsa') ||
    focus.includes('stack') ||
    focus.includes('queue') ||
    focus.includes('linked list') ||
    focus.includes('hash table') ||
    focus.includes('binary tree') ||
    focus.includes('avl tree') ||
    focus.includes('binary search') ||
    focus.includes('linear search') ||
    focus.includes('sorting') ||
    focus.includes('graphs')
  ) {
    return 'dsa';
  }
  if (
    focus.includes('object-oriented') ||
    focus.includes('classes and objects') ||
    focus.includes('__init__') ||
    focus.includes('self parameter') ||
    focus.includes('class properties') ||
    focus.includes('class methods') ||
    focus.includes('class attributes') ||
    focus.includes('constructors') ||
    focus.includes('this keyword') ||
    focus.includes('java modifiers') ||
    focus.includes('abstraction') ||
    focus.includes('interface') ||
    focus.includes('magic (dunder)') ||
    focus.includes('inheritance') ||
    focus.includes('polymorphism') ||
    focus.includes('encapsulation') ||
    focus.includes('inner classes') ||
    focus.includes('dataclass')
  ) {
    return 'oop';
  }
  if (
    focus.includes('machine learning') ||
    focus.includes('regression') ||
    focus.includes('decision tree') ||
    focus.includes('confusion matrix') ||
    focus.includes('clustering') ||
    focus.includes('k-means') ||
    focus.includes('cross validation') ||
    focus.includes('auc-roc') ||
    focus.includes('k-nearest') ||
    focus.includes('matplotlib') ||
    focus.includes('numpy') ||
    focus.includes('pandas') ||
    focus.includes('scipy') ||
    focus.includes('statistics')
  ) {
    return 'ml';
  }
  if (
    focus.includes('file handling') ||
    focus.includes('read, write, delete') ||
    focus.includes('write, read, delete') ||
    focus.includes('i/o streams') ||
    focus.includes('bufferedreader') ||
    focus.includes('pathlib') ||
    focus.includes('with open')
  ) {
    return 'files';
  }
  if (
    focus.includes('strings') ||
    focus.includes('stringbuilder') ||
    focus.includes('string programs') ||
    focus.includes('concatenation') ||
    focus.includes('slicing') ||
    focus.includes('escape characters') ||
    focus.includes('string formatting') ||
    focus.includes('string methods')
  ) {
    return 'strings';
  }
  if (
    focus.includes('collections') ||
    focus.includes('arraylist') ||
    focus.includes('linkedlist') ||
    focus.includes('hashset') ||
    focus.includes('hashmap') ||
    focus.includes('iterator') ||
    focus.includes('lists') ||
    focus.includes('tuples') ||
    focus.includes('sets') ||
    focus.includes('frozenset') ||
    focus.includes('dictionaries') ||
    focus.includes('dictionary') ||
    focus.includes('python arrays') ||
    focus.includes('java arrays') ||
    focus.includes('array and collection')
  ) {
    return 'collections';
  }
  if (
    focus.includes('control flow') ||
    focus.includes('booleans') ||
    focus.includes('operators') ||
    focus.includes('if, elif') ||
    focus.includes('if, else') ||
    focus.includes('shorthand if') ||
    focus.includes('python match') ||
    focus.includes('java switch') ||
    focus.includes('while loops') ||
    focus.includes('do/while') ||
    focus.includes('for loops') ||
    focus.includes('for loop') ||
    focus.includes('break and continue') ||
    focus.includes('python range') ||
    focus.includes('precedence')
  ) {
    return 'control_flow';
  }
  if (
    focus.includes('functions') ||
    focus.includes('java methods') ||
    focus.includes('method overloading') ||
    focus.includes('arguments') ||
    focus.includes('*args') ||
    focus.includes('python scope') ||
    focus.includes('scope and recursion') ||
    focus.includes('decorators') ||
    focus.includes('lambda') ||
    focus.includes('recursion') ||
    focus.includes('generators')
  ) {
    return 'functions';
  }
  if (
    focus.includes('variables') ||
    focus.includes('data types') ||
    focus.includes('python numbers') ||
    focus.includes('numbers and math') ||
    focus.includes('java math') ||
    focus.includes('casting') ||
    focus.includes('wrapper classes') ||
    focus.includes('python none')
  ) {
    return 'variables';
  }
  if (
    focus.includes('getting started') ||
    focus.includes('java basics') ||
    focus.includes('python home') ||
    focus.includes('java home') ||
    focus.includes('get started') ||
    focus.includes('python syntax') ||
    focus.includes('java syntax') ||
    focus.includes('python statements') ||
    focus.includes('python output') ||
    focus.includes('java output') ||
    focus.includes('print numbers') ||
    focus.includes('python comments') ||
    focus.includes('java comments') ||
    focus.includes('java reference') ||
    focus.includes('study plan')
  ) {
    return 'intro_syntax';
  }
  if (
    focus.includes('fastapi') ||
    focus.includes('requests') ||
    focus.includes('api') ||
    focus.includes('http') ||
    focus.includes('json') ||
    focus.includes('regex') ||
    focus.includes('threads') ||
    focus.includes('exceptions') ||
    focus.includes('debugging') ||
    focus.includes('pip') ||
    focus.includes('virtualenv') ||
    focus.includes('modules') ||
    focus.includes('turtle') ||
    focus.includes('tkinter')
  ) {
    return 'fastapi';
  }
  const techLower = technology.toLowerCase();
  if (techLower === 'html' || focus.includes('html')) {
    return 'html';
  }
  if (techLower === 'css' || focus.includes('css') || focus.includes('flexbox') || focus.includes('grid')) {
    return 'css';
  }
  if (
    techLower === 'c++' ||
    techLower === 'cpp' ||
    focus.includes('c++') ||
    focus.includes('pointer') ||
    focus.includes('stl') ||
    focus.includes('smart pointer')
  ) {
    return 'cpp';
  }
  if (blob.includes('javascript') || blob.includes('typescript') || blob.includes('node') || blob.includes('react')) {
    return 'js';
  }
  return 'intro_syntax';
}

function mapLanguage(technology: string, exerciseLang?: string): NotebookLanguage {
  const raw = (exerciseLang || technology || 'python').toLowerCase();
  if (raw.includes('sql')) return 'sql';
  if (raw.includes('html')) return 'html';
  if (raw.includes('css')) return 'css';
  if (raw.includes('typescript') || raw === 'ts') return 'typescript';
  if (raw.includes('javascript') || raw === 'js') return 'javascript';
  if (raw.includes('c++') || raw.includes('cpp')) return 'cpp';
  if (raw === 'c') return 'c';
  if (raw === 'go') return 'go';
  if (raw === 'java') return 'java';
  if (raw === 'rust') return 'rust';
  if (raw === 'r') return 'r';
  return 'python';
}

function getChapterPosterForDomain(
  domain: ClassroomDomain,
  subject: string,
  topicId: string
): VisualLearningAsset {
  const posterId = `vis-poster-${domain}-${topicId}`;

  switch (domain) {
    case 'intro_syntax':
      return {
        id: posterId,
        title: `Python Syntax & Execution Flow: ${subject}`,
        caption:
          'How the Python interpreter runs statements top-to-bottom, reads 4-space indentation blocks, prints output, and ignores comments.',
        imageUrl: VISUAL_IMAGES.pythonIntroSyntax,
        alt: `Python syntax and execution flow diagram for ${subject}`,
        conceptFocus: 'Interpreter Execution, Indentation & Console Output',
        relatedStage: 2,
        highlights: [
          { label: 'Top-to-Bottom Execution', detail: 'Python executes statements line by line in sequential order.' },
          { label: 'Indentation Blocks', detail: 'Consistent 4-space indentation defines code blocks instead of braces.' },
          { label: 'Output & Comments', detail: 'print() writes to the console while # comments document code cleanly.' },
        ],
      };

    case 'variables':
      return {
        id: posterId,
        title: `Variables & Memory References: ${subject}`,
        caption:
          'Variables are named labels pointing to typed objects in memory—reassignment redirects the reference cleanly.',
        imageUrl: VISUAL_IMAGES.pythonVariables,
        alt: `Variables and memory reference illustration for ${subject}`,
        conceptFocus: 'Names, Heap Objects & Mutability',
        relatedStage: 2,
        highlights: [
          { label: 'Reference Binding', detail: 'Variable names point to typed heap objects rather than copying raw bytes.' },
          { label: 'Immutability', detail: 'Reassigning an int or str binds the name to a new object at a new address.' },
          { label: 'Dynamic Typing', detail: 'Types live on objects and can be inspected with type() or cast explicitly.' },
        ],
      };

    case 'strings':
      return {
        id: posterId,
        title: `Strings, Indexing & Slicing: ${subject}`,
        caption:
          'Every character has a positive index from the left and a negative index from the right; slices and methods always return new strings.',
        imageUrl: VISUAL_IMAGES.pythonStrings,
        alt: `Python strings indexing and slicing diagram for ${subject}`,
        conceptFocus: 'Zero-Based Indexing, Slicing [start:end] & Immutability',
        relatedStage: 2,
        highlights: [
          { label: 'Dual Indexing', detail: 'Index 0 is the first character; -1 is always the last character.' },
          { label: 'Half-Open Slices', detail: 's[start:end] includes start and excludes end.' },
          { label: 'Immutable Methods', detail: 'Methods like .upper(), .strip(), and .replace() return new strings.' },
        ],
      };

    case 'collections':
      return {
        id: posterId,
        title: `Python Collections Overview: ${subject}`,
        caption:
          'Choose the right container: mutable Lists [ ], immutable Tuples ( ), unique Sets { }, or fast O(1) key-value Dictionaries {k: v}.',
        imageUrl: VISUAL_IMAGES.pythonCollections,
        alt: `Python lists tuples sets and dictionaries diagram for ${subject}`,
        conceptFocus: 'Lists, Tuples, Sets & Dictionaries Compared',
        relatedStage: 2,
        highlights: [
          { label: 'Lists & Tuples', detail: 'Ordered sequences accessed by index; lists mutate in place while tuples stay fixed.' },
          { label: 'Sets', detail: 'Automatically deduplicate items and support fast union/intersection math.' },
          { label: 'Dictionaries', detail: 'Map unique immutable keys directly to values in O(1) average time.' },
        ],
      };

    case 'control_flow':
      return {
        id: posterId,
        title: `Control Flow & Loops: ${subject}`,
        caption:
          'Boolean conditions steer execution through if/elif/else branches while for and while loops iterate cleanly with continue and break.',
        imageUrl: VISUAL_IMAGES.pythonControlFlow,
        alt: `Python control flow and loops flowchart for ${subject}`,
        conceptFocus: 'Condition Branching & Loop Iteration Control',
        relatedStage: 3,
        highlights: [
          { label: 'Branching Logic', detail: 'Conditions evaluate top-to-bottom; only the first True branch runs.' },
          { label: 'Loop Iteration', detail: 'for loops traverse any iterable; while loops repeat while a condition holds.' },
          { label: 'break & continue', detail: 'continue skips to the next iteration; break exits the loop immediately.' },
        ],
      };

    case 'functions':
      return {
        id: posterId,
        title: `Function Execution & Call Stack: ${subject}`,
        caption:
          'Visual trace of arguments entering a local stack frame, executing statements, and returning computed values.',
        imageUrl: VISUAL_IMAGES.pythonFunctions,
        alt: `Python function execution diagram for ${subject}`,
        conceptFocus: 'Parameters, Local Scope & Return Values',
        relatedStage: 3,
        highlights: [
          { label: 'Argument Binding', detail: 'Caller values bind to parameter names inside a fresh stack frame.' },
          { label: 'LEGB Scope', detail: 'Local variables live only while the function executes.' },
          { label: 'Return Flow', detail: 'return hands the computed object back to the caller and pops the frame.' },
        ],
      };

    case 'oop':
      return {
        id: posterId,
        title: `Object-Oriented Programming: ${subject}`,
        caption:
          'A class defines a reusable blueprint with __init__ and methods; each instance owns independent state and subclasses inherit or override behavior.',
        imageUrl: VISUAL_IMAGES.pythonOop,
        alt: `Python OOP classes inheritance and polymorphism diagram for ${subject}`,
        conceptFocus: 'Classes, Instances, Inheritance & Polymorphism',
        relatedStage: 3,
        highlights: [
          { label: 'Class vs Instance', detail: 'One class blueprint can instantiate any number of independent objects.' },
          { label: 'Inheritance', detail: 'Subclasses reuse parent methods and extend them with super().' },
          { label: 'Polymorphism', detail: 'Different subclasses share the same method name with specialized behavior.' },
        ],
      };

    case 'dsa':
      return {
        id: posterId,
        title: `Data Structures & Algorithms: ${subject}`,
        caption:
          'Visual structure of Stacks (LIFO), Queues (FIFO), Linked Lists, and Binary Search Trees powering efficient Python algorithms.',
        imageUrl: VISUAL_IMAGES.pythonDsa,
        alt: `Python data structures and algorithms diagram for ${subject}`,
        conceptFocus: 'Linear Structures, Trees & Algorithmic Complexity',
        relatedStage: 3,
        highlights: [
          { label: 'Stack & Queue', detail: 'LIFO push/pop vs FIFO enqueue/dequeue with collections.deque.' },
          { label: 'Linked Nodes', detail: 'Nodes link dynamically via references without contiguous array shifts.' },
          { label: 'Binary Search Tree', detail: 'Maintains left < root < right ordering for O(log n) balanced lookup.' },
        ],
      };

    case 'sql':
      return {
        id: posterId,
        title: `Relational Databases & Joins: ${subject}`,
        caption:
          'How primary and foreign keys align rows across tables for parameterized SQL queries, joins, and transactions.',
        imageUrl: VISUAL_IMAGES.sqlJoins,
        alt: `Relational SQL join diagram for ${subject}`,
        conceptFocus: 'Relational Key Matching & Safe Parameterized Queries',
        relatedStage: 4,
        highlights: [
          { label: 'Primary & Foreign Keys', detail: 'Keys link child records back to parent entities cleanly.' },
          { label: 'INNER vs LEFT JOIN', detail: 'INNER keeps matches; LEFT preserves unmatched left rows with NULL.' },
          { label: 'Safe Placeholders', detail: 'Always bind user inputs with ? or %s placeholders.' },
        ],
      };

    case 'ml':
      return {
        id: posterId,
        title: `Data Science & ML Pipeline: ${subject}`,
        caption:
          'How raw datasets flow through NumPy/Pandas preparation, train/test splitting, model fitting, and metric evaluation.',
        imageUrl: VISUAL_IMAGES.mlPipeline,
        alt: `Machine learning and data science pipeline diagram for ${subject}`,
        conceptFocus: 'Structured Data Transformation & Model Evaluation',
        relatedStage: 4,
        highlights: [
          { label: 'Vectorized Data', detail: 'NumPy arrays and Pandas DataFrames clean and scale features efficiently.' },
          { label: 'Train-Test Split', detail: 'Evaluate on unseen holdout data to prevent overfitting.' },
          { label: 'Metrics & Plots', detail: 'Inspect R², confusion matrix, ROC-AUC, and Matplotlib charts.' },
        ],
      };

    case 'fastapi':
    case 'files':
    case 'js':
    default:
      return {
        id: posterId,
        title: `Modules, I/O & System Architecture: ${subject}`,
        caption:
          'How Python programs exchange structured payloads with modules, files, HTTP endpoints, and external libraries.',
        imageUrl: VISUAL_IMAGES.fastapiArch,
        alt: `Python architecture and module data flow diagram for ${subject}`,
        conceptFocus: 'Structured Requests, Modules & Safe I/O Flow',
        relatedStage: 4,
        highlights: [
          { label: 'Modular Boundaries', detail: 'Import focused standard or third-party modules with clear interfaces.' },
          { label: 'Validated I/O', detail: 'Parse JSON, RegEx, files, and HTTP responses safely with error handling.' },
          { label: 'Clean Output', detail: 'Return structured results and close resources cleanly.' },
        ],
      };
  }
}

function buildVisualsForDomain(params: {
  domain: ClassroomDomain;
  technology: string;
  topicId: string;
  subtopicId: string | null;
  chapterTitle: string;
  topicTitle: string;
  subtopicTitle: string | null;
  summary: string;
  description: string;
}): VisualLearningAsset[] {
  const { domain, technology, topicId, subtopicId, chapterTitle, topicTitle, subtopicTitle, summary, description } = params;
  const techLabel = technology || 'Python';
  const subject = subtopicTitle ? `${topicTitle} — ${subtopicTitle}` : topicTitle;
  const subQuery = subtopicId ? `?subtopicId=${encodeURIComponent(subtopicId)}` : '';
  const topicVisualUrl = `/api/learning/topic/${encodeURIComponent(topicId)}/visual.svg${subQuery}`;
  const cleanCaption = (summary || description || `Visual walkthrough of ${subject} in ${chapterTitle}.`)
    .replace(/\s+/g, ' ')
    .trim();

  const topicSpecificSlide: VisualLearningAsset = {
    id: `vis-topic-${topicId}${subtopicId ? `-${subtopicId}` : ''}`,
    title: subject,
    caption: cleanCaption.length > 180 ? `${cleanCaption.slice(0, 179).trimEnd()}…` : cleanCaption,
    imageUrl: topicVisualUrl,
    alt: `Visual tutorial diagram for ${subject}`,
    conceptFocus: `${chapterTitle} · ${topicTitle}`,
    relatedStage: 1,
    highlights: [
      { label: 'Lesson Visual', detail: `Tailored visual diagram built directly from ${topicTitle}.` },
      { label: 'Code-to-Concept', detail: `Connects the working ${techLabel} example directly to how ${techLabel} executes it.` },
    ],
  };

  const chapterPosterSlide = getChapterPosterForDomain(domain, subject, topicId);

  return [topicSpecificSlide, chapterPosterSlide];
}

function buildInteractiveDiagramForDomain(
  domain: ReturnType<typeof detectDomain>,
  topicTitle: string
): InteractiveDiagramConfig {
  if (domain === 'sql') {
    return {
      id: 'diag-sql-relational',
      title: `Interactive Relational Query Engine — ${topicTitle}`,
      diagramType: 'database',
      description: 'Click any stage in the relational query pipeline to inspect its exact role and SQL execution order.',
      viewBoxWidth: 820,
      viewBoxHeight: 340,
      nodes: [
        {
          id: 'customers',
          label: 'customers (Left Table)',
          subtitle: 'PK: customer_id',
          role: 'Source Relation A',
          details: 'Stores customer master records (customer_id, name, country, tier). Every customer has a unique primary key.',
          codeRef: 'FROM customers c',
          x: 30,
          y: 40,
          width: 200,
          height: 82,
          tone: 'primary',
        },
        {
          id: 'orders',
          label: 'orders (Right Table)',
          subtitle: 'FK: customer_id',
          role: 'Source Relation B',
          details: 'Stores transactional orders linked via customer_id foreign key. Unmatched orders or customers reveal join differences.',
          codeRef: 'JOIN orders o ON c.customer_id = o.customer_id',
          x: 30,
          y: 210,
          width: 200,
          height: 82,
          tone: 'secondary',
        },
        {
          id: 'join_op',
          label: 'JOIN & ON Matcher',
          subtitle: 'Hash / Nested-Loop Join',
          role: 'Relational Join Operator',
          details: 'Evaluates ON c.customer_id = o.customer_id. INNER keeps matches; LEFT keeps all customers with NULL for missing orders.',
          codeRef: 'LEFT JOIN orders o ON c.customer_id = o.customer_id',
          x: 310,
          y: 125,
          width: 210,
          height: 86,
          tone: 'accent',
        },
        {
          id: 'projection',
          label: 'WHERE · GROUP BY · SELECT',
          subtitle: 'Filter & Aggregate',
          role: 'Result Projection',
          details: 'Filters matched rows, aggregates totals (SUM/COUNT), sorts via ORDER BY, and projects the final columns.',
          codeRef: 'SELECT c.name, SUM(o.amount) AS total_spend',
          x: 590,
          y: 125,
          width: 205,
          height: 86,
          tone: 'neutral',
        },
      ],
      edges: [
        { from: 'customers', to: 'join_op', label: 'customer_id (PK)' },
        { from: 'orders', to: 'join_op', label: 'customer_id (FK)' },
        { from: 'join_op', to: 'projection', label: 'Joined Rows' },
      ],
    };
  }

  if (domain === 'fastapi') {
    return {
      id: 'diag-fastapi',
      title: `Interactive API Lifecycle — ${topicTitle}`,
      diagramType: 'architecture',
      description: 'Click any component in the API request lifecycle to inspect validation, dependency injection, and serialization.',
      viewBoxWidth: 820,
      viewBoxHeight: 340,
      nodes: [
        {
          id: 'client',
          label: 'HTTP Client',
          subtitle: 'GET / POST JSON',
          role: 'Request Origin',
          details: 'Sends structured HTTP requests with headers, bearer tokens, query parameters, and JSON bodies.',
          codeRef: 'GET /api/items/42 Authorization: Bearer <token>',
          x: 24,
          y: 125,
          width: 155,
          height: 84,
          tone: 'neutral',
        },
        {
          id: 'router',
          label: 'API Router',
          subtitle: 'Path & Method Match',
          role: 'Route Dispatcher',
          details: 'Matches URL path templates and HTTP verbs to the exact endpoint handler function.',
          codeRef: '@app.get("/items/{item_id}")',
          x: 225,
          y: 45,
          width: 170,
          height: 80,
          tone: 'primary',
        },
        {
          id: 'deps',
          label: 'Dependencies & Auth',
          subtitle: 'Depends(...) Guards',
          role: 'Dependency Injection',
          details: 'Resolves reusable dependencies such as DB connections, rate limits, and verified user identity before handler logic runs.',
          codeRef: 'user = Depends(get_current_user)',
          x: 225,
          y: 205,
          width: 170,
          height: 80,
          tone: 'accent',
        },
        {
          id: 'handler',
          label: 'Handler + Schema',
          subtitle: 'Validation & Business Logic',
          role: 'Endpoint Execution',
          details: 'Validates payload types automatically, executes domain logic, and returns typed models.',
          codeRef: 'async def read_item(item_id: int) -> ItemOut:',
          x: 455,
          y: 125,
          width: 170,
          height: 84,
          tone: 'secondary',
        },
        {
          id: 'response',
          label: 'JSON Response',
          subtitle: 'HTTP 200 / 4xx',
          role: 'Response Serializer',
          details: 'Serializes output schemas safely, strips sensitive internal fields, and returns proper HTTP status codes.',
          codeRef: '{"id": 42, "status": "active"}',
          x: 665,
          y: 125,
          width: 135,
          height: 84,
          tone: 'primary',
        },
      ],
      edges: [
        { from: 'client', to: 'router', label: 'Request' },
        { from: 'router', to: 'deps', label: 'Resolve' },
        { from: 'router', to: 'handler', label: 'Params' },
        { from: 'deps', to: 'handler', label: 'Injected' },
        { from: 'handler', to: 'response', label: 'Serialize' },
      ],
    };
  }

  if (domain === 'ml') {
    return {
      id: 'diag-ml-pipeline',
      title: `Interactive Machine Learning Pipeline — ${topicTitle}`,
      diagramType: 'pipeline',
      description: 'Click each stage of the ML pipeline to see how data transforms from raw observations into verified predictions.',
      viewBoxWidth: 820,
      viewBoxHeight: 320,
      nodes: [
        {
          id: 'raw',
          label: '1. Raw Dataset',
          subtitle: 'Features X, Target y',
          role: 'Data Ingestion',
          details: 'Structured observations collected from databases or CSVs. Inspect missing values, outliers, and class balance first.',
          codeRef: 'X = df[["feature_1", "feature_2"]]; y = df["label"]',
          x: 20,
          y: 110,
          width: 145,
          height: 84,
          tone: 'neutral',
        },
        {
          id: 'prep',
          label: '2. Preprocessing',
          subtitle: 'Clean & Scale',
          role: 'Feature Engineering',
          details: 'Impute missing values, encode categories, and normalize numeric features strictly fit on training data only.',
          codeRef: 'x_scaled = (x - mean) / std',
          x: 190,
          y: 110,
          width: 145,
          height: 84,
          tone: 'secondary',
        },
        {
          id: 'split',
          label: '3. Train / Test Split',
          subtitle: '80% Train · 20% Test',
          role: 'Leakage Prevention',
          details: 'Separates unseen evaluation samples before model fitting so reported metrics reflect real-world performance.',
          codeRef: 'train_X, test_X = X[:80], X[80:]',
          x: 360,
          y: 110,
          width: 145,
          height: 84,
          tone: 'accent',
        },
        {
          id: 'train',
          label: '4. Model Fitting',
          subtitle: 'Minimize Loss',
          role: 'Optimization Loop',
          details: 'Learns parameters (weights/trees/embeddings) by minimizing prediction error on the training split.',
          codeRef: 'model.fit(train_X, train_y)',
          x: 530,
          y: 110,
          width: 130,
          height: 84,
          tone: 'primary',
        },
        {
          id: 'eval',
          label: '5. Evaluation',
          subtitle: 'Accuracy · F1 · RMSE',
          role: 'Generalization Check',
          details: 'Scores predictions on the held-out test set to detect overfitting or underfitting before deployment.',
          codeRef: 'accuracy = correct / len(test_y)',
          x: 682,
          y: 110,
          width: 122,
          height: 84,
          tone: 'primary',
        },
      ],
      edges: [
        { from: 'raw', to: 'prep' },
        { from: 'prep', to: 'split' },
        { from: 'split', to: 'train' },
        { from: 'train', to: 'eval' },
      ],
    };
  }

  if (domain === 'oop') {
    return {
      id: 'diag-oop-hierarchy',
      title: `Interactive OOP Class & Instance Model — ${topicTitle}`,
      diagramType: 'architecture',
      description: 'Click any block to inspect how base classes, subclasses, and runtime instances share methods and isolate state.',
      viewBoxWidth: 820,
      viewBoxHeight: 330,
      nodes: [
        {
          id: 'base',
          label: 'Base Class Blueprint',
          subtitle: 'Shared Attributes & Methods',
          role: 'Parent Definition',
          details: 'Defines shared contract methods and default initialization logic inherited by child classes.',
          codeRef: 'class Animal: def __init__(self, name): ...',
          x: 24,
          y: 112,
          width: 185,
          height: 86,
          tone: 'primary',
        },
        {
          id: 'subclass',
          label: 'Subclass Override',
          subtitle: 'super() + Polymorphism',
          role: 'Specialized Extension',
          details: 'Extends base state via super().__init__() and overrides methods cleanly to customize behavior.',
          codeRef: 'class Dog(Animal): def speak(self): return "Woof"',
          x: 260,
          y: 112,
          width: 205,
          height: 86,
          tone: 'accent',
        },
        {
          id: 'inst1',
          label: 'Instance A (self)',
          subtitle: 'name = "Rex"',
          role: 'Independent Heap Object',
          details: 'Holds its own __dict__ attributes while looking up methods cleanly on its class hierarchy.',
          codeRef: 'rex = Dog("Rex")',
          x: 528,
          y: 38,
          width: 250,
          height: 82,
          tone: 'secondary',
        },
        {
          id: 'inst2',
          label: 'Instance B (self)',
          subtitle: 'name = "Luna"',
          role: 'Independent Heap Object',
          details: 'Mutating Instance B attributes never leaks into Instance A because self points to distinct heap objects.',
          codeRef: 'luna = Dog("Luna")',
          x: 528,
          y: 196,
          width: 250,
          height: 82,
          tone: 'neutral',
        },
      ],
      edges: [
        { from: 'base', to: 'subclass', label: 'Inherits' },
        { from: 'subclass', to: 'inst1', label: '__init__' },
        { from: 'subclass', to: 'inst2', label: '__init__' },
      ],
    };
  }

  if (domain === 'dsa') {
    return {
      id: 'diag-dsa-complexity',
      title: `Interactive Data Structure & Algorithm Flow — ${topicTitle}`,
      diagramType: 'flowchart',
      description: 'Click any stage to compare lookup complexity, pointer updates, and divide-and-conquer search bounds.',
      viewBoxWidth: 820,
      viewBoxHeight: 320,
      nodes: [
        {
          id: 'input',
          label: 'Input Structure',
          subtitle: 'Sorted List / Queue / Graph',
          role: 'Algorithm Precondition',
          details: 'Selecting the right structure (deque, dict, sorted array) determines whether operations run in O(1), O(log n), or O(n).',
          codeRef: 'nums = [4, 11, 25, 42, 68, 90]',
          x: 24,
          y: 112,
          width: 170,
          height: 84,
          tone: 'neutral',
        },
        {
          id: 'step',
          label: 'Pointer / Midpoint Step',
          subtitle: 'lo, mid, hi or popleft()',
          role: 'Core Operation',
          details: 'Evaluates the midpoint or head element and eliminates half the search space or advances the queue in O(1).',
          codeRef: 'mid = (lo + hi) // 2',
          x: 240,
          y: 112,
          width: 185,
          height: 84,
          tone: 'primary',
        },
        {
          id: 'branch',
          label: 'Compare & Narrow',
          subtitle: 'Shrink Search Window',
          role: 'Invariant Maintenance',
          details: 'Moves lo = mid + 1 or hi = mid - 1 while maintaining the loop termination guarantee.',
          codeRef: 'if arr[mid] < target: lo = mid + 1',
          x: 470,
          y: 112,
          width: 165,
          height: 84,
          tone: 'secondary',
        },
        {
          id: 'result',
          label: 'Verified Output',
          subtitle: 'O(log n) / O(1) Result',
          role: 'Guaranteed Complexity',
          details: 'Returns exact target index, shortest path, or balanced boolean cleanly without redundant full scans.',
          codeRef: 'return mid',
          x: 668,
          y: 112,
          width: 132,
          height: 84,
          tone: 'accent',
        },
      ],
      edges: [
        { from: 'input', to: 'step', label: 'Initialize' },
        { from: 'step', to: 'branch', label: 'Evaluate' },
        { from: 'branch', to: 'result', label: 'Match' },
      ],
    };
  }

  if (domain === 'files') {
    return {
      id: 'diag-file-io',
      title: `Safe Context-Managed File I/O — ${topicTitle}`,
      diagramType: 'pipeline',
      description: 'Click any stage to trace how Python context managers open, stream, flush, and close OS file handles safely.',
      viewBoxWidth: 820,
      viewBoxHeight: 320,
      nodes: [
        {
          id: 'path',
          label: '1. pathlib.Path',
          subtitle: 'Cross-Platform Path',
          role: 'Path Resolution',
          details: 'Constructs OS-safe file paths cleanly without fragile manual slash concatenation.',
          codeRef: 'p = Path(tmp) / "notes.txt"',
          x: 24,
          y: 112,
          width: 165,
          height: 84,
          tone: 'neutral',
        },
        {
          id: 'open',
          label: '2. with open(...)',
          subtitle: 'Enter Context (__enter__)',
          role: 'Resource Acquisition',
          details: 'Acquires a UTF-8 buffered file stream from the operating system with explicit read/write/append mode.',
          codeRef: 'with open(p, "r", encoding="utf-8") as f:',
          x: 230,
          y: 112,
          width: 185,
          height: 84,
          tone: 'primary',
        },
        {
          id: 'stream',
          label: '3. Read / Write Buffer',
          subtitle: 'Line-by-Line Streaming',
          role: 'Data Transfer',
          details: 'Streams lines lazily or writes UTF-8 text safely without loading massive files into RAM at once.',
          codeRef: 'for line in f: process(line)',
          x: 458,
          y: 112,
          width: 165,
          height: 84,
          tone: 'secondary',
        },
        {
          id: 'close',
          label: '4. Auto Flush & Close',
          subtitle: 'Exit Context (__exit__)',
          role: 'Leak Prevention',
          details: 'Automatically flushes buffers and closes the OS file descriptor even if an exception occurs inside the block.',
          codeRef: '# f.closed == True',
          x: 658,
          y: 112,
          width: 142,
          height: 84,
          tone: 'accent',
        },
      ],
      edges: [
        { from: 'path', to: 'open' },
        { from: 'open', to: 'stream' },
        { from: 'stream', to: 'close' },
      ],
    };
  }

  if (domain === 'functions') {
    return {
      id: 'diag-function-stack',
      title: `Interactive Function Execution Flow — ${topicTitle}`,
      diagramType: 'flowchart',
      description: 'Click any block in the function execution diagram to explore argument binding, local frames, and return flow.',
      viewBoxWidth: 820,
      viewBoxHeight: 320,
      nodes: [
        {
          id: 'caller',
          label: 'Call Site',
          subtitle: 'compute(12, rate=0.15)',
          role: 'Function Invocation',
          details: 'Evaluates argument expressions left-to-right and suspends the caller frame while invoking the function.',
          codeRef: 'result = compute(12, rate=0.15)',
          x: 24,
          y: 112,
          width: 170,
          height: 84,
          tone: 'neutral',
        },
        {
          id: 'frame',
          label: 'Local Stack Frame',
          subtitle: 'Bound Parameters',
          role: 'Isolated Local Scope',
          details: 'Allocates a fresh local namespace binding parameter names to incoming object references.',
          codeRef: 'def compute(amount, rate=0.1):',
          x: 238,
          y: 112,
          width: 175,
          height: 84,
          tone: 'primary',
        },
        {
          id: 'body',
          label: 'Body Execution',
          subtitle: 'Statements & Loops',
          role: 'Computation Step',
          details: 'Executes indented statements line-by-line, reading local variables and computing intermediate values.',
          codeRef: 'tax = amount * rate; total = amount + tax',
          x: 455,
          y: 112,
          width: 165,
          height: 84,
          tone: 'secondary',
        },
        {
          id: 'return_val',
          label: 'Return Value',
          subtitle: 'Exit & Pop Frame',
          role: 'Output Delivery',
          details: 'Returns the computed object back to the caller (or None if no explicit return runs) and frees the local frame.',
          codeRef: 'return round(total, 2)',
          x: 658,
          y: 112,
          width: 140,
          height: 84,
          tone: 'accent',
        },
      ],
      edges: [
        { from: 'caller', to: 'frame', label: 'Args' },
        { from: 'frame', to: 'body', label: 'Bind' },
        { from: 'body', to: 'return_val', label: 'Result' },
      ],
    };
  }

  return {
    id: 'diag-memory-model',
    title: `Interactive Memory & Variable Model — ${topicTitle}`,
    diagramType: 'memory',
    description: 'Click any node to inspect how variable names reference typed objects in memory during runtime execution.',
    viewBoxWidth: 820,
    viewBoxHeight: 330,
    nodes: [
      {
        id: 'source',
        label: 'Assignment Statement',
        subtitle: 'score = 92; tags = ["py"]',
        role: 'Expression Evaluation',
        details: 'Evaluates the right-hand side expression first, creating or locating an object in heap memory.',
        codeRef: 'score = 92',
        x: 24,
        y: 115,
        width: 185,
        height: 86,
        tone: 'neutral',
      },
      {
        id: 'namespace',
        label: 'Namespace Binding',
        subtitle: 'score -> 0x10A',
        role: 'Variable Reference Table',
        details: 'Maps each variable identifier to the memory address of its object. Names do not hold fixed types.',
        codeRef: 'id(score) # object address',
        x: 265,
        y: 115,
        width: 185,
        height: 86,
        tone: 'primary',
      },
      {
        id: 'immutable',
        label: 'Immutable Object',
        subtitle: 'int(92) · str("Kestrel")',
        role: 'Heap Value (Read-Only)',
        details: 'Numbers, strings, and tuples cannot be modified in place; reassigning binds the name to a brand-new object.',
        codeRef: 'type(score) -> <class \'int\'>',
        x: 520,
        y: 38,
        width: 255,
        height: 84,
        tone: 'secondary',
      },
      {
        id: 'mutable',
        label: 'Mutable Container',
        subtitle: 'list["py", "sql"] · dict',
        role: 'Heap Container (In-Place)',
        details: 'Lists and dictionaries allow appending or updating elements in place while keeping the same object address.',
        codeRef: 'tags.append("ai") # mutates in place',
        x: 520,
        y: 196,
        width: 255,
        height: 84,
        tone: 'accent',
      },
    ],
    edges: [
      { from: 'source', to: 'namespace', label: 'Bind Name' },
      { from: 'namespace', to: 'immutable', label: 'Pointer (int/str)' },
      { from: 'namespace', to: 'mutable', label: 'Pointer (list/dict)' },
    ],
  };
}

function buildVideosForTopic(
  topicTitle: string,
  summary: string,
  description: string,
  codeSnippet: string,
  visuals: VisualLearningAsset[]
): VideoLearningAsset[] {
  const poster = visuals[0]?.imageUrl;
  const secondaryVisual = visuals[1]?.imageUrl || poster;
  return [
    {
      id: `vid-${topicTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}`,
      title: `Visual Walkthrough: ${topicTitle}`,
      description:
        summary ||
        `Owner-approved guided visual lesson covering core concepts, mental models, and hands-on code patterns for ${topicTitle}.`,
      durationSeconds: 180,
      videoUrl: null, // Uses interactive synchronized lesson player with Web Speech / chapter playback so it never fails on blocked external CDNs
      posterUrl: poster,
      sourceLabel: 'Kestrel Official Curriculum Studio',
      captionsAvailable: true,
      chapters: [
        {
          id: 'ch-1',
          timestamp: '00:00',
          durationSec: 45,
          title: `1. Core Mental Model of ${topicTitle}`,
          caption: `Why ${topicTitle} matters and how to picture it visually before writing code.`,
          narration:
            summary ||
            `${topicTitle} is a foundational building block in this chapter. Focus on how data flows and why clean structure prevents bugs.`,
          visualUrl: poster,
        },
        {
          id: 'ch-2',
          timestamp: '00:45',
          durationSec: 65,
          title: '2. Inside the Execution Mechanics',
          caption: 'Tracing step-by-step execution and memory or query behavior.',
          narration:
            description.slice(0, 320) ||
            `Let us trace how the runtime evaluates each expression cleanly from top to bottom.`,
          visualUrl: secondaryVisual,
        },
        {
          id: 'ch-3',
          timestamp: '01:50',
          durationSec: 70,
          title: '3. Practical Code Walkthrough',
          caption: 'Applying the syntax directly inside the interactive notebook.',
          narration:
            'Now inspect the runnable code example and experiment with modifying values in the Code Lab tab.',
          codeSnippet,
          visualUrl: poster,
        },
      ],
    },
  ];
}

function buildStarterCells(
  language: NotebookLanguage,
  topicTitle: string,
  summary: string,
  codeExample: { title?: string; code?: string; language?: string } | null,
  exerciseStarter?: string
): NotebookCell[] {
  const exampleCode =
    codeExample?.code?.trim() ||
    (language === 'sql'
      ? `-- Inspect pre-loaded Northwind tables\nSELECT CustomerName, City, Country\nFROM Customers\nLIMIT 5;`
      : language === 'cpp'
      ? `#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "Exploring: " << ${JSON.stringify(topicTitle)} << "\\n";\n  return 0;\n}`
      : language === 'html'
      ? `<!DOCTYPE html>\n<html lang="en">\n<body>\n  <main>\n    <h1>${topicTitle}</h1>\n    <p>Edit tags and click Run to update the live HTML5 preview.</p>\n  </main>\n</body>\n</html>`
      : language === 'css'
      ? `/* Live CSS3 Sandbox */\nh1 {\n  color: #b91c1c;\n  letter-spacing: -0.02em;\n}\n.card {\n  padding: 16px;\n  border-left: 4px solid #b91c1c;\n}`
      : language === 'java'
      ? `public class Main {\n  public static void main(String[] args) {\n    System.out.println("Exploring: " + ${JSON.stringify(topicTitle)});\n  }\n}`
      : language === 'javascript' || language === 'typescript'
      ? `// Cell 1: Initialize shared session state\nconst topic = ${JSON.stringify(topicTitle)};\nconst scores = [82, 91, 96];\nconsole.log("Loaded:", topic, "count =", scores.length);`
      : `# Cell 1: Initialize variables (persisted across notebook cells!)\ntopic = ${JSON.stringify(topicTitle)}\nvalues = [10, 20, 30]\nprint(f"Exploring: {topic} | count={len(values)}")`);

  const cell2Code =
    exerciseStarter?.trim() ||
    (language === 'sql'
      ? `-- Cell 2: Join Customers and Orders\nSELECT c.CustomerName, COUNT(o.OrderID) AS OrderCount\nFROM Customers c\nLEFT JOIN Orders o ON c.CustomerID = o.CustomerID\nGROUP BY c.CustomerName;`
      : language === 'cpp'
      ? `#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n  vector<int> values = {10, 20, 30};\n  int total = 0;\n  for (int v : values) total += v;\n  cout << "Total = " << total << "\\n";\n  return 0;\n}`
      : language === 'html'
      ? `<section>\n  <h2>Practice Card</h2>\n  <p>Semantic HTML uses <strong>meaningful tags</strong> and <em>clear hierarchy</em>.</p>\n</section>`
      : language === 'css'
      ? `.container {\n  display: flex;\n  gap: 12px;\n}\n.card:hover {\n  border-color: #dc2626;\n}`
      : language === 'java'
      ? `public class Main {\n  public static void main(String[] args) {\n    int total = 10 + 20 + 30;\n    System.out.println("Total = " + total);\n  }\n}`
      : language === 'javascript' || language === 'typescript'
      ? `// Cell 2: Uses variables defined in Cell 1\nconst average = scores.reduce((a, b) => a + b, 0) / scores.length;\nconsole.log("Average score:", average.toFixed(1));`
      : `# Cell 2: Accesses variables from Cell 1 seamlessly\ntotal = sum(values)\nprint(f"Total for {topic}: {total}")`);

  return [
    {
      id: 'cell-md-1',
      type: 'markdown',
      title: 'Lesson Notebook Notes',
      content: `### ${topicTitle}\n${summary || 'Run cells sequentially inside your interactive runtime sandbox.'}`,
    },
    {
      id: 'cell-code-1',
      type: 'code',
      title: codeExample?.title || 'Worked Example (Cell 1)',
      language,
      content: exampleCode,
      executionCount: null,
      output: null,
    },
    {
      id: 'cell-code-2',
      type: 'code',
      title: 'Interactive Experiment (Cell 2)',
      language,
      content: cell2Code,
      executionCount: null,
      output: null,
    },
  ];
}

function buildExercisesForTopic(params: {
  topicId: string;
  topicTitle: string;
  language: NotebookLanguage;
  rawExercise: Record<string, any> | null;
  rawQuiz: Record<string, any> | null;
}): ClassroomExercise[] {
  const { topicId, topicTitle, language, rawExercise, rawQuiz } = params;
  const list: ClassroomExercise[] = [];

  // 1. Primary Coding / SQL Exercise (uses real backend runtime + test cases!)
  if (rawExercise && (rawExercise.starterCode || rawExercise.instructions || rawExercise.prompt)) {
    const exLang = mapLanguage(language, rawExercise.language);
    const instructionText = Array.isArray(rawExercise.instructions)
      ? [rawExercise.prompt, ...rawExercise.instructions].filter(Boolean).join(' ')
      : String(
          rawExercise.instructions ||
            rawExercise.prompt ||
            `Write working ${exLang.toUpperCase()} code for ${topicTitle}.`
        );

    const expectedOutputs: string[] = Array.isArray(rawExercise.expectedOutputContains)
      ? rawExercise.expectedOutputContains.map(String).filter(Boolean)
      : rawExercise.expectedOutputIncludes
      ? [String(rawExercise.expectedOutputIncludes)]
      : rawExercise.expectedOutputContains
      ? [String(rawExercise.expectedOutputContains)]
      : [];

    const testCases =
      expectedOutputs.length > 0
        ? expectedOutputs.map((expected, idx) => ({
            id: `tc-${idx + 1}`,
            description:
              (idx === 0 && rawExercise.testDescription) ||
              `Output must include "${expected}"`,
            expectedStdoutContains: expected,
            expectedRegex: rawExercise.expectedCodePattern
              ? String(rawExercise.expectedCodePattern)
              : undefined,
          }))
        : [
            {
              id: 'tc-1',
              description:
                String(rawExercise.testDescription || '') ||
                'Code executes cleanly without runtime errors and produces output',
              expectedRegex: rawExercise.expectedCodePattern
                ? String(rawExercise.expectedCodePattern)
                : undefined,
            },
          ];

    list.push({
      id: `ex-code-${topicId}`,
      topicId,
      type: exLang === 'sql' ? 'sql' : 'coding',
      title: `Hands-On Practice: ${topicTitle}`,
      instructions: instructionText,
      difficulty: 'Beginner',
      xpReward: 100,
      language: exLang,
      starterCode: String(rawExercise.starterCode || ''),
      solutionCode: String(rawExercise.solutionCode || ''),
      hints: rawExercise.hint
        ? [String(rawExercise.hint)]
        : ['Read the expected output carefully and test your code in small steps.'],
      testCases,
    });
  } else if (language === 'sql') {
    list.push({
      id: `ex-sql-${topicId}`,
      topicId,
      type: 'sql',
      title: `SQL Query Challenge: ${topicTitle}`,
      instructions:
        'Write a SQL query joining `customers` and `orders` on `customer_id` that returns customer `name` and order `amount` for all orders above 500.',
      difficulty: 'Beginner',
      xpReward: 100,
      language: 'sql',
      starterCode:
        'SELECT c.name, o.amount\nFROM customers c\n-- Add INNER JOIN and WHERE filter below\n',
      solutionCode:
        'SELECT c.name, o.amount\nFROM customers c\nINNER JOIN orders o ON c.customer_id = o.customer_id\nWHERE o.amount > 500;',
      hints: [
        'Use INNER JOIN orders o ON c.customer_id = o.customer_id.',
        'Add WHERE o.amount > 500 to keep only qualifying orders.',
      ],
      testCases: [
        {
          id: 'tc-sql-1',
          description: 'Query joins customers and orders and returns Alice Chen and Charlie Diaz',
          expectedStdoutContains: 'Alice Chen',
          expectedMinRows: 2,
        },
      ],
    });
  } else {
    list.push({
      id: `ex-code-${topicId}`,
      topicId,
      type: 'coding',
      title: `Practical Coding Challenge: ${topicTitle}`,
      instructions:
        'Create a variable `total` equal to the sum of `[12, 18, 30]` and print `Result: 60`.',
      difficulty: 'Beginner',
      xpReward: 100,
      language: 'python',
      starterCode: 'numbers = [12, 18, 30]\n# Compute total and print Result: 60\n',
      solutionCode: 'numbers = [12, 18, 30]\ntotal = sum(numbers)\nprint(f"Result: {total}")',
      hints: ['Use Python built-in sum(numbers).', 'Print using print(f"Result: {total}").'],
      testCases: [
        {
          id: 'tc-py-1',
          description: 'Standard output contains "Result: 60"',
          expectedStdoutContains: 'Result: 60',
        },
      ],
    });
  }

  // 2. Multiple-Choice Knowledge Check
  if (rawQuiz && rawQuiz.question && Array.isArray(rawQuiz.options)) {
    list.push({
      id: `ex-mcq-${topicId}`,
      topicId,
      type: 'mcq',
      title: `Concept Check: ${topicTitle}`,
      instructions: String(rawQuiz.question),
      difficulty: 'Beginner',
      xpReward: 50,
      hints: ['Review the Definition and Internal Working stages from the AI Teacher on the left.'],
      options: rawQuiz.options.map(String),
      correctOptionIndex: Number(rawQuiz.correctIndex ?? 0),
      explanation: String(rawQuiz.explanation || 'Great work validating your conceptual understanding!'),
    });
  } else {
    list.push({
      id: `ex-mcq-${topicId}`,
      topicId,
      type: 'mcq',
      title: `Concept Check: ${topicTitle}`,
      instructions: `Which statement best describes how to build mastery in ${topicTitle}?`,
      difficulty: 'Beginner',
      xpReward: 50,
      hints: ['Think about verifying behavior through runnable code and test assertions.'],
      options: [
        'Trace how inputs flow through the runtime and verify results with executable tests.',
        'Memorize syntax without running any examples.',
        'Skip error messages whenever an exception occurs.',
        'Avoid checking edge cases or data types.',
      ],
      correctOptionIndex: 0,
      explanation:
        'Tracing runtime behavior and validating assumptions with runnable tests builds durable engineering mastery.',
    });
  }

  // 3. Fill-in-the-Blank Exercise
  if (language === 'sql') {
    list.push({
      id: `ex-blank-${topicId}`,
      topicId,
      type: 'fill_blank',
      title: 'Fill in the Blank: SQL Clause Order',
      instructions: 'Complete the SQL query to preserve unmatched customers from the left table.',
      difficulty: 'Intermediate',
      xpReward: 60,
      promptTemplate: 'SELECT c.name, o.amount FROM customers c ___ JOIN orders o ___ c.customer_id = o.customer_id;',
      acceptedAnswers: [['LEFT', 'LEFT OUTER'], ['ON']],
      hints: [
        'Which join preserves every row from the left table?',
        'Which keyword introduces the join matching condition?',
      ],
      explanation: 'LEFT JOIN preserves all rows from customers, and ON specifies the key equality condition.',
    });
  } else if (language === 'cpp') {
    list.push({
      id: `ex-blank-${topicId}`,
      topicId,
      type: 'fill_blank',
      title: `Fill in the Blank: C++ Function & Stream`,
      instructions: 'Fill in the missing C++ keywords to return the doubled value and print it.',
      difficulty: 'Beginner',
      xpReward: 60,
      promptTemplate: 'int doubleVal(int n) {\n    ___ n * 2;\n}\n// In main():\n___ << doubleVal(5);',
      acceptedAnswers: [['return'], ['cout', 'std::cout']],
      hints: ['Use the keyword that sends a value back from a function.', 'Use the standard C++ output stream.'],
      explanation: 'Functions return values with return, and standard output prints via cout (or std::cout).',
    });
  } else if (language === 'html') {
    list.push({
      id: `ex-blank-${topicId}`,
      topicId,
      type: 'fill_blank',
      title: `Fill in the Blank: HTML5 Link & Accessibility`,
      instructions: 'Complete the accessible HTML anchor tag and image attribute.',
      difficulty: 'Beginner',
      xpReward: 60,
      promptTemplate: '<a ___="https://tech.com">Visit tech.com</a>\n<img src="chart.png" ___="Sales chart">',
      acceptedAnswers: [['href'], ['alt']],
      hints: ['Which attribute defines a hyperlink destination?', 'Which attribute supplies accessible alternative text for an image?'],
      explanation: '<a> uses href for its URL target, and <img> uses alt for accessible alternative text.',
    });
  } else if (language === 'css') {
    list.push({
      id: `ex-blank-${topicId}`,
      topicId,
      type: 'fill_blank',
      title: `Fill in the Blank: CSS Flexbox Layout`,
      instructions: 'Complete the CSS flex container properties to enable Flexbox and center items horizontally.',
      difficulty: 'Beginner',
      xpReward: 60,
      promptTemplate: '.row {\n    ___: flex;\n    ___: center;\n}',
      acceptedAnswers: [['display'], ['justify-content']],
      hints: ['Which property turns an element into a flex container?', 'Which property centers flex items along the main axis?'],
      explanation: 'display: flex activates Flexbox layout and justify-content aligns items along the main axis.',
    });
  } else {
    list.push({
      id: `ex-blank-${topicId}`,
      topicId,
      type: 'fill_blank',
      title: `Fill in the Blank: ${topicTitle} Syntax`,
      instructions: 'Fill in the missing Python keywords to define a function that returns doubled values.',
      difficulty: 'Beginner',
      xpReward: 60,
      promptTemplate: '___ double_value(n):\n    ___ n * 2',
      acceptedAnswers: [['def'], ['return']],
      hints: ['Use the keyword that defines a function.', 'Use the keyword that sends the result back to the caller.'],
      explanation: 'Python functions are declared with def and send values back using return.',
    });
  }

  // 4. Code Ordering Exercise
  if (language === 'sql') {
    list.push({
      id: `ex-order-${topicId}`,
      topicId,
      type: 'code_order',
      title: 'Code Ordering: Valid SQL Query Structure',
      instructions: 'Arrange these SQL clauses in the correct grammatical order.',
      difficulty: 'Intermediate',
      xpReward: 60,
      correctOrder: [
        'SELECT department_id, AVG(salary) AS avg_salary',
        'FROM employees',
        'WHERE hire_year >= 2021',
        'GROUP BY department_id',
        'ORDER BY avg_salary DESC;',
      ],
      shuffledLines: [
        'GROUP BY department_id',
        'SELECT department_id, AVG(salary) AS avg_salary',
        'ORDER BY avg_salary DESC;',
        'WHERE hire_year >= 2021',
        'FROM employees',
      ],
      hints: ['SQL queries always start with SELECT -> FROM -> WHERE -> GROUP BY -> ORDER BY.'],
      explanation: 'Standard SQL syntax requires SELECT, FROM, WHERE, GROUP BY, then ORDER BY.',
    });
  } else if (language === 'cpp') {
    list.push({
      id: `ex-order-${topicId}`,
      topicId,
      type: 'code_order',
      title: 'Code Ordering: Complete C++ Program',
      instructions: 'Arrange these lines into a valid C++17 program that builds a vector and prints its size.',
      difficulty: 'Beginner',
      xpReward: 60,
      correctOrder: [
        '#include <iostream>',
        '#include <vector>',
        'int main() {',
        '    std::vector<int> nums = {10, 20, 30};',
        '    std::cout << nums.size() << "\\n";',
        '}',
      ],
      shuffledLines: [
        'int main() {',
        '    std::cout << nums.size() << "\\n";',
        '#include <vector>',
        '}',
        '#include <iostream>',
        '    std::vector<int> nums = {10, 20, 30};',
      ],
      hints: ['Preprocessor #include lines go at the top, followed by int main() { ... }.'],
      explanation: 'C++ headers must be included before main(), where variables are declared and output is printed.',
    });
  } else if (language === 'html') {
    list.push({
      id: `ex-order-${topicId}`,
      topicId,
      type: 'code_order',
      title: 'Code Ordering: Semantic HTML5 Document',
      instructions: 'Order these tags into a valid HTML5 document skeleton.',
      difficulty: 'Beginner',
      xpReward: 60,
      correctOrder: [
        '<!DOCTYPE html>',
        '<html lang="en">',
        '<body>',
        '  <h1>Welcome</h1>',
        '</body>',
        '</html>',
      ],
      shuffledLines: [
        '<body>',
        '</html>',
        '<!DOCTYPE html>',
        '  <h1>Welcome</h1>',
        '<html lang="en">',
        '</body>',
      ],
      hints: ['Start with <!DOCTYPE html>, open <html>, wrap content inside <body>...</body>, and close </html>.'],
      explanation: 'Every HTML5 document starts with <!DOCTYPE html> followed by <html> and <body>.',
    });
  } else if (language === 'css') {
    list.push({
      id: `ex-order-${topicId}`,
      topicId,
      type: 'code_order',
      title: 'Code Ordering: Valid CSS Rule Block',
      instructions: 'Arrange these lines to form a complete CSS rule set.',
      difficulty: 'Beginner',
      xpReward: 60,
      correctOrder: [
        '.card {',
        '  display: flex;',
        '  padding: 16px;',
        '  border-radius: 8px;',
        '}',
      ],
      shuffledLines: [
        '  padding: 16px;',
        '}',
        '.card {',
        '  border-radius: 8px;',
        '  display: flex;',
      ],
      hints: ['Start with the selector + {, place declarations inside, and end with }.'],
      explanation: 'CSS rules begin with a selector and opening brace, declarations inside, and a closing brace.',
    });
  } else {
    list.push({
      id: `ex-order-${topicId}`,
      topicId,
      type: 'code_order',
      title: 'Code Ordering: Clean Data Processing Function',
      instructions: 'Reorder these lines so the script defines the function, computes the filtered total, and prints it.',
      difficulty: 'Beginner',
      xpReward: 60,
      correctOrder: [
        'def sum_positive(items):',
        '    return sum(x for x in items if x > 0)',
        'readings = [-4, 12, 8, -1, 10]',
        'result = sum_positive(readings)',
        'print(result)',
      ],
      shuffledLines: [
        'print(result)',
        'readings = [-4, 12, 8, -1, 10]',
        'def sum_positive(items):',
        'result = sum_positive(readings)',
        '    return sum(x for x in items if x > 0)',
      ],
      hints: ['Define the function before calling it, and bind result before printing it.'],
      explanation: 'Python executes top-to-bottom: define the function first, prepare input data, call it, then print.',
    });
  }

  // 5. Debugging Exercise (runs against real backend runtime!)
  if (language === 'sql') {
    list.push({
      id: `ex-debug-${topicId}`,
      topicId,
      type: 'debugging',
      title: 'Debugging Lab: Fix Broken Aggregate Query',
      instructions:
        'This query fails because `department_id` is selected alongside `COUNT(*)` without a `GROUP BY` clause. Fix it so it runs cleanly and shows counts per department.',
      difficulty: 'Intermediate',
      xpReward: 80,
      language: 'sql',
      starterCode: 'SELECT department_id, COUNT(*) AS team_size\nFROM employees\nORDER BY team_size DESC;',
      solutionCode:
        'SELECT department_id, COUNT(*) AS team_size\nFROM employees\nGROUP BY department_id\nORDER BY team_size DESC;',
      hints: ['Add GROUP BY department_id between FROM and ORDER BY.'],
      testCases: [
        {
          id: 'tc-dbg-sql',
          description: 'Query groups by department_id and returns at least 3 departments',
          expectedRegex: 'group\\s+by\\s+department_id',
          expectedMinRows: 3,
        },
      ],
    });
  } else if (language === 'cpp') {
    list.push({
      id: `ex-debug-${topicId}`,
      topicId,
      type: 'debugging',
      title: 'Debugging Lab: Fix Integer Division in C++',
      instructions:
        'Integer division `5 / 2` truncates to `2`. Fix the calculation using `static_cast<double>(5) / 2` so it prints `Average: 2.5`.',
      difficulty: 'Beginner',
      xpReward: 80,
      language: 'cpp',
      starterCode: '#include <iostream>\nusing namespace std;\n\nint main() {\n  double avg = 5 / 2;\n  cout << "Average: " << avg << "\\n";\n  return 0;\n}',
      solutionCode: '#include <iostream>\nusing namespace std;\n\nint main() {\n  double avg = static_cast<double>(5) / 2;\n  cout << "Average: " << avg << "\\n";\n  return 0;\n}',
      hints: ['Cast at least one operand using static_cast<double>(5) before dividing by 2.'],
      testCases: [
        {
          id: 'tc-dbg-cpp',
          description: 'Compiles cleanly and prints "Average: 2.5"',
          expectedStdoutContains: 'Average: 2.5',
        },
      ],
    });
  } else if (language === 'html') {
    list.push({
      id: `ex-debug-${topicId}`,
      topicId,
      type: 'debugging',
      title: 'Debugging Lab: Fix Unclosed Tag & Missing Alt',
      instructions:
        'Fix the broken heading closing tag and add an `alt="Profile chart"` attribute to the `<img>` element.',
      difficulty: 'Beginner',
      xpReward: 80,
      language: 'html',
      starterCode: '<main>\n  <h1>Quarterly Report</h2>\n  <img src="chart.png">\n</main>',
      solutionCode: '<main>\n  <h1>Quarterly Report</h1>\n  <img src="chart.png" alt="Profile chart">\n</main>',
      hints: ['Match <h1> with </h1> and add alt="..." on <img>.'],
      testCases: [
        {
          id: 'tc-dbg-html',
          description: 'Uses matching <h1>...</h1> and includes alt attribute',
          expectedRegex: '<h1>[\\s\\S]*<\\/h1>[\\s\\S]*alt=',
        },
      ],
    });
  } else if (language === 'css') {
    list.push({
      id: `ex-debug-${topicId}`,
      topicId,
      type: 'debugging',
      title: 'Debugging Lab: Fix Unclosed CSS Brace',
      instructions:
        'The `.card` rule block is missing a closing `}` and needs `padding: 16px;`. Fix it so CSS renders cleanly.',
      difficulty: 'Beginner',
      xpReward: 80,
      language: 'css',
      starterCode: '.card {\n  color: #0f172a;\n  padding: 16px;',
      solutionCode: '.card {\n  color: #0f172a;\n  padding: 16px;\n}',
      hints: ['Add the missing closing curly brace } at the end of .card.'],
      testCases: [
        {
          id: 'tc-dbg-css',
          description: 'Applies balanced CSS rules cleanly',
          expectedStdoutContains: 'CSS3 Applied OK',
        },
      ],
    });
  } else {
    list.push({
      id: `ex-debug-${topicId}`,
      topicId,
      type: 'debugging',
      title: 'Debugging Lab: Fix the TypeError Bug',
      instructions:
        'The code below tries to add a string and an integer, raising a TypeError. Fix it so it prints `Total items: 25`.',
      difficulty: 'Beginner',
      xpReward: 80,
      language: 'python',
      starterCode: 'count = "20"\nbonus = 5\ntotal = count + bonus\nprint("Total items:", total)\n',
      solutionCode: 'count = "20"\nbonus = 5\ntotal = int(count) + bonus\nprint("Total items:", total)\n',
      hints: ['Convert count to an integer using int(count) before adding bonus.'],
      testCases: [
        {
          id: 'tc-dbg-py',
          description: 'Executes with zero errors and prints "Total items: 25"',
          expectedStdoutContains: 'Total items: 25',
        },
      ],
    });
  }

  return list;
}

export async function getTopicWorkspaceConfig(
  topicIdOrSlug: string,
  subtopicId?: string | null
): Promise<TopicWorkspaceConfig | null> {
  const db = await getDb();
  const row = queryOne<Record<string, unknown>>(
    db,
    `SELECT t.*, ch.title AS chapter_title, c.id AS course_db_id, c.slug AS course_slug,
            c.title AS course_title, c.technology AS course_tech
     FROM topics t
     JOIN chapters ch ON ch.id = t.chapter_id
     JOIN courses c ON c.id = t.course_id
     WHERE t.id = ? OR t.slug = ?`,
    [topicIdOrSlug, topicIdOrSlug]
  );

  if (!row) return null;

  const topicId = String(row.id);
  const topicTitle = String(row.title);
  const courseTitle = String(row.course_title);
  const chapterTitle = String(row.chapter_title);
  const summary = String(row.summary || '');
  const description = String(row.description || '');
  const technology = String(row.course_tech || 'Python');

  let subtopicTitle: string | null = null;
  let subtopicCode: { title?: string; code?: string; language?: string } | null = null;
  let subtopicExercise: Record<string, any> | null = null;

  if (subtopicId) {
    const sub = queryOne<Record<string, unknown>>(
      db,
      `SELECT * FROM subtopics WHERE id = ? AND topic_id = ?`,
      [subtopicId, topicId]
    );
    if (sub) {
      subtopicTitle = String(sub.title);
      const examples = safeJson<Array<{ title?: string; code?: string; language?: string }>>(
        sub.code_examples_json,
        []
      );
      if (examples[0]) subtopicCode = examples[0];
      const exs = safeJson<Record<string, any>[]>(sub.exercises_json, []);
      if (exs[0]) subtopicExercise = exs[0];
    }
  }

  const rawCodeExample =
    subtopicCode ||
    safeJson<{ title?: string; code?: string; language?: string } | null>(row.code_example_json, null);
  const rawExercise =
    subtopicExercise || safeJson<Record<string, any> | null>(row.exercise_json, null);
  const rawQuiz = safeJson<Record<string, any> | null>(row.quiz_json, null);

  const domain = detectDomain(technology, courseTitle, chapterTitle, topicTitle, description);
  const language = mapLanguage(technology, rawExercise?.language || rawCodeExample?.language);

  const preferredMode: WorkspaceMode =
    domain === 'fastapi'
      ? 'diagram'
      : domain === 'sql' ||
        domain === 'ml' ||
        domain === 'intro_syntax' ||
        domain === 'variables' ||
        domain === 'strings' ||
        domain === 'collections' ||
        domain === 'control_flow' ||
        domain === 'functions' ||
        domain === 'oop' ||
        domain === 'dsa'
      ? 'visual'
      : 'code_lab';

  const visuals = buildVisualsForDomain({
    domain,
    technology,
    topicId,
    subtopicId: subtopicId || null,
    chapterTitle,
    topicTitle,
    subtopicTitle,
    summary,
    description,
  });
  const diagram = buildInteractiveDiagramForDomain(domain, subtopicTitle || topicTitle);
  const starterCells = buildStarterCells(
    language,
    subtopicTitle ? `${topicTitle}: ${subtopicTitle}` : topicTitle,
    summary,
    rawCodeExample,
    rawExercise?.starterCode
  );
  const videos = buildVideosForTopic(
    subtopicTitle || topicTitle,
    summary,
    description,
    starterCells[1]?.content || '',
    visuals
  );
  const exercises = buildExercisesForTopic({
    topicId,
    topicTitle: subtopicTitle || topicTitle,
    language,
    rawExercise,
    rawQuiz,
  });

  const requiredLibraries =
    language === 'python'
      ? domain === 'ml'
        ? ['numpy', 'pandas', 'scikit-learn', 'matplotlib']
        : domain === 'fastapi'
        ? ['fastapi', 'pydantic', 'httpx']
        : ['python-stdlib']
      : language === 'sql'
      ? ['sqlite3']
      : language === 'cpp'
      ? ['C++17 (g++)', 'STL (<vector>, <algorithm>, <iostream>)']
      : language === 'html'
      ? ['HTML5', 'DOM', 'ARIA']
      : language === 'css'
      ? ['CSS3', 'Flexbox', 'Grid']
      : [language];

  // Check if owner saved custom workspace overrides
  const overrideRow = queryOne<{ config_json: string }>(
    db,
    `SELECT config_json FROM topic_workspace_configs WHERE topic_id = ?`,
    [topicId]
  );
  const override = overrideRow ? safeJson<Partial<TopicWorkspaceConfig>>(overrideRow.config_json, {}) : {};

  return {
    topicId,
    subtopicId: subtopicId || null,
    courseId: String(row.course_slug),
    courseTitle,
    chapterTitle,
    topicTitle,
    subtopicTitle,
    preferredMode: override.preferredMode || preferredMode,
    requiresCode: override.requiresCode ?? true,
    language: override.language || language,
    runtimeEnvironment:
      language === 'python'
        ? 'Persistent Python 3 Kernel'
        : language === 'sql'
        ? 'Persistent SQLite Engine'
        : language === 'cpp'
        ? 'GCC G++ (C++17) Compiler'
        : language === 'html'
        ? 'Live HTML5 DOM Preview Sandbox'
        : language === 'css'
        ? 'Live CSS3 Style Engine Sandbox'
        : language === 'javascript' || language === 'typescript'
        ? 'Persistent Node.js Kernel'
        : `Isolated ${language.toUpperCase()} Runtime`,
    requiredLibraries: override.requiredLibraries || requiredLibraries,
    visuals: override.visuals && override.visuals.length > 0 ? override.visuals : visuals,
    videos: override.videos && override.videos.length > 0 ? override.videos : videos,
    diagram: override.diagram || diagram,
    starterCells: override.starterCells && override.starterCells.length > 0 ? override.starterCells : starterCells,
    exercises: override.exercises && override.exercises.length > 0 ? override.exercises : exercises,
  };
}

// ============================================================================
// Real Backend Exercise Evaluation (Test-Case Driven, Never AI-Only!)
// ============================================================================
export interface ExerciseSubmissionResult {
  exerciseId: string;
  passed: boolean;
  score: number;
  feedback: string;
  testResults: { id: string; description: string; passed: boolean; detail: string }[];
  executionOutput?: {
    stdout: string;
    stderr: string;
    exitCode: number;
    executionTimeMs: number;
    html?: string;
    table?: { columns: string[]; rows: (string | number | null)[][] };
  };
}

export async function evaluateClassroomExerciseSubmission(params: {
  userId: string;
  topicId: string;
  exerciseId: string;
  code?: string;
  language?: NotebookLanguage;
  selectedOptionIndex?: number;
  blankAnswers?: string[];
  orderedLines?: string[];
}): Promise<ExerciseSubmissionResult> {
  const workspace = await getTopicWorkspaceConfig(params.topicId);
  if (!workspace) {
    throw new Error('Topic workspace not found for exercise evaluation.');
  }
  const exercise =
    workspace.exercises.find((e) => e.id === params.exerciseId) || workspace.exercises[0];
  if (!exercise) {
    throw new Error('Exercise not found.');
  }

  let passed = false;
  let score = 0;
  let feedback = '';
  const testResults: { id: string; description: string; passed: boolean; detail: string }[] = [];
  let executionOutput: ExerciseSubmissionResult['executionOutput'];

  if (exercise.type === 'coding' || exercise.type === 'sql' || exercise.type === 'debugging') {
    const code = String(params.code || '');
    const lang = params.language || exercise.language || workspace.language;
    const evalSessionId = `eval_${params.userId.slice(0, 12)}_${Date.now().toString(36)}`;
    const out = await executeNotebookCode({
      sessionId: evalSessionId,
      language: lang,
      code,
    });
    executionOutput = {
      stdout: out.stdout,
      stderr: out.stderr,
      exitCode: out.exitCode,
      executionTimeMs: out.executionTimeMs,
      html: out.html,
      table: out.table,
    };

    const cases = exercise.testCases && exercise.testCases.length > 0
      ? exercise.testCases
      : [{ id: 'tc-runtime', description: 'Code runs cleanly with zero errors' }];

    for (const tc of cases) {
      let tcPassed = out.exitCode === 0 && !out.stderr.trim();
      let detail = tcPassed ? 'Passed cleanly' : out.stderr || `Exited with status ${out.exitCode}`;

      if (tcPassed && tc.expectedStdoutContains) {
        const needle = tc.expectedStdoutContains.trim().toLowerCase();
        const combined = `${out.stdout}\n${out.resultValue || ''}`.toLowerCase();
        if (!combined.includes(needle)) {
          tcPassed = false;
          detail = `Expected output to include "${tc.expectedStdoutContains}", got "${out.stdout.trim() || '(empty)'}"`;
        }
      }

      if (tcPassed && tc.expectedRegex) {
        try {
          const re = new RegExp(tc.expectedRegex, 'is');
          if (!re.test(code)) {
            tcPassed = false;
            detail = 'Code did not satisfy the required structural pattern.';
          }
        } catch {
          // ignore malformed regex
        }
      }

      if (tcPassed && tc.expectedMinRows !== undefined) {
        const rowCount = out.table?.rows.length ?? 0;
        if (rowCount < tc.expectedMinRows) {
          tcPassed = false;
          detail = `Expected at least ${tc.expectedMinRows} rows, got ${rowCount}.`;
        }
      }

      if (tcPassed && !tc.expectedStdoutContains && !tc.expectedRegex && tc.expectedMinRows === undefined) {
        if (!out.stdout.trim() && !out.resultValue && !(out.table && out.table.rows.length > 0)) {
          tcPassed = false;
          detail = 'Code ran without error, but produced no output.';
        }
      }

      testResults.push({
        id: tc.id,
        description: tc.description,
        passed: tcPassed,
        detail,
      });
    }

    const passedCount = testResults.filter((t) => t.passed).length;
    passed = testResults.length > 0 && passedCount === testResults.length;
    score = testResults.length > 0 ? Math.round((passedCount / testResults.length) * 100) : 0;
    feedback = passed
      ? `All ${testResults.length} backend test case(s) passed in ${out.executionTimeMs}ms.`
      : testResults.find((t) => !t.passed)?.detail || 'One or more test cases failed.';
  } else if (exercise.type === 'mcq') {
    const selected = Number(params.selectedOptionIndex ?? -1);
    const expected = Number(exercise.correctOptionIndex ?? 0);
    passed = selected === expected;
    score = passed ? 100 : 0;
    feedback = passed
      ? exercise.explanation || 'Correct answer!'
      : `Incorrect option selected. ${exercise.hints[0] || 'Review the explanation on the left and try again.'}`;
    testResults.push({
      id: 'tc-mcq',
      description: 'Selected option matches official answer key',
      passed,
      detail: passed ? 'Verified' : 'Selected option does not match',
    });
  } else if (exercise.type === 'fill_blank') {
    const answers = Array.isArray(params.blankAnswers) ? params.blankAnswers : [];
    const expectedGroups = exercise.acceptedAnswers || [];
    let matched = 0;
    expectedGroups.forEach((group, idx) => {
      const userVal = String(answers[idx] || '').trim().toLowerCase();
      const ok = group.some((g) => g.trim().toLowerCase() === userVal);
      if (ok) matched += 1;
      testResults.push({
        id: `blank-${idx + 1}`,
        description: `Blank #${idx + 1}`,
        passed: ok,
        detail: ok ? 'Exact match' : 'Check keyword spelling or syntax',
      });
    });
    passed = expectedGroups.length > 0 && matched === expectedGroups.length;
    score = expectedGroups.length > 0 ? Math.round((matched / expectedGroups.length) * 100) : 0;
    feedback = passed
      ? exercise.explanation || 'Every blank matches perfectly!'
      : `${matched}/${expectedGroups.length} blanks correct. Review the hint and try again.`;
  } else if (exercise.type === 'code_order') {
    const submitted = Array.isArray(params.orderedLines) ? params.orderedLines : [];
    const expected = exercise.correctOrder || [];
    let matched = 0;
    expected.forEach((line, idx) => {
      const ok = (submitted[idx] || '').trim() === line.trim();
      if (ok) matched += 1;
      testResults.push({
        id: `line-${idx + 1}`,
        description: `Line ${idx + 1} placement`,
        passed: ok,
        detail: ok ? 'In correct execution position' : 'Out of order',
      });
    });
    passed = expected.length > 0 && matched === expected.length;
    score = expected.length > 0 ? Math.round((matched / expected.length) * 100) : 0;
    feedback = passed
      ? exercise.explanation || 'Perfect execution sequence!'
      : `${matched}/${expected.length} lines in the right position.`;
  }

  // Persist submission in SQLite
  const db = await getDb();
  const now = new Date().toISOString();
  executeSql(
    db,
    `INSERT INTO classroom_exercise_submissions (
      id, user_id, exercise_id, topic_id, course_id, exercise_type,
      submitted_payload_json, passed, score, feedback, details_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      generateId('exsub'),
      params.userId,
      exercise.id,
      workspace.topicId,
      workspace.courseId,
      exercise.type,
      JSON.stringify({
        code: params.code,
        selectedOptionIndex: params.selectedOptionIndex,
        blankAnswers: params.blankAnswers,
        orderedLines: params.orderedLines,
      }),
      passed ? 1 : 0,
      score,
      feedback,
      JSON.stringify({ testResults }),
      now,
    ]
  );
  persistDatabase();

  return {
    exerciseId: exercise.id,
    passed,
    score,
    feedback,
    testResults,
    executionOutput,
  };
}

export async function getUserTopicExerciseSubmissions(
  userId: string,
  topicId: string
): Promise<
  Array<{
    id: string;
    exerciseId: string;
    exerciseType: string;
    passed: boolean;
    score: number;
    feedback: string;
    createdAt: string;
  }>
> {
  const db = await getDb();
  const rows = queryAll<Record<string, unknown>>(
    db,
    `SELECT id, exercise_id, exercise_type, passed, score, feedback, created_at
     FROM classroom_exercise_submissions
     WHERE user_id = ? AND topic_id = ?
     ORDER BY created_at DESC LIMIT 30`,
    [userId, topicId]
  );
  return rows.map((r) => ({
    id: String(r.id),
    exerciseId: String(r.exercise_id),
    exerciseType: String(r.exercise_type),
    passed: Number(r.passed) === 1,
    score: Number(r.score),
    feedback: String(r.feedback || ''),
    createdAt: String(r.created_at),
  }));
}
