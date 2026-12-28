# Игроборт 0.4.3.2
Инструкция для этого обновления — [RELEASE-0.4.3.2.md](RELEASE-0.4.3.2.md). Предыдущая правовая инструкция — [RELEASE-0.4.3.md](RELEASE-0.4.3.md).
Основные источники: index.html, Editor.html, data.js, review-data.js, assets/media, tools.
Для запуска: `python -m pip install -r requirements-build.txt` → `node tools/build.mjs` → `python -m http.server 8000 --directory dist`. Открыть http://localhost:8000/.
В GitHub отправляем **исходники**, не dist: GitHub Actions соберёт и опубликует сайт. Старая документация START.txt/LAUNCH-RU.md относится к первоначальному запуску, актуальная инструкция находится в RELEASE-0.4.3.md.

Юридические поля — в config.js; подготовка к запуску и аудит прав описаны в RELEASE-0.4.3.md.

