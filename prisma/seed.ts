import { PrismaClient, Role, AccountStatus, SkillLevel, SDLCRole, QuestionCategory, EvidenceType, EvidenceStatus, TaskStatus, ConfidenceLevel } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const WEB_DEV_COGNITIVE: Array<{
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}> = [
  {
    prompt: "An API endpoint takes 800ms because it queries a user row, then loops over 25 projects making one SQL query per project. Which change addresses the root cause?",
    options: [
      "Increase the HTTP timeout to 10 seconds",
      "Replace the per-project loop with a single batched SQL query or join",
      "Move the loop into a client-side useEffect hook",
      "Convert all SQL columns to TEXT",
    ],
    correctIndex: 1,
    explanation: "Batching or joining eliminates the N+1 query round trips.",
  },
  {
    prompt: "A form submits twice when a user double-clicks the Save button quickly. Which combination best prevents duplicate database records?",
    options: [
      "Hide the cursor while hovering",
      "Disable the button on submit plus enforce an idempotency key or unique constraint on the server",
      "Use GET instead of POST",
      "Reload the browser window after 50ms",
    ],
    correctIndex: 1,
    explanation: "Client disabling improves UX, while server idempotency guarantees data integrity.",
  },
  {
    prompt: "If a serverless function holds a growing global array across requests, what happens over time in production?",
    options: [
      "It shares state reliably across all global users",
      "It causes unpredictable memory growth and stale data across warm instances only",
      "It automatically persists to PostgreSQL",
      "It prevents cold starts permanently",
    ],
    correctIndex: 1,
    explanation: "Serverless instances are ephemeral and non-shared; in-memory state leaks and diverges.",
  },
  {
    prompt: "A search endpoint receives user text and runs `SELECT * FROM users WHERE name LIKE '%input%'`. Performance degrades as rows pass 500,000. What is the primary reason?",
    options: [
      "Leading wildcard LIKE patterns prevent standard B-tree index usage and force full table scans",
      "PostgreSQL cannot store more than 500,000 strings",
      "SELECT * is forbidden in serverless runtimes",
      "B-tree indexes only work on boolean columns",
    ],
    correctIndex: 0,
    explanation: "Leading wildcards defeat standard B-tree prefix lookups; trigram or full-text indexes are needed.",
  },
  {
    prompt: "Two concurrent requests read balance = 100, subtract 40, and write 60 back. What bug occurred and how do you fix it?",
    options: [
      "Syntax error; rename the table",
      "Lost update race condition; use an atomic conditional update or database transaction with locking",
      "CORS error; add Access-Control-Allow-Origin",
      "Memory leak; restart Node.js",
    ],
    correctIndex: 1,
    explanation: "Read-modify-write without atomicity loses concurrent updates.",
  },
  {
    prompt: "A page shows stale permissions immediately after an admin restricts a user, even though the database was updated. Why?",
    options: [
      "The server trusts a cached JWT claim without re-checking user status in the database",
      "CSS Flexbox cached the old DOM",
      "PostgreSQL deletes updated rows after 5 seconds",
      "HTTPS strips status headers",
    ],
    correctIndex: 0,
    explanation: "JWTs remain valid until expiry unless sensitive checks re-verify status against the DB.",
  },
  {
    prompt: "You need to render a public profile page that includes both public bio fields and private email/phone fields in the DB. How should the Server Component query be structured?",
    options: [
      "Select the full User object and hide private fields with CSS `display: none`",
      "Explicitly select only public columns in Prisma so private fields never leave the server",
      "Send the full record to a Client Component and filter in `useMemo`",
      "Store private fields in `localStorage`",
    ],
    correctIndex: 1,
    explanation: "Serialized props to Client Components or HTML payloads leak any overfetched fields.",
  },
  {
    prompt: "A list of 5,000 items renders sluggishly when typing in a filter box. Profiling shows every row re-renders on every keystroke. What helps most?",
    options: [
      "Debouncing the filter input and virtualizing or paginating the rendered list",
      "Converting TypeScript interfaces to types",
      "Removing the `key` prop from list items",
      "Adding `await` inside `Array.map`",
    ],
    correctIndex: 0,
    explanation: "Debouncing reduces work per keystroke and pagination/virtualization caps DOM nodes.",
  },
  {
    prompt: "When designing a 7-day test retake cooldown, which clock should determine eligibility?",
    options: [
      "The user's browser `Date.now()` sent in the request body",
      "The server's database timestamp (`submittedAt`) compared against current server time",
      "A cookie value editable in DevTools",
      "The client timezone offset string",
    ],
    correctIndex: 1,
    explanation: "Client clocks and cookies can be manipulated; cooldowns must be enforced server-side.",
  },
  {
    prompt: "Which debugging step best isolates whether a slow page is caused by database latency or React hydration?",
    options: [
      "Measure server query duration vs. client render/TTFB timings separately",
      "Clear browser cookies and try another monitor",
      "Disable TypeScript strict mode",
      "Rename CSS classes",
    ],
    correctIndex: 0,
    explanation: "Separating server timing from client hydration isolates the bottleneck directly.",
  },
];

const WEB_DEV_COMPREHENSIVE: Array<{
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}> = [
  {
    prompt: "In Next.js App Router, what is the primary difference between a Server Component and a Client Component?",
    options: [
      "Server Components execute only on the server and ship zero component JS to the browser",
      "Client Components cannot use React hooks",
      "Server Components cannot fetch from a database",
      "Client Components run in PostgreSQL",
    ],
    correctIndex: 0,
    explanation: "Server Components stay on the server, reducing client bundle size and keeping secrets safe.",
  },
  {
    prompt: "Which HTTP cookie flags best protect an authentication session token against XSS and basic CSRF?",
    options: [
      "`httpOnly`, `secure`, and `sameSite=lax`",
      "`httpOnly: false` and `domain: *`",
      "Storing the token in `window.name`",
      "Appending the token to every query string",
    ],
    correctIndex: 0,
    explanation: "`httpOnly` blocks JS access, `secure` requires HTTPS, and `sameSite=lax` mitigates CSRF.",
  },
  {
    prompt: "Why does Prisma require both a pooled `DATABASE_URL` and a direct `DIRECT_URL` on serverless platforms like Vercel?",
    options: [
      "Pooled connections handle high-concurrency queries safely, while migrations require a direct non-pooled session",
      "`DIRECT_URL` is used only in the browser",
      "`DATABASE_URL` is for CSS assets",
      "PostgreSQL rejects pooled connections for SELECT queries",
    ],
    correctIndex: 0,
    explanation: "Transaction poolers like PgBouncer break schema advisory locks used by `prisma migrate`.",
  },
  {
    prompt: "What does `X-Content-Type-Options: nosniff` instruct the browser to do?",
    options: [
      "Refuse to MIME-sniff responses away from the declared `Content-Type` header",
      "Disable JavaScript execution globally",
      "Cache every response forever",
      "Automatically compress PNG files",
    ],
    correctIndex: 0,
    explanation: "Preventing MIME-type sniffing stops browsers from executing uploaded files as scripts.",
  },
  {
    prompt: "In bcrypt password hashing, what does a cost factor of 12 control?",
    options: [
      "The number of key-stretching iterations ($2^{12}$), increasing brute-force resistance",
      "The maximum password length of 12 characters",
      "The expiration time of 12 hours",
      "The number of database tables created",
    ],
    correctIndex: 0,
    explanation: "Higher work factor exponentially increases the cost of offline password cracking.",
  },
  {
    prompt: "Which HTTP status code is most appropriate when an authenticated STUDENT attempts to access an ADMIN-only API route?",
    options: [
      "403 Forbidden",
      "200 OK",
      "404 Not Found in all cases",
      "301 Moved Permanently",
    ],
    correctIndex: 0,
    explanation: "401 means unauthenticated; 403 means authenticated but lacking authorization.",
  },
  {
    prompt: "When validating user-submitted URLs for certificate proof links, why must you check that the protocol is `http:` or `https:`?",
    options: [
      "To block `javascript:` or `data:` URI payloads that could execute scripts when clicked",
      "To force all websites to support GraphQL",
      "Because `https:` URLs are shorter than 20 characters",
      "To bypass DNS resolution",
    ],
    correctIndex: 0,
    explanation: "Rejecting `javascript:` URIs prevents stored XSS via anchor `href` attributes.",
  },
  {
    prompt: "In SQL and Prisma, what is the purpose of wrapping test submission and score updates inside a database transaction?",
    options: [
      "Ensuring either all writes succeed together or none persist if an error occurs",
      "Skipping schema validation",
      "Allowing anonymous users to bypass rate limits",
      "Running React hooks on the database server",
    ],
    correctIndex: 0,
    explanation: "Transactions guarantee atomicity across multi-table updates.",
  },
  {
    prompt: "Why should Edge Runtime generally NOT be used for Prisma Client + `bcryptjs` password verification?",
    options: [
      "Edge runtimes lack full Node.js TCP/crypto compatibility and native runtime APIs expected by standard DB drivers",
      "Edge runtimes cannot return JSON",
      "Node.js runtime cannot connect to PostgreSQL",
      "Edge runtimes block `GET` requests",
    ],
    correctIndex: 0,
    explanation: "Standard Prisma drivers and heavy CPU hashing fit Node.js serverless functions.",
  },
  {
    prompt: "In WCAG AA accessibility guidelines, what is the minimum contrast ratio for normal body text against its background?",
    options: [
      "4.5:1",
      "1.5:1",
      "2.0:1",
      "12.0:1",
    ],
    correctIndex: 0,
    explanation: "WCAG AA requires 4.5:1 for normal text and 3:1 for large text.",
  },
];

const UIUX_COGNITIVE: Array<{
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}> = [
  {
    prompt: "Analytics show 65% of students abandon a multi-field registration form at the username step. What is the best first diagnostic action?",
    options: [
      "Inspect error telemetry and test the username validation rules and live feedback for friction",
      "Change the page background from off-white to neon purple",
      "Remove the submit button",
      "Hide all form labels",
    ],
    correctIndex: 0,
    explanation: "High drop-off at one specific input points to unclear rules or frustrating error feedback.",
  },
  {
    prompt: "A dashboard table displays 14 columns on mobile, causing horizontal scrolling and clipped action buttons. Which redesign solves this best?",
    options: [
      "Prioritize 3-4 key fields in a responsive card/list view on small screens and keep full columns on desktop",
      "Shrink font size to 7px on mobile",
      "Hide the entire table on mobile devices",
      "Replace text with unlabelled icons",
    ],
    correctIndex: 0,
    explanation: "Responsive prioritization preserves task completion without cramped horizontal scrolling.",
  },
  {
    prompt: "Users keep clicking 'Cancel' instead of 'Save Changes' in a confirmation modal. Why might this happen?",
    options: [
      "Weak visual hierarchy or inconsistent button order between primary and secondary actions",
      "The modal uses a 6px border radius",
      "The font is Source Sans 3",
      "The modal has a close button",
    ],
    correctIndex: 0,
    explanation: "Clear primary vs. secondary visual weight and consistent placement prevent misclicks.",
  },
  {
    prompt: "During usability testing, reviewers miss a student's verified certificates because everything looks visually identical. What design principle fixes this?",
    options: [
      "Establish clear visual hierarchy and semantic status badges with both color and text labels",
      "Use flashing animations on every badge",
      "Remove whitespace between cards",
      "Make all text uppercase",
    ],
    correctIndex: 0,
    explanation: "Status clarity requires distinct semantic indicators paired with clear text (never color alone).",
  },
  {
    prompt: "A timed assessment shows a countdown timer, question progress, and confidence selector. Which layout reduces cognitive load most?",
    options: [
      "One question at a time with steady layout, clear step indicator, and keyboard-accessible options",
      "All 20 questions plus a live chat widget on a single cramped screen",
      "Auto-scrolling carousel that advances every 4 seconds",
      "Hiding the remaining time until 5 seconds remain",
    ],
    correctIndex: 0,
    explanation: "Focused single-question flow minimizes distraction and reduces reading errors.",
  },
  {
    prompt: "When a student toggles a section from Public to Private, what immediate feedback builds the strongest trust?",
    options: [
      "An explicit saved state indicator plus a quick link to preview what visitors see",
      "Silent saving with no confirmation",
      "Redirecting the user to the home page",
      "Logging the user out",
    ],
    correctIndex: 0,
    explanation: "Privacy controls require clear confirmation and predictability.",
  },
  {
    prompt: "An HR recruiter filters 200 candidates by skill and level and gets 0 results. What empty state design is best?",
    options: [
      "Explain that no candidates matched the current filters and offer a one-click 'Reset filters' action",
      "Show a blank white page",
      "Display a generic 500 Internal Server Error",
      "Automatically delete the recruiter's shortlist",
    ],
    correctIndex: 0,
    explanation: "Constructive empty states explain why nothing appeared and provide a recovery path.",
  },
  {
    prompt: "Why should destructive actions like 'Block User' require a confirmation dialog and a written reason?",
    options: [
      "To prevent accidental irreversible or high-impact changes and create an accountable audit trail",
      "To make the admin dashboard take more clicks for no reason",
      "Because HTML buttons cannot trigger POST requests",
      "To avoid using CSS borders",
    ],
    correctIndex: 0,
    explanation: "Friction for high-impact moderation actions prevents mistakes and documents accountability.",
  },
  {
    prompt: "A navigation sidebar has 18 top-level links with no grouping. Users struggle to locate 'Privacy & Sharing'. What IA fix helps?",
    options: [
      "Group related routes under concise categories (Learning, Community, Account) with 5-7 clear primary items",
      "Increase sidebar width to 500px",
      "Replace every label with an abstract icon without tooltips",
      "Randomize link order",
    ],
    correctIndex: 0,
    explanation: "Chunking navigation items reduces visual scan time and aligns with mental models.",
  },
  {
    prompt: "If a keyboard-only user tabs through a Radix Dialog modal, what behavior must occur?",
    options: [
      "Focus moves into the modal, traps within it while open, and returns to the trigger button when closed",
      "Focus escapes behind the backdrop onto hidden page links",
      "The Escape key logs the user out",
      "Tabbing is disabled inside modals",
    ],
    correctIndex: 0,
    explanation: "Proper focus management and Escape handling are essential for keyboard accessibility.",
  },
];

const UIUX_COMPREHENSIVE: Array<{
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}> = [
  {
    prompt: "What is the purpose of an 8px spacing scale in a UI design system?",
    options: [
      "Creating consistent visual rhythm, alignment, and predictable component proportions",
      "Forcing every button to be 8px wide",
      "Replacing typography entirely",
      "Disabling responsive breakpoints",
    ],
    correctIndex: 0,
    explanation: "A base-8 spatial grid keeps padding, gaps, and margins harmonious across screens.",
  },
  {
    prompt: "Why should error states never rely solely on red text or red borders?",
    options: [
      "Users with color vision deficiency or screen readers need explicit text messages, icons, or `aria-invalid` attributes",
      "Red is invisible on LCD screens",
      "Browsers strip red colors in production",
      "CSS borders cannot be styled in Tailwind",
    ],
    correctIndex: 0,
    explanation: "WCAG requires information not be conveyed by color alone.",
  },
  {
    prompt: "What is the difference between a wireframe and a high-fidelity prototype?",
    options: [
      "Wireframes focus on structure, hierarchy, and flows; high-fidelity prototypes add exact typography, colors, states, and interactions",
      "Wireframes are written in SQL",
      "High-fidelity prototypes cannot be tested with users",
      "There is no difference",
    ],
    correctIndex: 0,
    explanation: "Low-fidelity wireframes validate layout and flow before visual polish.",
  },
  {
    prompt: "In form validation UX, when is the best moment to display an inline validation error for a field?",
    options: [
      "On blur (after the user leaves the field) or on submit, rather than mid-first-keystroke",
      "Before the user clicks into the form",
      "Only in browser console logs",
      "In a separate PDF download",
    ],
    correctIndex: 0,
    explanation: "Premature validation while typing the first character annoys users; validating on blur/submit is helpful.",
  },
  {
    prompt: "What does `aria-live=\"polite\"` do on a toast or status notification region?",
    options: [
      "Informs screen readers to announce updates when the user finishes their current action",
      "Plays an audio chime on every page load",
      "Prevents CSS transitions",
      "Automatically translates text",
    ],
    correctIndex: 0,
    explanation: "Polite live regions announce dynamic feedback without interrupting current speech.",
  },
  {
    prompt: "Which chart type is most effective for comparing a student's balance across multiple skill dimensions (Cognitive, Comprehensive, Confidence)?",
    options: [
      "A radar chart or grouped horizontal bar chart with clear numerical labels",
      "A 3D exploded pie chart with 15 slices",
      "A scatter plot with unlabelled axes",
      "A single raw JSON block",
    ],
    correctIndex: 0,
    explanation: "Radar and grouped bar charts clearly show multi-dimensional strengths and gaps.",
  },
  {
    prompt: "What is 'affordance' in interface design?",
    options: [
      "Visual and structural cues that signal how an element can be interacted with (e.g., buttons look clickable)",
      "The hosting price of a server",
      "The total number of fonts on a page",
      "Database query execution speed",
    ],
    correctIndex: 0,
    explanation: "Clear affordances reduce user hesitation by making interactive controls recognizable.",
  },
  {
    prompt: "Why do classic academic and institutional platforms favor subtle 1px borders and clean surfaces over heavy drop shadows and glassmorphism?",
    options: [
      "High legibility, calm visual hierarchy, and content-first scanning across dense records",
      "Because CSS `box-shadow` is deprecated",
      "Because browsers cannot render blur effects",
      "To hide navigation menus",
    ],
    correctIndex: 0,
    explanation: "Restrained surfaces keep attention on data, credentials, and assessments.",
  },
  {
    prompt: "What is the purpose of a `focus-visible` ring on interactive controls?",
    options: [
      "Showing a clear outline during keyboard navigation without cluttering mouse clicks",
      "Hiding active links from tab order",
      "Changing the page title",
      "Disabling form submission",
    ],
    correctIndex: 0,
    explanation: "`:focus-visible` ensures WCAG keyboard focus visibility cleanly.",
  },
  {
    prompt: "When designing a public skill profile shared on LinkedIn or WhatsApp, why do Open Graph metadata and preview images matter?",
    options: [
      "They provide rich, trustworthy context (name, top skill, verified level) directly inside link previews",
      "They encrypt the database password",
      "They speed up `npm install`",
      "They replace HTML `<title>` tags on the server",
    ],
    correctIndex: 0,
    explanation: "Well-crafted OG metadata turns raw URLs into credible skill cards when shared.",
  },
];

async function main() {
  if (process.env.SEED_DEMO !== "true") {
    console.log("SEED_DEMO is not 'true'. Skipping demo seed to protect database.");
    return;
  }

  console.log("Seeding KILS demo database...");
  const passwordHash = await bcrypt.hash("Demo@12345", 12);

  // 1. Skills
  const webDevSkill = await prisma.skill.upsert({
    where: { slug: "web-development" },
    update: {},
    create: {
      slug: "web-development",
      name: "Web Development",
      description:
        "Full-stack web engineering covering TypeScript, React, Next.js, REST/Server Actions, PostgreSQL modeling, and web security.",
      roadmap: [
        { step: 1, title: "Semantic HTML, CSS Grid/Flexbox & Accessibility", targetLevel: "BEGINNER" },
        { step: 2, title: "TypeScript, React State & Server/Client Boundaries", targetLevel: "INTERMEDIATE" },
        { step: 3, title: "PostgreSQL Indexing, Transactions & Auth Guards", targetLevel: "ADVANCED" },
        { step: 4, title: "Production Architecture, Caching & Observability", targetLevel: "PROFESSIONAL" },
      ],
    },
  });

  const uiUxSkill = await prisma.skill.upsert({
    where: { slug: "ui-ux-design" },
    update: {},
    create: {
      slug: "ui-ux-design",
      name: "UI/UX Design",
      description:
        "User-centered product design, information architecture, design systems, WCAG accessibility, and usability validation.",
      roadmap: [
        { step: 1, title: "Visual Hierarchy, Spacing Grids & Typography", targetLevel: "BEGINNER" },
        { step: 2, title: "Wireframing, Component States & Form UX", targetLevel: "INTERMEDIATE" },
        { step: 3, title: "Design Systems, Accessibility & Responsive Patterns", targetLevel: "ADVANCED" },
        { step: 4, title: "Design Strategy, Research Synthesis & Audits", targetLevel: "PROFESSIONAL" },
      ],
    },
  });

  const dataAiSkill = await prisma.skill.upsert({
    where: { slug: "data-ai" },
    update: {},
    create: {
      slug: "data-ai",
      name: "Data & Applied AI",
      description:
        "Data modeling, SQL analytics, Python pipelines, evaluation metrics, and practical AI integration.",
      roadmap: [
        { step: 1, title: "SQL Aggregations & Data Cleaning", targetLevel: "BEGINNER" },
        { step: 2, title: "Exploratory Analysis & Experiment Design", targetLevel: "INTERMEDIATE" },
        { step: 3, title: "Model Evaluation & Retrieval Pipelines", targetLevel: "ADVANCED" },
        { step: 4, title: "Production ML Monitoring & Governance", targetLevel: "PROFESSIONAL" },
      ],
    },
  });

  // 2. Question Bank (10 per category for Web Dev & UI/UX = 40 questions)
  const existingQuestions = await prisma.question.count();
  if (existingQuestions === 0) {
    const questionRows = [
      ...WEB_DEV_COGNITIVE.map((q) => ({
        skillId: webDevSkill.id,
        category: QuestionCategory.COGNITIVE,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
      ...WEB_DEV_COMPREHENSIVE.map((q) => ({
        skillId: webDevSkill.id,
        category: QuestionCategory.COMPREHENSIVE,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
      ...UIUX_COGNITIVE.map((q) => ({
        skillId: uiUxSkill.id,
        category: QuestionCategory.COGNITIVE,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
      ...UIUX_COMPREHENSIVE.map((q) => ({
        skillId: uiUxSkill.id,
        category: QuestionCategory.COMPREHENSIVE,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      })),
    ];
    await prisma.question.createMany({ data: questionRows });
  }

  // 3. Demo Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@kils.test" },
    update: {},
    create: {
      name: "KILS Administrator",
      email: "admin@kils.test",
      username: "kils-admin",
      passwordHash,
      role: Role.ADMIN,
      status: AccountStatus.ACTIVE,
      qualificationLevel: "Faculty / Director",
      currentRoleTitle: "Platform Administrator",
      reviewerUnlocked: true,
      profile: {
        create: {
          headline: "KILS Academic & Platform Governance",
          bio: "Oversees assessment integrity, evidence verification, and HR onboarding.",
          openToOpportunities: false,
        },
      },
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: "student1@kils.test" },
    update: {},
    create: {
      name: "Aarav Mehta",
      email: "student1@kils.test",
      username: "aarav-mehta",
      passwordHash,
      role: Role.STUDENT,
      status: AccountStatus.ACTIVE,
      qualificationLevel: "B.Tech Computer Science (Final Year)",
      currentRoleTitle: "Full-Stack Student Builder",
      reviewerUnlocked: true,
      profile: {
        create: {
          headline: "Full-stack TypeScript & Next.js builder focused on reliable systems",
          bio: "Learning modern web architecture through structured projects, verified assessments, and SDLC team sprints.",
          linkedinUrl: "https://www.linkedin.com/in/aarav-mehta-demo",
          contactEmail: "aarav.demo@example.com",
          openToOpportunities: true,
          shareContactWithHR: true,
        },
      },
    },
  });

  const student2 = await prisma.user.upsert({
    where: { email: "student2@kils.test" },
    update: {},
    create: {
      name: "Maya Lin",
      email: "student2@kils.test",
      username: "maya-lin",
      passwordHash,
      role: Role.STUDENT,
      status: AccountStatus.ACTIVE,
      qualificationLevel: "B.Des Interaction Design",
      currentRoleTitle: "UI/UX Design Student",
      reviewerUnlocked: false,
      profile: {
        create: {
          headline: "Product designer crafting accessible academic and SaaS workflows",
          bio: "Transitioning from self-taught Figma courses to structured design systems and usability testing.",
          linkedinUrl: "https://www.linkedin.com/in/maya-lin-demo",
          contactEmail: "maya.demo@example.com",
          openToOpportunities: true,
          shareContactWithHR: false,
        },
      },
    },
  });

  const reviewer1 = await prisma.user.upsert({
    where: { email: "reviewer1@kils.test" },
    update: {},
    create: {
      name: "Rohan Kapoor",
      email: "reviewer1@kils.test",
      username: "rohan-kapoor",
      passwordHash,
      role: Role.REVIEWER,
      status: AccountStatus.ACTIVE,
      qualificationLevel: "M.S. Software Engineering",
      currentRoleTitle: "Senior Peer Reviewer & Backend Mentor",
      reviewerUnlocked: true,
      profile: {
        create: {
          headline: "Peer Reviewer & SDLC Mentor in Web Engineering",
          bio: "Assesses student evidence quality, architectural depth, and confidence calibration.",
          linkedinUrl: "https://www.linkedin.com/in/rohan-kapoor-demo",
          openToOpportunities: false,
          shareContactWithHR: false,
        },
      },
    },
  });

  const hr1 = await prisma.user.upsert({
    where: { email: "hr1@kils.test" },
    update: {},
    create: {
      name: "Elena Vance",
      email: "hr1@kils.test",
      username: "elena-vance",
      passwordHash,
      role: Role.HR,
      status: AccountStatus.ACTIVE,
      qualificationLevel: "Technical Talent Lead",
      currentRoleTitle: "Engineering Recruiter",
      reviewerUnlocked: false,
      profile: {
        create: {
          headline: "Hiring verified early-career engineers & designers",
          bio: "Uses KILS 3C scores and SDLC pool records to discover vetted student talent.",
          openToOpportunities: false,
        },
      },
    },
  });

  // 4. UserSkills & Sample Test Attempts
  await prisma.userSkill.upsert({
    where: { userId_skillId: { userId: student1.id, skillId: webDevSkill.id } },
    update: {},
    create: {
      userId: student1.id,
      skillId: webDevSkill.id,
      level: SkillLevel.ADVANCED,
      cognitiveScore: 80,
      comprehensiveScore: 80,
      confidenceScore: 76,
      overallScore: 79,
      lastTestedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.userSkill.upsert({
    where: { userId_skillId: { userId: student1.id, skillId: uiUxSkill.id } },
    update: {},
    create: {
      userId: student1.id,
      skillId: uiUxSkill.id,
      level: SkillLevel.INTERMEDIATE,
      cognitiveScore: 60,
      comprehensiveScore: 60,
      confidenceScore: 64,
      overallScore: 61,
      lastTestedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.userSkill.upsert({
    where: { userId_skillId: { userId: student2.id, skillId: uiUxSkill.id } },
    update: {},
    create: {
      userId: student2.id,
      skillId: uiUxSkill.id,
      level: SkillLevel.BEGINNER,
      cognitiveScore: 50,
      comprehensiveScore: 40,
      confidenceScore: 45,
      overallScore: 45,
      lastTestedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.userSkill.upsert({
    where: { userId_skillId: { userId: reviewer1.id, skillId: webDevSkill.id } },
    update: {},
    create: {
      userId: reviewer1.id,
      skillId: webDevSkill.id,
      level: SkillLevel.PROFESSIONAL,
      cognitiveScore: 90,
      comprehensiveScore: 90,
      confidenceScore: 88,
      overallScore: 90,
      lastTestedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
    },
  });

  // 5. Evidence
  const existingEvidence = await prisma.evidence.count();
  if (existingEvidence === 0) {
    await prisma.evidence.createMany({
      data: [
        {
          userId: student1.id,
          skillId: webDevSkill.id,
          type: EvidenceType.CERTIFICATE,
          title: "Full-Stack Web Engineering Specialization",
          providerOrRole: "edX / University OpenCourse",
          description: "Completed relational database modeling, REST API design, and server-side authentication.",
          completedAt: new Date("2025-11-15"),
          proofUrl: "https://example.org/certificates/aarav-fullstack",
          status: EvidenceStatus.VERIFIED,
          verifiedById: admin.id,
          verifiedAt: new Date("2025-11-20"),
        },
        {
          userId: student1.id,
          skillId: webDevSkill.id,
          type: EvidenceType.PROJECT,
          title: "Campus Lab Reservation & Queue Ledger",
          providerOrRole: "Lead Backend & Next.js Developer",
          description: "Built transactional booking workflows with PostgreSQL row locks and role-based dashboards.",
          completedAt: new Date("2026-01-10"),
          proofUrl: "https://github.com/example/campus-lab-ledger",
          status: EvidenceStatus.VERIFIED,
          verifiedById: admin.id,
          verifiedAt: new Date("2026-01-14"),
        },
        {
          userId: student2.id,
          skillId: uiUxSkill.id,
          type: EvidenceType.COURSE,
          title: "Accessible Design Systems & Typography",
          providerOrRole: "Interaction Design Foundation",
          description: "Studied WCAG AA contrast audits, form error recovery, and 8px spacing grids.",
          completedAt: new Date("2026-02-01"),
          proofUrl: "https://example.org/courses/maya-design-systems",
          status: EvidenceStatus.UNVERIFIED,
        },
      ],
    });
  }

  // 6. Student Pool & Tasks
  const existingPools = await prisma.pool.count();
  if (existingPools === 0) {
    const pool = await prisma.pool.create({
      data: {
        skillId: webDevSkill.id,
        title: "Cohort Alpha: Open Academic Course Directory",
        projectBrief:
          "Design, build, and test a searchable open-course syllabus directory with peer review annotations and accessibility compliance.",
        milestones: [
          { id: "m1", title: "Requirements & Schema Sign-Off", dueDate: "Week 1", completed: true },
          { id: "m2", title: "Accessible Search & Filter UI", dueDate: "Week 2", completed: true },
          { id: "m3", title: "Integration Tests & Release Audit", dueDate: "Week 3", completed: false },
        ],
      },
    });

    await prisma.poolMember.createMany({
      data: [
        { poolId: pool.id, userId: student1.id, sdlcRole: SDLCRole.DEVELOPER },
        { poolId: pool.id, userId: student2.id, sdlcRole: SDLCRole.DESIGNER },
        { poolId: pool.id, userId: reviewer1.id, sdlcRole: SDLCRole.PROJECT_MANAGER },
      ],
    });

    await prisma.task.createMany({
      data: [
        {
          poolId: pool.id,
          title: "Finalize course search PostgreSQL indexes",
          description: "Add composite indexes on track, difficulty, and updated timestamp.",
          status: TaskStatus.DONE,
          assigneeId: student1.id,
          createdById: reviewer1.id,
        },
        {
          poolId: pool.id,
          title: "Design keyboard-accessible filter sidebar",
          description: "Ensure WCAG AA focus states and clear empty-state reset button.",
          status: TaskStatus.DOING,
          assigneeId: student2.id,
          createdById: reviewer1.id,
        },
        {
          poolId: pool.id,
          title: "Write Playwright smoke test for directory lookup",
          description: "Verify pagination and error fallback behavior.",
          status: TaskStatus.TODO,
          assigneeId: student1.id,
          createdById: reviewer1.id,
        },
      ],
    });
  }

  // 7. Sample Review & Helpful Vote
  const existingReviews = await prisma.review.count();
  if (existingReviews === 0) {
    const review = await prisma.review.create({
      data: {
        reviewerId: reviewer1.id,
        studentId: student1.id,
        skillId: webDevSkill.id,
        strengths:
          "Strong grasp of transactional integrity, server-side authorization boundaries, and clean schema indexing.",
        gaps:
          "Should add automated end-to-end tests covering edge-case cooldowns and expand observability logging.",
        evidenceRating: 5,
        depthRating: 4,
        growthRating: 5,
        recommendedTrack: "Distributed Systems & Automated Testing Track",
        helpfulCount: 1,
      },
    });

    await prisma.reviewHelpfulVote.create({
      data: {
        reviewId: review.id,
        userId: student1.id,
      },
    });
  }

  // 8. Sample TestAttempt record for student1
  const existingAttempts = await prisma.testAttempt.count();
  if (existingAttempts === 0) {
    const webQuestions = await prisma.question.findMany({
      where: { skillId: webDevSkill.id },
      take: 10,
      orderBy: { createdAt: "asc" },
    });

    if (webQuestions.length > 0) {
      const attempt = await prisma.testAttempt.create({
        data: {
          userId: student1.id,
          skillId: webDevSkill.id,
          questionIds: webQuestions.map((q) => q.id),
          startedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000 - 12 * 60 * 1000),
          expiresAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000 + 3 * 60 * 1000),
          submittedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          cognitiveScore: 80,
          comprehensiveScore: 80,
          confidenceScore: 76,
          overallScore: 79,
          assignedLevel: SkillLevel.ADVANCED,
        },
      });

      await prisma.testAnswer.createMany({
        data: webQuestions.map((q, idx) => ({
          attemptId: attempt.id,
          questionId: q.id,
          selectedIndex: idx < 8 ? q.correctIndex : (q.correctIndex + 1) % 4,
          confidence: idx < 8 ? ConfidenceLevel.HIGH : ConfidenceLevel.MEDIUM,
          isCorrect: idx < 8,
        })),
      });
    }
  }

  // 9. Sample Contact Message & Feedback
  const existingMessages = await prisma.contactMessage.count();
  if (existingMessages === 0) {
    await prisma.contactMessage.create({
      data: {
        name: "University Career Office",
        email: "careers@university.example",
        subject: "PARTNERSHIP",
        message: "We would like to pilot KILS skill dashboards for our graduating engineering cohort.",
      },
    });
  }

  const existingFeedback = await prisma.feedback.count();
  if (existingFeedback === 0) {
    await prisma.feedback.create({
      data: {
        userId: student1.id,
        category: "3C Test Experience",
        message: "The confidence calibration breakdown after submitting helped me identify where I was overconfident.",
      },
    });
  }

  console.log(`Seed complete. Data/AI skill ID: ${dataAiSkill.id}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
