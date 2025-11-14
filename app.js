// Ключи для localStorage
const STORAGE_KEY = "task-planner";
const SORT_STORAGE_KEY = "taskSort";

//  1. Состояние 

let tasks = loadTasks();
let currentFilter = "all";       // all | pending | completed
let currentSort = "manual";      // manual | created | name | status
let currentSortDir = "asc";      // asc | desc
// для редактирования
let editingTaskId = null;
// для drag & drop
let draggingTaskId = null;

//2. DOM-элементы 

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

//3. Загрузка/сохранение задач 

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // миграция: если нет поля order – проставим по позиции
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

//4. Загрузка/сохранение сортировки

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

    // обновляем UI
    sortSelect.value = currentSort;
    sortDirSelect.value = currentSortDir;
  } catch (e) {
    console.error("Error loading sort settings:", e);
  }
}

// 5. Операции над задачами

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

  // order = в конец списка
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
        createdAt: task.createdAt,
        order: task.order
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
  
  if (editingTaskId === taskId) {
    editingTaskId = null;
    form.reset();
    submitBtn.textContent = "Add Task";
    submitBtn.style.background = "";
  }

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
  render();

  // выходим из режима редактирования
  editingTaskId = null;
  form.reset();
  submitBtn.textContent = "Add Task";
  submitBtn.style.background = ""; // вернётся стиль из CSS
}

function startEditTask(taskId) {
  const task = tasks.find(function (t) {
    return t.id === taskId;
  });
  if (!task) return;

  editingTaskId = taskId;

  // подставляем данные в форму
  nameInput.value = task.name;
  descInput.value = task.desc || "";
  dueInput.value = task.dueDate || "";

  // меняем вид кнопки
  submitBtn.textContent = "Save changes";
  submitBtn.style.background = "#10b981"; // зелёная, чтобы отличалась

  // скроллим наверх и ставим фокус
  nameInput.focus();
}


// переупорядочивание по drag & drop
function moveTask(fromId, toId) {
  if (fromId === toId) return;

  // переключаем сортировку в manual, если была другая
  if (currentSort !== "manual") {
    currentSort = "manual";
    currentSortDir = "asc";
    sortSelect.value = "manual";
    sortDirSelect.value = "asc";
    saveSortSettings();
  }

  // получаем массив ids в текущем порядке (после сортировки и фильтра)
  const visibleTasks = getVisibleTasksSorted();

  const fromIndex = visibleTasks.findIndex(function (t) {
    return t.id === fromId;
  });
  const toIndex = visibleTasks.findIndex(function (t) {
    return t.id === toId;
  });

  if (fromIndex === -1 || toIndex === -1) return;

  // переставляем элемент в видимом списке
  const [moved] = visibleTasks.splice(fromIndex, 1);
  visibleTasks.splice(toIndex, 0, moved);

  // теперь нам нужно перенести этот порядок обратно в tasks
  // идея: берём видимые ids и обновляем их order последовательно
  visibleTasks.forEach(function (task, index) {
    const original = tasks.find(function (t) {
      return t.id === task.id;
    });
    if (original) {
      original.order = index;
    }
  });

  // для невидимых (отфильтрованных) просто оставляем их order как есть,
  // но можно сдвинуть их дальше по списку, если хочется
  // (не обязательно)

  saveTasks();
  render();
}

//6. Помощник: фильтрация + сортировка 

function getVisibleTasksSorted() {
  // фильтр
  const filtered = tasks.filter(function (task) {
    if (currentFilter === "pending") {
      return !task.completed;
    }
    if (currentFilter === "completed") {
      return task.completed;
    }
    return true; // all
  });

  // сортировка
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

// 7. Рендер 

function render() {
  list.innerHTML = "";

  const visibleTasks = getVisibleTasksSorted();

  // Пустой список по текущему фильтру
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

    // делаем элемент перетаскиваемым
    li.setAttribute("draggable", "true");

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
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "task-edit";
    editBtn.textContent = "✏️";
    editBtn.title = "Edit task";
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(left);
    li.appendChild(content);
    li.appendChild(actions);

    // навешиваем обработчики DnD
    li.addEventListener("dragstart", handleDragStart);
    li.addEventListener("dragover", handleDragOver);
    li.addEventListener("drop", handleDrop);
    li.addEventListener("dragend", handleDragEnd);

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

// 8. Drag & Drop handlers 

function handleDragStart(event) {
  const li = event.currentTarget;
  draggingTaskId = li.dataset.id;
  li.classList.add("dragging");

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", draggingTaskId);
  }
}

function handleDragOver(event) {
  event.preventDefault(); // нужно, иначе drop не сработает
  const li = event.currentTarget;

  // подсветка цели
  const allItems = list.querySelectorAll(".task-item");
  allItems.forEach(function (item) {
    item.classList.remove("drag-over");
  });
  li.classList.add("drag-over");
}

function handleDrop(event) {
  event.preventDefault();
  const li = event.currentTarget;
  li.classList.remove("drag-over");

  const targetId = li.dataset.id;
  const sourceId =
    draggingTaskId ||
    (event.dataTransfer && event.dataTransfer.getData("text/plain"));

  if (!sourceId || !targetId) return;

  moveTask(sourceId, targetId);
  draggingTaskId = null;
}

function handleDragEnd() {
  draggingTaskId = null;
  const allItems = list.querySelectorAll(".task-item");
  allItems.forEach(function (item) {
    item.classList.remove("dragging", "drag-over");
  });
}

// 9. Обработчики событий 

// отправка формы
form.addEventListener("submit", function (event) {
  event.preventDefault();

  if (editingTaskId) {
    // режим редактирования
    updateTask(editingTaskId, nameInput.value, descInput.value, dueInput.value);
  } else {
    // обычное добавление
    addTask(nameInput.value, descInput.value, dueInput.value);
  }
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

    if (target.classList.contains("task-edit")) {
    startEditTask(taskId);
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

  currentFilter = filter;

  filterButtons.forEach(function (b) {
    b.classList.toggle("filter-active", b === btn);
  });

  render();
});

// сортировка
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

//10. Инициализация 

loadSortSettings();
render();
