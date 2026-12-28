# CloudGen daily blog pipeline

The `CloudGen daily blog pipeline` workflow runs every day at 6:30 IST.

1. **Plan solutions and countries** picks the next solution and country pairs across APAC, EMEA, the US and Canada.
2. **Draft distinct articles** writes each post in a rotating format and keeps the version least similar to recent posts.
3. **AI editorial rewrite (optional)** rewrites drafts with OpenAI when `OPENAI_API_KEY` is set in `/opt/cloudgen-n8n/.env`.
4. **Publish posts** saves them to the website blog with the matching solution image.
5. **Verify pages and images** checks that each page and image loads.
6. **Notify search engines and email report** pings IndexNow and emails a summary.

## Install

Deploy the website first, then run on the VPS:

```bash
bash /var/www/CloudGen/deploy/n8n/update-blog.sh
```

The installer only touches this workflow.

## Settings

- `DAILY_BLOG_COUNT` in `/opt/cloudgen-n8n/.env` sets posts per day (1-6, default 3). Rerun the installer after changing it.
- `OPENAI_API_KEY` on the website or in `/opt/cloudgen-n8n/.env` enables AI-written articles. Without it, the built-in editorial writer is used.
- `BLOG_DIGEST_TO` on the website adds recipients to the daily report.
- Posts are stored in Postgres when the website has `DATABASE_URL`. Otherwise they are saved as files in `~/.cloudgen-data/blog`, or in `BLOG_STORE_DIR` if set.

Edit `build-blog-workflow.mjs` and run `node deploy/n8n/blog/build-blog-workflow.mjs` to regenerate the workflow.
