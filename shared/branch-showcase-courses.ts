export type BranchName =
  | 'CSE'
  | 'CSE-AIML'
  | 'CSE-DS'
  | 'CSA'
  | 'ECE / Core'
  | 'IT / Software';

export type ShowcaseDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type ShowcaseLanguage = 'python' | 'sql' | 'javascript' | 'java';

export interface ShowcaseCourseSeed {
  id: string;
  title: string;
  shortDescription: string;
  description: string;
  branch: BranchName;
  technology: string;
  difficulty: ShowcaseDifficulty;
  /** Actual interactive duration currently available in the preview lab (in hours; 0.2h shown as "10 min preview") */
  durationHours: number;
  /** Target full-course hours once all planned chapters are published */
  plannedDurationHours: number;
  instructorName: string;
  instructorRole: string;
  /** Unique 16:9 raster cover when available; subjects without a raster path render bespoke architectural SVG artwork */
  image?: string;
  skills: string[];
  learningOutcomes: string[];
  prerequisites: string[];
  plannedTopics: string[];
  /** Concise verified domain knowledge used to ground the AI Teacher for this subject */
  aiTeachingContext: string;
  /** Domain-specific expert persona title for the AI Teacher */
  aiPersonaTitle: string;
  /** Pedagogical focus style for the AI Teacher */
  aiPersonaStyle: string;
  previewLanguage: ShowcaseLanguage;
  previewStarterCode: string;
  previewSolutionCode: string;
  previewExpectedOutput: string;
}

export const SHOWCASE_COURSE_SEEDS: ShowcaseCourseSeed[] = [
  // --- CSE (Computer Science & Engineering) — joins Python, Java, and SQL Masterclasses ---
  {
    id: 'cse-dsa-algorithms',
    title: 'Data Structures & Algorithms',
    shortDescription:
      'Analyze Big-O complexity and implement hash maps, linked lists, trees, graphs, and dynamic programming in Python.',
    description:
      'Build algorithmic problem-solving fluency across linear and hierarchical data structures, shortest-path graph algorithms, and dynamic programming patterns used in software engineering and technical interviews.',
    branch: 'CSE',
    technology: 'Algorithms',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 16,
    instructorName: 'Prof. Arvind Rao',
    instructorRole: 'CSE Algorithms Lead',
    image: '/src/assets/images/visual_python_dsa_structures_1797242309095.jpg',
    skills: ['Big-O Complexity', 'Arrays & Hash Maps', 'Trees & Graphs', 'Dynamic Programming'],
    learningOutcomes: [
      'Evaluate time and space complexity using Big-O notation across loops and recursion',
      'Implement hash maps, stacks, queues, binary search trees, and graph BFS/DFS traversals',
      'Break optimization problems into overlapping subproblems using memoization and tabulation',
    ],
    prerequisites: ['Python or Java fundamentals'],
    plannedTopics: [
      'Asymptotic Analysis & Big-O',
      'Arrays, Hash Maps & Linked Lists',
      'Stacks, Queues & Binary Trees',
      'Graph Traversals & Shortest Paths',
      'Greedy & Dynamic Programming',
    ],
    aiTeachingContext:
      'Core DSA concepts: asymptotic Big-O time/space tradeoffs, O(1) average hash-map lookups (Two Sum pattern), pointer manipulation in linked lists, FIFO queues vs LIFO stacks, BST invariants, BFS level-order vs DFS recursion on graphs, and dynamic programming state transitions.',
    aiPersonaTitle: 'Senior Algorithms & Data Structures Instructor',
    aiPersonaStyle:
      'Teach algorithms by tracing small concrete inputs step by step, contrasting naive brute-force complexity against optimal data structure choices, and highlighting edge cases cleanly.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Two Sum in O(n) time using a hash map\nnums = [2, 7, 11, 15]\ntarget = 9\nseen = {}\nfor i, n in enumerate(nums):\n    if target - n in seen:\n        print([seen[target - n], i])\n    seen[n] = i\n`,
    previewSolutionCode: `nums = [2, 7, 11, 15]\ntarget = 9\nseen = {}\nfor i, n in enumerate(nums):\n    if target - n in seen:\n        print([seen[target - n], i])\n    seen[n] = i\n`,
    previewExpectedOutput: '[0, 1]',
  },
  {
    id: 'cse-operating-systems',
    title: 'Operating Systems & Concurrency',
    shortDescription:
      'Learn how kernels schedule CPU processes, coordinate threads safely, prevent deadlocks, and manage virtual memory.',
    description:
      'Explore core operating system internals including process lifecycles, preemptive CPU scheduling, mutexes and semaphores, deadlock avoidance, paging, and file-system storage layouts.',
    branch: 'CSE',
    technology: 'OS & Systems',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Dr. Kavya Nair',
    instructorRole: 'Systems Faculty',
    skills: ['Processes & Threads', 'CPU Scheduling', 'Concurrency & Locks', 'Virtual Memory'],
    learningOutcomes: [
      'Compare FCFS, Shortest Job First, and Round-Robin CPU scheduling metrics',
      'Prevent race conditions and deadlocks using mutexes, semaphores, and lock ordering',
      'Trace virtual-to-physical address translation via page tables and TLB caches',
    ],
    prerequisites: ['Basic programming and computer organization'],
    plannedTopics: [
      'Processes, PCB & Threads',
      'Preemptive CPU Scheduling',
      'Synchronization & Deadlocks',
      'Paging & Virtual Memory',
      'File Systems & Disk I/O',
    ],
    aiTeachingContext:
      'Core OS concepts: user vs kernel mode, process control blocks vs lightweight threads sharing address space, turnaround/waiting time in Round-Robin scheduling, Coffman deadlock conditions, mutex/semaphore synchronization, and demand paging with page faults.',
    aiPersonaTitle: 'Senior Operating Systems & Concurrency Instructor',
    aiPersonaStyle:
      'Make OS internals tangible with clear timelines of CPU bursts, memory frames, and thread interleavings so learners can visualize what the kernel does on every context switch.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Compute total CPU burst time across queued processes\nbursts = [4, 3, 5]\nprint("Total CPU burst:", sum(bursts))\n`,
    previewSolutionCode: `bursts = [4, 3, 5]\nprint("Total CPU burst:", sum(bursts))\n`,
    previewExpectedOutput: 'Total CPU burst: 12',
  },
  {
    id: 'cse-computer-networks',
    title: 'Computer Networks & Protocols',
    shortDescription:
      'Trace packets across the TCP/IP and OSI layers, calculate CIDR subnets, and understand DNS, HTTP, and TLS.',
    description:
      'Understand how modern networks move data reliably across the internet—from Ethernet frames and IPv4/IPv6 subnetting to TCP handshakes, congestion control, DNS resolution, and HTTPS security.',
    branch: 'CSE',
    technology: 'Networking',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 10,
    instructorName: 'Marcus Vance',
    instructorRole: 'Principal Network Architect',
    image: '/src/assets/images/course_networking_protocols_1797358104120.jpg',
    skills: ['TCP/IP & OSI Model', 'CIDR Subnetting', 'DNS & HTTP', 'TLS Handshakes'],
    learningOutcomes: [
      'Map real-world protocols accurately to the OSI and TCP/IP reference layers',
      'Calculate network addresses, broadcast ranges, and usable hosts for CIDR subnets',
      'Trace DNS lookups, TCP three-way handshakes, and TLS encrypted HTTP requests',
    ],
    prerequisites: ['Basic command-line familiarity'],
    plannedTopics: [
      'OSI & TCP/IP Encapsulation',
      'IPv4/IPv6 & CIDR Subnetting',
      'TCP Handshake & Congestion Control',
      'DNS Resolution & HTTP/2–3',
      'TLS Certificates & Network Security',
    ],
    aiTeachingContext:
      'Core networking concepts: 7-layer OSI vs 4-layer TCP/IP stack, packet encapsulation (Frame -> Packet -> Segment), CIDR host formula 2^(32-prefix)-2, TCP SYN/SYN-ACK/ACK handshake vs stateless UDP, DNS recursive lookup, and TLS public-key exchange.',
    aiPersonaTitle: 'Senior Computer Networks Instructor',
    aiPersonaStyle:
      'Walk learners through the exact journey of a real packet from browser click to server response, keeping headers, ports, IP masks, and protocol guarantees crystal clear.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Calculate usable host addresses in a /24 CIDR subnet\nprefix = 24\nusable_hosts = (2 ** (32 - prefix)) - 2\nprint("Usable hosts:", usable_hosts)\n`,
    previewSolutionCode: `prefix = 24\nusable_hosts = (2 ** (32 - prefix)) - 2\nprint("Usable hosts:", usable_hosts)\n`,
    previewExpectedOutput: 'Usable hosts: 254',
  },
  {
    id: 'cse-fullstack-web',
    title: 'Full-Stack Web Engineering',
    shortDescription:
      'Build interactive web applications with TypeScript, React components, Node.js REST APIs, and database persistence.',
    description:
      'Learn end-to-end modern web development—from semantic HTML/CSS and TypeScript state management in React to validated Express REST APIs, authentication flows, and deployment.',
    branch: 'CSE',
    technology: 'Web & React',
    difficulty: 'Beginner',
    durationHours: 1,
    plannedDurationHours: 14,
    instructorName: 'Elena Rostova',
    instructorRole: 'Staff Frontend Engineer',
    image: '/src/assets/images/visual_fastapi_architecture_1796977594222.jpg',
    skills: ['TypeScript & React', 'Modern REST & FastAPI', 'Node.js & Express', 'OAuth & Sessions'],
    learningOutcomes: [
      'Build typed, reusable React components with hooks and clean state flow',
      'Design validated REST API routes with proper HTTP status codes and error handling',
      'Connect frontend views securely to persistent backend storage',
    ],
    prerequisites: ['Basic HTML, CSS, or any programming language'],
    plannedTopics: [
      'Modern JavaScript & TypeScript',
      'React Components, Props & Hooks',
      'REST API Design with Node & Express',
      'Authentication, Sessions & Security',
      'Production Build & Deployment',
    ],
    aiTeachingContext:
      'Core full-stack concepts: HTTP request/response lifecycle, REST resource routing, React unidirectional data flow and hooks (useState/useEffect/useMemo), TypeScript type safety across client/server contracts, CORS, and input validation.',
    aiPersonaTitle: 'Staff Full-Stack Web Engineering Instructor',
    aiPersonaStyle:
      'Connect browser UI behavior directly to HTTP requests and backend handlers with clean, modern JavaScript/TypeScript examples.',
    previewLanguage: 'javascript',
    previewStarterCode: `// Preview: Count protected API endpoints in a service router\nconst routes = ['/api/users', '/api/courses', '/health'];\nconsole.log('API routes:', routes.filter(r => r.startsWith('/api')).length);\n`,
    previewSolutionCode: `const routes = ['/api/users', '/api/courses', '/health'];\nconsole.log('API routes:', routes.filter(r => r.startsWith('/api')).length);\n`,
    previewExpectedOutput: 'API routes: 2',
  },

  // --- CSE-AIML (Artificial Intelligence & Machine Learning) ---
  {
    id: 'aiml-machine-learning',
    title: 'Machine Learning Foundations',
    shortDescription:
      'Train, tune, and evaluate supervised and unsupervised models including regression, trees, and clustering in Python.',
    description:
      'Master the practical machine learning workflow modeled on real industry pipelines: train/validation splitting, feature engineering, linear models, gradient-boosted trees, and unbiased evaluation metrics.',
    branch: 'CSE-AIML',
    technology: 'Machine Learning',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 14,
    instructorName: 'Dr. Maya Lin',
    instructorRole: 'Principal ML Scientist',
    image: '/src/assets/images/visual_ml_pipeline_1796977594305.jpg',
    skills: ['Supervised Learning', 'Feature Engineering', 'Cross-Validation', 'Scikit-Learn'],
    learningOutcomes: [
      'Build leak-free preprocessing and model training pipelines',
      'Diagnose overfitting and underfitting using k-fold cross-validation',
      'Choose appropriate metrics such as MAE, RMSE, F1-score, and ROC-AUC',
    ],
    prerequisites: ['Python fundamentals and basic linear algebra'],
    plannedTopics: [
      'Supervised Learning & Regression',
      'Classification & Regularization',
      'Decision Trees & Ensembles',
      'Clustering & Dimensionality Reduction',
      'Cross-Validation & Model Evaluation',
    ],
    aiTeachingContext:
      'Core ML concepts: bias-variance tradeoff, preventing data leakage via fit-on-train-only pipelines, regression metrics (MAE, RMSE, R^2), classification metrics (precision, recall, F1, ROC-AUC), regularization (L1/L2), and ensemble boosting vs bagging.',
    aiPersonaTitle: 'Principal Machine Learning Instructor',
    aiPersonaStyle:
      'Explain ML intuitively with real data tables, clear error calculations, and practical guardrails against overfitting and data leakage.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Compute Mean Absolute Error (MAE) for model predictions\ny_true = [10, 20, 30]\ny_pred = [12, 19, 27]\nmae = sum(abs(a - b) for a, b in zip(y_true, y_pred)) / len(y_true)\nprint(f"MAE: {mae:.1f}")\n`,
    previewSolutionCode: `y_true = [10, 20, 30]\ny_pred = [12, 19, 27]\nmae = sum(abs(a - b) for a, b in zip(y_true, y_pred)) / len(y_true)\nprint(f"MAE: {mae:.1f}")\n`,
    previewExpectedOutput: 'MAE: 2.0',
  },
  {
    id: 'aiml-deep-learning',
    title: 'Deep Learning & Neural Networks',
    shortDescription:
      'Design neural networks, backpropagation loops, convolutional architectures, and attention layers with PyTorch.',
    description:
      'Build deep learning intuition from first principles: tensor operations, activation functions, automatic differentiation, gradient descent optimization, CNNs, and modern Transformer blocks.',
    branch: 'CSE-AIML',
    technology: 'Deep Learning',
    difficulty: 'Advanced',
    durationHours: 1,
    plannedDurationHours: 16,
    instructorName: 'Dr. Priya Menon',
    instructorRole: 'Deep Learning Researcher',
    image: '/src/assets/images/course_deep_learning_1797358101243.jpg',
    skills: ['Neural Networks', 'Backpropagation', 'PyTorch', 'CNNs & Attention'],
    learningOutcomes: [
      'Trace forward passes, non-linear activations, loss computation, and gradient updates',
      'Construct and train multi-layer perceptrons and convolutional networks in PyTorch',
      'Stabilize training with normalization, dropout, and learning-rate schedules',
    ],
    prerequisites: ['Machine Learning Foundations and Python'],
    plannedTopics: [
      'Perceptrons, Activations & Loss',
      'Backpropagation & PyTorch Autograd',
      'Convolutional Neural Networks',
      'Regularization & Optimizers (AdamW)',
      'Attention & Transformer Blocks',
    ],
    aiTeachingContext:
      'Core Deep Learning concepts: linear layers + non-linear activations (ReLU/GELU), chain-rule backpropagation, vanishing/exploding gradients, cross-entropy vs MSE loss, SGD vs AdamW optimizers, batch/layer normalization, and self-attention weights.',
    aiPersonaTitle: 'Senior Deep Learning & PyTorch Instructor',
    aiPersonaStyle:
      'Demystify neural networks by showing exact numbers flowing through weights, activations, and gradients before scaling up to tensor code.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Apply ReLU activation to raw neuron logits\nlogits = [-2.5, 0.0, 1.4, -0.3, 3.2]\nactivated = [max(0.0, x) for x in logits]\nprint(activated)\n`,
    previewSolutionCode: `logits = [-2.5, 0.0, 1.4, -0.3, 3.2]\nactivated = [max(0.0, x) for x in logits]\nprint(activated)\n`,
    previewExpectedOutput: '[0.0, 0.0, 1.4, 0.0, 3.2]',
  },
  {
    id: 'aiml-generative-ai-llms',
    title: 'Generative AI & LLM Engineering',
    shortDescription:
      'Build grounded RAG pipelines, agentic workflows with MCP & tool calling, vector embeddings, and automated LLM evals.',
    description:
      'Learn modern LLM & agent application engineering: tokenization and context budgeting, structured JSON prompting, semantic vector retrieval (RAG), MCP & multi-step tool-calling agents, guardrails, and automated hallucination evals.',
    branch: 'CSE-AIML',
    technology: 'Generative AI',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 10,
    instructorName: 'Dr. Rohan Kulkarni',
    instructorRole: 'Applied AI Architect',
    skills: ['Agentic Workflows & MCP', 'RAG & Vector Search', 'Tool Calling', 'Automated LLM Evals'],
    learningOutcomes: [
      'Build Retrieval-Augmented Generation (RAG) workflows with chunking and semantic search',
      'Enforce reliable structured JSON outputs and multi-step tool-calling agents',
      'Measure faithfulness, grounding accuracy, and latency with systematic eval sets',
    ],
    prerequisites: ['Python programming basics'],
    plannedTopics: [
      'Transformer & Token Foundations',
      'Structured Prompting & Schemas',
      'Embeddings & Vector Search (RAG)',
      'Tool Calling & Agent Loops',
      'Evaluation, Safety & Guardrails',
    ],
    aiTeachingContext:
      'Core GenAI/LLM engineering concepts: subword tokenization, context-window budgeting, temperature/sampling, cosine similarity over vector embeddings, chunk overlap strategies for RAG, strict JSON schema outputs, and grounding faithfulness metrics.',
    aiPersonaTitle: 'Principal Applied AI & LLM Instructor',
    aiPersonaStyle:
      'Focus on practical engineering patterns that make LLM systems accurate, verifiable, fast, and resilient against hallucinations.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Estimate word token count for a prompt snippet\ntext = "Retrieval augmented generation grounds AI answers in verified facts"\nprint("Word tokens:", len(text.split()))\n`,
    previewSolutionCode: `text = "Retrieval augmented generation grounds AI answers in verified facts"\nprint("Word tokens:", len(text.split()))\n`,
    previewExpectedOutput: 'Word tokens: 9',
  },
  {
    id: 'aiml-nlp-computer-vision',
    title: 'NLP & Computer Vision Systems',
    shortDescription:
      'Build text processing, named-entity extraction, image classification, and object detection pipelines in Python.',
    description:
      'Develop applied multimodal AI skills across natural language processing and computer vision—covering tokenization, embeddings, transfer learning, bounding-box detection, and vision-language models.',
    branch: 'CSE-AIML',
    technology: 'NLP & Vision',
    difficulty: 'Advanced',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Dr. Nadia Chen',
    instructorRole: 'Multimodal AI Lead',
    skills: ['Text Tokenization', 'Image Classification', 'Object Detection', 'Multimodal AI'],
    learningOutcomes: [
      'Preprocess text with subword tokenization, embeddings, and classification heads',
      'Apply data augmentation, transfer learning, and IoU evaluation for vision models',
      'Combine visual and text representations for multimodal search and reasoning',
    ],
    prerequisites: ['Deep Learning & Neural Networks'],
    plannedTopics: [
      'Text Normalization & Tokenization',
      'Semantic Similarity & NER',
      'Image Classification & Transfer Learning',
      'Object Detection & IoU Metrics',
      'Multimodal Vision-Language Pipelines',
    ],
    aiTeachingContext:
      'Core NLP & Vision concepts: normalization/tokenization/lemmatization, TF-IDF vs dense embeddings, NER tagging, image tensors (H x W x C), convolution filters, bounding-box Intersection over Union (IoU), and contrastive vision-language alignment.',
    aiPersonaTitle: 'Senior NLP & Computer Vision Instructor',
    aiPersonaStyle:
      'Show concrete text tokens and pixel/bounding-box matrices so learners understand exactly how raw language and images become numerical features.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Normalize and tokenize raw text input\nsentence = "Natural Language Processing!"\ntokens = [w.strip("!").lower() for w in sentence.split()]\nprint(tokens)\n`,
    previewSolutionCode: `sentence = "Natural Language Processing!"\ntokens = [w.strip("!").lower() for w in sentence.split()]\nprint(tokens)\n`,
    previewExpectedOutput: "['natural', 'language', 'processing']",
  },

  // --- CSE-DS (Data Science & Analytics) ---
  {
    id: 'ds-statistics-probability',
    title: 'Data Science & Applied Statistics',
    shortDescription:
      'Apply probability distributions, confidence intervals, p-values, and hypothesis testing to real datasets.',
    description:
      'Build rigorous statistical intuition modeled on modern data science teams: descriptive summaries, probability rules, the Central Limit Theorem, A/B testing power analysis, and regression inference.',
    branch: 'CSE-DS',
    technology: 'Statistics',
    difficulty: 'Beginner',
    durationHours: 1,
    plannedDurationHours: 8,
    instructorName: 'Dr. Ananya Sharma',
    instructorRole: 'Lead Quantitative Scientist',
    skills: ['Probability', 'Hypothesis Testing', 'A/B Testing', 'Confidence Intervals'],
    learningOutcomes: [
      'Model real-world outcomes using Normal, Binomial, and Poisson distributions',
      'Design statistically powered A/B tests and interpret p-values accurately',
      'Quantify uncertainty with confidence intervals and avoid p-hacking pitfalls',
    ],
    prerequisites: ['High-school mathematics'],
    plannedTopics: [
      'Summary Statistics & Spread',
      'Probability Rules & Bayes Theorem',
      'Sampling & Central Limit Theorem',
      'Hypothesis & A/B Testing',
      'Correlation vs Causation',
    ],
    aiTeachingContext:
      'Core applied statistics: mean/median/variance/IQR, conditional probability and Bayes rule, Normal & Binomial distributions, Central Limit Theorem, null vs alternative hypotheses, Type I/II errors, p-values, and practical vs statistical significance.',
    aiPersonaTitle: 'Lead Statistics & Experimentation Instructor',
    aiPersonaStyle:
      'Translate statistical formulas into clear real-world experiments and intuitive examples before showing the exact Python math.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Calculate the sample mean of an experiment metric\ndata = [12, 15, 18, 21, 24]\nmean = sum(data) / len(data)\nprint("Mean:", mean)\n`,
    previewSolutionCode: `data = [12, 15, 18, 21, 24]\nmean = sum(data) / len(data)\nprint("Mean:", mean)\n`,
    previewExpectedOutput: 'Mean: 18.0',
  },
  {
    id: 'ds-pandas-visualization',
    title: 'Data Wrangling & Visualization',
    shortDescription:
      'Clean messy datasets, aggregate tables with Pandas, run exploratory analysis, and craft clear data visuals.',
    description:
      'Turn raw, incomplete data into clean analytical tables and high-clarity charts—covering missing-value strategies, groupby aggregations, table merges, and visual storytelling principles.',
    branch: 'CSE-DS',
    technology: 'Data Analytics',
    difficulty: 'Beginner',
    durationHours: 1,
    plannedDurationHours: 10,
    instructorName: 'Sophia Patel',
    instructorRole: 'Staff Data Analyst',
    image: '/src/assets/images/project_realworld_data_1796973102466.jpg',
    skills: ['Pandas & DataFrames', 'NumPy & SciPy', 'Exploratory Analysis', 'Data Visualization'],
    learningOutcomes: [
      'Detect and clean missing values, duplicate records, and malformed date columns',
      'Aggregate, pivot, and merge multi-table datasets for KPI reporting',
      'Select clear chart encodings that highlight patterns without visual clutter',
    ],
    prerequisites: ['Python fundamentals'],
    plannedTopics: [
      'DataFrames, Indexing & Filtering',
      'Cleaning Missing & Messy Data',
      'GroupBy, Aggregations & Joins',
      'Exploratory Data Analysis (EDA)',
      'Data Visualization & Storytelling',
    ],
    aiTeachingContext:
      'Core data wrangling & EDA concepts: tidy data principles, handling nulls/duplicates/types, split-apply-combine groupby aggregations, inner/left merges, outlier inspection, and choosing bar/line/scatter/distribution encodings honestly.',
    aiPersonaTitle: 'Staff Data Analytics & Visualization Instructor',
    aiPersonaStyle:
      'Work through realistic messy rows and columns, showing how each transformation step cleans, reshapes, and illuminates the underlying story.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Aggregate total regional sales from raw transaction tuples\nsales = [("North", 120), ("South", 95), ("North", 80)]\ntotals = {}\nfor region, amt in sales:\n    totals[region] = totals.get(region, 0) + amt\nprint(totals["North"])\n`,
    previewSolutionCode: `sales = [("North", 120), ("South", 95), ("North", 80)]\ntotals = {}\nfor region, amt in sales:\n    totals[region] = totals.get(region, 0) + amt\nprint(totals["North"])\n`,
    previewExpectedOutput: '200',
  },
  {
    id: 'ds-big-data-engineering',
    title: 'Big Data & ETL Pipelines',
    shortDescription:
      'Design reliable ETL pipelines, dimensional data warehouses, partitioned columnar tables, and scheduled DAG workflows.',
    description:
      'Master modern data engineering architecture: extracting raw event streams, transforming bronze-silver-gold warehouse layers, optimizing columnar storage, and monitoring automated ETL pipelines.',
    branch: 'CSE-DS',
    technology: 'Data Engineering',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Devon Brooks',
    instructorRole: 'Principal Data Engineer',
    image: '/src/assets/images/visual_sql_joins_1796977591948.jpg',
    skills: ['ETL Pipelines', 'Data Warehousing', 'Apache Spark', 'Workflow Orchestration'],
    learningOutcomes: [
      'Model star-schema fact and dimension tables for fast analytical queries',
      'Build idempotent bronze, silver, and gold transformation pipelines',
      'Optimize large analytical tables using Parquet partitioning and data quality tests',
    ],
    prerequisites: ['SQL and Python fundamentals'],
    plannedTopics: [
      'OLTP vs OLAP & Star Schemas',
      'Extract, Transform & Load (ETL/ELT)',
      'Distributed Processing with Spark',
      'DAG Orchestration & Scheduling',
      'Data Quality & Lineage Checks',
    ],
    aiTeachingContext:
      'Core data engineering concepts: OLTP vs OLAP workloads, star schema facts/dimensions, idempotent pipeline runs, Parquet columnar compression and partitioning, distributed shuffles in Spark, and DAG dependencies in orchestration.',
    aiPersonaTitle: 'Principal Data Engineering Instructor',
    aiPersonaStyle:
      'Explain data flow from source systems to warehouse tables with clear schemas, SQL transformations, and practical reliability tradeoffs.',
    previewLanguage: 'sql',
    previewStarterCode: `SELECT 'Pipeline Ready' AS status, 3 AS stages;`,
    previewSolutionCode: `SELECT 'Pipeline Ready' AS status, 3 AS stages;`,
    previewExpectedOutput: 'Pipeline Ready',
  },

  // --- CSA (Computer Systems, Cloud & Cyber Security) ---
  {
    id: 'csa-cybersecurity',
    title: 'Cybersecurity & Ethical Hacking',
    shortDescription:
      'Identify and fix OWASP Top 10 flaws, strengthen authentication, apply modern cryptography, and defend networks.',
    description:
      'Learn defensive and ethical security engineering—from threat modeling and preventing SQL injection, XSS, and CSRF to password hashing, TLS encryption, and incident triage.',
    branch: 'CSA',
    technology: 'Cybersecurity',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Vikram Deshmukh',
    instructorRole: 'Security Architect',
    image: '/src/assets/images/course_cybersecurity_1797358099663.jpg',
    skills: ['OWASP Top 10', 'Zero Trust & Auth', 'Applied Cryptography', 'Threat Modeling'],
    learningOutcomes: [
      'Remediate SQL injection, XSS, CSRF, and broken access control in web apps',
      'Apply salted password hashing, symmetric/asymmetric encryption, and TLS safely',
      'Conduct structured threat modeling and prioritize security findings cleanly',
    ],
    prerequisites: ['Basic web and networking knowledge'],
    plannedTopics: [
      'CIA Triad & Threat Modeling',
      'OWASP Top 10 Web Vulnerabilities',
      'Authentication & Session Hardening',
      'Hashing, Encryption & PKI',
      'Network Defense & Incident Response',
    ],
    aiTeachingContext:
      'Core cybersecurity concepts: CIA triad, least privilege, parameterized queries against SQL injection, output encoding against XSS, SameSite/CSRF tokens, bcrypt/Argon2 password hashing vs encryption, and defensive threat modeling.',
    aiPersonaTitle: 'Principal Cybersecurity & AppSec Instructor',
    aiPersonaStyle:
      'Teach security defensively and practically—showing why a vulnerability occurs, how attackers abuse weak assumptions, and the clean engineering fix.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Check baseline password length and digit policy\npwd = "Tech@2026Secure"\nstrong = len(pwd) >= 12 and any(c.isdigit() for c in pwd)\nprint("Strong:", strong)\n`,
    previewSolutionCode: `pwd = "Tech@2026Secure"\nstrong = len(pwd) >= 12 and any(c.isdigit() for c in pwd)\nprint("Strong:", strong)\n`,
    previewExpectedOutput: 'Strong: True',
  },
  {
    id: 'csa-cloud-devops',
    title: 'Cloud Computing & DevOps',
    shortDescription:
      'Package apps in Docker containers, deploy scalable Kubernetes workloads, and automate CI/CD release pipelines.',
    description:
      'Build cloud-native delivery skills across containerization, Infrastructure as Code, automated build-test-deploy pipelines, least-privilege cloud IAM, and service observability.',
    branch: 'CSA',
    technology: 'Cloud & DevOps',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Liam O’Connor',
    instructorRole: 'Cloud Infrastructure Lead',
    image: '/src/assets/images/course_cloud_devops_1797358102274.jpg',
    skills: ['Docker Containers', 'Kubernetes', 'GitHub Actions CI/CD', 'Infrastructure as Code'],
    learningOutcomes: [
      'Build lean, reproducible multi-stage Docker images for web services',
      'Configure automated CI/CD checks for linting, tests, and zero-downtime deploys',
      'Plan horizontal pod autoscaling, health probes, and structured observability',
    ],
    prerequisites: ['Basic Linux command line'],
    plannedTopics: [
      'Cloud Regions, VPCs & IAM',
      'Docker Images & Multi-Stage Builds',
      'Kubernetes Pods, Services & Scaling',
      'Automated CI/CD Release Pipelines',
      'Logging, Metrics & SRE Alerts',
    ],
    aiTeachingContext:
      'Core Cloud & DevOps concepts: immutable container images vs VMs, Dockerfile layer caching, Kubernetes desired state reconciliation (Deployments/Services/HPA), CI/CD build/test/deploy gates, and the three pillars of observability (logs, metrics, traces).',
    aiPersonaTitle: 'Principal Cloud & DevOps Instructor',
    aiPersonaStyle:
      'Connect application code directly to containers, orchestration, and deployment pipelines using concrete scaling and reliability scenarios.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Calculate horizontal replica count for target traffic\nrequests_per_sec = 450\ncapacity_per_pod = 150\nprint("Replicas:", requests_per_sec // capacity_per_pod)\n`,
    previewSolutionCode: `requests_per_sec = 450\ncapacity_per_pod = 150\nprint("Replicas:", requests_per_sec // capacity_per_pod)\n`,
    previewExpectedOutput: 'Replicas: 3',
  },
  {
    id: 'csa-linux-systems',
    title: 'Linux & Systems Administration',
    shortDescription:
      'Navigate the Linux shell, automate workflows with Bash, manage file permissions, and operate systemd services.',
    description:
      'Develop everyday Linux command-line fluency for software engineers and cloud operators: filesystem hierarchy, pipes and text processing, shell scripting, user permissions, SSH, and service diagnostics.',
    branch: 'CSA',
    technology: 'Linux & Bash',
    difficulty: 'Beginner',
    durationHours: 1,
    plannedDurationHours: 8,
    instructorName: 'Henrik Lindqvist',
    instructorRole: 'Principal SRE',
    skills: ['Linux CLI', 'Bash Scripting', 'File Permissions', 'Systemd & SSH'],
    learningOutcomes: [
      'Combine pipes, redirects, grep, awk, and sed to inspect logs and files quickly',
      'Write safe, repeatable Bash automation scripts with exit-code checks',
      'Manage Linux users, rwx permissions, SSH keys, and systemd background services',
    ],
    prerequisites: ['No prior Linux experience required'],
    plannedTopics: [
      'Filesystem Hierarchy & Navigation',
      'Permissions, Users & Ownership',
      'Pipes, Streams & Text Utilities',
      'Bash Scripting & Automation',
      'Processes, Systemd & SSH Hardening',
    ],
    aiTeachingContext:
      'Core Linux concepts: standard streams (stdin/stdout/stderr), pipes and redirection, rwx octal permissions (755, 644, 600), process signals (SIGTERM vs SIGKILL), systemd unit management, and key-based SSH authentication.',
    aiPersonaTitle: 'Principal Linux & SRE Instructor',
    aiPersonaStyle:
      'Teach Linux through practical terminal commands, explaining every flag and output column clearly so students build real command-line confidence.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Split Linux octal permission mode 755 into Owner/Group/Other\noctal = "755"\nprint("Owner/Group/Other:", "-".join(octal))\n`,
    previewSolutionCode: `octal = "755"\nprint("Owner/Group/Other:", "-".join(octal))\n`,
    previewExpectedOutput: 'Owner/Group/Other: 7-5-5',
  },

  // --- ECE / Core (Electronics, IoT & Embedded Systems) ---
  {
    id: 'ece-c-embedded',
    title: 'C Programming & Embedded Systems',
    shortDescription:
      'Master C pointers, memory layout, bitwise register manipulation, interrupts, and deterministic firmware design.',
    description:
      'Learn low-level systems and embedded C engineering—understanding stack vs heap memory, pointer arithmetic, bitwise hardware control registers, volatile I/O, and real-time firmware architecture.',
    branch: 'ECE / Core',
    technology: 'C & Embedded',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 14,
    instructorName: 'Dr. Karthik Subramanian',
    instructorRole: 'Embedded Systems Professor',
    image: '/src/assets/images/course_embedded_hardware_1797358104453.jpg',
    skills: ['C & Pointers', 'Bitwise Registers', 'Memory Layout', 'RTOS Firmware'],
    learningOutcomes: [
      'Trace stack frames, pointers, structs, and manual memory safely without leaks',
      'Set, clear, toggle, and mask hardware register bits accurately in C',
      'Design deterministic interrupt service routines and RTOS task loops',
    ],
    prerequisites: ['Basic programming logic'],
    plannedTopics: [
      'C Memory Model & Data Types',
      'Pointers, Arrays & Structs',
      'Bitwise Masks & Hardware Registers',
      'Interrupts, Timers & Volatile I/O',
      'Real-Time Firmware & RTOS Tasks',
    ],
    aiTeachingContext:
      'Core Embedded C concepts: stack/heap/static memory segments, pointer addresses vs dereferencing, bitwise set (|=), clear (&= ~), toggle (^=), memory-mapped registers, volatile keyword, and interrupt latency constraints.',
    aiPersonaTitle: 'Senior Embedded Systems & C Instructor',
    aiPersonaStyle:
      'Bridge code directly to bits, bytes, and hardware registers with clear binary traces and practical microcontroller analogies.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Set bit 2 in a 4-bit hardware control register\nreg = 0b0001\nreg |= (1 << 2)\nprint(bin(reg))\n`,
    previewSolutionCode: `reg = 0b0001\nreg |= (1 << 2)\nprint(bin(reg))\n`,
    previewExpectedOutput: '0b101',
  },
  {
    id: 'ece-iot-microcontrollers',
    title: 'IoT & Microcontroller Systems',
    shortDescription:
      'Interface sensors with ESP32/Arduino boards, use I2C/SPI/UART buses, and publish live MQTT telemetry to the cloud.',
    description:
      'Connect physical electronics to cloud dashboards—covering ADC sensor calibration, serial communication protocols (I2C, SPI, UART), low-power sleep budgets, and lightweight MQTT messaging.',
    branch: 'ECE / Core',
    technology: 'IoT & Edge',
    difficulty: 'Beginner',
    durationHours: 1,
    plannedDurationHours: 10,
    instructorName: 'Meera Krishnan',
    instructorRole: 'IoT Hardware Engineer',
    skills: ['ESP32 & Arduino', 'I2C / SPI / UART', 'MQTT Telemetry', 'Sensor Calibration'],
    learningOutcomes: [
      'Convert raw ADC sensor counts into accurate physical voltage and temperature readings',
      'Wire and debug I2C, SPI, and UART peripheral communication buses',
      'Stream structured JSON telemetry reliably over MQTT brokers',
    ],
    prerequisites: ['Basic electronics or coding curiosity'],
    plannedTopics: [
      'Microcontroller GPIO & ADC',
      'Sensor Interfacing & Calibration',
      'I2C, SPI & UART Serial Buses',
      'MQTT Brokers & Edge Payloads',
      'Power Budgets & Cloud Dashboards',
    ],
    aiTeachingContext:
      'Core IoT concepts: digital GPIO vs analog-to-digital conversion (ADC resolution), UART/I2C/SPI wiring and speed tradeoffs, publish/subscribe MQTT topics and QoS levels, and deep-sleep battery optimization.',
    aiPersonaTitle: 'Senior IoT & Hardware Systems Instructor',
    aiPersonaStyle:
      'Explain sensor wiring, signal conversion, and wireless telemetry in clear step-by-step hardware-to-cloud terms.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Convert a 10-bit ADC reading (512) to voltage with a 3.3V reference\nadc = 512\nvoltage = round((adc / 1023) * 3.3, 2)\nprint(f"Voltage: {voltage}V")\n`,
    previewSolutionCode: `adc = 512\nvoltage = round((adc / 1023) * 3.3, 2)\nprint(f"Voltage: {voltage}V")\n`,
    previewExpectedOutput: 'Voltage: 1.65V',
  },
  {
    id: 'ece-digital-vlsi',
    title: 'Digital Logic & VLSI Design',
    shortDescription:
      'Design combinational circuits, finite state machines, and synthesizable Verilog RTL modules with clean timing.',
    description:
      'Master digital hardware engineering from Boolean gates and Karnaugh maps to synchronous flip-flops, Moore/Mealy finite state machines, Verilog HDL synthesis, and static timing analysis.',
    branch: 'ECE / Core',
    technology: 'VLSI & HDL',
    difficulty: 'Intermediate',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Dr. Suresh Babu',
    instructorRole: 'VLSI Design Lead',
    skills: ['Boolean Logic', 'Finite State Machines', 'Verilog HDL', 'Timing Analysis'],
    learningOutcomes: [
      'Simplify combinational logic circuits with Boolean algebra and Karnaugh maps',
      'Design synchronous counters and clean Moore/Mealy finite state machines',
      'Write synthesizable Verilog RTL and verify behavior with testbenches',
    ],
    prerequisites: ['Binary number systems'],
    plannedTopics: [
      'Boolean Algebra & Logic Gates',
      'Adders, Muxes & Combinational Logic',
      'Flip-Flops & Finite State Machines',
      'Synthesizable Verilog RTL',
      'Static Timing & FPGA Synthesis',
    ],
    aiTeachingContext:
      'Core Digital/VLSI concepts: truth tables, De Morgan laws, half/full adder XOR sum & AND carry logic, combinational vs sequential clocked circuits, setup/hold timing margins, and non-blocking vs blocking assignments in Verilog.',
    aiPersonaTitle: 'Senior Digital Design & VLSI Instructor',
    aiPersonaStyle:
      'Make logic circuits intuitive with truth tables, signal waveforms, and clean step-by-step state transitions.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Simulate a Half-Adder logic gate for inputs A=1, B=1\na, b = 1, 1\nsum_bit = a ^ b\ncarry = a & b\nprint(f"Sum={sum_bit}, Carry={carry}")\n`,
    previewSolutionCode: `a, b = 1, 1\nsum_bit = a ^ b\ncarry = a & b\nprint(f"Sum={sum_bit}, Carry={carry}")\n`,
    previewExpectedOutput: 'Sum=0, Carry=1',
  },

  // --- IT / Software (Information Technology & Software Engineering) ---
  {
    id: 'it-system-design',
    title: 'Software Architecture & System Design',
    shortDescription:
      'Architect scalable distributed systems with load balancers, caching layers, database sharding, and async queues.',
    description:
      'Learn how high-traffic software systems stay fast and reliable under load—covering capacity estimation, CDNs, Redis caching, database replication and sharding, message queues, and fault tolerance.',
    branch: 'IT / Software',
    technology: 'System Design',
    difficulty: 'Advanced',
    durationHours: 1,
    plannedDurationHours: 12,
    instructorName: 'Arjun Mehta',
    instructorRole: 'Staff Distributed Systems Architect',
    skills: ['Distributed Systems', 'Caching & CDN', 'Database Sharding', 'Message Queues'],
    learningOutcomes: [
      'Estimate queries per second (QPS), bandwidth, and storage requirements accurately',
      'Apply load balancing, cache-aside patterns, and read replicas to reduce latency',
      'Design resilient asynchronous workflows using queues, retries, and rate limiters',
    ],
    prerequisites: ['Backend APIs and SQL fundamentals'],
    plannedTopics: [
      'Back-of-the-Envelope Capacity Math',
      'Load Balancing & Edge Caching',
      'Database Replication & Sharding',
      'Event Queues & Microservices',
      'End-to-End Architecture Case Studies',
    ],
    aiTeachingContext:
      'Core System Design concepts: QPS & throughput estimation, vertical vs horizontal scaling, cache-aside vs write-through caching, CAP theorem consistency/availability tradeoffs, consistent hashing, database sharding keys, and async message queues.',
    aiPersonaTitle: 'Staff Distributed Systems & Architecture Instructor',
    aiPersonaStyle:
      'Walk through real capacity numbers, bottleneck diagrams, and engineering tradeoffs without buzzword fluff.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Estimate total daily requests from average QPS\nqps = 1200\ndaily_millions = (qps * 86400) / 1_000_000\nprint(f"Daily requests: {daily_millions:.2f}M")\n`,
    previewSolutionCode: `qps = 1200\ndaily_millions = (qps * 86400) / 1_000_000\nprint(f"Daily requests: {daily_millions:.2f}M")\n`,
    previewExpectedOutput: 'Daily requests: 103.68M',
  },
  {
    id: 'it-git-testing-agile',
    title: 'Git, Automated Testing & Agile',
    shortDescription:
      'Collaborate cleanly with Git branching, write automated unit tests, review pull requests, and ship with confidence.',
    description:
      'Master practical software engineering workflows used across modern teams—from Git branching, rebasing, and merge conflict resolution to unit/integration testing, CI checks, and iterative delivery.',
    branch: 'IT / Software',
    technology: 'Software Eng',
    difficulty: 'Beginner',
    durationHours: 1,
    plannedDurationHours: 6,
    instructorName: 'Claire Bennett',
    instructorRole: 'Engineering Manager',
    skills: ['Git & GitHub', 'Automated Testing', 'Code Reviews', 'Agile Workflows'],
    learningOutcomes: [
      'Manage feature branches, pull requests, and clean merge histories with Git',
      'Write focused unit and integration tests that catch regressions before release',
      'Give constructive code reviews and scope iterative sprint deliverables',
    ],
    prerequisites: ['Basic familiarity with any programming language'],
    plannedTopics: [
      'Git Commits, Branches & Merging',
      'Pull Requests & Code Review Habits',
      'Unit Testing & Assertions',
      'Integration Tests & CI Quality Gates',
      'Agile Sprints & Release Hygiene',
    ],
    aiTeachingContext:
      'Core Software Engineering workflow concepts: Git commit DAGs, staging area vs working tree, feature branching and rebase vs merge, arrange-act-assert unit tests, test pyramid, and small reviewable pull requests.',
    aiPersonaTitle: 'Senior Software Engineering & Testing Instructor',
    aiPersonaStyle:
      'Focus on clear, repeatable engineering habits, clean Git history diagrams, and small concrete test assertions.',
    previewLanguage: 'python',
    previewStarterCode: `# Preview: Verify a unit test assertion with Arrange-Act-Assert\ndef add(a, b):\n    return a + b\nassert add(2, 3) == 5\nprint("All tests passed")\n`,
    previewSolutionCode: `def add(a, b):\n    return a + b\nassert add(2, 3) == 5\nprint("All tests passed")\n`,
    previewExpectedOutput: 'All tests passed',
  },
];

export function findShowcaseCourseSeed(identifier?: string | null): ShowcaseCourseSeed | undefined {
  if (!identifier) return undefined;
  const key = identifier.trim().toLowerCase();
  if (!key) return undefined;
  return SHOWCASE_COURSE_SEEDS.find(
    (s) =>
      s.id.toLowerCase() === key ||
      s.title.toLowerCase() === key ||
      key.startsWith(`${s.id.toLowerCase()}-`)
  );
}
