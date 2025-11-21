## Gmail AI Responder

Next.js 14+ (App Router) application that connects to your Gmail inbox, generates context-aware replies with OpenAI, and sends responses after your approval. It uses NextAuth.js with the Google provider to request the minimal Gmail scopes needed for reading and replying to recent threads.

### Prerequisites

- Google Cloud project with the Gmail API enabled.
- OAuth consent screen in Google Cloud with `https://www.googleapis.com/auth/gmail.modify` and `https://www.googleapis.com/auth/gmail.compose` scopes approved.
- OAuth credentials created as a **Web application** with the authorized redirect URI `https://<your-domain>/api/auth/callback/google` (add `http://localhost:3000/api/auth/callback/google` for local development).
- OpenAI API key with access to the selected model.

### Environment Variables

Create a `.env.local` file (not committed) with the following values:

```bash
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=replace-me-with-a-long-random-string
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
OPENAI_API_KEY=sk-...
# Optional: override the default model (`gpt-4o-mini`)
OPENAI_MODEL=gpt-4o-mini
```

For production on Vercel, set the same keys through the Vercel dashboard (`Project Settings → Environment Variables`). Update `NEXTAUTH_URL` to the production domain, e.g. `https://agentic-6707e2c0.vercel.app`.

### Development

```bash
npm install
npm run dev
```

Navigate to `http://localhost:3000`:

1. Authenticate with Google.
2. Choose a conversation and supply optional context.
3. Generate a draft reply and edit if needed.
4. Send the reply through Gmail.

### Quality Checks

- `npm run lint` – ESLint with Next.js rules
- `npm run build` – production build to validate types and compilation

### Deployment

Build locally (`npm run build`) then deploy with Vercel:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-6707e2c0
```

After the deployment completes, verify the production URL:

```bash
curl https://agentic-6707e2c0.vercel.app
```

If the verification fails, retry up to three times with a short delay before investigating further.

