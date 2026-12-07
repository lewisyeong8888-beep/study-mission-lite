const STORAGE_KEY = "study-mission-lite-tasks";
const taskForm = document.querySelector("#task-form");
const taskNameInput = document.querySelector("#task-name");
const dueDateInput = document.querySelector("#due-date");
const taskList = document.querySelector("#task-list");
const completionCount = document.querySelector("#completion-count");
const calendarMonth = document.querySelector("#calendar-month");
const calendarDays = document.querySelector("#calendar-days");
const previousMonthButton = document.querySelector("#previous-month");
const nextMonthButton = document.querySelector("#next-month");
const tasksHeading = document.querySelector("#tasks-heading");
const clearDateFilterButton = document.querySelector("#clear-date-filter");
const clearAllTasksButton = document.querySelector("#clear-all-tasks");
const motivationalQuote = document.querySelector("#motivational-quote");
const headerProgress = document.querySelector("#header-progress");
const jonesy = document.querySelector(".character-art-jonesy");
let jonesyReturnTimer = null;

const motivationalQuotes = [
  "Small steps every day lead to big achievements.",
  "Progress begins the moment you start.",
  "Your future self is cheering you on.",
  "Focus on the next task, not the whole mountain.",
  "Every focused minute is a step forward.",
  "Mistakes are proof that you are learning.",
];

let tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
const today = new Date();
let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = null;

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

function formatTaskGroupDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function celebrateJonesy() {
  if (!jonesy || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  window.clearTimeout(jonesyReturnTimer);
  jonesy.src = `assets/jonesy-celebrate.gif?celebrate=${Date.now()}`;
  jonesyReturnTimer = window.setTimeout(() => {
    jonesy.src = "assets/jonesy-background.png";
  }, 900);
}

function renderCalendar() {
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const tasksByDueDate = new Map();

  for (const task of tasks) {
    if (!task.dueDate) continue;
    tasksByDueDate.set(task.dueDate, (tasksByDueDate.get(task.dueDate) || 0) + 1);
  }

  calendarMonth.textContent = new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(firstDay);
  calendarDays.replaceChildren();

  for (let blankDay = 0; blankDay < firstDay.getDay(); blankDay += 1) {
    const emptyCell = document.createElement("li");
    emptyCell.className = "calendar-day is-empty";
    emptyCell.setAttribute("aria-hidden", "true");
    calendarDays.append(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const dateString = getLocalDateString(date);
    const item = document.createElement("li");
    item.className = "calendar-day";

    if (dateString === getLocalDateString()) item.classList.add("is-today");
    if (dateString === selectedDate) item.classList.add("is-selected");

    const dueCount = tasksByDueDate.get(dateString) || 0;
    const taskDescription = dueCount === 0
      ? "no tasks due"
      : `${dueCount} ${dueCount === 1 ? "task" : "tasks"} due`;
    const dateButton = document.createElement("button");
    dateButton.className = "calendar-day-button";
    dateButton.type = "button";
    dateButton.setAttribute("aria-pressed", String(dateString === selectedDate));
    dateButton.setAttribute("aria-label", `${formatTaskGroupDate(dateString)}, ${taskDescription}`);
    dateButton.addEventListener("click", () => {
      selectedDate = dateString;
      renderTasks();
    });

    const dayNumber = document.createElement("time");
    dayNumber.className = "calendar-day-number";
    dayNumber.dateTime = dateString;
    dayNumber.textContent = String(day);
    dateButton.append(dayNumber);

    if (dueCount > 0) {
      item.classList.add("has-tasks");
      const taskMarker = document.createElement("span");
      taskMarker.className = "calendar-task-count";
      taskMarker.textContent = String(dueCount);
      dateButton.append(taskMarker);
    }

    item.append(dateButton);
    calendarDays.append(item);
  }
}

function renderTasks() {
  const sortedTasks = [...tasks].sort((a, b) => {
    if (!a.dueDate) return b.dueDate ? 1 : 0;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
  const doneCount = tasks.filter((task) => task.done).length;

  completionCount.textContent = `${doneCount} of ${tasks.length} done`;
  headerProgress.textContent = `${doneCount} of ${tasks.length} missions completed`;
  clearAllTasksButton.disabled = tasks.length === 0;
  renderCalendar();
  taskList.replaceChildren();
  tasksHeading.textContent = selectedDate ? "Tasks for selected date" : "Your missions";
  clearDateFilterButton.hidden = !selectedDate;
  const visibleTasks = selectedDate
    ? sortedTasks.filter((task) => task.dueDate === selectedDate)
    : sortedTasks;

  if (visibleTasks.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = selectedDate
      ? `No tasks due on ${formatTaskGroupDate(selectedDate)}.`
      : "No tasks yet. Add your first mission above.";
    taskList.append(emptyState);
    return;
  }

  const taskGroups = new Map();
  for (const task of visibleTasks) {
    const groupDate = task.dueDate || "";
    if (!taskGroups.has(groupDate)) taskGroups.set(groupDate, []);
    taskGroups.get(groupDate).push(task);
  }

  for (const [groupDate, groupTasks] of taskGroups) {
    const group = document.createElement("li");
    group.className = "task-group";

    const heading = document.createElement("h3");
    heading.className = "task-group-heading";
    heading.textContent = groupDate ? formatTaskGroupDate(groupDate) : "No due date";

    const groupList = document.createElement("ul");
    groupList.className = "task-group-list";

    for (const task of groupTasks) {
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
        if (checkbox.checked) celebrateJonesy();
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
      groupList.append(item);
    }

    group.append(heading, groupList);
    taskList.append(group);
  }
}

previousMonthButton.addEventListener("click", () => {
  displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
  selectedDate = null;
  renderTasks();
});

nextMonthButton.addEventListener("click", () => {
  displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
  selectedDate = null;
  renderTasks();
});

clearDateFilterButton.addEventListener("click", () => {
  selectedDate = null;
  renderTasks();
});

clearAllTasksButton.addEventListener("click", () => {
  if (tasks.length === 0) return;
  if (!window.confirm("Clear all tasks?")) return;

  tasks = [];
  selectedDate = null;
  saveTasks();
  renderTasks();
});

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
  selectedDate = null;
  saveTasks();
  taskForm.reset();
  renderTasks();
});

let quoteIndex = Math.floor(Math.random() * motivationalQuotes.length);
motivationalQuote.textContent = motivationalQuotes[quoteIndex];

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  window.setInterval(() => {
    quoteIndex = (quoteIndex + 1) % motivationalQuotes.length;
    motivationalQuote.style.opacity = "0";
    window.setTimeout(() => {
      motivationalQuote.textContent = motivationalQuotes[quoteIndex];
      motivationalQuote.style.opacity = "1";
    }, 180);
  }, 8000);
}

renderTasks();
