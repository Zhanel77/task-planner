// app.js

// Ключи для localStorage
const STORAGE_KEY = "task-planner";
const SORT_STORAGE_KEY = "taskSort";

// ------------ 1. Состояние ------------

let tasks = loadTasks();

let currentFilter = "all";       // all | pending | completed
let currentSort = "manual";      // manual | created | name | status
let currentSortDir = "asc";      // asc | desc

let editingTaskId = null;        // id задачи, которую редактируем
let selectedTaskIds = [];        // id выделенных задач
let lastSelectedIndex = null;    // последний индекс для Shift-выбора

let draggingTaskId = null;       // drag & drop

// ------------ 2. DOM-элементы ------------

const form = document.getElementById("task-form");
const nameInput = document.getElementById("task-name");
const descInput = document.getElementById("task-desc");
const dueInput = document.getElementById("task-due");
const list = document.getElementById("task-list");
const counterSpan = document.getElementById("counter");
const listSection = document.getElementById("task-list-section");

const filtersContainer = document.getElementById("filters");
const filterButtons = document.querySelectorAll(".filter-button");

const sortSelect = document.getElementById("sort-select");
const sortDirSelect = document.getElementById("sort-direction");

const submitBtn = form.querySelector('button[type="submit"]');

const bulkCompleteBtn = document.getElementById("bulk-complete");
const bulkUncompleteBtn = document.getElementById("bulk-uncomplete");
const bulkDeleteBtn = document.getElementById("bulk-delete");
const bulkClearBtn = document.getElementById("bulk-clear");

// ------------ 3. localStorage ------------

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // миграция: если нет order – проставим
    parsed.forEach(function (task, index) {
      if (typeof task.order !== "number") {
        task.order = index;
      }
    });

    return parsed;
  } catch (e) {
    console.error("Error loading tasks:", e);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    console.error("Error saving tasks:", e);
  }
}

function saveSortSettings() {
  try {
    localStorage.setItem(
      SORT_STORAGE_KEY,
      JSON.stringify({
        sort: currentSort,
        dir: currentSortDir
      })
    );
  } catch (e) {
    console.error("Error saving sort settings:", e);
  }
}

function loadSortSettings() {
  try {
    const raw = localStorage.getItem(SORT_STORAGE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw);
    if (obj.sort) currentSort = obj.sort;
    if (obj.dir) currentSortDir = obj.dir;
  } catch (e) {
    console.error("Error loading sort settings:", e);
  }
}

// ------------ 4. URL-состояние ------------

function loadStateFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);

    const f = params.get("filter");
    if (f === "all" || f === "pending" || f === "completed") {
      currentFilter = f;
    }

    const s = params.get("sort");
    if (s === "manual" || s === "created" || s === "name" || s === "status") {
      currentSort = s;
    }

    const d = params.get("dir");
    if (d === "asc" || d === "desc") {
      currentSortDir = d;
    }

    const sel = params.get("selected");
    if (sel) {
      selectedTaskIds = sel.split(",").filter(Boolean);
    }
  } catch (e) {
    console.error("Error loading state from URL:", e);
  }
}

function syncUrl() {
  try {
    const params = new URLSearchParams();

    if (currentFilter !== "all") {
      params.set("filter", currentFilter);
    }
    if (currentSort !== "manual") {
      params.set("sort", currentSort);
    }
    if (currentSortDir !== "asc") {
      params.set("dir", currentSortDir);
    }
    if (selectedTaskIds.length > 0) {
      params.set("selected", selectedTaskIds.join(","));
    }

    const query = params.toString();
    const newUrl = query
      ? window.location.pathname + "?" + query
      : window.location.pathname;

    window.history.replaceState(null, "", newUrl);
  } catch (e) {
    console.error("Error syncing URL state:", e);
  }
}

// ------------ 5. Операции над задачами ------------

function addTask(name, desc, dueDate) {
  const trimmedName = name.trim();
  const trimmedDesc = desc.trim();

  if (!trimmedName) {
    alert("Task name cannot be empty.");
    return;
  }

  const id =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now() + Math.random());

  const maxOrder =
    tasks.length === 0
      ? 0
      : Math.max.apply(
          null,
          tasks.map(function (t) {
            return typeof t.order === "number" ? t.order : 0;
          })
        );

  const newTask = {
    id: id,
    name: trimmedName,
    desc: trimmedDesc,
    dueDate: dueDate || null,
    completed: false,
    createdAt: Date.now(),
    order: maxOrder + 1
  };

  tasks.push(newTask);
  saveTasks();
  normalizeSelectionAfterChange();
  render();

  form.reset();
  submitBtn.textContent = "Add Task";
  submitBtn.style.background = "";
  editingTaskId = null;
  nameInput.focus();
}

function updateTask(taskId, name, desc, dueDate) {
  const trimmedName = name.trim();
  const trimmedDesc = desc.trim();

  if (!trimmedName) {
    alert("Task name cannot be empty.");
    return;
  }

  tasks = tasks.map(function (task) {
    if (task.id === taskId) {
      return {
        id: task.id,
        name: trimmedName,
        desc: trimmedDesc,
        dueDate: dueDate || null,
        completed: task.completed,
        createdAt: task.createdAt,
        order: task.order
      };
    }
    return task;
  });

  saveTasks();
  normalizeSelectionAfterChange();
  render();

  editingTaskId = null;
  form.reset();
  submitBtn.textContent = "Add Task";
  submitBtn.style.background = "";
}

function toggleTask(taskId) {
  tasks = tasks.map(function (task) {
    if (task.id === taskId) {
      return {
        id: task.id,
        name: task.name,
        desc: task.desc,
        dueDate: task.dueDate,
        completed: !task.completed,
        createdAt: task.createdAt,
        order: task.order
      };
    }
    return task;
  });

  saveTasks();
  normalizeSelectionAfterChange();
  render();
}

function deleteTask(taskId) {
  const ok = confirm("Delete this task?");
  if (!ok) return;

  tasks = tasks.filter(function (task) {
    return task.id !== taskId;
  });

  if (editingTaskId === taskId) {
    editingTaskId = null;
    form.reset();
    submitBtn.textContent = "Add Task";
    submitBtn.style.background = "";
  }

  saveTasks();
  normalizeSelectionAfterChange();
  render();
}

function startEditTask(taskId) {
  const task = tasks.find(function (t) {
    return t.id === taskId;
  });
  if (!task) return;

  editingTaskId = taskId;

  nameInput.value = task.name;
  descInput.value = task.desc || "";
  dueInput.value = task.dueDate || "";

  submitBtn.textContent = "Save changes";
  submitBtn.style.background = "#10b981";
  nameInput.focus();
}

// ------------ 6. Фильтрация + сортировка ------------

function getVisibleTasksSorted() {
  const filtered = tasks.filter(function (task) {
    if (currentFilter === "pending") {
      return !task.completed;
    }
    if (currentFilter === "completed") {
      return task.completed;
    }
    return true;
  });

  filtered.sort(function (a, b) {
    if (currentSort === "manual") {
      const o1 = typeof a.order === "number" ? a.order : 0;
      const o2 = typeof b.order === "number" ? b.order : 0;
      return currentSortDir === "asc" ? o1 - o2 : o2 - o1;
    }

    if (currentSort === "name") {
      const n1 = a.name.toLowerCase();
      const n2 = b.name.toLowerCase();
      return currentSortDir === "asc"
        ? n1.localeCompare(n2)
        : n2.localeCompare(n1);
    }

    if (currentSort === "created") {
      return currentSortDir === "asc"
        ? a.createdAt - b.createdAt
        : b.createdAt - a.createdAt;
    }

    if (currentSort === "status") {
      const s1 = a.completed ? 1 : 0;
      const s2 = b.completed ? 1 : 0;
      return currentSortDir === "asc" ? s1 - s2 : s2 - s1;
    }

    return 0;
  });

  return filtered;
}

// ------------ 7. Рендер ------------

function render() {
  list.innerHTML = "";

  const visibleTasks = getVisibleTasksSorted();

  if (visibleTasks.length === 0) {
    let empty = listSection.querySelector(".empty-message");
    if (!empty) {
      empty = document.createElement("p");
      empty.className = "empty-message";
      if (currentFilter === "pending") {
        empty.textContent = "No pending tasks.";
      } else if (currentFilter === "completed") {
        empty.textContent = "No completed tasks.";
      } else {
        empty.textContent = "No tasks yet. Add your first task above.";
      }
      listSection.appendChild(empty);
    }
  } else {
    const oldEmpty = listSection.querySelector(".empty-message");
    if (oldEmpty) {
      oldEmpty.remove();
    }
  }

  visibleTasks.forEach(function (task) {
    const li = document.createElement("li");
    li.className = "task-item";
    li.dataset.id = task.id;
    li.setAttribute("draggable", "true");

    if (task.completed) {
      li.classList.add("task-completed");
    }
    if (selectedTaskIds.includes(task.id)) {
      li.classList.add("task-selected");
    }

    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    left.appendChild(checkbox);

    const content = document.createElement("div");
    content.className = "task-content";

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.name;
    content.appendChild(titleSpan);

    if (task.desc) {
      const descP = document.createElement("p");
      descP.className = "task-desc";
      descP.textContent = task.desc;
      content.appendChild(descP);
    }

    const metaP = document.createElement("p");
    metaP.className = "task-meta";
    const created = new Date(task.createdAt);
    let metaText = "Created: " + created.toLocaleString();
    if (task.dueDate) {
      const due = new Date(task.dueDate);
      metaText += "  •  Due: " + due.toLocaleDateString();
    }
    metaP.textContent = metaText;
    content.appendChild(metaP);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "task-edit";
    editBtn.textContent = "🖊";
    editBtn.title = "Edit task";
    actions.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-delete";
    deleteBtn.textContent = "🗑";
    deleteBtn.title = "Delete task";
    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(content);
    li.appendChild(actions);

    // DnD
    li.addEventListener("dragstart", handleDragStart);
    li.addEventListener("dragover", handleDragOver);
    li.addEventListener("drop", handleDrop);
    li.addEventListener("dragend", handleDragEnd);

    list.appendChild(li);
  });

  updateCounter();
  updateBulkButtons();
  syncUrl(); // <--- обновляем URL каждый раз при рендере
}

function updateCounter() {
  const total = tasks.length;
  const completed = tasks.filter(function (t) {
    return t.completed;
  }).length;
  const pending = total - completed;
  counterSpan.textContent =
    total + " tasks | " + completed + " completed | " + pending + " pending";
}

// ------------ 8. Множественный выбор ------------

function handleItemSelection(taskId, event) {
  const visible = getVisibleTasksSorted();
  const idx = visible.findIndex(function (t) {
    return t.id === taskId;
  });
  if (idx === -1) return;

  if (event.shiftKey && lastSelectedIndex !== null) {
    const start = Math.min(lastSelectedIndex, idx);
    const end = Math.max(lastSelectedIndex, idx);
    const idsInRange = visible.slice(start, end + 1).map(function (t) {
      return t.id;
    });
    selectedTaskIds = idsInRange.slice();
  } else {
    selectedTaskIds = [taskId];
    lastSelectedIndex = idx;
  }

  updateBulkButtons();
  render();
}

function bulkComplete() {
  if (selectedTaskIds.length === 0) return;

  tasks = tasks.map(function (task) {
    if (selectedTaskIds.includes(task.id)) {
      return {
        id: task.id,
        name: task.name,
        desc: task.desc,
        dueDate: task.dueDate,
        completed: true,
        createdAt: task.createdAt,
        order: task.order
      };
    }
    return task;
  });

  saveTasks();
  normalizeSelectionAfterChange();
  render();
}

function bulkUncomplete() {
  if (selectedTaskIds.length === 0) return;

  tasks = tasks.map(function (task) {
    if (selectedTaskIds.includes(task.id)) {
      return {
        id: task.id,
        name: task.name,
        desc: task.desc,
        dueDate: task.dueDate,
        completed: false,
        createdAt: task.createdAt,
        order: task.order
      };
    }
    return task;
  });

  saveTasks();
  normalizeSelectionAfterChange();
  render();
}

function bulkDelete() {
  if (selectedTaskIds.length === 0) return;
  const ok = confirm("Delete selected tasks?");
  if (!ok) return;

  tasks = tasks.filter(function (task) {
    return !selectedTaskIds.includes(task.id);
  });

  saveTasks();
  selectedTaskIds = [];
  lastSelectedIndex = null;
  render();
}

function clearSelection() {
  selectedTaskIds = [];
  lastSelectedIndex = null;
  updateBulkButtons();
  render();
}

function updateBulkButtons() {
  const hasSelection = selectedTaskIds.length > 0;
  bulkCompleteBtn.disabled = !hasSelection;
  bulkUncompleteBtn.disabled = !hasSelection;
  bulkDeleteBtn.disabled = !hasSelection;
  bulkClearBtn.disabled = !hasSelection;
}

function normalizeSelectionAfterChange() {
  const existingIds = new Set(
    tasks.map(function (t) {
      return t.id;
    })
  );
  selectedTaskIds = selectedTaskIds.filter(function (id) {
    return existingIds.has(id);
  });
  if (selectedTaskIds.length === 0) {
    lastSelectedIndex = null;
  }
}

// ------------ 9. Drag & Drop ------------

function handleDragStart(event) {
  const li = event.currentTarget;
  draggingTaskId = li.dataset.id;
  li.classList.add("dragging");

  if (currentSort !== "manual") {
    currentSort = "manual";
    currentSortDir = "asc";
    sortSelect.value = "manual";
    sortDirSelect.value = "asc";
    saveSortSettings();
  }

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", draggingTaskId);
  }
}

function handleDragOver(event) {
  event.preventDefault();
  const li = event.currentTarget;
  const draggingEl = list.querySelector(".dragging");
  if (!draggingEl || draggingEl === li) return;

  const rect = li.getBoundingClientRect();
  const offset = event.clientY - rect.top;
  const half = rect.height / 2;

  if (offset < half) {
    list.insertBefore(draggingEl, li);
  } else {
    list.insertBefore(draggingEl, li.nextSibling);
  }
}

function handleDrop(event) {
  event.preventDefault();
  saveOrderFromDom();
}

function handleDragEnd() {
  const draggingEl = list.querySelector(".dragging");
  if (draggingEl) {
    draggingEl.classList.remove("dragging");
  }
  saveOrderFromDom();
}

function saveOrderFromDom() {
  const items = list.querySelectorAll(".task-item");
  items.forEach(function (li, index) {
    const id = li.dataset.id;
    const task = tasks.find(function (t) {
      return t.id === id;
    });
    if (task) {
      task.order = index;
    }
  });

  saveTasks();
  render();
}

// ------------ 10. События ------------

form.addEventListener("submit", function (event) {
  event.preventDefault();
  if (editingTaskId) {
    updateTask(editingTaskId, nameInput.value, descInput.value, dueInput.value);
  } else {
    addTask(nameInput.value, descInput.value, dueInput.value);
  }
});

list.addEventListener("click", function (event) {
  const target = event.target;
  const li = target.closest(".task-item");
  if (!li) return;

  const taskId = li.dataset.id;

  if (target.classList.contains("task-checkbox")) {
    toggleTask(taskId);
    return;
  }

  if (target.classList.contains("task-delete")) {
    deleteTask(taskId);
    return;
  }

  if (target.classList.contains("task-edit")) {
    startEditTask(taskId);
    return;
  }

  // выбор задачи (фон/текст)
  handleItemSelection(taskId, event);
});

filtersContainer.addEventListener("click", function (event) {
  const btn = event.target.closest(".filter-button");
  if (!btn) return;

  const filter = btn.getAttribute("data-filter");
  if (!filter) return;

  currentFilter = filter;

  filterButtons.forEach(function (b) {
    b.classList.toggle("filter-active", b === btn);
  });

  render();
});

sortSelect.addEventListener("change", function () {
  currentSort = sortSelect.value;
  saveSortSettings();
  render();
});

sortDirSelect.addEventListener("change", function () {
  currentSortDir = sortDirSelect.value;
  saveSortSettings();
  render();
});

bulkCompleteBtn.addEventListener("click", bulkComplete);
bulkUncompleteBtn.addEventListener("click", bulkUncomplete);
bulkDeleteBtn.addEventListener("click", bulkDelete);
bulkClearBtn.addEventListener("click", clearSelection);

// 11. Инициализация 

loadSortSettings();
loadStateFromUrl();

// синхронизация UI с состоянием
filterButtons.forEach(function (b) {
  const val = b.getAttribute("data-filter");
  b.classList.toggle("filter-active", val === currentFilter);
});
sortSelect.value = currentSort;
sortDirSelect.value = currentSortDir;

render();
