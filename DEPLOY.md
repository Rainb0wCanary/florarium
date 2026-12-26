# Деплой на GitHub Pages и облачные сохранения Supabase

Игра работает по схеме **Local-first**: прогресс мгновенно сохраняется локально (`localStorage` + резерв в `IndexedDB`) и автоматически синхронизируется с **Supabase** по короткому ключу профиля вида `FLORA-XXXX-XXXX` (без регистрации и паролей).

---

## Шаг 1. Настройка Supabase (бесплатная БД PostgreSQL)

1. Зарегистрируйтесь на https://supabase.com и нажмите **New project**.
2. В левом меню откройте **SQL Editor → New query**, вставьте содержимое файла [`supabase/schema.sql`](supabase/schema.sql) и нажмите **Run**.
   - Скрипт создаст таблицу `public.player_saves` с включённым RLS и две безопасные RPC-функции (`load_player_save`, `upsert_player_save`), чтобы никто не мог получить список чужих сохранений.
3. Откройте **Project Settings → API** и скопируйте:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon public** ключ (`eyJ...` или `sb_publishable_...`)

---

## Шаг 2. Публикация на GitHub Pages (постоянный HTTPS)

1. Создайте новый репозиторий на GitHub (например, `florarium`) и загрузите туда проект:
   ```powershell
   git init
   git branch -M main
   git add .
   git commit -m "Initial release with GitHub Pages and Supabase sync"
   git remote add origin https://github.com/ВАШ_ЛОГИН/florarium.git
   git push -u origin main
   ```
2. В репозитории откройте **Settings → Secrets and variables → Actions → New repository secret** и добавьте два секрета:
   - `VITE_SUPABASE_URL` — Project URL из Supabase
   - `VITE_SUPABASE_ANON_KEY` — anon public ключ из Supabase
3. Откройте **Settings → Pages** и в разделе **Build and deployment → Source** выберите **GitHub Actions**.
4. Перейдите во вкладку **Actions** и запустите workflow **Deploy to GitHub Pages** (или сделайте любой push в `main`).
5. Через 1–2 минуты игра будет доступна по постоянному HTTPS-адресу:
   `https://ВАШ_ЛОГИН.github.io/florarium/`

---

## Шаг 3. Локальная проверка облака (опционально)

Скопируйте `.env.example` в `.env.local`, подставьте свои значения Supabase и перезапустите `npm run dev` или `npm run build`.

---

## Как переносить сейв между устройствами

1. На старом телефоне откройте **Настройки → Облачное сохранение** и скопируйте ключ профиля (`FLORA-XXXX-XXXX`).
2. На новом телефоне откройте игру, вставьте этот ключ в поле **«Загрузить по ключу профиля»** и нажмите кнопку загрузки — прогресс подтянется из базы.
3. Если интернета нет, игра продолжит сохраняться локально и синхронизируется автоматически при возвращении в сеть.
