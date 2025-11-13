const STORAGE_KEY = "task-planner:v1";

// 1. Состояние 
let tasks = loadTasks();
let currentFilter = "all";
let currentSort = "created"; // created | name | status
let currentSortDir = "asc";  // asc | desc

// 2. DOM-элементы 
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


// 3. Функции localStorage 

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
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

// 4. Операции над задачами 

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

  const newTask = {
    id: id,
    name: trimmedName,
    desc: trimmedDesc,
    dueDate: dueDate || null,
    completed: false,
    createdAt: Date.now()
  };

  tasks.push(newTask);
  saveTasks();
  render();
  form.reset();
  nameInput.focus();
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
        createdAt: task.createdAt
      };
    }
    return task;
  });

  saveTasks();
  render();
}

function deleteTask(taskId) {
  const ok = confirm("Delete this task?");
  if (!ok) return;

  tasks = tasks.filter(function (task) {
    return task.id !== taskId;
  });

  saveTasks();
  render();
}
// 5. Рендеринг

function render() {
  list.innerHTML = "";

  // Сначала фильтруем задачи по текущему фильтру
  const visibleTasks = tasks.filter(function (task) {
    if (currentFilter === "pending") {
      return task.completed === false;
    }
    if (currentFilter === "completed") {
      return task.completed === true;
    }
    // "all"
    return true;
  });
    // СОРТИРОВКА
  visibleTasks.sort(function (a, b) {
    if (currentSort === "name") {
      // сортировка по имени
      const n1 = a.name.toLowerCase();
      const n2 = b.name.toLowerCase();
      return currentSortDir === "asc" ? n1.localeCompare(n2) : n2.localeCompare(n1);
    }

    if (currentSort === "created") {
      // по времени создания
      return currentSortDir === "asc"
        ? a.createdAt - b.createdAt
        : b.createdAt - a.createdAt;
    }

    if (currentSort === "status") {
      // по статусу (completed = 1, pending = 0)
      const s1 = a.completed ? 1 : 0;
      const s2 = b.completed ? 1 : 0;
      return currentSortDir === "asc" ? s1 - s2 : s2 - s1;
    }

    return 0;
  });

  // Пустой список (с учётом фильтра)
  if (visibleTasks.length === 0) {
    let empty = listSection.querySelector(".empty-message");
    if (!empty) {
      empty = document.createElement("p");
      empty.className = "empty-message";
      // Сообщение зависит от фильтра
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

  // Рендерим только visibleTasks
  visibleTasks.forEach(function (task) {
    const li = document.createElement("li");
    li.className = "task-item";
    li.dataset.id = task.id;

    if (task.completed) {
      li.classList.add("task-completed");
    }

    // левая часть (чекбокс)
    const left = document.createElement("div");
    left.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    left.appendChild(checkbox);

    // контент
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

    // правая часть (Удалить)
    const actions = document.createElement("div");
    actions.className = "task-actions";

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-delete";
    deleteBtn.textContent = "🗑";
    deleteBtn.title = "Delete task";
    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(content);
    li.appendChild(actions);

    list.appendChild(li);
  });

  updateCounter();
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

function saveSortSettings() {
  localStorage.setItem("taskSort", JSON.stringify({
    sort: currentSort,
    dir: currentSortDir
  }));
}

function loadSortSettings() {
  try {
    const raw = localStorage.getItem("taskSort");
    if (!raw) return;
    const obj = JSON.parse(raw);
    if (obj.sort) currentSort = obj.sort;
    if (obj.dir) currentSortDir = obj.dir;

    // обновим UI
    sortSelect.value = currentSort;
    sortDirSelect.value = currentSortDir;
  } catch (e) {
    console.error("Sort settings load error", e);
  }
}

// 6. События 

// отправка формы
form.addEventListener("submit", function (event) {
  event.preventDefault();
  addTask(nameInput.value, descInput.value, dueInput.value);
});

// клики по списку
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
});

// переключение фильтров
filtersContainer.addEventListener("click", function (event) {
  const btn = event.target.closest(".filter-button");
  if (!btn) return;

  const filter = btn.getAttribute("data-filter");
  if (!filter) return;

  // обновляем текущий фильтр
  currentFilter = filter;

  // подсветка активной кнопки
  filterButtons.forEach(function (b) {
    b.classList.toggle("filter-active", b === btn);
  });

  // перерисовать список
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

// ------------ 7. Первый рендер ------------
loadSortSettings();
render();