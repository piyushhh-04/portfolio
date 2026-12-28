import { profile } from './profile'

export type DiagramName = 'news' | 'research' | 'calendar' | 'terminal'
interface Work {
  color: string
  preview: { image: string } | { diagram: DiagramName }
  privateApiRepo?: string
  slug: string
  title: string
  summary: string
  tags: readonly string[]
  alt: string
  problem: string
  contribution: string
  process: string
  result: string
}
export type Project = Work & { repo: string; visibility: 'public' | 'private' }

const work = [
  {
    slug: 'CommitVerse',
    title: 'CommitVerse',
    color: '#824bdb',
    preview: { image: 'commitverse.webp' },
    summary:
      'A Python version-control engine and local repository host for branching, reviewing changes and publishing releases.',
    tags: ['Python', 'FastAPI', 'PostgreSQL'],
    alt: 'CommitVerse homepage showing a feature branch merging into main before release v1.0.',
    problem: 'What actually changes on disk when I switch branches or save a commit?',
    contribution:
      'I built Core, a Python command-line engine, and Hub, a local host for collaborative repositories.',
    process:
      'Core stores file contents as blobs, builds a tree from staged files and records the tree and its parents in a commit. A branch points to a commit. In Hub, collaborators can review a change and merge it into the target branch.',
    result:
      'I can follow a change from a staged file to a tagged release locally. Hub runs locally and has no public deployment.',
  },
  {
    slug: 'CareerSim-Ai',
    title: 'CareerSim AI',
    color: '#da864f',
    preview: { image: 'careersim.webp' },
    summary: 'Compare career paths across salary, market demand, stress and work-life balance.',
    tags: ['React', 'FastAPI', 'Recharts'],
    alt: 'CareerSim shows a software engineer’s salary outlook, stress, work-life balance and demand.',
    problem: 'A starting salary alone tells you very little about a career over time.',
    contribution:
      'I built the onboarding flow, comparison API and interactive charts during my internship.',
    process:
      'Onboarding captures interests and skills. Pydantic validates requests to FastAPI, which uses predefined career profiles to calculate scenarios. Recharts plots the milestones side by side.',
    result:
      'Readers can explore trade-offs at different stages of a career. Each projection is an illustrative scenario.',
  },
  {
    slug: 'CodeQuiz',
    title: 'CodeQuiz',
    color: '#3b53ea',
    preview: { image: 'codequiz.webp' },
    privateApiRepo: profile.github + '/codequiz-ai-server',
    summary:
      'Take timed quizzes in six programming subjects, review each answer and ask the built-in AI tutor for help.',
    tags: ['JavaScript', 'Firebase', 'Node.js', 'Express', 'Gemini'],
    alt: 'CodeQuiz landing page introducing timed programming quizzes and the AI tutor.',
    problem: 'A score alone leaves a learner guessing why an answer was wrong.',
    contribution:
      'I built the quiz interface, answer review and admin tools, along with the Node.js API that powers the tutor.',
    process:
      'Firebase handles sign-in and Firestore stores questions and user data. When a learner asks for help, the quiz sends the question to my Express API. The API limits frequent requests and switches to a fallback model if the primary Gemini model is unavailable.',
    result:
      'Learners can choose a difficulty, finish a round and get help with individual answers in the same app.',
  },
  {
    slug: 'ai-news-aggregator',
    title: 'AI News Aggregator',
    color: '#a73346',
    preview: { diagram: 'news' },
    summary:
      'A daily pipeline that summarized around 40 articles and videos and selected ten stories for an email digest.',
    tags: ['Python', 'Groq', 'PostgreSQL'],
    alt: 'Articles and video transcripts feed a summarizer and ranking step before email delivery.',
    problem: 'Reading multiple news feeds and video transcripts every day took time.',
    contribution:
      'During my internship I built the collection, summarization and ranking steps and set up a daily schedule.',
    process:
      'The pipeline extracted articles and transcripts from three sources. Agents summarized and ranked the items, while SQLAlchemy saved records in PostgreSQL.',
    result:
      'The scheduled project processed around 40 items per day and assembled ten stories into a personalized digest.',
  },
  {
    slug: 'multi-agent',
    title: 'Multi-Agent Research Assistant',
    color: '#68c4ce',
    preview: { diagram: 'research' },
    summary:
      'A planner divides a question into tasks and combines the workers’ findings in one answer.',
    tags: ['Python', 'Groq', 'AI agents'],
    alt: 'A planner routes tasks to a research worker and a tool worker, then combines their output.',
    problem: 'A broad question can contain several smaller tasks that need different tools.',
    contribution: 'I split planning, routing and synthesis into separate steps.',
    process:
      'A router chooses a research worker or a simulated search tool. Both write intermediate findings to shared memory for the final step.',
    result:
      'The prototype produces a single response. Search is simulated and the answer still needs fact-checking.',
  },
  {
    slug: 'ai-calendar-agent',
    title: 'AI Calendar Agent',
    color: '#aec65d',
    preview: { diagram: 'calendar' },
    summary: 'Turn a request into structured steps to create, update or cancel an event.',
    tags: ['Python', 'Validation'],
    alt: 'An example study session moves from one slot to a later one after validation.',
    problem: 'A short request to move a meeting needs a clear event and time.',
    contribution:
      'I worked on interpreting event requests and checking their details before taking action.',
    process:
      'The agent identifies the operation and structures the event information for validation.',
    result:
      'The workflow separates checking event details from applying the requested calendar change.',
  },
  {
    slug: 'TalkFlow',
    title: 'TalkFlow',
    color: '#e3a736',
    preview: { image: 'talkflow.webp' },
    summary: 'A one-to-one chat app with image sharing, typing indicators and live presence.',
    tags: ['React', 'Socket.IO', 'MongoDB'],
    alt: 'TalkFlow’s chat window with the Ollama assistant selected in the contact sidebar.',
    problem: 'How can someone tell whether their chat partner is online or composing a reply?',
    contribution:
      'I connected the React chat interface to an Express server for messaging and presence updates.',
    process:
      'Socket.IO carries live updates between clients. MongoDB stores conversations and Cloudinary handles shared images.',
    result:
      'People can exchange messages and pictures, see typing activity and return to past conversations.',
  },
  {
    slug: 'Ai-Question-Generator',
    title: 'AI Question Paper Generator',
    color: '#149bd5',
    preview: { image: 'question-generator.webp' },
    summary: 'Draft questions by topic and assemble exam papers from a reusable question bank.',
    tags: ['React', 'MongoDB', 'Groq'],
    alt: 'Dashboard showing nine subjects, eighteen questions and two recent exam papers.',
    problem:
      'How can a teacher reuse questions while varying the mix and total marks on each paper?',
    contribution:
      'I connected a subject-based question bank to a paper builder and optional AI drafting tools.',
    process:
      'Teachers write questions or generate drafts with Groq. They can pick saved questions individually or request a mix by type and marks.',
    result:
      'Each signed-in user can revisit saved papers and inspect the questions selected for each one.',
  },
  {
    slug: 'MINI-AI-AGENT',
    title: 'Mini AI Agent',
    color: '#68325e',
    preview: { diagram: 'terminal' },
    summary:
      'A command-line assistant that remembers recent messages and calls tools to manage tasks.',
    tags: ['Python', 'CLI'],
    alt: 'Example terminal prompt to add a reading task and list it.',
    problem: 'Short follow-up requests often depend on an earlier message.',
    contribution: 'I connected a command-line conversation to task tools and short-term memory.',
    process:
      'The assistant uses recent messages to pick a tool, then returns the result in the terminal.',
    result: 'A user can manage tasks in a conversation without repeating the entire request.',
  },
  {
    slug: 'Starbucks',
    title: 'Starbucks Coffee Store',
    color: '#08764f',
    preview: { image: 'starbucks.webp' },
    summary:
      'A college storefront project covering a coffee menu, shopping cart and order history.',
    tags: ['PHP', 'MySQL', 'JavaScript'],
    alt: 'Starbucks storefront displaying a caramel Frappuccino and a selector for five drinks.',
    problem:
      'How does a coffee order move from browsing a menu to a record a customer can revisit?',
    contribution:
      'I built a PHP storefront with customer accounts, a checkout flow and an administration panel.',
    process:
      'Customers browse products, add items to their cart and check out. The application stores order records in MySQL.',
    result: 'Customers can open a past order and inspect its details in the local demo.',
  },
  {
    slug: 'Digital_Birthday',
    title: 'Digital Birthday',
    color: '#098e84',
    preview: { image: 'digital-birthday.webp' },
    summary:
      'An interactive birthday card with animated SVGs, hover effects and a keepsake letter.',
    tags: ['SVG', 'Animation'],
    alt: 'Birthday welcome screen with glowing turquoise flowers and a button to begin the celebration.',
    problem: 'I wanted opening a digital greeting to feel like unfolding a letter.',
    contribution: 'I paired animated illustrations with a keepsake message.',
    process: 'SVG motion and hover responses lead the reader from the greeting to the letter.',
    result:
      'The recipient can explore the animated greeting and open a personal letter at the end.',
  },
  {
    slug: 'BUTTERFLY_PROMISE',
    title: 'Butterfly Promise',
    color: '#df78a4',
    preview: { image: 'butterfly.webp' },
    summary: 'A point of light draws a diamond ring in ASCII before a butterfly opens its wings.',
    tags: ['Python', 'NumPy', 'pygame-ce'],
    alt: 'A butterfly with open wings drawn in glowing ASCII characters against black.',
    problem:
      'How can letters and symbols convey the shape and movement of a three-dimensional ring?',
    contribution:
      'I built the ring and butterfly from geometric points and rendered them as glowing characters.',
    process:
      'A travelling light reveals the ring in stages. The animation layers wing movement, rotation and sparks over the character grid.',
    result: 'Viewers can rotate the scene, replay the reveal or capture the animation as a GIF.',
  },
] as const satisfies readonly Work[]

export type ProjectSlug = (typeof work)[number]['slug']
export const projects: Project[] = work.map((p) => ({
  ...p,
  repo: profile.github + '/' + p.slug,
  visibility: p.slug === 'ai-news-aggregator' ? 'private' : 'public',
}))
