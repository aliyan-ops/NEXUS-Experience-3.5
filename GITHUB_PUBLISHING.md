# Upload this project to GitHub (Windows)

## Option A — GitHub Desktop (no command line)

1. Install GitHub Desktop from https://desktop.github.com/ and sign in.
2. Extract the GitHub-ready ZIP; keep the whole project folder.
3. In GitHub Desktop choose **File > Add local repository...**, select the extracted project folder.
4. If asked, choose **Create a repository here**. Use name `NEXUS-Experience-3.5`.
5. Write the initial commit message, e.g. `Initial NEXUS Experience 3.5 release`, and commit.
6. Click **Publish repository**; review permissions and prefer **Private** until media rights are confirmed.
7. Your repo should contain `README.md`, `launcher.py`, `index.html`, `doctor_strange/`, `nebula/` and other folders.

## Option B — Git command line (Git Bash)

1. On GitHub create a new **empty** repository named `NEXUS-Experience-3.5` (do NOT initialize it with README, license or gitignore).
2. Extract the ZIP and open a terminal inside the project folder.
3. Run:

```bash
git init -b main
git add .
git commit -m "Initial NEXUS Experience 3.5 release"
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/NEXUS-Experience-3.5.git
git push -u origin main
```

Replace `YOUR_GITHUB_USERNAME` with your actual username; sign in when prompted.

## Important

- **Do not upload the ZIP file as your only repository file.** Extract it and upload the **project files and directories**.
- Do not upload `.venv`, `.env`, runtime logs or captured webcam frames. `.gitignore` excludes these by default.
- Never commit passwords or tokens.
- GitHub Pages cannot run this Python backend; clone locally and run `START_NEXUS.bat`.
