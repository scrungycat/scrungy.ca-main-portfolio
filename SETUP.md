# Setup for scrungy.ca

Do steps 1 to 5 before you push. Until you push, the live site stays as it is.
Keep a text file open for the four values you'll copy along the way.

## 1. Copy the files into your repo

Copy everything from the zip into the repo's main folder, next to your current `wrangler.json`.

Windows will ask to replace `wrangler.json` and `public/index.html`. Replace those two: the new `wrangler.json` keeps your current settings and adds to them. Git keeps the old versions in its history. If Windows asks to replace any other file, skip it and ask me first.

## 2. Create the database

1. In the Cloudflare dashboard, open the **D1 SQL database** page (under Storage & databases) and select **Create Database**.
2. Name it `portfolio-db` and create it.
3. Open its **Console** tab, paste everything from `schema.sql`, and select **Execute**.
4. The **Tables** tab should now list `counter`, `messages` and `status`.
5. Copy the **database ID**, a long code with dashes shown on the database's page.

## 3. Create the spam check

1. Open the **Turnstile** page and select **Add widget**.
2. Name: `guestbook`. Hostname: `scrungy.ca`. Region, if asked: Rest of World. Mode: **Managed**.
3. Copy the **site key** and the **secret key**. The secret key must never go into the repo.

## 4. Protect the admin page

Cloudflare asks for payment details when you first open Zero Trust, even for the Free plan, which costs $0. If you'd rather not add them, skip this step and use "Without the admin page" below.

1. Open **Zero Trust**. The first time, choose a team name and the **Free** plan. Your team domain is then `your-team-name.cloudflareaccess.com`. You can find the name later under Zero Trust > Settings.
2. Go to **Access controls > Applications > Create new application > Self-hosted and private**.
3. Select **Add public hostname** and add both of these:
   - domain `scrungy.ca`, path `admin`
   - domain `scrungy.ca`, path `api/admin`
4. Add an access policy: action **Allow**, include **Emails**, and enter only your own email address.
5. For the login method, keep the Cloudflare login. For a code by email instead, first add **One-time PIN** under Zero Trust > Integrations > Identity providers.
6. Create the application, then edit it and copy the **Application Audience (AUD) Tag** from Additional settings.

## 5. Fill in wrangler.json

Replace the four placeholders, keeping the quotation marks:

| Placeholder | Value |
|---|---|
| `PASTE-YOUR-DATABASE-ID` | database ID from step 2 |
| `PASTE-YOUR-SITE-KEY` | Turnstile **site** key from step 3 |
| `PASTE-YOUR-TEAM.cloudflareaccess.com` | team domain from step 4 |
| `PASTE-YOUR-AUD-TAG` | AUD tag from step 4 |

These four are safe to commit. The Turnstile secret key is not.

## 6. Push, then add the secret key

1. Commit and push with GitHub Desktop, then wait for the build to finish under **Workers & Pages > portfolio**.
2. In the `portfolio` Worker, go to **Settings > Variables and Secrets > Add**.
3. Type: **Secret**. Name: `TURNSTILE_SECRET_KEY`. Value: the secret key from step 3. Select **Deploy**.

This comes after the push because the Worker has no script to hold a secret until then. The guestbook says it isn't set up until you finish this step.

## 7. Check it

1. Open https://scrungy.ca. The dial-up intro plays once and the counter shows a number.
2. Send a guestbook message.
3. Open https://scrungy.ca/admin in a private window. It should ask you to log in. If the page opens without a login, recheck step 4. Your data is still protected, because the Worker checks the login itself.
4. Approve your message and change your status, then reload the site.

If a build fails, the live site keeps running the previous version. Send me the last lines of the build log.

## Without the admin page

You can run these in the database's Console instead:

```sql
SELECT id, name, body FROM messages WHERE approved = 0;
UPDATE messages SET approved = 1 WHERE id = 1;
DELETE FROM messages WHERE id = 1;
UPDATE status SET mode = 'Online', text = 'hello!' WHERE id = 1;
```

Modes are `Online`, `Away` and `Busy`.

## Common edits

- **Marquee and about text, Top 8:** `public/index.html`
- **Résumé button and contact icon:** both are in `public/index.html` inside comments, ready to switch on
- **Terminal commands:** `public/js/terminal.js`
- **Colours:** the top of `public/css/base.css`
- **Starting visitor number:** `UPDATE counter SET visits = 100 WHERE id = 1;` in the database Console
