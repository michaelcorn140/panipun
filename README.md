# Panipun Studio

Open-commissions website for Panipun Studio (Live2D models, VTuber model puppets and anime illustration), deployed on Vercel.

## Editing content

Go to `/admin` and log in. From there you can change team icons and roles, add or remove gallery works, edit services and prices, and update contact links. **Save & publish** commits `content.json` (and any uploaded images in `uploads/`) to this repo, and Vercel redeploys the site in about a minute.

## Vercel setup (once)

In Vercel → Project → Settings → Environment Variables, add:

| Name | Value |
| --- | --- |
| `ADMIN_PASSWORD` | the password for `/admin` |
| `GITHUB_TOKEN` | a GitHub fine-grained token with **Contents: Read and write** on this repository only |
| `SESSION_SECRET` | optional, any long random text (logs everyone out when changed) |

Redeploy after adding them.

## Files

- `index.html` – the website
- `content.json` – team, gallery, services and contacts shown on the site
- `admin.html` – the admin panel (served at `/admin`)
- `api/` – serverless functions for login and publishing
