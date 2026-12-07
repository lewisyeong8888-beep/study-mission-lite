const STORAGE_KEY = "study-mission-lite-tasks";
const taskForm = document.querySelector("#task-form");
const taskNameInput = document.querySelector("#task-name");
const dueDateInput = document.querySelector("#due-date");
const taskList = document.querySelector("#task-list");
const completionCount = document.querySelector("#completion-count");

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDueDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function renderTasks() {
  const sortedTasks = [...tasks].sort((a, b) => {
    if (!a.dueDate) return b.dueDate ? 1 : 0;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
  const doneCount = tasks.filter((task) => task.done).length;

  completionCount.textContent = `${doneCount} of ${tasks.length} done`;
  taskList.replaceChildren();

  if (sortedTasks.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = "No tasks yet. Add your first mission above.";
    taskList.append(emptyState);
    return;
  }

  for (const task of sortedTasks) {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.dueDate && task.dueDate < getLocalDateString()) {
      item.classList.add("is-overdue");
    }

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", `Mark "${task.name}" as done`);
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const details = document.createElement("div");
    details.className = "task-details";

    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.name;
    if (task.done) name.classList.add("is-done");
    details.append(name);

    if (task.dueDate) {
      const dueDate = document.createElement("span");
      dueDate.className = "task-due";
      dueDate.textContent = `Due ${formatDueDate(task.dueDate)}`;
      details.append(dueDate);
    }

    item.append(checkbox, details);
    taskList.append(item);
  }
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = taskNameInput.value.trim();
  if (!name) return;

  tasks.push({
    id: crypto.randomUUID(),
    name,
    dueDate: dueDateInput.value,
    done: false,
  });
  saveTasks();
  taskForm.reset();
  renderTasks();
});

renderTasks();
