# Gemini Auto-Site (GitHub Actions + GitHub Pages)

A free, multi-page interactive website (`Gaming`, `Educational`, `Medical`, `Science`) that updates itself every hour using your `GEMINI_API_KEY` stored in GitHub Secrets—with automated validation and self-repair before deploying.

## Setup (Takes ~3 minutes)
1. Create a **public** GitHub repository (GitHub Actions is free with no minute limit on public repos) and upload all files from this folder.
2. Go to **Settings -> Secrets and variables -> Actions -> New repository secret**:
   - Name: `GEMINI_API_KEY`
   - Value: your Gemini API key
3. Go to **Settings -> Pages**:
   - Under **Build and deployment -> Source**, select **GitHub Actions**.
4. Go to the **Actions** tab, select **Hourly Gemini Update & Deploy**, and click **Run workflow** to trigger your first live update immediately (after that, it runs automatically every hour).

## How Error Protection Works
- `scripts/hourly-update.mjs` rotates through `gaming`, `educational`, `medical`, and `science` each hour to stay well within Gemini's free-tier limits.
- If Gemini returns malformed JSON or missing fields, the script sends the exact error back to Gemini to self-repair (up to 3 attempts).
- `scripts/validate.mjs` checks all JSON schemas and JavaScript syntax before any commit or deploy happens—if anything fails, the previous working site stays live.
