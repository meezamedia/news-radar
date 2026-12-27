#!/usr/bin/env bash
# يجمع الأخبار ويرفع الموقع على فرع gh-pages. الفرع فيه نسخة واحدة بس فمش بيكبر.
set -euo pipefail
mkdir -p data
if git clone --quiet --depth 1 --branch gh-pages "$REMOTE" old 2>/dev/null; then
  cp old/state.db data/news.db 2>/dev/null || true
fi
rm -rf old
python3 cloud.py
python3 - <<'PY'
import sqlite3
sqlite3.connect("data/news.db").execute("VACUUM INTO 'site/state.db'")
PY
touch site/.nojekyll
cd site
git init --quiet -b gh-pages
git add -A
git -c user.name="news-bot" -c user.email="news-bot@users.noreply.github.com" commit --quiet -m "update news"
git push --quiet --force "$REMOTE" gh-pages
