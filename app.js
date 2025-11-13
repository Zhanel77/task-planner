const STORAGE_KEY = "task-planner-tasks";
let tasks = loadTasks();

const form = document.getElementById("task-form");
const nameInput = document.getElementById("task-name");
const descInput = document.getElementById("task-desc");
const dueInput = document.getElementById("task-due");
const list = documwnt.getElementById("task-list");
const counter = document.getElementById("counter");
const listSection = document.getElementById("task-list-section");

function loadTasks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return parsed;
    } catch (e) {
        console.error("Failed to load tasks:", e);
        return [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
        console.error("Failed to save tasks:", e);
    }
}

function addTask(name, desc, dueDate) {
    const trimmedName = name.trim();
    const trimmeddesc = desc.trim();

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
        desc: trimmeddesc,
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
        if ( task.id === taskId) {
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

function render() {
  list.innerHTML = "";


  if (tasks.length === 0) {
    let empty = listSection.querySelector(".empty-message");
    if (!empty) {
      empty = document.createElement("p");
      empty.className = "empty-message";
      empty.textContent = "No tasks yet. Add your first task above.";
      listSection.appendChild(empty);
    }
  } else {
    const oldEmpty = listSection.querySelector(".empty-message");
    if (oldEmpty) {
      oldEmpty.remove();
    }
  }

  tasks.forEach(function (task) {
    const li = document.createElement("li");
    li.className = "task-item";
    li.dataset.id = task.id;
    if (task.completed) {
      li.classList.add("task-completed");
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


form.addEventListener("submit", function (event) {
  event.preventDefault();
  addTask(nameInput.value, descInput.value, dueInput.value);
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
});


render();
