(() => {
const { button, emptyState, escapeHTML, icon, progressBar } = window.StudyMateComponents;
const initialData = {
  user: { name: "Student", initials: "S", program: "", email: "" },
  tasks: [], sessions: [], notes: [], goals: [], notifications: [], subjects: [], chatSessions: [],
  weeklyHours: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({ day, hours: 0 })),
  preferences: { studyReminders: true, deadlineAlerts: true, weeklySummary: false },
};

const app = document.querySelector("#app");
const auth = window.StudyMateSupabase.auth;
const database = window.StudyMateDataService;
function initialTheme() {
  try {
    const saved = window.localStorage.getItem("studymate-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch (error) {
    // Storage may be unavailable for local or private browsing contexts.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const state = {
  authReady: false,
  authMode: "signin",
  authMessage: "",
  authError: "",
  authBusy: false,
  authUser: null,
  dataLoading: false,
  passwordRecovery: new URLSearchParams(window.location.hash.replace(/^#/, "")).get("type") === "recovery",
  dataError: "",
  theme: initialTheme(),
  data: structuredClone(initialData),
  chatStore: window.StudyMateChatState.create(initialData.chatSessions),
  chatLoadingId: null,
  chatError: "",
  chatErrorId: null,
  chatLastPrompt: "",
  chatLastSessionId: null,
  route: routeFromHash(),
  modal: null,
  taskFilter: "All",
  taskPriority: "All",
  taskSort: "dueDate",
  plannerView: "week",
  plannerDate: localDate(),
  goalFilter: "all",
  noteFilter: "all",
  noteSearch: "",
  search: "",
  taskSearch: "",
  notificationsOpen: false,
  mobileNavOpen: false,
  toast: "",
  timer: { mode: "Focus", durations: { focus: 25, shortBreak: 5, longBreak: 15 }, duration: 25 * 60, remaining: 25 * 60, endsAt: null, paused: false, completed: 0, startedAt: null },
};

function routeFromHash() {
  const route = location.hash.replace(/^#\/?/, "").split("/")[0];
  return ["dashboard", "tasks", "planner", "notes", "goals", "pomodoro", "analytics", "ai-assistant", "settings", "profile", "help"].includes(route) ? route : "dashboard";
}

function dateLabel(date = new Date(), options = { weekday: "long", month: "long", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function newId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function timeInMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function sessionStart(session) {
  return session.startTime || session.time;
}

function sessionEnd(session) {
  if (session.endTime) return session.endTime;
  const end = timeInMinutes(session.time) + Number(session.duration || 0);
  return `${String(Math.floor(end / 60) % 24).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

function isOverdue(task) {
  return task.status !== "completed" && Boolean(task.dueDate) && task.dueDate < localDate();
}

function dateOffset(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

function weekDates(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  const mondayOffset = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, index) => dateOffset(localDate(date), index));
}

function updateGoalProgress(goal) {
  const target = Number(goal.targetValue);
  const current = Number(goal.currentValue);
  goal.progress = target > 0 ? Math.min(100, Math.round(current / target * 100)) : 0;
  goal.detail = `${current} / ${target} ${goal.unit} completed`;
}

function updateStudyHoursForDate(dateString, hours) {
  const date = new Date(`${dateString || localDate()}T12:00:00`);
  const weekStart = new Date(`${weekDates(localDate())[0]}T12:00:00`);
  const dayIndex = Math.round((date - weekStart) / 86400000);
  if (dayIndex < 0 || dayIndex > 6 || !state.data.weeklyHours[dayIndex]) return;
  const day = state.data.weeklyHours[dayIndex];
  day.hours = Math.max(0, Number((day.hours + hours).toFixed(1)));
  state.data.goals.filter((goal) => goal.period === "weekly" && goal.unit === "hours").forEach((goal) => {
    goal.currentValue = Math.max(0, Number((goal.currentValue + hours).toFixed(1)));
    updateGoalProgress(goal);
  });
}

function updateWeeklyStudyHours(hours) {
  updateStudyHoursForDate(localDate(), hours);
}

function weeklyHoursTotal() {
  return state.data.weeklyHours.reduce((total, item) => total + item.hours, 0);
}

function formatDue(date) {
  if (!date) return "No due date";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(`${date}T12:00:00`));
}

function relativeDue(date) {
  if (!date) return "No due date";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${date}T00:00:00`);
  const days = Math.round((due - today) / 86400000);
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due ${formatDue(date)}`;
}

function html(value) {
  return escapeHTML(value);
}

function applyTheme() {
  if (!document.documentElement) return;
  document.documentElement.dataset.theme = state.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", state.theme === "dark" ? "#08070d" : "#f7f8fc");
}

function setupCursor() {
  const finePointer = window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
  if (!finePointer || !document.body || !document.createElement) return;
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const cursor = document.createElement("div");
  cursor.className = "cursor-orb";
  cursor.setAttribute("aria-hidden", "true");
  document.body.append(cursor);
  document.body.classList.add("has-custom-cursor");
  const interactive = "a, button, input, textarea, select, [role='button']";
  let lastWaveAt = 0;
  let lastWaveX = null;
  let lastWaveY = null;
  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      cursor.classList.remove("visible");
      return;
    }
    cursor.style.setProperty("--cursor-x", `${event.clientX}px`);
    cursor.style.setProperty("--cursor-y", `${event.clientY}px`);
    cursor.classList.add("visible");
    const now = Date.now();
    const distance = lastWaveX === null ? Infinity : Math.hypot(event.clientX - lastWaveX, event.clientY - lastWaveY);
    if (!reduceMotion && now - lastWaveAt >= 75 && distance >= 10) {
      const wave = document.createElement("span");
      wave.className = "pointer-ripple";
      wave.setAttribute("aria-hidden", "true");
      wave.style.setProperty("--ripple-x", `${event.clientX}px`);
      wave.style.setProperty("--ripple-y", `${event.clientY}px`);
      document.body.append(wave);
      window.setTimeout(() => wave.remove(), 950);
      lastWaveAt = now;
      lastWaveX = event.clientX;
      lastWaveY = event.clientY;
    }
  });
  document.addEventListener("pointerover", (event) => {
    if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      cursor.style.setProperty("--cursor-x", `${event.clientX}px`);
      cursor.style.setProperty("--cursor-y", `${event.clientY}px`);
      cursor.classList.add("visible");
    }
    if (event.target.closest?.(interactive)) cursor.classList.add("hovering");
    else cursor.classList.remove("hovering");
  });
  document.addEventListener("pointerout", (event) => {
    if (!event.relatedTarget) cursor.classList.remove("visible", "hovering");
    else if (!event.relatedTarget.closest?.(interactive)) cursor.classList.remove("hovering");
  });
  document.addEventListener("pointerdown", () => cursor.classList.add("pressed"));
  document.addEventListener("pointerup", () => cursor.classList.remove("pressed"));
  window.addEventListener("blur", () => cursor.classList.remove("visible", "hovering", "pressed"));
}

function navItems() {
  return [
    ["dashboard", "Dashboard", "grid"],
    ["tasks", "My Tasks", "list", `${state.data.tasks.filter((task) => task.status !== "completed").length}`],
    ["planner", "Study Planner", "calendar"],
    ["notes", "My Notes", "note"],
    ["goals", "Study Goals", "flag"],
    ["pomodoro", "Pomodoro Timer", "timer"],
    ["analytics", "Analytics", "chart"],
    ["ai-assistant", "AI Assistant", "spark", "AI"],
  ];
}

function renderSidebar() {
  const navigation = navItems().map(([route, label, iconName, badge]) => `
    <a class="nav-link ${state.route === route ? "active" : ""}" href="#${route}" ${state.route === route ? 'aria-current="page"' : ""}>
      ${icon(iconName, 15)}<span class="nav-label">${label}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ""}
    </a>`).join("");
  return `
    <button class="sidebar-backdrop ${state.mobileNavOpen ? "visible" : ""}" data-action="close-mobile-nav" aria-label="Close navigation"></button>
    <aside class="sidebar ${state.mobileNavOpen ? "open" : ""}" aria-label="Main navigation">
      <div class="brand">
        <span class="brand-mark">${icon("brand", 21)}</span>
        <div><div class="brand-name">Learnova</div><div class="brand-caption">Academic Workspace</div></div>
        <button class="sidebar-close" data-action="close-mobile-nav" aria-label="Close menu">${icon("close", 15)}</button>
      </div>
      <div class="sidebar-label">Workspace</div>
      <nav class="nav-list">${navigation}</nav>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-footer">
        <a class="nav-link ${state.route === "profile" ? "active" : ""}" href="#profile" ${state.route === "profile" ? 'aria-current="page"' : ""}>${icon("user", 15)}<span class="nav-label">User Profile</span></a>
        <a class="nav-link ${state.route === "settings" ? "active" : ""}" href="#settings">${icon("settings", 15)}<span class="nav-label">Settings</span></a>
        <a class="nav-link ${state.route === "help" ? "active" : ""}" href="#help">${icon("help", 15)}<span class="nav-label">Help &amp; Support</span></a>
      </div>
      <div class="user-card">
        <span class="avatar">${html(state.data.user.initials)}</span>
        <div class="user-info"><div class="user-name">${html(state.data.user.name)}</div><div class="user-program">${html(state.data.user.program)}</div></div>
        <button class="round-icon" data-action="sign-out" aria-label="Sign out">${icon("logout", 14)}</button>
      </div>
    </aside>`;
}

function renderHeader() {
  const label = navItems().find(([route]) => route === state.route)?.[1] || ({
    search: "Search results",
    settings: "Settings",
    profile: "User Profile",
    help: "Help & Support",
  })[state.route] || "Dashboard";
  return `
    <header class="topbar">
      <div class="topbar-left">
        <button class="mobile-menu" data-action="open-mobile-nav" aria-label="Open navigation">${icon("menu", 17)}</button>
        <span class="page-context">${label}</span>
      </div>
      <div class="topbar-actions">
        <label class="search-wrap" aria-label="Search tasks, notes, or sessions">
          <span class="search-icon">${icon("search", 14)}</span>
          <input class="search-input" type="search" placeholder="Search tasks, notes, or sessions..." value="${html(state.search)}" data-search />
        </label>
        ${button("Ask AI", { action: "navigate-ai", variant: "quiet", iconName: "spark" })}
        ${button(state.theme === "dark" ? "Day mode" : "Night mode", { action: "toggle-theme", variant: "secondary", iconName: state.theme === "dark" ? "sun" : "moon", className: "theme-toggle", attributes: { "aria-label": `Switch to ${state.theme === "dark" ? "day" : "night"} mode`, "aria-pressed": state.theme === "dark", title: `Switch to ${state.theme === "dark" ? "day" : "night"} mode` } })}
        <button class="icon-button" data-action="toggle-notifications" aria-label="Notifications" aria-expanded="${state.notificationsOpen}">
          ${icon("bell", 16)}${state.data.notifications.some((item) => !item.read) ? '<span class="notification-dot"></span>' : ""}
        </button>
        <a class="avatar top-avatar" href="#profile" aria-label="Open profile for ${html(state.data.user.name)}">${html(state.data.user.initials)}</a>
      </div>
    </header>`;
}

function statCard(title, value, note, iconName, color, noteColor = "") {
  return `<article class="stat-card">
    <div class="stat-top"><span>${title}</span><span class="stat-icon ${color}">${icon(iconName, 14)}</span></div>
    <div class="stat-value">${value}<span class="stat-note ${noteColor}">${note}</span></div>
  </article>`;
}

function renderStats() {
  const completed = state.data.tasks.filter((task) => task.status === "completed").length;
  const pending = state.data.tasks.length - completed;
  const dueSoon = state.data.tasks.filter((task) => {
    if (task.status === "completed" || !task.dueDate) return false;
    const days = Math.round((new Date(`${task.dueDate}T00:00:00`) - new Date(`${localDate()}T00:00:00`)) / 86400000);
    return days >= 0 && days <= 2;
  }).length;
  return `<section class="stats-grid" aria-label="Productivity overview">
    ${statCard("Total Tasks", state.data.tasks.length, "across your coursework", "list", "")}
    ${statCard("Completed Tasks", completed, `${state.data.tasks.length ? Math.round(completed / state.data.tasks.length * 100) : 0}% of all tasks`, "checkCircle", "green", "positive")}
    ${statCard("Pending Tasks", pending, `${dueSoon} due in next 2 days`, "clock", "orange", "warning")}
    ${statCard("Study Hours This Week", weeklyHoursTotal().toFixed(1), "logged study time", "chart", "blue", "positive")}
  </section>`;
}

function renderSchedule() {
  const items = state.data.sessions.filter((session) => !session.date || session.date === localDate()).slice(0, 4);
  return `<section class="panel">
    <div class="panel-header"><div><h2 class="panel-title">Today’s Schedule</h2><p class="panel-subtitle">${items.length} planned study blocks</p></div><button class="text-link" data-action="navigate-planner">Full Planner</button></div>
    ${items.length ? `<div class="schedule-list">${items.map((item) => `
      <div class="schedule-item">
        <time class="schedule-time">${html(formatClock(item.time))}</time>
        <span class="schedule-marker"></span>
        <div class="schedule-copy">
          <div class="schedule-title">${html(item.title)}</div><div class="schedule-detail">${html(item.detail)}</div>
          <span class="status-pill ${item.status === "In Progress" ? "in-progress" : item.status === "Upcoming" ? "upcoming" : ""}">${html(item.status)}</span>
        </div>
      </div>`).join("")}</div>` : emptyState("No study blocks today", "Schedule a session to make time for focused study.", "calendar")}
  </section>`;
}

function formatClock(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function renderChart(large = false) {
  const max = Math.max(1, Math.ceil(Math.max(...state.data.weeklyHours.map((item) => Number(item.hours) || 0), 0)));
  const todayIndex = (new Date().getDay() + 6) % 7;
  return `<div class="chart-wrap ${large ? "chart-large" : ""}">
    <div class="chart">
      <div class="chart-y-axis"><span>${max}h</span><span>${(max / 2).toFixed(max % 2 ? 1 : 0)}h</span><span>0</span></div>
      <div class="chart-plot" role="img" aria-label="Weekly study hours: ${state.data.weeklyHours.map((item) => `${item.day} ${item.hours} hours`).join(", ")}">
      ${state.data.weeklyHours.map((item, index) => `
        <div class="chart-column" title="${html(item.day)}: ${Number(item.hours).toFixed(1)} hours">
          <span class="chart-value">${item.hours.toFixed(1)}</span>
          <span class="chart-bar ${index === todayIndex ? "highlight" : ""}" style="height:${Math.max(4, item.hours / max * 100)}%"></span>
          <span class="chart-day">${item.day}</span>
        </div>`).join("")}
      </div>
    </div>
  </div>`;
}

function renderAssistant() {
  return `<section class="panel assistant-panel">
    <div class="panel-header">
      <div class="assistant-heading"><span class="assistant-symbol">${icon("spark", 15)}</span><div><h2 class="panel-title">AI Study Assistant</h2><p class="panel-subtitle">Academic learning and website guidance</p></div></div>
    </div>
    <p class="assistant-greeting">Ask about a study topic, programming problem, or how to use your Learnova workspace.</p>
    <div class="suggestion-label">Suggested prompts</div>
    <div class="suggestion-list">
      ${["Explain Python functions", "How does the Pomodoro timer work?", "Help me understand database normalization"].map((text) => `<button class="suggestion" data-prompt="${html(text)}">${html(text)}${icon("chevron", 12)}</button>`).join("")}
    </div>
    ${button("Ask AI", { action: "navigate-ai", variant: "primary", iconName: "spark", className: "assistant-ask" })}
  </section>`;
}

function renderDeadlineList(limit = 4) {
  const tasks = state.data.tasks.filter((task) => task.status !== "completed").slice(0, limit);
  if (!tasks.length) return emptyState("All caught up", "You have no pending tasks.", "checkCircle");
  return `<div class="deadline-list">${tasks.map((task) => `
    <div class="deadline-item">
      <button class="task-check" data-action="complete-task" data-id="${html(task.id)}" aria-label="Mark ${html(task.title)} complete">${icon("check", 11)}</button>
      <div><div class="deadline-title">${html(task.title)}</div><div class="deadline-subject">${html(task.subject || "No subject")}</div></div>
      <div class="deadline-meta"><span class="due-label">${html(relativeDue(task.dueDate))}</span><span class="priority-pill priority-${html(task.priority.toLowerCase())}">${html(task.priority)}</span></div>
    </div>`).join("")}</div>`;
}

function renderGoals(limit = 3) {
  return state.data.goals.slice(0, limit).map((goal) => `
    <div class="goal-item">
      <div class="goal-top"><span class="goal-title">${html(goal.title)}</span><span class="goal-percent">${goal.progress}%</span></div>
      ${progressBar(goal.progress, goal.color)}
      <div class="goal-detail">${html(goal.detail)}</div>
    </div>`).join("");
}

function renderDashboard() {
  const todaySessions = state.data.sessions.filter((session) => (session.date || localDate()) === localDate()).length;
  const deadlinesThisWeek = state.data.tasks.filter((task) => {
    if (task.status === "completed" || !task.dueDate) return false;
    const days = Math.round((new Date(`${task.dueDate}T00:00:00`) - new Date(`${localDate()}T00:00:00`)) / 86400000);
    return days >= 0 && days <= 7;
  }).length;
  const averageHours = weeklyHoursTotal() / 7;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const running = Boolean(state.timer.endsAt && !state.timer.paused);
  const idleLabel = state.timer.mode === "Focus" ? "Start Focus Session" : `Start ${state.timer.mode} Session`;
  const focusLabel = running ? `Focus session · <span data-timer-value>${timerText()}</span>` : state.timer.paused ? `Resume ${state.timer.mode} Session` : idleLabel;
  return `<main class="content">
    <section class="welcome-row">
      <div><div class="eyebrow">${html(dateLabel())}</div><h1>${greeting}, ${html(state.data.user.name.split(" ")[0])}!</h1>
      <p class="welcome-copy">Ready to make today productive? You have ${todaySessions} study ${todaySessions === 1 ? "session" : "sessions"} scheduled and ${deadlinesThisWeek} upcoming ${deadlinesThisWeek === 1 ? "deadline" : "deadlines"} this week.</p>
      <div class="focus-action-row">${button(focusLabel, { action: running ? "pause-timer" : "start-timer", variant: "quiet", iconName: running ? "pause" : "play" })}</div></div>
      <div class="quick-actions">
        ${button("Add Task", { action: "open-task-modal", variant: "primary", iconName: "plus" })}
        ${button("Schedule Study", { action: "open-schedule-modal", iconName: "calendar" })}
        ${button("Create Note", { action: "open-note-modal", iconName: "note" })}
      </div>
    </section>
    ${renderStats()}
    <section class="dashboard-grid">
      ${renderSchedule()}
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Weekly Productivity</h2><p class="panel-subtitle">Study hours (Mon – Sun)</p></div><span class="nav-badge">Avg ${averageHours.toFixed(1)}h/day</span></div>
        ${renderChart()}
      </section>
      ${renderAssistant()}
    </section>
    <section class="lower-grid">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Upcoming Deadlines</h2><p class="panel-subtitle">Stay on top of your academic tasks</p></div><button class="text-link" data-action="navigate-tasks">Manage Tasks</button></div>
        ${renderDeadlineList()}
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Study Goals</h2><p class="panel-subtitle">Weekly &amp; milestone targets</p></div><button class="text-link" data-action="navigate-goals">View All</button></div>
        ${renderGoals()}
      </section>
    </section>
  </main>`;
}

function pageHeading(title, description, actionMarkup = "") {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${description}</p></div>${actionMarkup}</div>`;
}

function taskRow(task) {
  return `<div class="data-row">
    <button class="task-check" data-action="${task.status === "completed" ? "reopen-task" : "complete-task"}" data-id="${html(task.id)}" aria-label="${task.status === "completed" ? "Reopen" : "Complete"} ${html(task.title)}">${task.status === "completed" ? icon("check", 11) : ""}</button>
    <div class="data-row-main">
      <p class="data-row-title ${task.status === "completed" ? "task-done" : ""}">${html(task.title)}</p>
      <p class="data-row-detail">${html(task.subject || "No subject")} · ${task.dueDate ? html(relativeDue(task.dueDate)) : "No due date"} ${isOverdue(task) ? '<span class="overdue-badge">Overdue</span>' : ""}</p>
      ${task.description ? `<p class="task-description">${html(task.description)}</p>` : ""}
    </div>
    <span class="priority-pill priority-${html(task.priority.toLowerCase())}">${html(task.priority)}</span>
    <div class="data-row-actions"><button class="round-icon" data-action="edit-task" data-id="${html(task.id)}" aria-label="Edit task">${icon("edit", 13)}</button><button class="round-icon" data-action="delete-task" data-id="${html(task.id)}" aria-label="Delete task">${icon("trash", 13)}</button></div>
  </div>`;
}

function renderTasks() {
  const filters = ["All", "Pending", "Completed"];
  const filtered = state.data.tasks.filter((task) => {
    const matchesFilter = state.taskFilter === "All"
      || (state.taskFilter === "Pending" && task.status !== "completed")
      || (state.taskFilter === "Completed" && task.status === "completed")
      || (state.taskFilter === "Overdue" && isOverdue(task));
    const matchesPriority = state.taskPriority === "All" || task.priority === state.taskPriority;
    const query = state.taskSearch.trim().toLowerCase();
    const matchesSearch = !query || `${task.title} ${task.subject} ${task.description || ""}`.toLowerCase().includes(query);
    return matchesFilter && matchesPriority && matchesSearch;
  });
  const priorityOrder = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
  filtered.sort((left, right) => {
    if (state.taskSort === "priority") return priorityOrder[left.priority] - priorityOrder[right.priority];
    if (state.taskSort === "title") return left.title.localeCompare(right.title);
    return (left.dueDate || "9999-12-31").localeCompare(right.dueDate || "9999-12-31");
  });
  return `<main class="content page-stack">
    ${pageHeading("My Tasks", "Organize deadlines, priorities, and coursework.", button("Add Task", { action: "open-task-modal", variant: "primary", iconName: "plus" }))}
    <section class="panel">
      <div class="panel-header"><div><h2 class="panel-title">Your tasks</h2><p class="panel-subtitle">${state.data.tasks.filter((task) => task.status !== "completed").length} tasks remaining</p></div></div>
      <div class="task-toolbar">
        <input class="field-control task-search" type="search" placeholder="Search tasks..." aria-label="Search tasks" value="${html(state.taskSearch)}" data-task-search />
        <div class="filter-row">${[...filters, "Overdue"].map((filter) => `<button class="filter-chip ${state.taskFilter === filter ? "active" : ""}" data-action="filter-tasks" data-filter="${filter}">${filter}</button>`).join("")}</div>
        <label class="control-label">Priority<select class="select-control" data-task-priority aria-label="Filter by priority"><option>All</option>${["Urgent", "High", "Medium", "Low"].map((priority) => `<option ${state.taskPriority === priority ? "selected" : ""}>${priority}</option>`).join("")}</select></label>
        <label class="control-label">Sort by<select class="select-control" data-task-sort aria-label="Sort tasks"><option value="dueDate" ${state.taskSort === "dueDate" ? "selected" : ""}>Due date</option><option value="priority" ${state.taskSort === "priority" ? "selected" : ""}>Priority</option><option value="title" ${state.taskSort === "title" ? "selected" : ""}>Title</option></select></label>
      </div>
      <div class="data-list">${filtered.length ? filtered.map(taskRow).join("") : emptyState("No matching tasks", "Try another filter or add a new task.", "list")}</div>
    </section>
  </main>`;
}

function renderSearchResults() {
  const query = state.search.trim().toLowerCase();
  const results = query ? [
    ...state.data.tasks.filter((item) => `${item.title} ${item.subject}`.toLowerCase().includes(query)).map((item) => ({ ...item, type: "Task", route: "tasks", detail: `${item.subject || "No subject"} · ${item.dueDate ? relativeDue(item.dueDate) : "No due date"}` })),
    ...state.data.notes.filter((item) => `${item.title} ${item.subject} ${item.content}`.toLowerCase().includes(query)).map((item) => ({ ...item, type: "Note", route: "notes", detail: item.subject || "General" })),
    ...state.data.sessions.filter((item) => `${item.title} ${item.subject} ${item.detail}`.toLowerCase().includes(query)).map((item) => ({ ...item, type: "Study session", route: "planner", detail: `${item.subject} · ${formatClock(item.time)}` })),
  ] : [];
  return `<main class="content page-stack">
    ${pageHeading("Search results", `Results for “${html(state.search)}”`)}
    <section class="panel"><div class="data-list">
      ${results.length ? results.map((item) => `<a class="data-row search-result" href="#${item.route}" data-action="go-search-result" data-route="${item.route}">
        <span class="stat-icon">${icon(item.type === "Task" ? "list" : item.type === "Note" ? "note" : "calendar", 15)}</span>
        <div class="data-row-main"><p class="data-row-title">${html(item.title)}</p><p class="data-row-detail">${html(item.type)} · ${html(item.detail)}</p></div>
        ${icon("chevron", 15)}
      </a>`).join("") : emptyState("No matches found", "Try another search term.", "search")}
    </div></section>
  </main>`;
}

function sessionRow(session) {
  const completed = session.status === "Completed";
  return `<div class="data-row session-row"><span class="stat-icon">${icon("calendar", 15)}</span>
    <div class="data-row-main"><p class="data-row-title">${html(session.title)}</p><p class="data-row-detail">${html(session.subject)} · ${html(session.detail)} · ${html(formatClock(sessionStart(session)))}–${html(formatClock(sessionEnd(session)))} · ${session.duration} min</p></div>
    <span class="status-pill ${completed ? "completed" : session.status === "In Progress" ? "in-progress" : "upcoming"}">${html(session.status)}</span>
    <div class="data-row-actions">
      <button class="round-icon" data-action="toggle-session" data-id="${html(session.id)}" aria-label="${completed ? "Reopen" : "Mark"} session ${html(session.title)} ${completed ? "as upcoming" : "complete"}">${icon(completed ? "play" : "check", 13)}</button>
      <button class="round-icon" data-action="edit-session" data-id="${html(session.id)}" aria-label="Edit session">${icon("edit", 13)}</button>
      <button class="round-icon" data-action="delete-session" data-id="${html(session.id)}" aria-label="Delete session">${icon("trash", 13)}</button>
    </div>
  </div>`;
}

function sessionsForDate(date) {
  return state.data.sessions
    .filter((session) => (session.date || localDate()) === date)
    .sort((left, right) => sessionStart(left).localeCompare(sessionStart(right)));
}

function plannerDay(date) {
  const sessions = sessionsForDate(date);
  const title = dateLabel(new Date(`${date}T12:00:00`), { weekday: "long", month: "short", day: "numeric" });
  return `<section class="panel planner-day ${date === localDate() ? "today" : ""}">
    <div class="panel-header"><div><h2 class="panel-title">${html(title)}</h2><p class="panel-subtitle">${sessions.length} study ${sessions.length === 1 ? "session" : "sessions"}</p></div></div>
    <div class="data-list">${sessions.length ? sessions.map(sessionRow).join("") : emptyState("No sessions planned", "Add a study block for this day.", "calendar")}</div>
  </section>`;
}

function renderPlanner() {
  const dates = state.plannerView === "week" ? weekDates(state.plannerDate) : [state.plannerDate];
  const rangeLabel = state.plannerView === "week"
    ? `${dateLabel(new Date(`${dates[0]}T12:00:00`), { month: "short", day: "numeric" })} – ${dateLabel(new Date(`${dates[6]}T12:00:00`), { month: "short", day: "numeric", year: "numeric" })}`
    : dateLabel(new Date(`${state.plannerDate}T12:00:00`));
  return `<main class="content page-stack">
    ${pageHeading("Study Planner", "Plan focused sessions around your academic schedule.", button("Schedule Study", { action: "open-schedule-modal", variant: "primary", iconName: "plus" }))}
    <section class="panel planner-toolbar">
      <div class="planner-date-controls">
        <button class="round-icon" data-action="planner-date" data-delta="-1" aria-label="Previous ${state.plannerView}">${icon("chevron", 15)}</button>
        <button class="button button-secondary button-small" data-action="planner-today">Today</button>
        <button class="round-icon planner-next" data-action="planner-date" data-delta="1" aria-label="Next ${state.plannerView}">${icon("chevron", 15)}</button>
        <strong class="planner-range">${html(rangeLabel)}</strong>
        <input class="select-control" type="date" aria-label="Choose planner date" value="${html(state.plannerDate)}" data-planner-date />
      </div>
      <div class="view-switch" role="group" aria-label="Planner view">
        <button class="filter-chip ${state.plannerView === "day" ? "active" : ""}" data-action="planner-view" data-view="day">Day</button>
        <button class="filter-chip ${state.plannerView === "week" ? "active" : ""}" data-action="planner-view" data-view="week">Week</button>
      </div>
    </section>
    ${dates.map(plannerDay).join("")}
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Weekly productivity</h2><p class="panel-subtitle">Study hours by day</p></div></div>${renderChart(true)}</section>
  </main>`;
}

function renderNotes() {
  const subjects = [...new Set(state.data.notes.map((note) => note.subject || "General"))];
  const query = state.noteSearch.trim().toLowerCase();
  const notes = state.data.notes.filter((note) => {
    const matchesCategory = state.noteFilter === "all" || (note.subject || "General") === state.noteFilter;
    const matchesSearch = !query || `${note.title} ${note.subject || "General"} ${note.content || ""}`.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  return `<main class="content page-stack">
    ${pageHeading("My Notes", "Keep your study notes organized by subject.", button("Create Note", { action: "open-note-modal", variant: "primary", iconName: "plus" }))}
    <section class="panel note-tools"><input class="field-control note-search" type="search" placeholder="Search notes..." aria-label="Search notes" value="${html(state.noteSearch)}" data-note-search />
      <div class="filter-row"><button class="filter-chip ${state.noteFilter === "all" ? "active" : ""}" data-action="filter-notes" data-filter="all">All notes</button>${subjects.map((subject) => `<button class="filter-chip ${state.noteFilter === subject ? "active" : ""}" data-action="filter-notes" data-filter="${html(subject)}">${html(subject)}</button>`).join("")}</div></section>
    <p class="panel-subtitle notes-count">${notes.length} ${notes.length === 1 ? "note" : "notes"} · pinned notes appear first</p>
    <section class="note-list">${notes.length ? notes.map((note) => `
      <article class="note-card ${note.pinned ? "note-pinned" : ""}"><div class="panel-header"><span class="nav-badge">${html(note.subject || "General")}</span><div class="data-row-actions"><button class="round-icon ${note.pinned ? "pinned" : ""}" data-action="toggle-pin-note" data-id="${html(note.id)}" aria-label="${note.pinned ? "Unpin" : "Pin"} note">${icon("flag", 13)}</button><button class="round-icon" data-action="edit-note" data-id="${html(note.id)}" aria-label="Edit note">${icon("edit", 13)}</button><button class="round-icon" data-action="delete-note" data-id="${html(note.id)}" aria-label="Delete note">${icon("trash", 13)}</button></div></div>
        <h3>${html(note.title)}</h3><p>${html(note.content)}</p><div class="note-meta">Updated ${note.updatedAt ? html(new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(note.updatedAt))) : "recently"}</div>
      </article>`).join("") : emptyState("No matching notes", state.data.notes.length ? "Try another search or subject filter." : "Create a note to keep important ideas close.", "note")}</section>
  </main>`;
}

function renderGoalsPage() {
  const filters = ["all", "weekly", "monthly"];
  const goals = state.data.goals.filter((goal) => state.goalFilter === "all" || goal.period === state.goalFilter);
  return `<main class="content page-stack">
    ${pageHeading("Study Goals", "Set study targets and track progress.", button("New Goal", { action: "open-goal-modal", variant: "primary", iconName: "plus" }))}
    <div class="filter-row goal-filters">${filters.map((filter) => `<button class="filter-chip ${state.goalFilter === filter ? "active" : ""}" data-action="filter-goals" data-filter="${filter}">${filter === "all" ? "All goals" : `${filter[0].toUpperCase()}${filter.slice(1)}`}</button>`).join("")}</div>
    <section class="goal-grid">${goals.length ? goals.map((goal) => `
      <article class="panel goal-card">
        <div class="goal-card-heading"><div><span class="nav-badge">${html(goal.period)}</span><h2 class="goal-title">${html(goal.title)}</h2></div>
          <div class="data-row-actions"><button class="round-icon" data-action="edit-goal" data-id="${html(goal.id)}" aria-label="Edit goal">${icon("edit", 13)}</button><button class="round-icon" data-action="delete-goal" data-id="${html(goal.id)}" aria-label="Delete goal">${icon("trash", 13)}</button></div>
        </div>
        <div class="goal-ring" style="--progress:${goal.progress}"><div class="goal-ring-inner">${goal.progress}%</div></div>
        <div class="goal-detail">${html(goal.detail)}</div>${progressBar(goal.progress, goal.color)}
        <div class="goal-card-deadline">${goal.deadline ? `Deadline ${html(formatDue(goal.deadline))}` : "No deadline set"}</div>
      </article>`).join("") : emptyState("No goals in this view", "Create a goal or choose another time period.", "flag")}</section>
  </main>`;
}

function timerText() {
  let seconds = state.timer.remaining;
  if (state.timer.endsAt && !state.timer.paused) seconds = Math.max(0, Math.ceil((state.timer.endsAt - Date.now()) / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function timerDurationForMode(mode = state.timer.mode) {
  const minutes = mode === "Focus" ? state.timer.durations.focus : mode === "Long break" ? state.timer.durations.longBreak : state.timer.durations.shortBreak;
  return Number(minutes) * 60;
}

function renderPomodoro() {
  const running = Boolean(state.timer.endsAt && !state.timer.paused);
  const todaySessions = sessionsForDate(localDate());
  return `<main class="content page-stack">
    ${pageHeading("Pomodoro Timer", "Focus on one thing at a time, then take a well-earned break.")}
    <section class="panel timer-card">
      <div class="timer-mode">${html(state.timer.mode)} session</div>
      <div class="timer-display" data-timer-value>${timerText()}</div>
      <p class="timer-copy">${running ? "You’ve got this. Keep your focus on the task at hand." : `Focus for ${state.timer.durations.focus} minutes, then take a break.`}</p>
      <div class="timer-controls">
        ${button(running ? "Pause" : state.timer.paused ? "Resume" : `Start ${state.timer.mode}`, { action: running ? "pause-timer" : "start-timer", variant: "primary", iconName: running ? "pause" : "play" })}
        ${button("Reset", { action: "reset-timer", iconName: "timer" })}
      </div>
      <p class="timer-copy" style="margin-top:16px">Completed focus sessions: ${state.timer.completed} · Long break after 4 sessions</p>
    </section>
    <form class="panel timer-settings" data-form="timer-settings"><div class="panel-header"><div><h2 class="panel-title">Session lengths</h2><p class="panel-subtitle">Set durations in minutes for future sessions.</p></div><button class="button button-secondary button-small" type="submit">Save durations</button></div><div class="form-row"><label class="form-field"><span>Focus</span><input class="field-control" type="number" name="focus" min="1" max="180" required value="${state.timer.durations.focus}" /></label><label class="form-field"><span>Short break</span><input class="field-control" type="number" name="shortBreak" min="1" max="60" required value="${state.timer.durations.shortBreak}" /></label><label class="form-field"><span>Long break</span><input class="field-control" type="number" name="longBreak" min="1" max="90" required value="${state.timer.durations.longBreak}" /></label></div></form>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Today’s sessions</h2><p class="panel-subtitle">Your planned study blocks</p></div></div><div class="data-list">${todaySessions.length ? todaySessions.map(sessionRow).join("") : emptyState("No sessions planned today", "Add a session in Study Planner.", "calendar")}</div></section>
  </main>`;
}

function renderAnalytics() {
  const complete = state.data.tasks.filter((task) => task.status === "completed").length;
  const total = state.data.tasks.length;
  const completionRate = total ? Math.round(complete / total * 100) : 0;
  const pending = total - complete;
  const totalHours = weeklyHoursTotal();
  const subjectMinutes = state.data.sessions.filter((session) => session.status === "Completed").reduce((totals, session) => {
    const subject = session.subject || "General";
    totals[subject] = (totals[subject] || 0) + Number(session.duration || 0);
    return totals;
  }, {});
  const subjectEntries = Object.entries(subjectMinutes).sort((a, b) => b[1] - a[1]);
  const maxSubjectMinutes = Math.max(1, ...subjectEntries.map(([, minutes]) => minutes));
  return `<main class="content page-stack">
    ${pageHeading("Analytics", "A clear view of your study rhythm and progress.")}
    <section class="stats-grid">
      ${statCard("Study Hours This Week", totalHours.toFixed(1), "from daily study activity", "chart", "blue", "positive")}
      ${statCard("Tasks Completed", complete, `${completionRate}% of all tasks`, "checkCircle", "green", "positive")}
      ${statCard("Pending Tasks", pending, "still to do", "clock", "orange", "warning")}
      ${statCard("Focus Sessions", state.timer.completed, "completed on this timer", "timer", "blue")}
      ${statCard("Study Goals", state.data.goals.length, `${state.data.goals.filter((goal) => Number(goal.progress) >= 100).length} complete`, "flag", "")}
    </section>
    <div class="analytics-grid"><section class="panel"><div class="panel-header"><div><h2 class="panel-title">Daily study activity</h2><p class="panel-subtitle">Hours logged each day this week</p></div></div>${renderChart(true)}</section>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Subject study distribution</h2><p class="panel-subtitle">Completed scheduled sessions by subject</p></div></div><div class="subject-bars">${subjectEntries.length ? subjectEntries.map(([subject, minutes]) => `<div class="subject-bar-item"><div class="subject-bar-label"><span>${html(subject)}</span><strong>${(minutes / 60).toFixed(1)}h</strong></div><div class="progress-track"><span class="progress-fill progress-purple" style="width:${Math.max(4, minutes / maxSubjectMinutes * 100)}%"></span></div></div>`).join("") : emptyState("No completed sessions", "Complete a planned study session to see subject distribution.", "chart")}</div></section></div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Study Goals</h2><p class="panel-subtitle">Current progress</p></div></div>${renderGoals()}</section>
  </main>`;
}

function renderAssistantPage() {
  return window.StudyMateChatUI.render({
    sessions: state.chatStore.sessions,
    activeId: state.chatStore.activeId,
    loading: state.chatLoadingId === state.chatStore.activeId,
    error: state.chatErrorId === state.chatStore.activeId ? state.chatError : "",
  });
}

function renderSettings() {
  const preferences = [
    ["studyReminders", "Study reminders", "Show reminders for upcoming study sessions."],
    ["deadlineAlerts", "Deadline alerts", "Notify me when task deadlines are approaching."],
    ["weeklySummary", "Weekly progress summary", "Include a short weekly productivity summary."],
  ];
  return `<main class="content page-stack">
    ${pageHeading("Settings", "Manage your workspace preferences.")}
    <section class="panel settings-grid"><div class="panel-header"><div><h2 class="panel-title">Notifications</h2><p class="panel-subtitle">Choose which in-app reminders you see.</p></div></div>
      ${preferences.map(([key, title, detail]) => `<div class="setting-row"><div><div class="setting-label">${title}</div><div class="setting-desc">${detail}</div></div><button class="toggle" role="switch" aria-checked="${state.data.preferences[key]}" data-action="toggle-setting" data-key="${key}" aria-label="${title}"></button></div>`).join("")}
    </section>
    <section class="panel settings-grid"><div class="panel-header"><div><h2 class="panel-title">Study preferences</h2><p class="panel-subtitle">Your default focus settings.</p></div></div>
      <div class="setting-row"><div><div class="setting-label">Focus session</div><div class="setting-desc">Length of each Pomodoro focus block.</div></div><span class="data-row-detail">${state.timer.durations.focus} minutes · <a class="help-link" href="#pomodoro">Change on Pomodoro</a></span></div>
      <div class="setting-row"><div><div class="setting-label">Time zone</div><div class="setting-desc">Dates and times use your device settings.</div></div><span class="data-row-detail">${html(Intl.DateTimeFormat().resolvedOptions().timeZone)}</span></div>
    </section>
    <section class="panel settings-grid"><div class="panel-header"><div><h2 class="panel-title">Subjects</h2><p class="panel-subtitle">Subjects are available in your tasks, notes, and study planner.</p></div></div>
      <form class="subject-create" data-form="subject"><input class="field-control" name="name" maxlength="120" required placeholder="Add a subject" aria-label="Subject name" /><button class="button button-primary button-small" type="submit">Add subject</button></form>
      <div class="subject-settings-list">${state.data.subjects.length ? state.data.subjects.map((subject) => `<div class="setting-row"><span class="setting-label">${html(subject)}</span><button class="round-icon" data-action="delete-subject" data-subject="${html(subject)}" aria-label="Delete ${html(subject)}">${icon("trash", 13)}</button></div>`).join("") : `<p class="panel-subtitle">No subjects yet. Add one to use it in a task, note, or study session.</p>`}</div>
    </section>
  </main>`;
}

function renderProfile() {
  return `<main class="content page-stack">
    ${pageHeading("User Profile", "Your student workspace profile.", button("Sign out", { action: "sign-out", variant: "secondary", iconName: "logout" }))}
    <section class="panel profile-panel"><div class="profile-identity"><span class="avatar profile-avatar">${html(state.data.user.initials)}</span><div><h2>${html(state.data.user.name)}</h2><p>${html(state.data.user.program)}</p></div></div>
      <div class="profile-details"><div class="setting-row"><div><div class="setting-label">Display name</div><div class="setting-desc">Shown in your workspace greeting.</div></div><span>${html(state.data.user.name)}</span></div>
      <div class="setting-row"><div><div class="setting-label">Program</div><div class="setting-desc">Your current course of study.</div></div><span>${html(state.data.user.program)}</span></div>
      <div class="setting-row"><div><div class="setting-label">Email</div><div class="setting-desc">Signed-in account</div></div><span>${html(state.data.user.email || "")}</span></div>
      <div class="setting-row"><div><div class="setting-label">Time zone</div><div class="setting-desc">Used for local dates and study sessions.</div></div><span>${html(Intl.DateTimeFormat().resolvedOptions().timeZone)}</span></div></div>
    </section>
  </main>`;
}

function renderHelp() {
  return `<main class="content page-stack">
    ${pageHeading("Help & Support", "A few quick tips for your academic workspace.")}
    <section class="panel settings-grid">
      <div><h2 class="panel-title">Getting started</h2><p class="panel-subtitle">Use the sidebar to move between tasks, notes, goals, and your study planner.</p></div>
      <div class="setting-row"><div><div class="setting-label">Create a task</div><div class="setting-desc">Choose Add Task, set a deadline and priority, and optionally assign a subject.</div></div>${icon("chevron", 15)}</div>
      <div class="setting-row"><div><div class="setting-label">Plan study time</div><div class="setting-desc">Add a study block from the dashboard or Study Planner.</div></div>${icon("chevron", 15)}</div>
      <div class="setting-row"><div><div class="setting-label">Use the Pomodoro timer</div><div class="setting-desc">Start a focus block, pause when needed, and reset to begin again.</div></div>${icon("chevron", 15)}</div>
      <p class="panel-subtitle">The AI Study Assistant supports academic learning and guidance on the features available in this workspace. Browser push notifications are not enabled.</p>
    </section>
  </main>`;
}

function renderModal() {
  if (!state.modal) return "";
  const modalType = state.modal.type;
  const editTask = modalType === "task" ? state.modal.task : null;
  const editSession = modalType === "schedule" ? state.modal.session : null;
  const editGoal = modalType === "goal" ? state.modal.goal : null;
  const editNote = modalType === "note" ? state.modal.note : null;
  const isEditing = Boolean(editTask || editSession || editGoal || editNote);
  const title = modalType === "task" ? editTask ? "Edit task" : "Add a task"
    : modalType === "note" ? editNote ? "Edit note" : "Create a note"
      : modalType === "schedule" ? editSession ? "Edit study session" : "Schedule a study session"
        : editGoal ? "Edit study goal" : "Create a study goal";
  const description = modalType === "task" ? "Add the details so you can keep your work on track."
    : modalType === "note" ? "Capture a useful idea and keep it with the right subject."
      : modalType === "schedule" ? "Choose a subject and reserve a focused block."
        : "Set a target and keep track of your progress.";
  let formFields = "";
  if (modalType === "task") {
    formFields = `<div class="form-field"><label for="task-title">Task title</label><input id="task-title" class="field-control" name="title" maxlength="100" required value="${html(editTask?.title || "")}" placeholder="e.g. Finish chapter review" /></div>
      <div class="form-field"><label for="task-description">Description</label><textarea id="task-description" class="field-control" name="description" maxlength="500" placeholder="Add helpful details...">${html(editTask?.description || "")}</textarea></div>
      <div class="form-field"><label for="task-subject">Subject</label><select id="task-subject" class="field-control" name="subject"><option value="">No subject</option>${state.data.subjects.map((subject) => `<option ${editTask?.subject === subject ? "selected" : ""}>${html(subject)}</option>`).join("")}</select></div>
      <div class="form-row"><div class="form-field"><label for="task-date">Due date</label><input id="task-date" class="field-control" type="date" name="dueDate" value="${html(editTask?.dueDate || "")}" /></div><div class="form-field"><label for="task-priority">Priority</label><select id="task-priority" class="field-control" name="priority">${["Low", "Medium", "High", "Urgent"].map((priority) => `<option ${editTask?.priority === priority ? "selected" : priority === "Medium" && !editTask ? "selected" : ""}>${priority}</option>`).join("")}</select></div></div>`;
  } else if (modalType === "note") {
    formFields = `<div class="form-field"><label for="note-title">Note title</label><input id="note-title" class="field-control" name="title" maxlength="100" required value="${html(editNote?.title || "")}" placeholder="e.g. Key concepts from today's lecture" /></div>
      <div class="form-field"><label for="note-subject">Subject</label><select id="note-subject" class="field-control" name="subject"><option value="" ${!editNote?.subject ? "selected" : ""}>General</option>${state.data.subjects.map((subject) => `<option ${editNote?.subject === subject ? "selected" : ""}>${html(subject)}</option>`).join("")}</select></div>
      <div class="form-field"><label for="note-content">Note</label><textarea id="note-content" class="field-control note-editor" name="content" maxlength="4000" required placeholder="Write down the important details...">${html(editNote?.content || "")}</textarea></div>`;
  } else if (modalType === "schedule") {
    const date = editSession?.date || state.plannerDate;
    formFields = `<div class="form-field"><label for="session-title">Session title</label><input id="session-title" class="field-control" name="title" maxlength="100" required value="${html(editSession?.title || "")}" placeholder="e.g. Review lecture notes" /></div>
      <div class="form-field"><label for="session-subject">Subject</label><select id="session-subject" class="field-control" name="subject" required>${state.data.subjects.map((subject) => `<option ${editSession?.subject === subject ? "selected" : ""}>${html(subject)}</option>`).join("")}</select></div>
      <div class="form-row"><div class="form-field"><label for="session-date">Date</label><input id="session-date" class="field-control" type="date" name="date" required ${editSession ? "" : `min="${localDate()}"`} value="${html(date)}" /></div><div class="form-field"><label for="session-start">Start time</label><input id="session-start" class="field-control" type="time" name="startTime" required value="${html(editSession ? sessionStart(editSession) : "15:00")}" /></div></div>
      <div class="form-row"><div class="form-field"><label for="session-end">End time</label><input id="session-end" class="field-control" type="time" name="endTime" required value="${html(editSession ? sessionEnd(editSession) : "15:45")}" /></div><div class="form-field"><label for="session-detail">Description</label><input id="session-detail" class="field-control" name="detail" maxlength="120" value="${html(editSession?.detail || "")}" placeholder="Optional topic" /></div></div>`;
  } else {
    const units = ["hours", "assignments", "days"];
    formFields = `<div class="form-field"><label for="goal-title">Goal name</label><input id="goal-title" class="field-control" name="title" maxlength="100" required value="${html(editGoal?.title || "")}" placeholder="e.g. Weekly study target" /></div>
      <div class="form-row"><div class="form-field"><label for="goal-period">Goal period</label><select id="goal-period" class="field-control" name="period"><option value="weekly" ${editGoal?.period === "weekly" || !editGoal ? "selected" : ""}>Weekly</option><option value="monthly" ${editGoal?.period === "monthly" ? "selected" : ""}>Monthly</option></select></div><div class="form-field"><label for="goal-unit">Track by</label><select id="goal-unit" class="field-control" name="unit">${units.map((unit) => `<option value="${unit}" ${editGoal?.unit === unit || !editGoal && unit === "hours" ? "selected" : ""}>${unit[0].toUpperCase()}${unit.slice(1)}</option>`).join("")}</select></div></div>
      <div class="form-row"><div class="form-field"><label for="goal-target">Target</label><input id="goal-target" class="field-control" type="number" name="targetValue" min="1" step="0.5" required value="${html(editGoal?.targetValue ?? 10)}" /></div><div class="form-field"><label for="goal-current">Current progress</label><input id="goal-current" class="field-control" type="number" name="currentValue" min="0" step="0.5" required value="${html(editGoal?.currentValue ?? 0)}" /></div></div>
      <div class="form-field"><label for="goal-deadline">Deadline</label><input id="goal-deadline" class="field-control" type="date" name="deadline" value="${html(editGoal?.deadline || "")}" /></div>`;
  }
  const submitLabel = isEditing ? "Save changes" : modalType === "task" ? "Add Task" : modalType === "note" ? "Save Note" : modalType === "schedule" ? "Schedule Study" : "Create Goal";
  return `<div class="modal-backdrop" data-action="backdrop-close">
    <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description">
      <div class="modal-header"><div><h2 id="modal-title">${title}</h2><p id="modal-description">${description}</p></div><button class="modal-close" data-action="close-modal" aria-label="Close dialog">${icon("close", 15)}</button></div>
      <form class="form-grid" data-form="${modalType}">
        ${formFields}
        <div class="form-actions"><button class="button button-secondary" type="button" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">${submitLabel}</button></div>
      </form>
    </section>
  </div>`;
}

function renderNotifications() {
  if (!state.notificationsOpen) return "";
  return `<button class="overlay-dismiss" data-action="close-notifications" aria-label="Close notifications"></button>
    <section class="notifications-popover" aria-label="Notifications">
      <div class="panel-header"><div><h2 class="panel-title">Notifications</h2><p class="panel-subtitle">Your latest updates</p></div><button class="text-link" data-action="mark-all-read">Mark all read</button></div>
      ${state.data.notifications.map((item) => `<div class="notification-item ${item.read ? "" : "unread"}"><div class="notification-title">${html(item.title)}</div><div class="notification-message">${html(item.message)}</div></div>`).join("")}
    </section>`;
}

function renderRoute() {
  switch (state.route) {
    case "tasks": return renderTasks();
    case "search": return renderSearchResults();
    case "planner": return renderPlanner();
    case "notes": return renderNotes();
    case "goals": return renderGoalsPage();
    case "pomodoro": return renderPomodoro();
    case "analytics": return renderAnalytics();
    case "ai-assistant": return renderAssistantPage();
    case "settings": return renderSettings();
    case "profile": return renderProfile();
    case "help": return renderHelp();
    default: return renderDashboard();
  }
}

function render() {
  if (!state.authReady) {
    app.innerHTML = `<main class="auth-screen"><section class="auth-card"><div class="brand-mark auth-mark">${icon("brand", 25)}</div><h1>Learnova</h1><p>Loading your secure study workspace…</p></section></main>`;
    return;
  }
  if (state.passwordRecovery) {
    app.innerHTML = `<main class="auth-screen"><section class="auth-card" aria-labelledby="auth-title"><div class="brand-mark auth-mark">${icon("brand", 25)}</div><p class="auth-eyebrow">LEARNOVA</p><h1 id="auth-title">Choose a new password</h1><p class="auth-copy">Enter a new password for your account.</p>${state.authError ? `<div class="auth-message auth-error" role="alert">${html(state.authError)}</div>` : ""}<form class="auth-form" data-form="auth"><input type="hidden" name="mode" value="update-password" /><label class="form-field"><span>New password</span><span class="auth-password-control"><input class="field-control" type="password" name="password" autocomplete="new-password" minlength="8" required /><button class="auth-password-toggle" type="button" data-action="toggle-password" aria-label="Show password" aria-pressed="false">${icon("eye", 16)}</button></span></label><button class="button button-primary auth-submit" type="submit" ${state.authBusy ? "disabled" : ""}>${state.authBusy ? "Please wait…" : "Update password"}</button></form></section></main>`;
    return;
  }
  if (!state.authUser) {
    const creating = state.authMode === "signup";
    const updatingPassword = state.authMode === "update-password";
    app.innerHTML = `<main class="auth-screen"><section class="auth-card" aria-labelledby="auth-title"><div class="brand-mark auth-mark">${icon("brand", 25)}</div><p class="auth-eyebrow">LEARNOVA</p><h1 id="auth-title">${creating ? "Create your account" : "Welcome back"}</h1><p class="auth-copy">${creating ? "Set up your private study workspace." : "Sign in to continue to your study workspace."}</p>
      ${state.authError ? `<div class="auth-message auth-error" role="alert">${html(state.authError)}</div>` : ""}${state.authMessage ? `<div class="auth-message" role="status">${html(state.authMessage)}</div>` : ""}
      <form class="auth-form" data-form="auth"><input type="hidden" name="mode" value="${creating ? "signup" : "signin"}" />
        ${creating ? `<label class="form-field"><span>Full name</span><input class="field-control" name="fullName" autocomplete="name" maxlength="100" required /></label>` : ""}
        ${updatingPassword ? "" : `<label class="form-field"><span>Email</span><input class="field-control" type="email" name="email" autocomplete="email" required /></label>`}
        <label class="form-field"><span>${updatingPassword ? "New password" : "Password"}</span><span class="auth-password-control"><input class="field-control" type="password" name="password" autocomplete="${creating || updatingPassword ? "new-password" : "current-password"}" minlength="8" required /><button class="auth-password-toggle" type="button" data-action="toggle-password" aria-label="Show password" aria-pressed="false">${icon("eye", 16)}</button></span></label>
        <button class="button button-primary auth-submit" type="submit" ${state.authBusy ? "disabled" : ""}>${state.authBusy ? "Please wait…" : creating ? "Create account" : updatingPassword ? "Update password" : "Sign in"}</button>
      </form>
      ${!creating && !updatingPassword ? `<button class="text-link auth-reset" data-action="reset-password" ${state.authBusy ? "disabled" : ""}>Forgot password?</button>` : ""}
      ${updatingPassword ? "" : `<p class="auth-switch">${creating ? "Already have an account?" : "New to Learnova?"} <button class="text-link" data-action="auth-switch">${creating ? "Sign in" : "Create account"}</button></p>`}
    </section></main>`;
    return;
  }
  if (state.dataLoading) {
    app.innerHTML = `<main class="auth-screen"><section class="auth-card"><div class="brand-mark auth-mark">${icon("brand", 25)}</div><h1>Loading your workspace</h1><p>Fetching your private study data…</p></section></main>`;
    return;
  }
  if (state.dataError) {
    app.innerHTML = `<main class="auth-screen"><section class="auth-card"><div class="brand-mark auth-mark">${icon("brand", 25)}</div><h1>Workspace unavailable</h1><p>${html(state.dataError)}</p><button class="button button-primary auth-submit" data-action="reload-account">Try again</button></section></main>`;
    return;
  }
  app.innerHTML = `${renderSidebar()}<div class="main-shell">${renderHeader()}${renderRoute()}</div>${renderModal()}${renderNotifications()}${state.toast ? `<div class="toast" role="status">${icon("checkCircle", 15)}${html(state.toast)}</div>` : ""}`;
  const chatMessages = state.route === "ai-assistant" ? document.querySelector("[data-chat-scroll]") : null;
  if (chatMessages) chatMessages.scrollTop = chatMessages.scrollHeight;
}

let authLoadSequence = 0;
async function loadAccount(user) {
  const sequence = ++authLoadSequence;
  state.authReady = true;
  state.authUser = user;
  state.authError = "";
  state.authMessage = "";
  state.dataError = "";
  if (!user) {
    state.dataLoading = false;
    state.chatStore = window.StudyMateChatState.create([]);
    render();
    return;
  }
  if (state.passwordRecovery) {
    state.dataLoading = false;
    render();
    return;
  }
  state.dataLoading = true;
  render();
  try {
    const data = await database.load(user);
    if (sequence !== authLoadSequence) return;
    state.data = { ...state.data, ...data };
    state.chatStore = window.StudyMateChatState.create(data.chats);
    state.timer.durations = { focus: data.timer.focus, shortBreak: data.timer.shortBreak, longBreak: data.timer.longBreak };
    state.timer.duration = timerDurationForMode();
    state.timer.remaining = state.timer.duration;
    state.timer.completed = data.timer.completed;
    state.dataLoading = false;
    render();
  } catch (error) {
    if (sequence !== authLoadSequence) return;
    state.dataLoading = false;
    state.dataError = "We couldn’t load your account data. Check your connection and try again.";
    console.error("StudyMate data load failed", error);
    render();
  }
}

auth.getSession().then(({ data, error }) => {
  if (error) throw error;
  return loadAccount(data.session?.user || null);
}).catch((error) => {
  state.authReady = true;
  state.authError = "We couldn’t check your sign-in. Please try again.";
  console.error("StudyMate session check failed", error);
  render();
});
auth.onAuthStateChange((event, session) => {
  if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
  if (event === "PASSWORD_RECOVERY") {
    state.authReady = true;
    state.authUser = session?.user || null;
    state.passwordRecovery = true;
    state.authError = "";
    state.authBusy = false;
    render();
    return;
  }
  if (event === "SIGNED_OUT") { void loadAccount(null); return; }
  if ((event === "SIGNED_IN" || event === "USER_UPDATED") && session?.user?.id !== state.authUser?.id) void loadAccount(session?.user || null);
});

let toastTimeout;
function showToast(message) {
  state.toast = message;
  render();
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    state.toast = "";
    render();
  }, 2800);
}

function navigate(route) {
  state.mobileNavOpen = false;
  state.notificationsOpen = false;
  if (state.route === route && location.hash === `#${route}`) {
    render();
    return;
  }
  location.hash = route;
}

function openModal(type, task = null) {
  state.modal = {
    type,
    task: type === "task" ? task : null,
    session: type === "schedule" ? task : null,
    goal: type === "goal" ? task : null,
    note: type === "note" ? task : null,
  };
  render();
  document.querySelector(".modal input, .modal textarea")?.focus();
}

function finishTask(id) {
  const task = state.data.tasks.find((item) => item.id === id);
  if (!task) return;
  void database.setTaskStatus(task).then((saved) => {
    Object.assign(task, saved);
    render();
    showToast(task.status === "completed" ? "Task marked as complete." : "Task moved back to pending.");
  }).catch((error) => reportBackendError("task update", error));
}

function reportBackendError(operation, error) {
  console.error(`StudyMate ${operation} failed`, error);
  showToast("That change could not be saved. Check your connection and try again.");
}

async function sendChatMessage(text, { appendUser = true } = {}) {
  const message = String(text || "").trim();
  if (!message) return;
  if (!state.chatStore.getActive()) {
    try {
      const session = await database.createChat();
      state.chatStore.sessions.unshift(session);
      state.chatStore.select(session.id);
    } catch (error) {
      reportBackendError("conversation creation", error);
      return;
    }
  }
  const sessionId = state.chatStore.activeId;
  if (state.chatLoadingId === sessionId) return;
  if (appendUser) {
    state.chatStore.append("user", message, sessionId);
    try {
      await database.saveChatMessage(sessionId, "user", message);
      const chat = state.chatStore.get(sessionId);
      if (chat) await database.renameChat(sessionId, chat.title);
    } catch (error) {
      reportBackendError("message save", error);
      return;
    }
  }
  state.chatLastPrompt = message;
  state.chatLastSessionId = sessionId;
  state.chatError = "";
  state.chatErrorId = null;
  state.chatLoadingId = sessionId;
  render();
  try {
    const response = await window.StudyMateChatService.sendMessage({ message, sessionId });
    state.chatStore.append("assistant", response.text, sessionId);
    await database.saveChatMessage(sessionId, "assistant", response.text);
    const chat = state.chatStore.get(sessionId);
    if (chat) await database.renameChat(sessionId, chat.title);
  } catch (error) {
    state.chatError = error instanceof Error ? error.message : "The assistant is temporarily unavailable. Please try again.";
    state.chatErrorId = sessionId;
  } finally {
    if (state.chatLoadingId === sessionId) state.chatLoadingId = null;
    render();
    if (state.chatStore.activeId === sessionId) document.querySelector(".chat-input")?.focus();
  }
}

function handleClick(event) {
  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) {
    const promptTarget = event.target.closest("[data-prompt]");
    if (promptTarget) {
      const prompt = promptTarget.dataset.prompt;
      navigate("ai-assistant");
      sendChatMessage(prompt);
      return;
    }
    return;
  }
  const { action, id, filter } = actionTarget.dataset;
  switch (action) {
    case "toggle-password": {
      const password = actionTarget.closest(".auth-password-control")?.querySelector("input");
      if (!password) break;
      const visible = password.type === "password";
      password.type = visible ? "text" : "password";
      actionTarget.setAttribute("aria-label", visible ? "Hide password" : "Show password");
      actionTarget.setAttribute("aria-pressed", String(visible));
      actionTarget.innerHTML = icon(visible ? "eyeOff" : "eye", 16);
      break;
    }
    case "toggle-theme":
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme();
      try { window.localStorage.setItem("studymate-theme", state.theme); } catch (error) { /* Theme remains active for this page view. */ }
      render();
      break;
    case "open-task-modal": openModal("task"); break;
    case "open-note-modal": openModal("note"); break;
    case "open-schedule-modal": openModal("schedule"); break;
    case "open-goal-modal": openModal("goal"); break;
    case "close-modal": state.modal = null; render(); break;
    case "backdrop-close":
      if (event.target === actionTarget) { state.modal = null; render(); }
      break;
    case "navigate-ai": navigate("ai-assistant"); break;
    case "new-chat":
      void database.createChat().then((session) => {
        state.chatStore.sessions.unshift(session);
        state.chatStore.select(session.id);
        state.chatError = "";
        state.chatErrorId = null;
        navigate("ai-assistant");
      }).catch((error) => reportBackendError("conversation creation", error));
      break;
    case "select-chat":
      state.chatStore.select(id);
      state.chatError = "";
      state.chatErrorId = null;
      render();
      break;
    case "delete-chat":
      if (window.confirm("Delete this conversation?")) {
        void database.deleteChat(id).then(() => {
          state.chatStore.remove(id);
          if (state.chatErrorId === id) state.chatError = "";
          render();
        }).catch((error) => reportBackendError("conversation deletion", error));
      }
      break;
    case "clear-chat-history":
      if (window.confirm("Delete all of your saved conversation history?")) {
        const ids = state.chatStore.sessions.map((session) => session.id);
        void Promise.all(ids.map((chatId) => database.deleteChat(chatId))).then(() => {
          state.chatStore.clear();
          state.chatError = "";
          state.chatErrorId = null;
          render();
        }).catch((error) => reportBackendError("conversation history deletion", error));
      }
      break;
    case "send-chat-prompt": sendChatMessage(actionTarget.dataset.prompt); break;
    case "retry-chat":
      if (state.chatLastPrompt && state.chatStore.activeId === state.chatLastSessionId) sendChatMessage(state.chatLastPrompt, { appendUser: false });
      break;
    case "navigate-tasks": navigate("tasks"); break;
    case "navigate-planner": navigate("planner"); break;
    case "navigate-goals": navigate("goals"); break;
    case "navigate-settings": navigate("settings"); break;
    case "filter-goals": state.goalFilter = filter; render(); break;
    case "filter-notes": state.noteFilter = filter; render(); break;
    case "planner-view": state.plannerView = actionTarget.dataset.view; render(); break;
    case "planner-date": state.plannerDate = dateOffset(state.plannerDate, Number(actionTarget.dataset.delta) * (state.plannerView === "week" ? 7 : 1)); render(); break;
    case "planner-today": state.plannerDate = localDate(); render(); break;
    case "go-search-result":
      if (actionTarget.dataset.route === "tasks") state.taskSearch = state.search;
      navigate(actionTarget.dataset.route);
      break;
    case "open-pomodoro": navigate("pomodoro"); break;
    case "filter-tasks": state.taskFilter = filter; render(); break;
    case "complete-task":
    case "reopen-task": finishTask(id); break;
    case "edit-task": {
      const task = state.data.tasks.find((item) => item.id === id);
      if (task) openModal("task", task);
      break;
    }
    case "edit-session": {
      const session = state.data.sessions.find((item) => item.id === id);
      if (session) openModal("schedule", session);
      break;
    }
    case "toggle-session": {
      const session = state.data.sessions.find((item) => item.id === id);
      if (session) {
        const completing = session.status !== "Completed";
        void database.setSessionStatus(session, completing ? "completed" : "scheduled").then((saved) => {
          Object.assign(session, saved);
          render();
          showToast(completing ? "Study session marked complete." : "Study session reopened.");
        }).catch((error) => reportBackendError("study session update", error));
      }
      break;
    }
    case "edit-goal": {
      const goal = state.data.goals.find((item) => item.id === id);
      if (goal) openModal("goal", goal);
      break;
    }
    case "delete-goal":
      if (window.confirm("Delete this study goal?")) {
        void database.deleteGoal(id).then(() => {
          state.data.goals = state.data.goals.filter((goal) => goal.id !== id);
          render();
          showToast("Study goal deleted.");
        }).catch((error) => reportBackendError("goal deletion", error));
      }
      break;
    case "delete-task":
      if (window.confirm("Delete this task?")) {
        void database.deleteTask(id).then(() => {
          state.data.tasks = state.data.tasks.filter((task) => task.id !== id);
          render();
          showToast("Task deleted.");
        }).catch((error) => reportBackendError("task deletion", error));
      }
      break;
    case "delete-note":
      if (window.confirm("Delete this note?")) {
        void database.deleteNote(id).then(() => {
          state.data.notes = state.data.notes.filter((note) => note.id !== id);
          render();
          showToast("Note deleted.");
        }).catch((error) => reportBackendError("note deletion", error));
      }
      break;
    case "edit-note": {
      const note = state.data.notes.find((item) => item.id === id);
      if (note) openModal("note", note);
      break;
    }
    case "toggle-pin-note": {
      const note = state.data.notes.find((item) => item.id === id);
      if (note) {
        const updated = { ...note, pinned: !note.pinned };
        void database.saveNote(updated, true).then((saved) => {
          Object.assign(note, saved);
          render();
          showToast(note.pinned ? "Note pinned." : "Note unpinned.");
        }).catch((error) => reportBackendError("note update", error));
      }
      break;
    }
    case "delete-session":
      if (window.confirm("Cancel this study session?")) {
        void database.deleteSession(id).then(() => {
          state.data.sessions = state.data.sessions.filter((session) => session.id !== id);
          render();
          showToast("Study session canceled.");
        }).catch((error) => reportBackendError("study session deletion", error));
      }
      break;
    case "delete-subject":
      if (window.confirm(`Delete “${id || actionTarget.dataset.subject}”? Existing records will keep their titles but be unassigned from the subject.`)) {
        const subjectName = actionTarget.dataset.subject;
        void database.deleteSubject(subjectName).then(() => {
          state.data.subjects = state.data.subjects.filter((subject) => subject !== subjectName);
          state.data.tasks.forEach((task) => { if (task.subject === subjectName) task.subject = ""; });
          state.data.sessions.forEach((session) => { if (session.subject === subjectName) session.subject = ""; });
          state.data.notes.forEach((note) => { if (note.subject === subjectName) note.subject = ""; });
          render();
          showToast("Subject deleted.");
        }).catch((error) => reportBackendError("subject deletion", error));
      }
      break;
    case "toggle-notifications": state.notificationsOpen = !state.notificationsOpen; render(); break;
    case "close-notifications": state.notificationsOpen = false; render(); break;
    case "mark-all-read":
      void database.markNotificationsRead().then(() => {
        state.data.notifications.forEach((item) => { item.read = true; });
        render();
        showToast("Notifications marked as read.");
      }).catch((error) => reportBackendError("notification update", error));
      break;
    case "open-mobile-nav": state.mobileNavOpen = true; render(); break;
    case "close-mobile-nav": state.mobileNavOpen = false; render(); break;
    case "start-timer": startTimer(); break;
    case "pause-timer":
      state.timer.remaining = Math.max(0, Math.ceil((state.timer.endsAt - Date.now()) / 1000));
      state.timer.paused = true;
      state.timer.endsAt = null;
      render();
      break;
    case "reset-timer":
      state.timer.duration = timerDurationForMode();
      state.timer.remaining = state.timer.duration;
      state.timer.endsAt = null;
      state.timer.paused = false;
      state.timer.startedAt = null;
      render();
      break;
    case "toggle-setting": {
      const key = actionTarget.dataset.key;
      state.data.preferences[key] = !state.data.preferences[key];
      void database.savePreferences(state.data.preferences).then(render).catch((error) => reportBackendError("settings update", error));
      break;
    }
    case "auth-switch":
      state.authMode = state.authMode === "signin" ? "signup" : "signin";
      state.authError = "";
      state.authMessage = "";
      render();
      break;
    case "reset-password": {
      const email = document.querySelector('.auth-form [name="email"]')?.value.trim();
      if (!email) { state.authError = "Enter your email first, then choose Forgot password."; render(); break; }
      state.authBusy = true; state.authError = ""; state.authMessage = ""; render();
      void auth.resetPasswordForEmail(email, { redirectTo: window.location.origin }).then(({ error }) => {
        if (error) throw error;
        state.authMessage = "If that email is registered, a password reset link is on its way.";
      }).catch((error) => { console.error("StudyMate password reset failed", error); state.authError = "We couldn’t send a reset link. Please try again."; }).finally(() => { state.authBusy = false; render(); });
      break;
    }
    case "reload-account": void loadAccount(state.authUser); break;
    case "sign-out": void auth.signOut().then(({ error }) => { if (error) throw error; }).catch((error) => reportBackendError("sign out", error)); break;
  }
}

function startTimer() {
  if (!state.timer.startedAt) state.timer.startedAt = new Date().toISOString();
  state.timer.paused = false;
  state.timer.endsAt = Date.now() + state.timer.remaining * 1000;
  render();
  startTimerTicker();
}

function startTimerTicker() {
  if (window.timerTicker) return;
  window.timerTicker = setInterval(() => {
    if (!state.timer.endsAt) {
      clearInterval(window.timerTicker);
      window.timerTicker = null;
      return;
    }
    const remaining = Math.max(0, Math.ceil((state.timer.endsAt - Date.now()) / 1000));
    state.timer.remaining = remaining;
    document.querySelectorAll("[data-timer-value]").forEach((node) => { node.textContent = timerText(); });
    if (remaining === 0) {
      const completedMode = state.timer.mode === "Focus" ? "focus" : state.timer.mode === "Long break" ? "long_break" : "short_break";
      void database.savePomodoro({ mode: completedMode, plannedMinutes: Math.ceil(state.timer.duration / 60), actualMinutes: Math.ceil(state.timer.duration / 60), startedAt: state.timer.startedAt || new Date(Date.now() - state.timer.duration * 1000).toISOString(), completed: true }).catch((error) => reportBackendError("Pomodoro session save", error));
      state.timer.startedAt = null;
      state.timer.endsAt = null;
      state.timer.paused = false;
      if (state.timer.mode === "Focus") {
        state.timer.completed += 1;
        updateWeeklyStudyHours(state.timer.durations.focus / 60);
        state.timer.mode = state.timer.completed % 4 === 0 ? "Long break" : "Short break";
      } else {
        state.timer.mode = "Focus";
      }
      state.timer.duration = timerDurationForMode();
      state.timer.remaining = state.timer.duration;
      clearInterval(window.timerTicker);
      window.timerTicker = null;
      render();
      showToast("Session complete. Take a moment before your next block.");
    }
  }, 500);
}

async function handleSubmit(event) {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form).entries());
  switch (form.dataset.form) {
    case "auth": {
      state.authBusy = true;
      state.authError = "";
      state.authMessage = "";
      render();
      try {
        if (values.mode === "signup") {
          const { data, error } = await auth.signUp({ email: values.email.trim(), password: values.password, options: { data: { full_name: values.fullName.trim() }, emailRedirectTo: window.location.origin } });
          if (error) throw error;
          if (!data.session) state.authMessage = "Check your email for the confirmation link, then sign in.";
        } else if (values.mode === "update-password") {
          const { error } = await auth.updateUser({ password: values.password });
          if (error) throw error;
          state.passwordRecovery = false;
          await loadAccount(state.authUser);
          showToast("Your password has been updated.");
        } else {
          const { error } = await auth.signInWithPassword({ email: values.email.trim(), password: values.password });
          if (error) throw error;
        }
      } catch (error) {
        console.error("StudyMate authentication failed", error);
        state.authError = values.mode === "signup" ? "We couldn’t create the account. Check your details or try signing in." : "We couldn’t sign you in. Check your email and password.";
      } finally {
        state.authBusy = false;
        render();
      }
      break;
    }
    case "subject": {
      const name = String(values.name || "").trim();
      if (!name) return;
      try {
        const created = await database.saveSubject(name);
        state.data.subjects = [...state.data.subjects, created].sort((left, right) => left.localeCompare(right));
        render();
        showToast("Subject added.");
      } catch (error) { reportBackendError("subject save", error); }
      break;
    }
    case "task": {
      values.title = values.title.trim();
      if (!values.title) {
        showToast("Enter a task title to continue.");
        return;
      }
      const editing = Boolean(state.modal?.task);
      try {
        const saved = await database.saveTask({ ...(state.modal?.task || {}), ...values }, editing);
        if (editing) Object.assign(state.modal.task, saved);
        else state.data.tasks.unshift(saved);
      } catch (error) { reportBackendError("task save", error); return; }
      state.modal = null;
      render();
      showToast(editing ? "Task saved." : "Task added.");
      break;
    }
    case "note": {
      values.title = values.title.trim();
      values.content = values.content.trim();
      if (!values.title || !values.content) {
        showToast("Add a title and note content to continue.");
        return;
      }
      const editingNote = state.modal?.note;
      const note = { ...values, updatedAt: new Date().toISOString(), pinned: Boolean(editingNote?.pinned) };
      try {
        const saved = await database.saveNote({ ...(editingNote || {}), ...note }, Boolean(editingNote));
        if (editingNote) Object.assign(editingNote, saved);
        else state.data.notes.unshift(saved);
      } catch (error) { reportBackendError("note save", error); return; }
      state.modal = null;
      render();
      showToast(editingNote ? "Note updated." : "Note saved.");
      break;
    }
    case "timer-settings": {
      const valuesByName = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)]));
      if (Object.values(valuesByName).some((value) => !Number.isFinite(value) || value < 1) || valuesByName.focus > 180 || valuesByName.shortBreak > 60 || valuesByName.longBreak > 90) {
        showToast("Enter valid session lengths within the listed limits.");
        return;
      }
      state.timer.durations = valuesByName;
      if (!state.timer.endsAt && !state.timer.paused) {
        state.timer.duration = timerDurationForMode();
        state.timer.remaining = state.timer.duration;
      }
      try { await database.saveTimerPreferences(valuesByName); }
      catch (error) { reportBackendError("timer preference save", error); return; }
      render();
      showToast("Timer durations saved.");
      break;
    }
    case "schedule": {
      const start = timeInMinutes(values.startTime);
      const end = timeInMinutes(values.endTime);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end > 24 * 60) {
        showToast("Choose an end time after the start time on the same day.");
        return;
      }
      const editingSession = state.modal?.session;
      const conflict = state.data.sessions.find((session) => {
        if (session.date !== values.date || session.id === editingSession?.id) return false;
        const existingStart = timeInMinutes(sessionStart(session));
        const existingEnd = timeInMinutes(sessionEnd(session));
        return start < existingEnd && existingStart < end;
      });
      if (conflict) {
        showToast(`This overlaps with ${conflict.title}. Choose another time.`);
        return;
      }
      const session = {
        ...values,
        detail: values.detail || values.subject,
        time: values.startTime,
        duration: end - start,
        status: editingSession?.status || "Upcoming",
      };
      try {
        const saved = await database.saveSession(session, Boolean(editingSession));
        if (editingSession) Object.assign(editingSession, saved);
        else state.data.sessions.push(saved);
      } catch (error) { reportBackendError("study session save", error); return; }
      state.data.sessions.sort((left, right) => (left.date || "").localeCompare(right.date || "") || sessionStart(left).localeCompare(sessionStart(right)));
      state.modal = null;
      render();
      showToast(editingSession ? "Study session updated." : "Study session scheduled.");
      break;
    }
    case "goal": {
      const editingGoal = state.modal?.goal;
      const target = Number(values.targetValue);
      const current = Number(values.currentValue);
      if (!values.title.trim() || !Number.isFinite(target) || target <= 0 || !Number.isFinite(current) || current < 0) {
        showToast("Enter a goal name and valid progress values.");
        return;
      }
      const goal = {
        title: values.title.trim(),
        period: values.period,
        unit: values.unit,
        targetValue: target,
        currentValue: current,
        deadline: values.deadline,
        color: editingGoal?.color || (values.period === "monthly" ? "violet" : "purple"),
      };
      updateGoalProgress(goal);
      try {
        const saved = await database.saveGoal(goal, Boolean(editingGoal));
        if (editingGoal) Object.assign(editingGoal, saved);
        else state.data.goals.push(saved);
      } catch (error) { reportBackendError("goal save", error); return; }
      state.modal = null;
      state.goalFilter = "all";
      render();
      showToast(editingGoal ? "Study goal updated." : "Study goal created.");
      break;
    }
    case "chat": {
      const text = values.message.trim();
      if (!text) return;
      sendChatMessage(text);
      break;
    }
  }
}

let searchTimeout;
function handleInput(event) {
  if (event.target.matches("[data-note-search]")) {
    state.noteSearch = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const next = document.querySelector("[data-note-search]");
    next?.focus();
    next?.setSelectionRange(cursor, cursor);
    return;
  }
  if (event.target.matches("[data-task-search]")) {
    state.taskSearch = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const next = document.querySelector("[data-task-search]");
    next?.focus();
    next?.setSelectionRange(cursor, cursor);
    return;
  }
  if (!event.target.matches("[data-search]")) return;
  state.search = event.target.value;
  if (state.route === "search") {
    const cursor = event.target.selectionStart;
    render();
    const next = document.querySelector("[data-search]");
    next?.focus();
    next?.setSelectionRange(cursor, cursor);
  } else if (state.search.trim()) {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      navigate("search");
    }, 400);
  }
}

function handleChange(event) {
  if (event.target.matches("[data-task-priority]")) {
    state.taskPriority = event.target.value;
    render();
  } else if (event.target.matches("[data-task-sort]")) {
    state.taskSort = event.target.value;
    render();
  } else if (event.target.matches("[data-planner-date]") && event.target.value) {
    state.plannerDate = event.target.value;
    render();
  }
}

function handleKeydown(event) {
  if (event.key === "Enter" && event.target.matches("[data-chat-input]") && !event.shiftKey) {
    event.preventDefault();
    event.target.form?.requestSubmit();
    return;
  }
  if (event.key === "Escape") {
    if (state.modal) state.modal = null;
    if (state.notificationsOpen) state.notificationsOpen = false;
    if (state.mobileNavOpen) state.mobileNavOpen = false;
    render();
  }
  if (event.key === "Enter" && event.target.matches("[data-search]") && event.target.value.trim()) {
    state.search = event.target.value;
    navigate("search");
  }
}

app.addEventListener("click", handleClick);
app.addEventListener("submit", handleSubmit);
app.addEventListener("input", handleInput);
app.addEventListener("change", handleChange);
document.addEventListener("keydown", handleKeydown);
window.addEventListener("hashchange", () => {
  state.route = routeFromHash();
  state.mobileNavOpen = false;
  state.notificationsOpen = false;
  render();
});

applyTheme();
render();
setupCursor();
})();
