@echo off
setlocal
cd /d "%~dp0"
call npm ci || exit /b 1
call npm test || exit /b 1
call npm run pack:itch || exit /b 1
where gh >nul 2>&1 || (echo Install GitHub CLI or use the packaged itch ZIP. & exit /b 0)
gh auth status >nul 2>&1 || gh auth login --web
gh auth status >nul 2>&1 || exit /b 1
if not exist .git git init -b main
git add .
git diff --cached --quiet || git commit -m "Release Sky Strikers 3D"
git remote get-url origin >nul 2>&1 || gh repo create sky-strikers-3d --public --source=. --remote=origin
git push -u origin main
gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow
echo Build ready. Upload c9-sky-strikers-itch.zip to itch.io.
