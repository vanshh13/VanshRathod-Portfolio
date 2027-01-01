# VanshRathod-Portfolio

## Google Search Console

The production deployment should use `SITE_URL=https://vansh-rathod.vercel.app`.
The app publishes `/robots.txt` and a sitemap at `/sitemap.xml`, including
published project pages.

To verify the site with Google Search Console, add the URL-prefix property
`https://vansh-rathod.vercel.app/`, select HTML tag verification, and set the
tag's `content` value as `GOOGLE_SITE_VERIFICATION` in the Vercel project's
environment variables. Redeploy, complete verification, and submit
`https://vansh-rathod.vercel.app/sitemap.xml` under **Sitemaps**.