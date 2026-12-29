# Qwen Coder UI

Lightweight Next.js chat interface for a self-hosted Qwen coding model behind Cloudflare Tunnel and Nginx Bearer Auth.

## Setup

1. Copy the example env file and fill in the secrets:

```bash
cp .env.example .env.local
```

2. Set:

```bash
QWEN_BASE_URL=https://qwen.kimheng.tech
QWEN_API_KEY=your_bearer_token_here
QWEN_MODEL=qwen2.5-coder:3b
AUTH_SECRET=generate_a_long_random_string
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change_this_admin_password
```

Generate `AUTH_SECRET` with:

```bash
openssl rand -base64 32
```

3. Install and run:

```bash
npm install
npm run dev
```

4. Sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
5. Use **Users** in the sidebar to create more accounts.

The browser talks only to `/api/chat` and `/api/health`. The Qwen API key stays on the server. Each user has a separate login and chat history.

Locally, extra users are stored in `data/users.json`. On Vercel, connect a Blob store so those accounts persist. The admin account always comes from the environment.

## Deploy to Vercel

1. Import this project in Vercel.
2. Create a Blob store and connect it to the project.
3. Add these environment variables for Production and Preview:
   - `QWEN_BASE_URL`
   - `QWEN_API_KEY`
   - `QWEN_MODEL`
   - `AUTH_SECRET`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `BLOB_READ_WRITE_TOKEN` if it is not added automatically
4. Deploy, then sign in with the admin username and password from the environment.

Do not commit `.env.local` or `data/users.json`.
