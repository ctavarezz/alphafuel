# Alpha Fuel: setup (about 20 minutes, one time)

Players log food on a website hosted free on GitHub Pages. Entries are saved to your Google Sheet through a small Apps Script. Players never need an account; they type a team code once and pick their name.

## 1. Make the Google Sheet and backend
1. Create a new Google Sheet, e.g. "Alpha Fuel log".
2. In the sheet, go to **Extensions → Apps Script**. Delete what's there and paste in all of `apps-script.gs`.
3. Change `TEAM_CODE` at the top to your own code (e.g. `ALPHA-JV-27`). Change the default goals if you want.
4. Click **Save**, choose **setup** in the function dropdown, and click **Run**. Approve the permission prompt (it's your own script). This creates the **Log** and **Roster** tabs.
5. On the **Roster** tab, add one player per row: name (first name + last initial works well), and optionally a calorie goal and protein goal. Blank goals use the defaults.
6. Click **Deploy → New deployment → Select type: Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

## 2. Put the site on GitHub Pages
1. Open `index.html` in a text editor and find `PASTE_YOUR_WEB_APP_URL_HERE` near the bottom. Replace it with the URL from step 1.6 (keep the quotes).
2. On github.com, click **New repository**, name it e.g. `alpha-fuel`, set it to **Public**, and create it.
3. Click **Add file → Upload files**, drag in `index.html`, and click **Commit changes**.
4. Go to **Settings → Pages**. Under "Build and deployment", set Source to **Deploy from a branch**, Branch to **main** and **/ (root)**, and click **Save**.
5. After a minute your site is live at `https://YOUR-USERNAME.github.io/alpha-fuel/`.

## 3. Send it to players
Send the link and the team code. On iPhone they can tap **Share → Add to Home Screen** so it opens like an app.

## How the competition works
- Weekly points, Monday to Sunday: **1** for logging that day, **+2** for hitting their calorie goal, **+1** for hitting their protein goal (max 4 a day).
- The leaderboard shows points, goal days and streaks. It never shows anyone's calories or what they ate.
- A team bar shows how many goal-days the whole team has hit this week.

## Good to know
- **Your coach board** in Claude still works. Paste this sheet's link into it. The Log tab uses the same columns.
- **Goals:** the site uses the goals on the Roster tab. Goals you set in the coach board only change what the board shows.
- **Changing the code later:** if you edit the script, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The URL stays the same.
- **Privacy:** the team code keeps out people who aren't on the team. Only you can open the sheet. Consider letting parents know what's tracked.
