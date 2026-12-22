# The Pune Marketing Co.

Run the site from this folder using Node 24.12+ or Node 26 with npm. The active application uses React Router, Vite and an Express server. The original TanStack starter routes are inactive. Keep the Node server running for all pages, including metadata, feeds and forms.

## Local preview

- Install with `npm ci --legacy-peer-deps` on a fresh machine.
- Run `npm run dev` and visit http://localhost:5173.
- To enable /admin, set ADMIN_PASSWORD using the server environment or hosting secrets. Use a unique random value of at least 16 characters. Restart the server after changing it. There is no default password.
- For a temporary local session in Windows PowerShell, stop any existing server and use the following in the project directory.

```powershell
$env:ADMIN_PASSWORD = (Get-Credential -UserName editor -Message "Choose a temporary admin password").GetNetworkCredential().Password
try { npm run dev } finally { Remove-Item Env:ADMIN_PASSWORD }
```

## Publish

Use a single persistent Node service with HTTPS, a reverse proxy preserving the original Host header, and a private writable disk. Set SITE_URL to the public HTTPS origin, PORT to the service port, HOST to the required bind address and DATA_DIR to a persistent private directory outside public assets. Run `npm run build` then `npm start`. Static hosting of dist alone cannot run the CMS. This server uses node:sqlite and does not target a Lovable edge worker.

Back up the SQLite file with the server stopped. Default storage is .private/press.sqlite. The initial 60 demo entries are created only once. Sessions are in memory and expire after eight hours or on restart. Access is divided between visitors and one administrator. Configure proxy rate limits for production.

## Editorial workflow

- Review demo entries before launch. Replace example text, images, privacy terms and contact details. Clear Demo only after verification. Set public links under Website, the featured Instagram URL under Promotions and GA4 and verification values under SEO. Check consent requirements before enabling analytics.
- Use a unique lowercase ASCII slug for Marathi titles. Use Markdown controls and preview to check the article. Use the media field for a YouTube URL or HTTPS audio file. Public media uploads are visible to anyone with the URL.
- Tick Published and set a publication time in the browser’s local time zone. The feed refreshes once per minute. The latest featured business leader is the cover story. Choose other featured entries for Editor’s Picks.
- Approved submissions can be copied into a private startup story draft. Review it and upload a permitted public image separately. Approval alone does not publish the submission.
- Inquiries, newsletter registrations and submissions are stored in the dashboard. No outbound email service is configured. Views count page loads.
- Run `node verify.mjs` after a build with Chrome installed for isolated API and browser checks. It uses port 5413 and writes check1440.jpg and check390.jpg. Use `npx tsc --noEmit` for types.
