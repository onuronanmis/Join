<div align="center">

<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo_dark.svg">
  <img src="docs/images/logo_light.svg" height="72" alt="Join">
</picture>
</h1>

**One Kanban board, shared live by the whole team.**

[Open the app](https://join-3327.developerakademie.net) · [Features](#features) · [Why it is built this way](#why-it-is-built-this-way) · [Run it yourself](#run-it-yourself)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board_dark.webp">
  <img src="docs/images/board_light.webp" width="100%" alt="The Join board with the columns To do, In progress, Await feedback and Done">
</picture>

<sub>This picture follows your GitHub theme. Join can follow your system in the same way. All screenshots show sample data.</sub>

</div>

Join is a group project from the web development course at the Developer Akademie: three people, three sprints, Angular and Supabase. You create tasks, assign them to contacts and move them from "To do" to "Done". Everyone works on the same data, guests included.

## Features

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/live_sync_dark.webp">
  <img src="docs/images/live_sync_light.webp" width="100%" alt="Two browser windows side by side: you drag a card to Done, and it moves in your teammate's window too">
</picture>
</p>

- **Shared live:** When a teammate moves a card, you see it without reloading the page.
- **Easy to move:** Drag a card into another column. On a phone or with the keyboard, a "Move to" menu does the same.
- **Quick with the keyboard:** Press `N` for a new task or contact, `/` to search the board, `E` to edit and `Ctrl + Enter` to save.
- **All details in one place:** Due date, priority, category, subtasks and assigned contacts.
- **The big picture:** The summary counts the tasks in every column and the urgent ones, and shows the next deadline.
- **Late tasks stand out:** Cards past their due date get an "Overdue" label.
- **No lost text:** Join asks before you leave a form with unsaved changes.
- **Light or dark:** Choose a theme in the user menu, or let Join follow your system.
- **English or German:** Switch the language in the user menu, or on the login page before you log in.

You don't need an account to look around, "Guest Log in" is enough. Everyone shares the same board, so please don't enter anything private.

<p>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/mobile_dark.webp">
  <img src="docs/images/mobile_light.webp" width="100%" alt="Three phone views: moving a card with the Move to menu, the details of a task and the contact list">
</picture>
</p>

## Why it is built this way

Click a question to read the answer.

<details>
<summary><b>Why are tasks assigned to contacts and not to users?</b></summary>

<br>

Because the people you work with don't all need an account. Anyone in the contact list can get a task. If you sign up, you become a contact too, and `user_id` connects the two. That is how Join knows where to show "(You)".

</details>

<details>
<summary><b>Why does one change reload all tasks?</b></summary>

<br>

Saving one task can touch three tables, so a single click can send several events. Join waits 300 ms until they have arrived and then loads the tasks once. This is simpler than fitting every event into the list by hand, and the board does not jump through half-saved states.

</details>

<details>
<summary><b>Why do some actions show at once while others wait?</b></summary>

<br>

Moving a card or checking off a subtask is easy to undo, so Join shows it right away and takes it back if saving fails. A form is different: it stays open until the database has answered. If something goes wrong, your text is still there.

</details>

<details>
<summary><b>How does the dark theme work?</b></summary>

<br>

Our colors are named after their job, not their look: `--color-surface` instead of `--white`. The dark theme gives 34 color and shadow variables new values, and every component follows. Only the logos in the header and on the login and sign-up pages are swapped. A small script in `index.html` sets the theme before the first paint, so the page does not flash white.

</details>

<details>
<summary><b>Why is there no UI library?</b></summary>

<br>

The design is a given Figma file, and we wanted to learn how to build it. Every button, overlay, dropdown and toast is our own component. Only the Angular CDK helps with drag and drop, with keeping the focus inside dialogs and with breakpoints.

</details>

## Run it yourself

You need [Node.js](https://nodejs.org/) 22.22.3 or newer, 24.15 or newer, or 26, and a [Supabase](https://supabase.com/) project.

<details>
<summary><b>No Supabase project yet? Click here for the setup steps</b></summary>

<br>

| Table            | Columns                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `tasks`          | `id` bigint, `title` text, `description` text, `due_date` date, `priority` text, `category` text, `status` text |
| `subtasks`       | `id` bigint, `task_id` bigint, `title` text, `is_done` boolean                                                  |
| `contacts`       | `id` bigint, `user_id` uuid (empty without an account), `name` text, `email` text, `phone` text, `color` text   |
| `task_assignees` | `task_id` bigint, `contact_id` bigint                                                                           |

1. Create these four tables. `task_assignees` connects tasks and contacts, its primary key is the pair of both columns.
2. Set the foreign keys to delete rows along with their task or contact. `contacts.user_id` points to `auth.users`.
3. Turn on Row Level Security for every table and add one policy that allows everything for the role `authenticated`. Guests have this role too. Without a login, nobody can read anything.
4. Under Authentication, turn "Confirm email" off and "Anonymous sign-ins" on.
5. Add the four tables to the publication `supabase_realtime`, otherwise there are no live updates.

</details>

Get the code and install the packages:

```bash
git clone https://github.com/rekyi/Join.git
cd Join
npm install
cp src/environments/environment.example.ts src/environments/environment.ts
```

Enter the project URL and the publishable key in `environment.ts`, then start the app:

```bash
npm start
```

It opens at `http://localhost:4200/`. Git ignores `environment.ts`. Never put the `service_role` key in there: everything in the frontend is public.

| Command         | What it does              |
| --------------- | ------------------------- |
| `npm start`     | Starts the app locally    |
| `npm run build` | Builds the app for upload |

To put the app online, upload the content of `dist/join/browser/` straight into the root folder of your server. No server config is needed.

## Where to find things

```
src/
├── app/
│   ├── core/        # talks to Supabase: auth, tasks, contacts, route guards
│   ├── layout/      # what stays on the screen: header, sidebar, mobile footer
│   ├── pages/       # one folder per route, with the parts only this page uses
│   └── shared/      # everything used in two or more places: forms, overlay, models
├── environments/    # the template for your Supabase keys
└── styles/          # color tokens, breakpoints, fonts, reset
```

To follow one feature through the code, start at [`task.service.ts`](src/app/core/services/task.service.ts). It holds the tasks as a signal, and the board, the summary and the task details all read from it.

## How we work

- Every change gets its own branch and reaches `main` through a pull request.
- A function does one job in about 14 lines, a file has at most 400.
- Components never talk to Supabase, only services do.
- Colors, shadows and breakpoints come from `src/styles/`, never from a single component.

## Team

| <img src="https://github.com/rekyi.png?size=96" width="64" alt=""><br>[rekyi](https://github.com/rekyi) | <img src="https://github.com/onuronanmis.png?size=96" width="64" alt=""><br>[onuronanmis](https://github.com/onuronanmis) | <img src="https://github.com/neelimabhupati.png?size=96" width="64" alt=""><br>[neelimabhupati](https://github.com/neelimabhupati) |
| :-----------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------------------------------------: |
|                           Board, Contacts, auth, routes, live updates, themes                           |                                    Log in, Sign up, Add Task form, header, navigation                                     |                                      Summary, task details, overlays, toasts, contact service                                      |

The design was provided by the [Developer Akademie](https://developerakademie.com).
