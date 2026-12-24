// Real results from the NLP-Chatbot project's search step, saved in advance. Same document, splitter (512 tokens, 50 overlap),
// embedding model (BAAI/bge-small-en-v1.5) and top 5 as the app, and four of its own test questions.
// scores: one cosine similarity per passage, in document order. quote: the sentence in that passage closest to the question.
// Document: Paul Graham, What I Worked On (2021).
export const lastPage = 24;
export const questions = [
  {
    label: 'Lisp',
    ask: 'Explain why Lisp played a central role in Paul Graham’s intellectual and professional development.',
    scores: [0.627, 0.562, 0.74, 0.769, 0.748, 0.594, 0.634, 0.659, 0.589, 0.485, 0.568, 0.676, 0.607, 0.534, 0.663, 0.59, 0.633, 0.558, 0.553, 0.549, 0.522, 0.495, 0.526, 0.509, 0.631, 0.704, 0.739, 0.593, 0.695, 0.58, 0.547, 0.501, 0.554, 0.519, 0.549, 0.524, 0.528, 0.519, 0.752, 0.695, 0.64, 0.588, 0.509, 0.686, 0.511, 0.54, 0.638],
    hits: [
      { passage: 3, page: 2, quote: 'Learning Lisp expanded my concept of a program so fast that it was years before I started to have a sense of where the new limits were.' },
      { passage: 38, page: 20, quote: 'The distinctive thing about Lisp is that its core is a language defined by writing an interpreter in itself.' },
      { passage: 4, page: 3, quote: 'So I decided to focus on Lisp.' },
      { passage: 2, page: 2, quote: 'Which meant learning Lisp, since in those days Lisp was regarded as the language of AI.' },
      { passage: 26, page: 14, quote: 'I was invited to give a talk at a Lisp conference, so I gave one about how we’d used Lisp at Viaweb.' },
    ],
  },
  {
    label: '1980s AI',
    ask: 'Why did Graham consider the AI research approach of the 1980s to be fundamentally flawed?',
    scores: [0.589, 0.634, 0.668, 0.661, 0.692, 0.665, 0.579, 0.601, 0.542, 0.498, 0.548, 0.584, 0.57, 0.528, 0.52, 0.62, 0.561, 0.605, 0.604, 0.596, 0.59, 0.553, 0.598, 0.541, 0.602, 0.559, 0.579, 0.581, 0.579, 0.632, 0.629, 0.61, 0.574, 0.559, 0.603, 0.618, 0.565, 0.545, 0.616, 0.598, 0.578, 0.613, 0.521, 0.594, 0.587, 0.645, 0.645],
    hits: [
      { passage: 4, page: 3, quote: 'That whole way of doing AI, with explicit data structures representing concepts, was not going to work.' },
      { passage: 2, page: 2, quote: 'There weren’t any classes in AI at Cornell then, not even graduate classes, so I started trying to teach myself.' },
      { passage: 5, page: 3, quote: 'The problem with systems work, though, was that it didn’t last.' },
      { passage: 3, page: 2, quote: 'For my undergraduate thesis, I reverse-engineered SHRDLU.' },
      { passage: 45, page: 23, quote: 'Another problem with HN was a bizarre edge case that occurs when you both write essays and run a forum.' },
    ],
  },
  {
    label: 'Microcomputers',
    ask: 'Why did microcomputers represent a major turning point in Graham’s programming journey?',
    scores: [0.722, 0.803, 0.68, 0.668, 0.662, 0.71, 0.603, 0.586, 0.551, 0.493, 0.575, 0.652, 0.617, 0.507, 0.569, 0.64, 0.63, 0.649, 0.621, 0.656, 0.629, 0.584, 0.611, 0.543, 0.635, 0.619, 0.627, 0.613, 0.585, 0.661, 0.604, 0.586, 0.627, 0.636, 0.632, 0.621, 0.609, 0.555, 0.662, 0.58, 0.598, 0.72, 0.552, 0.624, 0.611, 0.596, 0.63],
    hits: [
      { passage: 1, page: 1, quote: 'With microcomputers, everything changed.' },
      { passage: 0, page: 1, quote: 'Before college the two main things I worked on, outside of school, were writing and programming.' },
      { passage: 41, page: 21, quote: 'I went straight from batch processing to microcomputers, which made microcomputers seem all the more exciting.' },
      { passage: 5, page: 3, quote: 'That was what happened to systems work.' },
      { passage: 2, page: 2, quote: 'The commonly used programming languages then were pretty primitive, and programmers’ ideas correspondingly so.' },
    ],
  },
  {
    label: 'Before college',
    ask: 'What were the two main interests Paul Graham pursued before college, and how did he initially perform in one of them?',
    scores: [0.672, 0.56, 0.608, 0.611, 0.557, 0.59, 0.624, 0.636, 0.603, 0.518, 0.516, 0.557, 0.592, 0.536, 0.605, 0.635, 0.534, 0.542, 0.52, 0.545, 0.495, 0.466, 0.541, 0.539, 0.569, 0.504, 0.558, 0.589, 0.598, 0.604, 0.548, 0.497, 0.567, 0.541, 0.539, 0.557, 0.587, 0.564, 0.541, 0.507, 0.593, 0.535, 0.498, 0.508, 0.512, 0.519, 0.535],
    hits: [
      { passage: 0, page: 1, quote: 'Before college the two main things I worked on, outside of school, were writing and programming.' },
      { passage: 7, page: 4, quote: 'Meanwhile I was applying to art schools.' },
      { passage: 15, page: 8, quote: 'I wrote some software to generate web sites for galleries, and Robert wrote some to resize images and set up an http server to serve the pages.' },
      { passage: 6, page: 4, quote: 'That fall I started taking art classes at Harvard.' },
      { passage: 3, page: 2, quote: 'You could take whatever classes you liked, and choose whatever you liked to put on your degree.' },
    ],
  },
];
