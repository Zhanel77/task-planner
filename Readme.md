## Task-planner

## 📘 Task Planner — Browser-based Productivity App

A modern, glassmorphism-styled task management application built using vanilla HTML, CSS, and JavaScript, without any external libraries.
The app allows users to add, edit, organize, filter, sort, and manipulate tasks — with full support for drag-and-drop, multi-selection, browser storage, and URL state synchronization.

## ✨ Features Overview
✔ Add / Edit / Delete Tasks

- Users can create tasks with:

- Title

- Description

- Optional due date

- Tasks can be edited or deleted at any time.

✔ Mark Tasks as Completed

- Each task has a checkbox that toggles its completion state.

✔ Task Filtering

***Filters available:***

- All

- Pending

- Completed

-  filter state is stored in the URL.

✔ Sorting Options

- Tasks can be sorted by:

- Name (A → Z)

- Creation date

- Status

- Manual order

- Sorting state also syncs to the URL.

✔ Drag & Drop Reordering

- Users can manually reorder tasks by dragging them.
The new order is saved in localStorage and restored on reload.

✔ Multi-Selection Mode (Gmail-style)

- Hold Shift and click another task:

- Selects the entire range between two tasks

- Selected tasks can be edited together using bulk actions:

## Bulk actions include:

- Mark as completed

- Mark as pending

- Delete selected

- Clear selection

- The list of selected IDs is stored in the URL.

✔ Persistent Storage (LocalStorage)

- All tasks and their order are saved automatically.
Returning to the app restores the entire state.

✔ URL State Synchronization

***The URL updates dynamically to reflect the app's state:***
```bash
?filter=...

&sort=...

&dir=...

&selected=...
```
This allows:

- Sharing the same application state via URL

- Bookmarking exact views and filters

✔ Modern Glassmorphism UI

***The interface uses a custom CSS design featuring:***

- Frosted glass panels

- Soft shadows

- Gradient backgrounds

- Smooth animations

- Center-aligned layout

- Fixed status bar

- Responsive layout for mobile

## 🛠 Technologies Used

1. HTML5

2. CSS3 (Glassmorphism, flex, grid, responsiveness)

3. Vanilla JavaScript (ES6)

4. DOM manipulation

5. LocalStorage API

6. Drag & Drop API

7. URLSearchParams API

8. Event handling

9. No external libraries or frameworks.

## 📂 Project Structure
```bash
task-planner/
│
├── index.html       # Main UI layout
├── styles.css       # Glass UI design
├── app.js           # Core application logic
└── README.md        # Documentation
```
🚀 How to Run

Download or clone the project:

git clone https://github.com/username/task-planner


Open the file:

index.html


Done.
No build steps. No server required.
The app works fully offline.

📌 Key Design Decisions
1. No external JS/CSS libraries

Matches project requirement: pure HTML/CSS/JS only.

2. Use of rem

Ensures accessibility and responsive scaling.

3. LocalStorage for persistence

Allows saving the task list between browser sessions.

4. URL reflection

Synchronizes filter/sort/selection states with the URL using:

URLSearchParams
history.replaceState()

***🔒 Browser Requirements***

Chrome
Firefox
Safari

***The application includes:***

- No errors in console
- Valid W3C HTML
- Valid W3C CSS
- ESLint-friendly JavaScript

🙌 Author
- Kuandyk Zhanel
- Alem school project