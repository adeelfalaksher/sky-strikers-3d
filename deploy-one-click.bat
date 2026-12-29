@echo off
setlocal
cd /d "%~dp0"
call npm ci || exit /b 1
call npm test || exit /b 1
call npm run pack:itch || exit /b 1
if not exist .git git init -b main
git add .
git diff --cached --quiet || git commit -m "Release Sky Strikers 3D"
git remote get-url origin >nul 2>&1 && goto publish
where gh >nul 2>&1 || (echo Local ZIP complete. GitHub CLI is required only to create a new repository. & exit /b 0)
gh auth status >nul 2>&1 || gh auth login --web
gh auth status >nul 2>&1 || exit /b 1
gh repo create sky-strikers-3d --public --source=. --remote=origin || exit /b 1
gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow
:publish
git push -u origin main || exit /b 1
echo Build ready. Existing GitHub Pages workflow deploys the commit. Upload c9-sky-strikers-itch.zip to itch.io.
