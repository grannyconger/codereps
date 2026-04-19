# CodeReps

A classroom coding practice app for high school students. Students sign in with Google, work through Blockly coding exercises in sequence, and get immediate AI-powered feedback from Claude.

---

## What You'll Need Before Starting

- **Node.js 18+** — download at https://nodejs.org (choose the LTS version)
- **A Google account** — to test student sign-in
- **A Firebase project** — free, takes ~5 minutes to set up
- **An Anthropic API key** — get one at https://console.anthropic.com

---

## Step 1 — Get a Firebase Project

1. Go to https://console.firebase.google.com
2. Click **Add project**, give it a name (e.g. `codereps-classroom`), click through the wizard
3. In your project, click the web icon (`</>`) to add a web app. Name it anything and click **Register app**
4. Copy the config values shown (you'll need them in Step 4)
5. In the left sidebar, go to **Build → Authentication**
6. Click **Get started**
7. Under **Sign-in method**, enable **Google** and save

---

## Step 2 — Get an Anthropic API Key

1. Go to https://console.anthropic.com and sign in
2. Click **API Keys → Create Key**
3. Copy the key (starts with `sk-ant-...`)

---

## Step 3 — Install the App

Open a terminal (PowerShell on Windows, Terminal on Mac), navigate to this folder, and run:

```bash
npm install
```

This downloads all dependencies. It may take 1–2 minutes.

---

## Step 4 — Set Up Environment Variables

Copy the example environment file:

```bash
# On Mac/Linux:
cp .env.local.example .env.local

# On Windows (PowerShell):
Copy-Item .env.local.example .env.local
```

Open `.env.local` in any text editor and fill in the values:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=       # from Firebase project settings
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=   # usually yourproject.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=    # your Firebase project ID
NEXT_PUBLIC_FIREBASE_APP_ID=        # from Firebase project settings

ANTHROPIC_API_KEY=                  # starts with sk-ant-...

TEACHER_OVERRIDE_CODE=              # make up any secret phrase, e.g. "open-sesame-2024"
```

**Important:** `.env.local` is never committed to git. Keep your API keys private.

---

## Step 5 — Run Locally

```bash
npm run dev
```

Open http://localhost:3000 in your browser. You should see the CodeReps sign-in screen.

---

## Step 6 — Deploy to Vercel

Vercel is the easiest way to host a Next.js app. It's free for small projects.

1. Push this folder to a GitHub repository (github.com → New repository → push your code)
2. Go to https://vercel.com and sign in with GitHub
3. Click **Add New → Project** and import your GitHub repo
4. Before clicking **Deploy**, click **Environment Variables** and add all 6 variables from your `.env.local` file
5. Click **Deploy**

Vercel gives you a public URL (e.g. `https://codereps-abc123.vercel.app`) you can share with students.

---

## Teacher Override

During class, if a student is stuck due to a bug or edge case:

1. Walk to the student's computer (or share the code verbally)
2. The student types the override code into the small **"Override code"** field on the submit screen
3. They click Submit — the exercise is instantly marked Acceptable

The override code is whatever you put in `TEACHER_OVERRIDE_CODE`. Never shown to students automatically.

---

## Customizing Exercises

All exercises live in `/data/exercises.json`. Each exercise has:

| Field | Description |
|---|---|
| `id` | Unique string identifier |
| `title` | Shown to students |
| `directions` | Markdown, shown to students |
| `skillTag` | Category label (e.g. `variables`, `loops`) |
| `starterXml` | Blockly XML preloaded into the workspace. Empty string = blank workspace |
| `checks` | Deterministic rules (see below) |
| `rubric` | Sent to Claude but **never** shown to students |
| `order` | Integer, determines sequence |

### Check rule types

```json
{ "type": "contains",    "value": "score" }       // code must include this string
{ "type": "notContains", "value": "eval" }         // code must NOT include this
{ "type": "regex",       "value": "\\bfor\\b" }    // code must match this regex
{ "type": "minLength",   "value": 20 }             // code must be at least N chars
```

All checks must pass for the deterministic result to be PASS. Claude is called regardless and both must agree for the exercise to be marked Acceptable.

---

## Project Structure

```
codereps/
├── data/
│   └── exercises.json        ← Add/edit exercises here
├── lib/
│   ├── firebase.ts           ← Firebase init
│   ├── auth-context.tsx      ← React context for signed-in user
│   ├── blockly-config.ts     ← Toolbox layout + custom blocks
│   ├── checks.ts             ← Deterministic rules engine
│   ├── storage.ts            ← localStorage read/write helpers
│   └── types.ts              ← Shared TypeScript types
├── pages/
│   ├── index.tsx             ← Sign-in + exercise list
│   ├── exercise/[id].tsx     ← Individual exercise page
│   └── api/
│       └── evaluate.ts       ← Claude API route (server-side)
├── components/
│   ├── BlocklyWorkspace.tsx  ← Blockly editor component
│   ├── FeedbackScreen.tsx    ← Green/yellow result screen
│   └── ExerciseCard.tsx      ← Exercise list card
└── .env.local                ← Your secrets (never commit this)
```

---

## Troubleshooting

**"Firebase: Error (auth/unauthorized-domain)"**  
→ In Firebase Console → Authentication → Settings → Authorized domains, add `localhost` and your Vercel domain.

**Blockly workspace is blank / not loading**  
→ Make sure you're using a modern browser (Chrome, Edge, Firefox). Safari sometimes has issues with dynamic imports.

**Claude API returns an error**  
→ Check that `ANTHROPIC_API_KEY` is set correctly in `.env.local` (or Vercel environment variables). The key must have credits available.

**Students can't sign in with Google**  
→ Make sure Google sign-in is enabled in Firebase Authentication and your domain is in the authorized domains list.

**"Module not found: blockly/javascript"**  
→ Run `npm install` again. If it persists, try deleting `node_modules` and `.next` and running `npm install` fresh.
