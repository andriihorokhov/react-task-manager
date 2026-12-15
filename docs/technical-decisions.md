# Technical decisions

## Styling: Tailwind CSS (not CSS Modules)

Task Manager uses **Tailwind**. I already have production SCSS; CSS Modules would mostly repeat that model (files + class names, plus hashing). The gap is reading and changing **utility classes** — common in React / Next codebases and in AI-generated UI.

**Not using:** CSS Modules in this repo (understood from the course: they exist to scope class names). **Not using:** styled-components.

Setup and a few components get utilities; this is not a pixel-perfect design pass.

**How:** Tailwind **v4**. CSS entry: `@import "tailwindcss"` in `src/index.css`. Next loads it through `@tailwindcss/postcss` in `postcss.config.mjs`. The Vite plugin is still installed; `next dev` does not run it. Needs **Node 20+** (`nvm use 24` in this project).

## Routing: Next.js App Router (not React Router)

The same three URLs used to be a `createBrowserRouter` config. They are files now.

| URL           | File                          |
| ------------- | ----------------------------- |
| `/`           | `src/app/page.tsx`            |
| `/tasks`      | `src/app/tasks/page.tsx`      |
| `/tasks/[id]` | `src/app/tasks/[id]/page.tsx` |

`src/app/layout.tsx` is the document (`<html>`, `<body>`). The nested page arrives as `children`, which is what `Outlet` used to be. The nav is `Link` from `next/link`. The active link is `usePathname()` compared to the href, so `/tasks/1` does not mark Tasks active.

`npm run dev` and `npm run build` both run Next. Vite's `index.html` and `src/main.tsx` are not that build.

## The task list stays in Query

`useTasks` still owns the list: `useQuery` with the key `['tasks']`, and create, edit, toggle, and delete through `useMutation`. Those calls go to `src/api/tasks.ts`, which fetches `http://localhost:3001/tasks`.

The dashboard, `/tasks`, and `/tasks/[id]` each call `useTasks`, so they share one cache entry. A fetch inside `page.tsx` would be a second source for the same rows. Server actions are not used. `TaskForm` still submits with `onSubmit`.

## Which files are client

`"use client"` is on a file that a server component imports directly and that uses hooks or motion.

| File                            | Why it cannot be a server component                |
| ------------------------------- | -------------------------------------------------- |
| `src/app/providers.tsx`         | `useState` holds one `QueryClient` for the browser |
| `src/components/Layout.tsx`     | `usePathname`, `AnimatePresence`                   |
| `src/components/Dashboard.tsx`  | `useTasks`                                         |
| `src/App.tsx`                   | `useTasks`, `useSearchParams`, `useRouter`         |
| `src/components/TaskDetail.tsx` | `useTasks`, `useParams`                            |
| `src/app/error.tsx`             | Next requires this file to be a client component   |

`src/app/layout.tsx` and the three `page.tsx` files stay server components. They only render the client files above.

`TaskList`, `TaskItem`, `TaskItemEdit`, `TaskForm`, and `FilterButtons` use state, clicks, or motion and have no directive of their own. They are imported from `App` or `TaskDetail`, which are already client components.

окремий Express це процес який окремо від застосунку next тому що ми робитимемом бекенд окремо на node експрес лежить, покладемо в папку server в корені поруч з src. для цього застосунку route handlers теж вистачило б

таблиці:
users: id name email(унікальний) password
projects: id name description user_id(посилається на таблицю users)
tasks: id name description project_id(посилається на таблицю projects) user_id(посилається на таблицю users)

всі колонки обовязкові

коли роект видаляють то всі задачі цьго проекту теж видаляються

id в таблицях - первинний ключ

після логіну токен житиме в HttpOnly Cookie. так js на фронтенд не зможе прочитати цей токен і зменшується вірогідність крадіжки токена через XSS

невалідне body - 400, клієнт просто бачить Invalid request body
зайнятий email - 409, покизуємо повідлення що email зайнятий
чужа task - 403, показуємо повідеомлення що доступ заборонено
справжня помилка сервера - 500. Клієнт бачить Internal server error

timingSafeEqual - захищає процес перевірки від атак за часом
scrypt для того щоб не блркувати event loop

сервер не стартує при відсутності PORT a,j JWT_SECRET щоб відразу виявити пробелму а не в момент логіну

cookie з іншого сайту браузер додає, JSON-запит зупиняє preflight, бо origin не наш

при логіні за дозволена максимкм 5 запиів за 1 хв

Реєстрація має свій `rateLimit`, не той самий об'єкт, що логін. Спільний лічильник закрив би реєстрацію після п'яти невдалих логінів з тієї ж адреси. Вікно реєстрації — 10 за годину з однієї IP: мета не ловити перебір пароля, а не дати створювати акаунти пачками, бо квота Gemini спільна для всіх відвідувачів. Довге вікно ділять усі, хто сидить за одним NAT, наприклад офіс. Заголовок `x-register-bucket` стає ключем лише коли `npm_lifecycle_event === 'test'`; поза тестами він ігнорується. У тестах без цього заголовка лімітер пропускає запит, бо решта наборів реєструє користувачів з однієї адреси.

Список задач іде сторінками по 20. Порядок — `deadline` за зростанням, порожній дедлайн у кінці, при рівному дедлайні `id`. Курсор несе останні дедлайн і id, тож наступна сторінка починається після цього рядка. Offset при вставці вище повторює або пропускає рядок. У відповіді є `total` і `nextCursor`.

Access token живе 15 хвилин. Refresh — випадковий рядок, у `Session` лежить лише його SHA-256, у cookie він їде 7 днів і лише на шлях `/refresh`. Повтор того самого refresh не проходить: рядок уже вказує на новий хеш. Logout видаляє лише сесію з access token цього браузера, тож другий браузер лишається у своїй сесії. Guard пускає запит, лише якщо цей рядок ще живий, інакше видалений access token до `exp` ще пройшов би `jwt.verify`.

Повтор refresh-токена вбиває сесію. Ротація записує в `Session` новий хеш, а старий переносить у `previousHash`. Якщо на `/refresh` приходить токен, якого немає в `tokenHash`, але він є в `previousHash`, одним токеном користуються двоє. Хто з них злодій, сервер не знає, тому видаляє всю сесію: вилітають обидва браузери цієї сесії, інші сесії користувача живуть. Межі такі. Спрацьовує, лише коли справжній користувач повернеться. Бачить тільки один крок ротації назад: після двох ротацій злодія старого токена немає ніде, і користувач отримує звичайний 401, а злодій лишається. Дві вкладки, що одночасно роблять refresh, виглядають як крадіжка. Повне рішення — таблиця всіх використаних хешів сесії; тут не зроблено, бо вистачає одного кроку на вікно access-токена в 15 хвилин.

Другий «Break into subtasks» відхиляється, а не замінює список. Заміна стерла б рядки, які людина дописала або виправила після моделі. Поки в задачі є хоч одна підзадача, або розбір уже йде, сервер відповідає 409 і нічого не дописує. Кнопка на сторінці ховається, коли підзадачі вже є, і повертається, коли список знову порожній.

trust proxy стоїть у 2: перед процесом найближчий проксі Railway і CDN перед ним. Один хоп зупинявся на CDN, тож req.ip був не адресою відвідувача. Два хопи відкидають обидва, і ліміт логіну рахує адресу з ipify. true не ставимо, бо Express візьме найлівіший X-Forwarded-For, а його може підставити клієнт.

`GET /health` перевіряє, що процес відповідає і база приймає `SELECT 1`. Інакше 503. Railway опитує цей шлях лише на API-сервісі під час деплою і перемикає трафік після 200. На сервісі сторінки цей шлях не ставлять: там його немає.

Helmet стоїть на API. Content-Security-Policy вимкнено, бо відповіді JSON, а не сторінка. `Cross-Origin-Resource-Policy` лишається `cross-origin`: сторінка й API на різних хостах, і `same-origin` сховав би JSON від браузера. `Strict-Transport-Security` вимкнено, коли `COOKIE_SECURE=false`, щоб локальний HTTP не прилип до HTTPS. Кожен запит отримує `x-request-id`. Лог — один JSON-рядок із рівнем `info` або `error` для статусу від 500, без query string, бо там може бути токен скидання. У тестах рядок не друкується.

Sentry стоїть на застосунку Next, не на Express. Без `NEXT_PUBLIC_SENTRY_DSN` ініціалізація не відбувається, тож локальний запуск і CI не шлють події. Трейси й replay вимкнені: звіт потрібен про помилку, не про сесію.

Посилання на скидання пароля живе годину. У `PasswordReset` лежить лише SHA-256, сирий токен є в листі. Новий запит для тієї самої пошти стирає попередній хеш, тож старий лист уже не діє. Відповідь однакова, є акаунт чи ні. Успішне скидання міняє пароль, видаляє хеш і всі сесії цього користувача. Лист іде через Resend з `noreply@horokhov.dev`. Запит листа обмежений п'ятьма на годину з однієї IP, окремо від логіну. У тестах лист не відправляється: адреса й посилання лишаються в пам'яті процесу.

Сторінка анімується лише на вході, без анімації виходу. `AnimatePresence mode="wait"` з `key={pathname}` у App Router монтував сторінку двічі: елемент, що виходить, уже рендерить нові `children`, тож нова сторінка на мить існувала двічі. E2E ловив це як дубль елементів. Тому `AnimatePresence` прибрано, у `pageMotion.page` немає `exit`.
