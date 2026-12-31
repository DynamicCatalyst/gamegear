# GameGear: free deployment (preview first)

This deployment keeps the existing `main` branch and current website untouched.
All setup work is on branch `deploy/free-cloudflare-render-neon`.

## Architecture

- Angular production build: Cloudflare Workers Static Assets.
- API: Spring Boot Docker service on Render Free.
- Database: Neon Free PostgreSQL.
- `worker.js` proxies `/api/*` to Render, so the Angular app can keep using
  its same-origin `/api/v1` API base URL.

## 1. Create the Neon database

1. Create a Neon project on the Free plan.
2. Choose a nearby region if available (Singapore is a sensible first choice).
3. Create/use the application database and copy the connection details.
4. Use the **pooled** connection string if Neon provides one for your project.
5. Convert the connection string to JDBC format:
   `jdbc:postgresql://HOST/DB?sslmode=require`
   Keep the username and password as separate values for the Render variables.

Neon Free currently has a 1 GB per-project database storage allowance and
100 compute-hours per project per month. Compute scales to zero when idle.

## 2. Deploy the backend on Render

1. Create a Render account and choose **New > Blueprint**.
2. Connect `DynamicCatalyst/gamegear`.
3. Select branch `deploy/free-cloudflare-render-neon`.
4. Render should detect `render.yaml` and propose the `gamegear-api-dc` service.
5. Review the plan: it must say **Free** before creating the service.
6. Add the Neon values to:
   - `SPRING_DATASOURCE_URL`
   - `SPRING_DATASOURCE_USERNAME`
   - `SPRING_DATASOURCE_PASSWORD`
7. Keep the generated `JWT_SECRET`. Do not use the development fallback.
8. Stripe/OpenAI/Chroma values are optional for basic API startup, but their
   respective features need valid credentials.
9. Wait for the first deploy and copy the Render service URL.

The backend has a 512 MB memory ceiling on Render Free. The JVM options in
render.yaml constrain memory, but the first startup must be checked in logs.

## 3. Deploy the Angular app to Cloudflare Workers

1. In Cloudflare, create a **new preview Worker** (do not overwrite the
   existing workers.dev site yet).
2. Connect the same GitHub repository and choose branch
   `deploy/free-cloudflare-render-neon`.
3. Set the build command to:
   `cd gamegear-angular && npm ci && npm run build`
4. Use the repository root as the build/deploy working directory so
   `wrangler.jsonc` and `worker.js` are found.
5. Deploy using Wrangler 4 or newer.
6. In the preview Worker settings, add a variable named `BACKEND_URL` with
   the exact Render service origin, e.g. `https://your-service.onrender.com`.
7. Redeploy after setting the variable.

The Worker serves Angular assets and forwards API requests. The backend URL
must be HTTPS and should not include an `/api` path suffix.

## 4. Verify before switching the existing website

Test on the preview workers.dev URL:
- Homepage and refresh on nested Angular routes
- Product listing, category/brand filters and product detail
- Registration, login and logout
- Cart and order history
- Admin login and product management
- Product image upload and image download
- Stripe test-mode checkout
- AI image search (only after valid OpenAI and Chroma credentials are configured)

Do not switch the existing Worker name until the preview is stable.

## Known free-tier limitations

- Render Free services sleep after 15 minutes idle and can take about a minute
  to wake. Their local filesystem is ephemeral.
- Neon Free compute suspends after its monthly compute allowance is exhausted
  and scales to zero after inactivity.
- Cloudflare Workers Free has request, CPU and static-asset limits.
- Free hosting is suitable for a portfolio/demo or low-traffic test, not a
  dependable production storefront with uptime guarantees.

## Important data note

The repository's image service stores uploaded image bytes in PostgreSQL,
which is suitable for this no-persistent-disk deployment. Keep an eye on
Neon's 1 GB storage cap. Existing local Docker/Postgres data is not migrated
automatically; import it separately if you need to preserve it.
