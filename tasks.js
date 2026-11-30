// Metadata and public file names only: never import task implementations here.
export const tasks = [
  {
    number:4,slug:'leetcode-4-median-of-two-sorted-arrays',title:'Median of Two Sorted Arrays',difficulty:'Hard',category:'Binary search',language:'C#',symbol:'½',
    description:'Partition two sorted arrays and compare the four boundaries to find their median.',
    features:['Binary partitions','Boundary comparisons','Search range'],
    files:['index.html','main.js','solver.js','code.js','style.css'],
  },
  {
    number:42,slug:'leetcode-42-trapping-rain-water',title:'Trapping Rain Water',difficulty:'Hard',category:'Two pointers',language:'JavaScript',symbol:'☂',
    description:'Rain over every column. Follow inward pointers and fill trapped water to its exact boundary level.',
    features:['3D rain & rock','Boundary level guides','Two pointers'],
    files:['index.html','main.js','style.css','solver.js','code.js','scene.js'],
  },
  {
    number:46,slug:'leetcode-46-permutations',title:'Permutations',difficulty:'Medium',category:'Backtracking',language:'JavaScript',symbol:'⇄',
    description:'Swap values into place and see which branches disappear when recursion advances from i instead of start.',
    features:['Swap and undo','Recursion comparison','Live permutations'],
    files:['index.html','main.js','style.css','solver.js'],
  },
  {
    number:51,slug:'leetcode-51-n-queens',title:'N-Queens',difficulty:'Hard',category:'Backtracking',language:'C#',symbol:'♛',
    description:'Place, explore, and undo. Watch the board and constraint sets change with each recursive step.',
    features:['3D chessboard','Constraint sets','Backtracking'],
    files:['index.html','main.js','style.css','solver.js'],
  },
  {
    number:127,slug:'leetcode-127-word-ladder',title:'Word Ladder',difficulty:'Hard',category:'Breadth-first search',language:'C#',symbol:'Aa',
    description:'Change one letter at a time. Build wildcard buckets, explore BFS levels, and find the shortest word ladder.',
    features:['3D word graph','Pattern buckets','BFS levels'],
    files:['index.html','main.js','style.css','solver.js','code.js'],
  },
  {
    number:417,slug:'leetcode-417-pacific-atlantic-water-flow',title:'Pacific Atlantic Water Flow',difficulty:'Medium',category:'Breadth-first search',language:'C#',symbol:'≋',
    description:'Rain on a rocky island. Compare per-cell downhill searches with reverse BFS from two oceans.',
    features:['Rocky island','Animated water','Two methods'],
    files:['index.html','main.js','style.css','solver.js','island.js','code.js'],
  },
  {
    number:295,slug:'leetcode-295-find-median-from-data-stream',title:'Find Median from Data Stream',difficulty:'Hard',category:'Two heaps',language:'C#',symbol:'½',
    description:'Insert numbers, restore heap order, balance two halves, and read the median from their roots.',
    features:['Animated heaps','Transfers & swaps','Live medians'],
    files:['index.html','main.js','style.css','solver.js','code.js'],
  },
  {
    number:642,slug:'leetcode-642-design-search-autocomplete-system',title:'Design Search Autocomplete System',difficulty:'Hard',category:'Trie',language:'C#',symbol:'⌘',
    description:'Walk a prefix trie, rank sentence counts, and learn new sentences when you commit with #.',
    features:['Prefix trie','Top three ranking','Learn new sentences'],
    files:['index.html','main.js','style.css','solver.js','code.js'],
  },
  {
    number:460,slug:'leetcode-460-lfu-cache',title:'LFU Cache',difficulty:'Hard',category:'Cache',language:'C#',symbol:'⇄',
    description:'Follow frequency promotion and see how least recently used breaks ties during eviction.',
    features:['Frequency buckets','MRU to LRU order','Live key dictionary'],
    files:['index.html','main.js','solver.js','code.js','style.css'],
  },
  {
    number:1584,slug:'leetcode-1584-min-cost-to-connect-all-points',title:'Min Cost to Connect All Points',difficulty:'Medium',category:"Prim's algorithm",language:'JavaScript',symbol:'⋈',
    description:'Grow a minimum spanning tree with Manhattan distances. Follow each minimum scan and neighbor update.',
    features:['Point network','Distance relaxation','Minimum spanning tree'],
    files:['index.html','main.js','solver.js','code.js','style.css'],
  },
  {
    number:'SD',slug:'system-design-distributed-rate-limiter',title:'Distributed Rate Limiter',difficulty:'System design',category:'System design',language:'Pseudocode',symbol:'◉',
    description:'Compare four rate limit algorithms, then trace the gateway, atomic Redis state, sharding, and failure choices.',
    features:['4 algorithms','Animated request path','Scaling & failure modes'],
    files:['index.html','main.js','solver.js','code.js','style.css'],
  },
];
