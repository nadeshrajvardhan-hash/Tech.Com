import type { GuideChapterEntry } from './python-guide-types.ts';

export const PYTHON_GUIDE_PART_3: GuideChapterEntry[] = [
  // =========================================================================
  // 15. NumPy, Pandas, SciPy (Python Modules) (Page 41)
  // =========================================================================
  {
    id: 'pyg-ch15',
    number: 15,
    title: '15. NumPy, Pandas, SciPy (Python Modules)',
    description:
      'High-performance numerical arrays with NumPy, tabular DataFrames with Pandas, and scientific computing with SciPy.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-15-01',
        section: '15.1',
        title: '15.1 NumPy',
        summary:
          'Perform vectorized math, slicing, reshaping, boolean masking, and linear algebra with NumPy ndarrays.',
        notes: [
          'NumPy provides the fast ndarray, vectorized math and linear algebra. Install: pip install numpy.',
          'Supports ndim, shape, dtype, size, boolean masking (a[a > 2]), arange/linspace/zeros/ones/eye, reshape/concatenate, matrix multiplication (@), transpose (.T), inverse (np.linalg.inv), and np.where.',
        ],
        code: `try:
    import numpy as np
    a = np.array([1, 2, 3, 4]); m = np.array([[1, 2], [3, 4]])
    print(a.ndim, m.shape, a.dtype, a.size)                      # 1 (2, 2) int64 4
    print(a[1], m[1, 0], a[1:3], a[a > 2])                       # indexing, slicing, boolean mask
    print(a * 2, a + a, a ** 2, a.sum(), a.mean(), a.max())      # vectorized
    print(np.arange(0, 10, 2), np.linspace(0, 1, 5))
    print(a.reshape(2, 2), np.sort(a)[::-1])
    print(m @ m, m.T)                                            # matrix multiply, transpose
    print(np.where(a > 2, "big", "small"))
except ImportError as e:
    print("Install numpy locally:", e)`,
        codeCaption: 'Vectorized NumPy arrays, slicing, linear algebra, and np.where.',
      },
      {
        id: 'pyg-15-02',
        section: '15.2',
        title: '15.2 Pandas',
        summary:
          'Analyze, filter, group, clean, merge, and export tabular datasets with Pandas Series and DataFrames.',
        notes: [
          'Pandas offers Series (1D) and DataFrame (table) for data analysis. Install: pip install pandas.',
          'Core workflows: head/shape/describe, column selection, loc/iloc/boolean filtering, groupby aggregation, sort_values, dropna/fillna/drop_duplicates, read_csv/to_csv, and merge/concat.',
        ],
        code: `try:
    import pandas as pd
    df = pd.DataFrame({"name": ["A", "B", "C"], "age": [20, 25, 30], "city": ["X", "Y", "X"]})
    print(df.head())
    print(df[["name", "age"]])
    print(df[df.age > 20])
    df["age2"] = df["age"] * 2
    print(df.groupby("city")["age"].mean())
    print(df.sort_values("age", ascending=False))
except ImportError as e:
    print("Install pandas locally:", e)`,
        codeCaption: 'Creating, filtering, transforming, and aggregating Pandas DataFrames.',
      },
      {
        id: 'pyg-15-03',
        section: '15.3',
        title: '15.3 SciPy',
        summary:
          'Use SciPy constants, numerical optimization, integration, and statistical hypothesis tests.',
        notes: [
          'SciPy is a scientific computing library built on NumPy (pip install scipy) offering constants, optimize.minimize, integrate.quad, and stats.ttest_ind.',
          'Also note related Python ecosystem frameworks: Django (pip install django -> django-admin startproject mysite) for web apps and Playwright (pip install playwright -> playwright install) for browser automation.',
        ],
        code: `try:
    from scipy import constants, optimize, integrate, stats
    print(constants.pi, constants.golden)
    res = optimize.minimize(lambda x: (x - 3) ** 2, x0=0)        # find minimum
    print("Minimum at x =", res.x)                               # ~3.0
    print("Integral:", integrate.quad(lambda x: x ** 2, 0, 3)[0]) # 9.0
    print("T-test:", stats.ttest_ind([1, 2, 3, 4], [2, 3, 4, 5]))
except ImportError as e:
    print("Install scipy locally:", e)`,
        codeCaption: 'SciPy constants, optimization, numerical integration, and t-tests.',
      },
    ],
  },

  // =========================================================================
  // 16. Machine Learning with Python (Pages 42-44)
  // =========================================================================
  {
    id: 'pyg-ch16',
    number: 16,
    title: '16. Machine Learning with Python',
    description:
      'Statistics, distributions, regression, scaling, train/test split, decision trees, clustering, logistic regression, cross-validation, AUC-ROC, and KNN.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-16-01',
        section: '16.1',
        title: '16.1 Getting Started and Basic Statistics',
        summary:
          'Understand ML data types and compute mean, median, mode, standard deviation, variance, and percentiles.',
        notes: [
          'Machine learning lets computers learn patterns from data to predict. Data types: numerical (discrete/continuous), categorical, ordinal.',
          'Install numpy scipy pandas scikit-learn matplotlib to run the full ML toolkit.',
        ],
        code: `import statistics as st
speed = [99, 86, 87, 88, 111, 86, 103, 87, 94, 78, 77, 85, 86]
print("Mean:", round(st.mean(speed), 2))
print("Median:", st.median(speed))
print("Mode:", st.mode(speed))
print("Std:", round(st.pstdev(speed), 2), "Var:", round(st.pvariance(speed), 2))
sorted_s = sorted(speed)
print("75th percentile approx:", sorted_s[int(0.75 * (len(sorted_s) - 1))])`,
        codeCaption: 'Computing core descriptive statistics for ML datasets.',
      },
      {
        id: 'pyg-16-02',
        section: '16.2',
        title: '16.2 Data Distribution, Normal Distribution, Scatter Plot',
        summary:
          'Generate uniform and Gaussian (normal) random distributions and inspect relationships via scatter plots.',
        notes: [
          'Use np.random.uniform(low, high, size) for flat distributions, np.random.normal(mean, std, size) for bell-curve Gaussian distributions, and plt.scatter(x, y) to visualize two-variable relationships.',
        ],
        code: `import random, statistics
uniform_sample = [random.uniform(0.0, 5.0) for _ in range(250)]
normal_sample = [random.gauss(5.0, 1.0) for _ in range(5000)]
print("Uniform range:", round(min(uniform_sample), 2), "to", round(max(uniform_sample), 2))
print("Normal mean/std:", round(statistics.mean(normal_sample), 2), round(statistics.stdev(normal_sample), 2))`,
        codeCaption: 'Simulating uniform and normal distributions.',
      },
      {
        id: 'pyg-16-03',
        section: '16.3',
        title: '16.3 Linear Regression',
        summary:
          'Fit y = slope * x + intercept to predict continuous targets and evaluate correlation strength r.',
        notes: [
          'Fits a straight line y = slope*x + intercept to predict a value. Correlation coefficient r close to 1 or -1 means a strong linear relationship.',
        ],
        code: `x = [5, 7, 8, 7, 2, 17, 2, 9, 4, 11, 12, 9, 6]
y = [99, 86, 87, 88, 111, 86, 103, 87, 94, 78, 77, 85, 86]
mx, my = sum(x) / len(x), sum(y) / len(y)
slope = sum((xi - mx) * (yi - my) for xi, yi in zip(x, y)) / sum((xi - mx) ** 2 for xi in x)
intercept = my - slope * mx
predict = lambda v: slope * v + intercept
print(f"slope={slope:.2f}, intercept={intercept:.2f}, predict(10)={predict(10):.2f}")`,
        codeCaption: 'Fitting ordinary least-squares linear regression and predicting at x=10.',
      },
      {
        id: 'pyg-16-04',
        section: '16.4',
        title: '16.4 Polynomial and Multiple Regression',
        summary:
          'Model non-linear curves with polynomial regression and multi-feature targets with multiple linear regression.',
        notes: [
          'Use numpy.poly1d(numpy.polyfit(x, y, degree)) and r2_score(y, model(x)) for curved trends.',
          'Multiple regression uses sklearn.linear_model.LinearRegression().fit(X, y) with multiple feature columns (e.g., Weight and Volume predicting CO2).',
        ],
        code: `# With numpy & scikit-learn:
# model = numpy.poly1d(numpy.polyfit(x, y, 3))
# print(r2_score(y, model(x)), model(17))
# regr = linear_model.LinearRegression().fit(X, y)
# print(regr.predict([[2300, 1300]]), regr.coef_)
try:
    import numpy as np
    x = [1,2,3,5,6,7,8,9,10,12,13,14,15,16,18,19,21,22]
    y = [100,90,80,60,60,55,60,65,70,70,75,76,78,79,90,99,99,100]
    model = np.poly1d(np.polyfit(x, y, 3))
    print("Degree-3 prediction at x=17:", round(float(model(17)), 2))
except ImportError:
    print("Install numpy & scikit-learn locally for polynomial/multiple regression.")`,
        codeCaption: 'Degree-3 polynomial curve fitting and multi-feature regression.',
      },
      {
        id: 'pyg-16-05',
        section: '16.5',
        title: '16.5 Scale, Train/Test',
        summary:
          'Standardize features with StandardScaler (z = (x - mean) / std) and evaluate generalization with train_test_split.',
        notes: [
          'StandardScaler rescales features to zero mean and unit variance: z = (x - mean) / std.',
          'train_test_split(X, y, test_size=0.2, random_state=42) trains on 80% and evaluates on 20% unseen data to detect overfitting.',
        ],
        code: `import statistics
vals = [2300, 1800, 2100, 2500, 1900]
mean, std = statistics.mean(vals), statistics.pstdev(vals)
scaled = [round((v - mean) / std, 3) for v in vals]
print("Standardized z-scores:", scaled)
split = int(len(vals) * 0.8)
print("Train:", vals[:split], "Test:", vals[split:])`,
        codeCaption: 'Z-score feature standardization and 80/20 train-test splitting.',
      },
      {
        id: 'pyg-16-06',
        section: '16.6',
        title: '16.6 Decision Tree, Confusion Matrix',
        summary:
          'Train DecisionTreeClassifier models and evaluate predictions with confusion matrices, precision, recall, and F1.',
        notes: [
          'Map categorical text labels to numbers, fit DecisionTreeClassifier().fit(X, y), and visualize with tree.plot_tree().',
          'Evaluate classification with confusion_matrix ([[TN, FP], [FN, TP]]), accuracy_score, precision_score, recall_score, and f1_score.',
        ],
        code: `actual =    [1, 0, 1, 1, 0, 1]
predicted = [1, 0, 0, 1, 0, 1]
tp = sum(a == 1 and p == 1 for a, p in zip(actual, predicted))
tn = sum(a == 0 and p == 0 for a, p in zip(actual, predicted))
fp = sum(a == 0 and p == 1 for a, p in zip(actual, predicted))
fn = sum(a == 1 and p == 0 for a, p in zip(actual, predicted))
acc = (tp + tn) / len(actual)
prec = tp / (tp + fp)
rec = tp / (tp + fn)
f1 = 2 * prec * rec / (prec + rec)
print(f"CM=[[{tn}, {fp}], [{fn}, {tp}]] acc={acc:.2f} prec={prec:.2f} rec={rec:.2f} f1={f1:.2f}")`,
        codeCaption: 'Computing confusion matrix, accuracy, precision, recall, and F1 score.',
      },
      {
        id: 'pyg-16-07',
        section: '16.7',
        title: '16.7 Hierarchical Clustering, K-means',
        summary:
          'Discover unlabeled groups using AgglomerativeClustering dendrograms and K-means with the elbow method.',
        notes: [
          'Hierarchical clustering merges closest clusters bottom-up (linkage + dendrogram + AgglomerativeClustering).',
          'K-means partitions points into K centroids minimizing inertia; pick K using the elbow method.',
        ],
        code: `# With scipy & scikit-learn:
# linkage_data = linkage(data, method="ward", metric="euclidean")
# labels = AgglomerativeClustering(n_clusters=2).fit_predict(data)
# kmeans = KMeans(n_clusters=2, n_init=10).fit(data)

# Pure Python 1-step K-means intuition on the PDF dataset:
data = list(zip([4,5,10,4,3,11,14,6,10,12], [21,19,24,17,16,25,24,22,21,21]))
c0, c1 = (4, 18), (11, 23)
labels = [0 if (x-c0[0])**2+(y-c0[1])**2 < (x-c1[0])**2+(y-c1[1])**2 else 1 for x, y in data]
print("Cluster assignments:", labels)`,
        codeCaption: 'Assigning 2D data points to nearest cluster centroids.',
      },
      {
        id: 'pyg-16-08',
        section: '16.8',
        title: '16.8 Logistic Regression, Grid Search',
        summary:
          'Classify probabilities with LogisticRegression and tune hyperparameters using GridSearchCV.',
        notes: [
          'LogisticRegression predicts discrete class probabilities (predict and predict_proba).',
          'GridSearchCV systematically evaluates hyperparameter grids (e.g., {"C": [0.1, 1, 10]}) with k-fold cross-validation to select best_params_ and best_score_.',
        ],
        code: `# With scikit-learn:
# from sklearn import linear_model, datasets
# from sklearn.model_selection import GridSearchCV
# iris = datasets.load_iris(); X, y = iris["data"], iris["target"]
# logit = linear_model.LogisticRegression(max_iter=10000).fit(X, y)
# grid = GridSearchCV(linear_model.LogisticRegression(max_iter=10000), {"C": [0.1, 1, 10]}, cv=5)
# grid.fit(X, y); print(grid.best_params_, grid.best_score_)

import math
sigmoid = lambda z: 1 / (1 + math.exp(-z))
for z in [-2, 0, 2]:
    print(f"z={z} -> prob={sigmoid(z):.3f}")`,
        codeCaption: 'Logistic sigmoid probability mapping and GridSearchCV workflow.',
      },
      {
        id: 'pyg-16-09',
        section: '16.9',
        title: '16.9 Categorical Data, Bagging, Cross Validation',
        summary:
          'One-hot encode categories, combine trees with BaggingClassifier, and validate models with KFold cross-validation.',
        notes: [
          'Convert categorical strings to binary indicator columns with pd.get_dummies() or OneHotEncoder.',
          'BaggingClassifier trains an ensemble on bootstrap samples (measuring oob_score_), and cross_val_score(..., cv=KFold(5)) estimates out-of-sample accuracy reliably.',
        ],
        code: `cars = ["BMW", "Ford", "Audi", "BMW"]
cats = sorted(set(cars))
one_hot = [{c: int(car == c) for c in cats} for car in cars]
for car, vec in zip(cars, one_hot):
    print(car, "->", vec)`,
        codeCaption: 'One-hot encoding categorical features for machine learning models.',
      },
      {
        id: 'pyg-16-10',
        section: '16.10',
        title: '16.10 AUC-ROC Curve, K-nearest Neighbors',
        summary:
          'Measure classifier ranking quality with AUC-ROC (1.0 perfect, 0.5 random) and classify points via KNN.',
        notes: [
          'roc_auc_score and roc_curve measure true-positive vs false-positive tradeoffs across probability thresholds (1.0 is perfect, 0.5 is random guessing).',
          'KNeighborsClassifier(n_neighbors=5) classifies each query point by majority vote of its K nearest neighbors.',
        ],
        code: `# KNN majority-vote intuition in pure Python:
import math
train = [((1, 2), "A"), ((2, 3), "A"), ((8, 9), "B"), ((9, 8), "B"), ((1, 3), "A")]
query = (2, 2)
k = 3
nearest = sorted(train, key=lambda item: math.dist(item[0], query))[:k]
votes = [label for _, label in nearest]
prediction = max(set(votes), key=votes.count)
print("Nearest 3:", nearest, "-> Predicted class:", prediction)`,
        codeCaption: 'K-nearest neighbors distance ranking and majority vote classification.',
      },
    ],
  },

  // =========================================================================
  // 17. Python DSA (Data Structures & Algorithms) (Pages 45-48)
  // =========================================================================
  {
    id: 'pyg-ch17',
    number: 17,
    title: '17. Python DSA (Data Structures & Algorithms)',
    description:
      'Big O complexity, lists/arrays, stacks, queues, linked lists, hash tables, binary search trees, AVL trees, graphs (BFS/DFS), searching, and 7 sorting algorithms.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-17-01',
        section: '17.1',
        title: '17.1 DSA Intro, Lists and Arrays',
        summary:
          'Analyze algorithms with Big O complexity and use Python lists as O(1) indexed dynamic arrays.',
        notes: [
          'A data structure organizes data; an algorithm solves a problem step by step. Compare algorithms using time/space complexity (Big O).',
          'Python lists act as dynamic arrays: index O(1), append O(1), insert/delete O(n).',
        ],
        code: `arr = [64, 34, 25, 12]
print(arr[2], len(arr))
arr.append(5); arr.insert(1, 99); arr.pop()
print(max(arr), min(arr), sorted(arr))`,
        codeCaption: 'Dynamic array operations and built-in complexity basics.',
      },
      {
        id: 'pyg-17-02',
        section: '17.2',
        title: '17.2 Stacks and Queues',
        summary:
          'Implement LIFO stacks with Python lists and O(1) FIFO queues with collections.deque.',
        notes: [
          'Stack = LIFO (last in, first out): push/pop with list.append() and list.pop().',
          'Queue = FIFO (first in, first out): enqueue/dequeue; use collections.deque for O(1) pops from the front.',
        ],
        code: `stack = []
stack.append("A"); stack.append("B")              # push
print(stack.pop(), stack[-1], not stack)          # B (pop) A (peek) False (isEmpty)

from collections import deque
q = deque()
q.append("A"); q.append("B")                      # enqueue
print(q.popleft(), q[0], len(q))                  # A (dequeue) B 1`,
        codeCaption: 'LIFO stack and O(1) FIFO deque queue implementations.',
      },
      {
        id: 'pyg-17-03',
        section: '17.3',
        title: '17.3 Linked Lists',
        summary:
          'Build a singly linked list with Node pointers supporting add_first, append, delete, and traversal.',
        notes: [
          'A singly linked list stores elements in Node objects linked by .next references, allowing O(1) head insertion without shifting elements.',
        ],
        code: `class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    def __init__(self):
        self.head = None
    def add_first(self, d):
        n = Node(d); n.next = self.head; self.head = n
    def append(self, d):
        n = Node(d)
        if not self.head:
            self.head = n; return
        cur = self.head
        while cur.next: cur = cur.next
        cur.next = n
    def delete(self, d):
        cur, prev = self.head, None
        while cur:
            if cur.data == d:
                if prev: prev.next = cur.next
                else: self.head = cur.next
                return
            prev, cur = cur, cur.next
    def show(self):
        cur, out = self.head, []
        while cur: out.append(cur.data); cur = cur.next
        print(" -> ".join(map(str, out)))

l = LinkedList(); l.append(3); l.append(5); l.add_first(1); l.show()  # 1 -> 3 -> 5`,
        codeCaption: 'Complete singly LinkedList with prepend, append, delete, and display.',
      },
      {
        id: 'pyg-17-04',
        section: '17.4',
        title: '17.4 Hash Tables',
        summary:
          'Implement a hash table with bucket hashing and separate chaining for average O(1) lookup.',
        notes: [
          "A hash table maps keys to buckets using a hash function; average O(1) lookup/insert/delete. Python's dict and set are hash tables.",
          'Collisions are handled by chaining (lists per bucket) or open addressing.',
        ],
        code: `class HashTable:
    def __init__(self, size=10):
        self.size = size
        self.table = [[] for _ in range(size)]
    def _hash(self, key):
        return sum(ord(c) for c in key) % self.size
    def put(self, key, val):
        b = self.table[self._hash(key)]
        for pair in b:
            if pair[0] == key:
                pair[1] = val; return
        b.append([key, val])  # chaining on collision
    def get(self, key):
        for k, v in self.table[self._hash(key)]:
            if k == key:
                return v

h = HashTable(); h.put("Bob", 123); print(h.get("Bob"))  # 123`,
        codeCaption: 'Custom HashTable with separate chaining collision resolution.',
      },
      {
        id: 'pyg-17-05',
        section: '17.5',
        title: '17.5 Trees, Binary Trees, Binary Search Trees',
        summary:
          'Implement a Binary Search Tree with insert, O(log n) search, and pre/in/post-order traversals.',
        notes: [
          'A tree has a root and child nodes (no cycles). A binary tree has at most 2 children per node.',
          'Traversals: pre-order (root-left-right), in-order (left-root-right), post-order (left-right-root). A BST keeps left < node < right, giving O(log n) search when balanced; in-order traversal returns sorted data.',
        ],
        code: `class TreeNode:
    def __init__(self, data):
        self.data = data; self.left = None; self.right = None

def insert(root, v):
    if root is None: return TreeNode(v)
    if v < root.data: root.left = insert(root.left, v)
    else: root.right = insert(root.right, v)
    return root

def search(root, v):
    if root is None: return False
    if v == root.data: return True
    return search(root.left if v < root.data else root.right, v)

def preorder(n):  return [n.data] + preorder(n.left) + preorder(n.right) if n else []
def inorder(n):   return inorder(n.left) + [n.data] + inorder(n.right) if n else []
def postorder(n): return postorder(n.left) + postorder(n.right) + [n.data] if n else []

root = None
for v in [13, 7, 15, 3, 8, 14, 19]:
    root = insert(root, v)
print(inorder(root), search(root, 8))  # [3, 7, 8, 13, 14, 15, 19] True`,
        codeCaption: 'Binary Search Tree insertion, lookup, and depth-first traversals.',
      },
      {
        id: 'pyg-17-06',
        section: '17.6',
        title: '17.6 AVL Trees',
        summary:
          'Keep binary search trees strictly O(log n) balanced using height tracking and LL/RR/LR/RL rotations.',
        notes: [
          'An AVL tree is a self-balancing BST: for every node |height(left) - height(right)| <= 1.',
          'After insert, fix imbalance with rotations (LL: right rotate, RR: left rotate, LR and RL: double rotation). Guarantees O(log n).',
        ],
        code: `class AVLNode:
    def __init__(self, k):
        self.key = k; self.left = self.right = None; self.h = 1

def h(n): return n.h if n else 0
def bal(n): return h(n.left) - h(n.right) if n else 0
def upd(n): n.h = 1 + max(h(n.left), h(n.right))

def rot_right(y):
    x = y.left; y.left = x.right; x.right = y; upd(y); upd(x); return x

def rot_left(x):
    y = x.right; x.right = y.left; y.left = x; upd(x); upd(y); return y

def avl_insert(n, k):
    if not n: return AVLNode(k)
    if k < n.key: n.left = avl_insert(n.left, k)
    else: n.right = avl_insert(n.right, k)
    upd(n); b = bal(n)
    if b > 1 and k < n.left.key: return rot_right(n)             # LL
    if b < -1 and k >= n.right.key: return rot_left(n)           # RR
    if b > 1: n.left = rot_left(n.left); return rot_right(n)     # LR
    if b < -1: n.right = rot_right(n.right); return rot_left(n)  # RL
    return n

root = None
for k in [1, 2, 3, 4, 5]:
    root = avl_insert(root, k)
print("Balanced root key:", root.key)  # 2`,
        codeCaption: 'Self-balancing AVL tree with LL, RR, LR, and RL rotations.',
      },
      {
        id: 'pyg-17-07',
        section: '17.7',
        title: '17.7 Graphs',
        summary:
          'Represent graphs as adjacency lists and traverse networks using BFS (queue) and DFS (recursion).',
        notes: [
          'A graph has vertices (nodes) and edges. Types: directed/undirected, weighted/unweighted. Store as an adjacency list (dict) or adjacency matrix.',
          'Traversals: BFS (queue, level by level) and DFS (stack/recursion).',
        ],
        code: `from collections import deque

graph = {"A": ["B", "C"], "B": ["A", "D"], "C": ["A", "D"], "D": ["B", "C"]}

def bfs(g, start):
    seen, q, order = {start}, deque([start]), []
    while q:
        v = q.popleft(); order.append(v)
        for n in g[v]:
            if n not in seen:
                seen.add(n); q.append(n)
    return order

def dfs(g, v, seen=None):
    seen = seen or set(); seen.add(v); order = [v]
    for n in g[v]:
        if n not in seen:
            order += dfs(g, n, seen)
    return order

print(bfs(graph, "A"), dfs(graph, "A"))  # ['A','B','C','D'] ['A','B','D','C']`,
        codeCaption: 'Adjacency-list graph with BFS and DFS traversals.',
      },
      {
        id: 'pyg-17-08',
        section: '17.8',
        title: '17.8 Linear Search and Binary Search',
        summary:
          'Compare O(n) linear scan with O(log n) binary search and Python built-in bisect module.',
        notes: [
          'Linear search checks every item in O(n). Binary search requires a sorted list and halves the search range each step in O(log n).',
        ],
        code: `def linear_search(arr, t):
    for i, v in enumerate(arr):
        if v == t: return i
    return -1

def binary_search(arr, t):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == t: return mid
        if arr[mid] < t: lo = mid + 1
        else: hi = mid - 1
    return -1

a = [2, 3, 7, 11, 19, 25]
print(linear_search(a, 11), binary_search(a, 19))   # 3 4
import bisect
print(bisect.bisect_left(a, 11))                    # built-in binary search`,
        codeCaption: 'Linear search, iterative binary search, and bisect.bisect_left.',
      },
      {
        id: 'pyg-17-09',
        section: '17.9',
        title: '17.9 Sorting: Bubble, Selection, Insertion',
        summary:
          'Implement classic O(n^2) elementary sorting algorithms: Bubble Sort, Selection Sort, and Insertion Sort.',
        notes: [
          'Bubble sort swaps adjacent out-of-order pairs (with early exit when sorted). Selection sort picks the minimum each pass. Insertion sort shifts elements cleanly and excels on nearly sorted data.',
        ],
        code: `def bubble_sort(a):
    a = a[:]
    for i in range(len(a) - 1):
        swapped = False
        for j in range(len(a) - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]; swapped = True
        if not swapped: break
    return a

def selection_sort(a):
    a = a[:]
    for i in range(len(a)):
        m = min(range(i, len(a)), key=a.__getitem__)
        a[i], a[m] = a[m], a[i]
    return a

def insertion_sort(a):
    a = a[:]
    for i in range(1, len(a)):
        key, j = a[i], i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]; j -= 1
        a[j + 1] = key
    return a

d = [64, 34, 25, 12, 22, 11, 90]
print(bubble_sort(d))
print(selection_sort(d))
print(insertion_sort(d))`,
        codeCaption: 'Bubble Sort, Selection Sort, and Insertion Sort.',
      },
      {
        id: 'pyg-17-10',
        section: '17.10',
        title: '17.10 Sorting: Quick, Counting, Radix, Merge',
        summary:
          'Implement fast O(n log n) and linear-time sorts: Quick Sort, Counting Sort, Radix Sort, and Merge Sort.',
        notes: [
          'Quick Sort partitions around a pivot in average O(n log n). Merge Sort uses stable divide-and-conquer in guaranteed O(n log n).',
          'Counting Sort sorts non-negative integers in O(n + k), and Radix Sort sorts digit-by-digit (LSD) using buckets.',
        ],
        code: `def quick_sort(a):
    if len(a) <= 1: return a
    p = a[len(a) // 2]
    return quick_sort([x for x in a if x < p]) + [x for x in a if x == p] + \\
           quick_sort([x for x in a if x > p])

def counting_sort(a):
    cnt = [0] * (max(a) + 1)
    for x in a: cnt[x] += 1
    return [i for i, c in enumerate(cnt) for _ in range(c)]

def radix_sort(a):
    exp = 1
    while max(a) // exp > 0:
        buckets = [[] for _ in range(10)]
        for x in a: buckets[(x // exp) % 10].append(x)
        a = [x for b in buckets for x in b]; exp *= 10
    return a

def merge_sort(a):
    if len(a) <= 1: return a
    m = len(a) // 2; L, R = merge_sort(a[:m]), merge_sort(a[m:]); out = []
    while L and R: out.append(L.pop(0) if L[0] <= R[0] else R.pop(0))
    return out + L + R

d = [170, 45, 75, 90, 802, 24, 2, 66]
print(quick_sort(d))
print(counting_sort(d))
print(radix_sort(d))
print(merge_sort(d))`,
        codeCaption: 'Quick Sort, Counting Sort, Radix Sort, and Merge Sort.',
      },
    ],
  },

  // =========================================================================
  // 18. Python Databases (Pages 49-50)
  // =========================================================================
  {
    id: 'pyg-ch18',
    number: 18,
    title: '18. Python Databases',
    description:
      'Relational and NoSQL database engineering in Python: built-in SQLite, Contacts App project, MySQL, and MongoDB.',
    level: 'Advanced',
    topics: [
      {
        id: 'pyg-18-01',
        section: '18.1',
        title: '18.1 SQLite (built in)',
        summary:
          'Connect, create tables, run parameterized CRUD queries, commit, and map rows by column name with sqlite3.',
        notes: [
          'SQLite is a file-based database included in Python (sqlite3 module). Steps: connect, get a cursor, execute SQL, commit, close.',
          'Always use ? placeholders to prevent SQL injection. Use ":memory:" for RAM-only testing or a .db filename to persist to disk.',
        ],
        code: `import sqlite3
conn = sqlite3.connect(":memory:")  # use "school.db" to persist to file
cur = conn.cursor()

cur.execute("""CREATE TABLE IF NOT EXISTS students(
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, age INTEGER)""")
cur.execute("INSERT INTO students(name, age) VALUES (?, ?)", ("Ann", 20))
cur.executemany("INSERT INTO students(name, age) VALUES (?, ?)", [("Bob", 22), ("Cy", 19)])
conn.commit()

cur.execute("SELECT * FROM students")
print("All:", cur.fetchall())
cur.execute("SELECT name FROM students WHERE age > ?", (19,))
print("First > 19:", cur.fetchone())
cur.execute("UPDATE students SET age = ? WHERE name = ?", (21, "Ann"))
cur.execute("DELETE FROM students WHERE id = ?", (3,))
conn.commit()

conn.row_factory = sqlite3.Row
for row in conn.execute("SELECT * FROM students ORDER BY age DESC"):
    print(row["name"], row["age"])
conn.close()`,
        codeCaption: 'Full SQLite CRUD workflow with parameterized queries and sqlite3.Row.',
      },
      {
        id: 'pyg-18-02',
        section: '18.2',
        title: '18.2 SQLite Project: Contacts App',
        summary:
          'Build a clean reusable SQLite Contacts App supporting add, LIKE search, and delete.',
        notes: [
          'Encapsulate SQLite operations inside clean helper functions (add, find, remove) using parameterized ? placeholders.',
        ],
        code: `import sqlite3
db = sqlite3.connect(":memory:")  # use "contacts.db" for persistent file
db.execute("CREATE TABLE IF NOT EXISTS c(id INTEGER PRIMARY KEY, name TEXT, phone TEXT)")

def add(n, p):
    db.execute("INSERT INTO c(name, phone) VALUES (?, ?)", (n, p))
    db.commit()

def find(n):
    return db.execute("SELECT * FROM c WHERE name LIKE ?", (f"%{n}%",)).fetchall()

def remove(i):
    db.execute("DELETE FROM c WHERE id = ?", (i,))
    db.commit()

add("Nani", "12345")
add("Navya", "67890")
print("Matches for 'Na':", find("Na"))
remove(1)
print("After deleting id=1:", find(""))`,
        codeCaption: 'Mini SQLite Contacts App with add, search, and delete.',
      },
      {
        id: 'pyg-18-03',
        section: '18.3',
        title: '18.3 MySQL',
        summary:
          'Connect to MySQL with mysql-connector-python and execute parameterized %s queries, limits, and joins.',
        notes: [
          'Install the driver: pip install mysql-connector-python and have a MySQL server running. Parameter placeholders in MySQL Connector are %s.',
          'Covers CREATE DATABASE, CREATE TABLE, INSERT/executemany, SELECT/WHERE/ORDER BY/LIMIT/OFFSET, UPDATE, DELETE, DROP TABLE, and INNER/LEFT/RIGHT JOIN.',
        ],
        code: `# Requires a running MySQL server & mysql-connector-python:
# import mysql.connector
# mydb = mysql.connector.connect(host="localhost", user="root", password="yourpass", database="mydatabase")
# cur = mydb.cursor()
# cur.execute("CREATE TABLE customers (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(255), address VARCHAR(255))")
# cur.execute("INSERT INTO customers (name, address) VALUES (%s, %s)", ("John", "Highway 21"))
# cur.executemany("INSERT INTO customers (name, address) VALUES (%s, %s)",
#                 [("Amy", "Apple st 652"), ("Hannah", "Mountain 21")])
# mydb.commit(); print(cur.rowcount, cur.lastrowid)
# cur.execute("SELECT * FROM customers WHERE address = %s ORDER BY name DESC LIMIT 5 OFFSET 2", ("Highway 21",))
# cur.execute("UPDATE customers SET address = %s WHERE address = %s", ("Canyon 123", "Highway 21"))
# cur.execute("DELETE FROM customers WHERE address = %s", ("Mountain 21",))
# cur.execute("""SELECT u.name AS user, p.name AS fav FROM users u
#                INNER JOIN products p ON u.fav = p.id""")
print("MySQL pattern ready: %s placeholders, executemany, LIMIT/OFFSET, and INNER JOIN.")`,
        codeCaption: 'MySQL connector CRUD, pagination, and JOIN query reference.',
        environmentNote: 'Requires a local or hosted MySQL server and pip install mysql-connector-python.',
      },
      {
        id: 'pyg-18-04',
        section: '18.4',
        title: '18.4 MongoDB',
        summary:
          'Store and query JSON-like NoSQL documents in MongoDB collections using pymongo.',
        notes: [
          'MongoDB is a NoSQL document database. Install: pip install pymongo. Data are JSON-like documents in collections (a database/collection is created on first insert).',
          'Core operations: insert_one, insert_many, find_one, find with projections and operators ($gt, $regex), sort, limit, update_one/update_many ($set), delete_one/delete_many, and drop.',
        ],
        code: `# Requires a running MongoDB server & pymongo:
# import pymongo
# client = pymongo.MongoClient("mongodb://localhost:27017/")
# db = client["mydatabase"]
# col = db["customers"]
# col.insert_one({"name": "John", "address": "Highway 37"})
# col.insert_many([{"name": "Amy", "address": "Apple st 652"}, {"name": "Hannah", "address": "Mountain 21"}])
# for x in col.find({}, {"_id": 0, "name": 1}): print(x)
# print(list(col.find({"address": {"$regex": "^S"}})))
# for x in col.find().sort("name", -1).limit(5): print(x)
# col.update_one({"address": "Valley 345"}, {"$set": {"address": "Canyon 123"}})
# col.delete_one({"address": "Mountain 21"})
# col.drop()
print("MongoDB document CRUD pattern ready with pymongo ($gt, $regex, $set, sort, limit).")`,
        codeCaption: 'MongoDB document CRUD, projections, and query operators with pymongo.',
        environmentNote: 'Requires a MongoDB server and pip install pymongo.',
      },
    ],
  },

  // =========================================================================
  // 19. Python How-To Examples (Page 51)
  // =========================================================================
  {
    id: 'pyg-ch19',
    number: 19,
    title: '19. Python How-To Examples',
    description:
      'Idiomatic Python recipes: deduplicating lists, reversing strings, adding user numbers, primes, palindromes, and Counter.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-19-01',
        section: '19.1',
        title: '19.1 Remove List Duplicates',
        summary:
          'Deduplicate a list while preserving original order using dict.fromkeys() or fast set conversion.',
        notes: [
          'list(dict.fromkeys(mylist)) removes duplicates while preserving insertion order (Python 3.7+); list(set(mylist)) removes duplicates without preserving order.',
        ],
        code: `mylist = ["a", "b", "a", "c", "c"]
print(list(dict.fromkeys(mylist)))  # ['a', 'b', 'c'] keeps order
print(list(set(mylist)))            # removes duplicates, order not kept`,
        codeCaption: 'Order-preserving vs unordered list deduplication.',
      },
      {
        id: 'pyg-19-02',
        section: '19.2',
        title: '19.2 Reverse a String',
        summary: 'Reverse strings cleanly with [::-1] slicing or "".join(reversed(txt)).',
        notes: [
          'Python strings are immutable sequences; reverse them concisely using slice step -1 (txt[::-1]) or "".join(reversed(txt)).',
        ],
        code: `txt = "Hello World"
print(txt[::-1])                # dlroW olleH
print("".join(reversed(txt)))`,
        codeCaption: 'Two Pythonic ways to reverse a string.',
      },
      {
        id: 'pyg-19-03',
        section: '19.3',
        title: '19.3 Add Two Numbers',
        summary: 'Parse two numeric inputs with int() and compute their sum.',
        notes: [
          'Convert string values from input() into integers before applying the + addition operator.',
        ],
        code: `# Interactive version:
# x = int(input("Type a number: "))
# y = int(input("Type another number: "))
x, y = int("12"), int("30")
print("The sum is:", x + y)`,
        codeCaption: 'Parsing and summing two numbers.',
      },
      {
        id: 'pyg-19-04',
        section: '19.4',
        title: '19.4 Useful Mini Programs',
        summary:
          'Write prime checkers, palindrome detectors, frequency counters with Counter, and random game logic.',
        notes: [
          'Combine list comprehensions, all(), slicing, collections.Counter, and random.choice to write compact, expressive mini programs.',
        ],
        code: `def is_prime(n):
    return n > 1 and all(n % i for i in range(2, int(n ** 0.5) + 1))
print([n for n in range(20) if is_prime(n)])          # [2,3,5,7,11,13,17,19]

def is_palindrome(s):
    s = s.lower()
    return s == s[::-1]
print(is_palindrome("Madam"))                         # True

from collections import Counter
print(Counter("mississippi").most_common(2))          # [('i', 4), ('s', 4)]

import random
print(random.choice(["rock", "paper", "scissors"]))   # simple game logic`,
        codeCaption: 'Prime finder, palindrome test, Counter frequency, and random game move.',
      },
    ],
  },

  // =========================================================================
  // 20. Python Reference (Pages 52-55)
  // =========================================================================
  {
    id: 'pyg-ch20',
    number: 20,
    title: '20. Python Reference',
    description:
      'Complete quick reference of Python built-in functions, all 35 keywords, standard exceptions, and core glossary terms.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-20-01',
        section: '20.1',
        title: '20.1 Built-in Functions',
        summary:
          'Master Python built-in functions including zip, enumerate, map, filter, divmod, pow, round, sorted, any, and all.',
        notes: [
          'Essential built-in functions: abs, all, any, ascii, bin, bool, bytearray, bytes, callable, chr, compile, complex, delattr, dict, dir, divmod, enumerate, eval, exec, filter, float, format, frozenset, getattr, globals, hasattr, hex, id, input, int, isinstance, issubclass, iter, len, list, locals, map, max, memoryview, min, next, object, oct, open, ord, pow, print, range, reversed, round, set, setattr, slice, sorted, str, sum, super, tuple, type, vars, zip.',
        ],
        code: `names = ["a", "b"]; ages = [20, 30]
print(dict(zip(names, ages)))                                # {'a': 20, 'b': 30}
print(list(enumerate(names, 1)))                             # [(1, 'a'), (2, 'b')]
print(list(map(lambda x: x * 2, ages)), sum(ages), any(a > 25 for a in ages))
print(divmod(17, 5), pow(2, 10), round(2.675, 2), abs(-3), sorted(names, reverse=True))`,
        codeCaption: 'Powering concise code with Python built-in functions.',
      },
      {
        id: 'pyg-20-02',
        section: '20.2',
        title: '20.2 Python Keywords',
        summary:
          'Review all 35 reserved Python keywords including assert, async/await, and custom context managers (with).',
        notes: [
          'Python reserved keywords cover logic (and, or, not), aliasing (as), debugging (assert), async/await, loops (for, while, break, continue), definitions (class, def, lambda), deletion (del), conditionals (if, elif, else, match, case), exceptions (try, except, finally, raise), imports (from, import), scoping (global, nonlocal), testing (in, is), placeholders (pass), returns (return, yield), context managers (with), and constants (True, False, None).',
        ],
        code: `assert 2 + 2 == 4, "math broke"
import keyword
print("Total keywords:", len(keyword.kwlist), keyword.kwlist[:10])

import asyncio
async def hello():
    await asyncio.sleep(0.01)
    return "done"
print(asyncio.run(hello()))

class Ctx:
    def __enter__(self): print("start"); return self
    def __exit__(self, *a): print("end")
with Ctx():
    print("inside")`,
        codeCaption: 'assert, keyword.kwlist, async/await, and custom with context managers.',
      },
      {
        id: 'pyg-20-03',
        section: '20.3',
        title: '20.3 Python Exceptions',
        summary:
          'Recognize standard Python exceptions and diagnose exactly what triggers each error type.',
        notes: [
          'Standard exception hierarchy: Exception (base), ArithmeticError / ZeroDivisionError / OverflowError / FloatingPointError, AssertionError, AttributeError, EOFError, ImportError / ModuleNotFoundError, IndentationError / SyntaxError / TabError, LookupError (IndexError, KeyError), MemoryError, NameError / UnboundLocalError, NotImplementedError, OSError, RuntimeError, StopIteration, TypeError, UnicodeError, ValueError.',
        ],
        code: `for code in ("1/0", "int('x')", "[][1]", "{}['k']", "undefined", "'a'+1"):
    try:
        eval(code)
    except Exception as e:
        print(type(e).__name__, "-", e)
# ZeroDivisionError / ValueError / IndexError / KeyError / NameError / TypeError`,
        codeCaption: 'Triggering and inspecting six common Python exception types.',
      },
      {
        id: 'pyg-20-04',
        section: '20.4',
        title: '20.4 Python Glossary',
        summary:
          'Essential Python terminology from Argument/Parameter and Duck Typing to PEP 8, Comprehensions, and the GIL.',
        notes: [
          'Core glossary terms: Argument (value passed on call) vs Parameter (name in definition), Class/Object (blueprint/instance), Method (function inside class), Module/Package (.py file/folder), Iterable/Iterator, Immutable/Mutable, Interpreter, PEP 8 (official style guide), Docstring, Comprehension, Decorator, Generator, Lambda, Slice, f-string, Duck typing (if it behaves like the type, it is that type), and GIL (Global Interpreter Lock allowing one thread at a time in CPython).',
        ],
        code: `glossary = {
    "PEP 8": "Official Python style guide",
    "Duck typing": "If it behaves like the type, it is that type",
    "GIL": "Lock allowing one thread at a time in CPython",
    "Generator": "Function using yield for lazy values",
}
for term, meaning in glossary.items():
    print(f"{term}: {meaning}")`,
        codeCaption: 'Key Python engineering glossary terms.',
      },
    ],
  },

  // =========================================================================
  // 21. Module Reference (Pages 56-58)
  // =========================================================================
  {
    id: 'pyg-ch21',
    number: 21,
    title: '21. Module Reference',
    description:
      'Tour of the Python Standard Library plus deep dives into random, requests, statistics, math, and cmath.',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-21-01',
        section: '21.1',
        title: '21.1 Built-in Modules (what each is for)',
        summary:
          'Navigate Python batteries-included standard library: collections, itertools, functools, hashlib, logging, os, sys, and uuid.',
        notes: [
          'Key standard library groups: math/cmath, random/secrets, statistics, datetime/time/zoneinfo, os/sys/pathlib/shutil/glob, json/csv/pickle/tomllib, re/string/textwrap, collections/heapq/bisect/enum, itertools/functools/operator, threading/multiprocessing/asyncio, socket/http/urllib/email, sqlite3, logging/unittest/pdb/timeit, subprocess/argparse, hashlib/base64/zipfile, tkinter/turtle, typing/dataclasses/abc, decimal/fractions, copy/pprint/uuid/platform.',
        ],
        code: `from collections import Counter, defaultdict, deque, namedtuple
import itertools, functools, os, sys, time, logging, hashlib, uuid

print(list(itertools.permutations("ab")), list(itertools.combinations([1, 2, 3], 2)))
print(functools.reduce(lambda a, b: a * b, [1, 2, 3, 4]))  # 24

@functools.lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)       # memoization
print(fib(30), hashlib.sha256(b"hi").hexdigest()[:8], str(uuid.uuid4())[:8])

d = defaultdict(int); d["x"] += 1
P = namedtuple("P", "x y")
print(dict(d), P(1, 2).x, os.name)`,
        codeCaption: 'Using itertools, functools.lru_cache, hashlib, uuid, and collections.',
      },
      {
        id: 'pyg-21-02',
        section: '21.2',
        title: '21.2 Random Module',
        summary:
          'Generate reproducible random numbers, choices, samples, shuffles, and distributions with random.',
        notes: [
          'random functions: seed(a), getstate()/setstate(), getrandbits(k), randrange(a,b,step), randint(a,b), choice(seq), choices(seq,k=n), shuffle(list), sample(seq,k), random(), uniform(a,b), triangular(lo,hi,mode).',
        ],
        code: `import random
random.seed(7)
print(random.random(), random.randint(1, 6), random.randrange(0, 10, 2))
l = [1, 2, 3, 4, 5]
print(random.choice(l), random.choices(l, k=3), random.sample(l, 2))
random.shuffle(l)
print(l, round(random.uniform(1, 5), 2), round(random.triangular(1, 10, 3), 2))
print(random.getrandbits(8))`,
        codeCaption: 'Seeding, sampling, shuffling, and random distributions.',
      },
      {
        id: 'pyg-21-03',
        section: '21.3',
        title: '21.3 Requests Module',
        summary:
          'Send HTTP GET, POST, HEAD, and DELETE requests, read JSON responses, and handle status codes.',
        notes: [
          'pip install requests — send HTTP requests cleanly. Methods: get(url, params), post(url, data/json), head(url), delete(url), put, patch.',
          'Response attributes: .status_code, .text, .json(), .headers, .content, .cookies, and .raise_for_status() to raise an error on 4xx/5xx.',
        ],
        code: `# Requires internet access and pip install requests:
# import requests
# r = requests.get("https://api.github.com", params={"q": "python"}, timeout=10)
# print(r.status_code, r.headers["content-type"], r.json().keys())
# r = requests.post("https://httpbin.org/post", json={"name": "Nani"}, headers={"X-Test": "1"})
# print(r.json()["json"])
# print(requests.head("https://w3schools.com").status_code,
#       requests.delete("https://httpbin.org/delete").ok)
# r.raise_for_status()  # raises error for 4xx/5xx
print("Requests API summary: get(), post(), head(), delete(), .json(), .raise_for_status()")`,
        codeCaption: 'HTTP client operations with the requests library.',
        environmentNote: 'External HTTP requests require network access and pip install requests.',
      },
      {
        id: 'pyg-21-04',
        section: '21.4',
        title: '21.4 Statistics Module',
        summary:
          'Compute averages, harmonic mean, medians, mode, population/sample standard deviation, and variance.',
        notes: [
          'Standard library statistics functions: mean, harmonic_mean, median, median_low, median_high, median_grouped, mode, pstdev, stdev, pvariance, variance.',
        ],
        code: `import statistics as st
d = [1, 3, 5, 7, 9, 11, 13]
print(st.mean(d), st.median(d), st.mode([1, 1, 2]), st.harmonic_mean([40, 60]))
print(round(st.stdev(d), 2), round(st.pstdev(d), 2), st.variance(d), st.pvariance(d))
print(st.median_low([1, 3, 5, 7]), st.median_high([1, 3, 5, 7]), st.median_grouped([1, 3, 3, 5]))`,
        codeCaption: 'Full statistical summary using the built-in statistics module.',
      },
      {
        id: 'pyg-21-05',
        section: '21.5',
        title: '21.5 Math Module',
        summary:
          'Use math functions for roots, logs, rounding, combinatorics, trig, Euclidean distance, float safety, and constants.',
        notes: [
          'math module groups: roots/logs (sqrt, pow, exp, log, log2, log10), rounding (ceil, floor, trunc, fabs, fmod, copysign), combinatorics (factorial, comb, perm, gcd, prod, isqrt), trigonometry & degrees/radians, hypot/dist, float checks (isclose, isfinite, isinf, isnan), fsum, and constants (pi, e, tau, inf, nan).',
        ],
        code: `import math
print(math.sqrt(16), math.pow(2, 3), round(math.exp(1), 3), math.log2(8), math.log10(1000))
print(math.ceil(2.1), math.floor(2.9), math.trunc(-2.9), math.fabs(-3), math.fmod(7, 3))
print(math.factorial(5), math.comb(5, 2), math.perm(5, 2), math.gcd(12, 18), math.prod([2, 3, 4]), math.isqrt(17))
print(math.degrees(math.pi), math.radians(180), math.hypot(3, 4), math.dist((0, 0), (3, 4)))
print(math.isclose(0.1 + 0.2, 0.3), math.isnan(math.nan), math.isinf(math.inf), math.fsum([0.1] * 10))`,
        codeCaption: 'Comprehensive showcase of the built-in math module.',
      },
      {
        id: 'pyg-21-06',
        section: '21.6',
        title: '21.6 cMath Module (complex numbers)',
        summary:
          'Perform polar conversions, phase angles, roots of negative numbers, and Euler identities with cmath.',
        notes: [
          'The cmath module mirrors math for complex numbers, supporting abs(z), phase, polar, rect, sqrt(-1), exp(1j * pi), log, sin, cos, isclose, and constants.',
        ],
        code: `import cmath
z = 3 + 4j
print(abs(z), round(cmath.phase(z), 4), cmath.polar(z), cmath.rect(5, 0.9273))
print(cmath.sqrt(-1), cmath.exp(1j * cmath.pi), cmath.log(z))
print(cmath.isclose(z, 3 + 4.0000001j), cmath.isfinite(z), cmath.pi, cmath.tau)`,
        codeCaption: 'Complex number polar forms, Euler formula, and cmath functions.',
      },
    ],
  },

  // =========================================================================
  // 22. Python Examples, Exercises and Study Plan (Page 59)
  // =========================================================================
  {
    id: 'pyg-ch22',
    number: 22,
    title: '22. Python Examples, Exercises and Study Plan',
    description:
      '10-stage Python mastery study roadmap and classic practice programs (FizzBuzz, Guessing Game, Word Frequency, Bank Account).',
    level: 'Intermediate',
    topics: [
      {
        id: 'pyg-22-01',
        section: '22.1',
        title: '22.1 Practice Roadmap (to master Python)',
        summary:
          'Follow the 10-stage hands-on project roadmap from Basics and Collections to DSA, Databases, and ML.',
        notes: [
          '10-Stage Mastery Roadmap: (1) Basics — Calculator, unit converter; (2) Collections — Word counter, contact book; (3) Control flow — Number guessing game, FizzBuzz; (4) Functions — Prime finder, fibonacci; (5) Modules & I/O — Log analyzer, to-do saved in file; (6) OOP — Bank account, library system; (7) Libraries — Analyze a CSV, plot charts; (8) DSA — Solve 50 practice problems; (9) Databases — CRUD app with database; (10) ML / Projects — Titanic / house price model.',
          'Tip for mastery: type every example yourself, change values, break it on purpose and read the error, then build a small project for each chapter. Revisit the Reference chapter often.',
        ],
        code: `roadmap = [
    ("1. Basics", "Calculator, unit converter"),
    ("2. Collections", "Word counter, contact book"),
    ("3. Control flow", "Number guessing game, FizzBuzz"),
    ("4. Functions", "Prime finder, fibonacci"),
    ("5. Modules & I/O", "Log analyzer, file to-do"),
    ("6. OOP", "Bank account, library system"),
    ("7. Libraries", "CSV analysis, charts"),
    ("8. DSA", "50 algorithm problems"),
    ("9. Databases", "SQLite/MySQL/MongoDB CRUD"),
    ("10. ML / Projects", "Predictive ML model"),
]
for stage, goal in roadmap:
    print(f"{stage:<18} -> {goal}")`,
        codeCaption: '10-stage Python Mastery Practice Roadmap.',
      },
      {
        id: 'pyg-22-02',
        section: '22.2',
        title: '22.2 Classic Practice Programs',
        summary:
          'Implement FizzBuzz, Word Frequency Counter, and an OOP Bank Account with exception validation.',
        notes: [
          'Practice combining loops, conditionals, collections.Counter, classes, and custom exception checks in compact, real-world Python scripts.',
        ],
        code: `# 1. FizzBuzz
for i in range(1, 16):
    print("FizzBuzz" if i % 15 == 0 else "Fizz" if i % 3 == 0 else "Buzz" if i % 5 == 0 else i)

# 2. Word frequency
from collections import Counter
text = "python is fun and python is powerful and clean"
print("Top words:", Counter(text.lower().split()).most_common(3))

# 3. Simple bank account (OOP + exceptions)
class Account:
    def __init__(self, bal=0):
        self.bal = bal
    def withdraw(self, amt):
        if amt > self.bal:
            raise ValueError("Insufficient funds")
        self.bal -= amt

acc = Account(100)
acc.withdraw(40)
print("Remaining balance:", acc.bal)`,
        codeCaption: 'Classic Python practice programs: FizzBuzz, Counter, and OOP Account.',
      },
    ],
  },
];
