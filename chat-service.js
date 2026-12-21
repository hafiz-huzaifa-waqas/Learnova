(() => {
  const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

  function createPreviewReply(prompt, data) {
    const normalized = prompt.toLowerCase();
    const pending = data.tasks.filter((task) => task.status !== "completed");
    const overdue = pending.filter((task) => task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10));
    const sessions = data.sessions.filter((session) => session.status !== "Completed");

    if (normalized.includes("pending task") || normalized.includes("task")) {
      const next = pending.filter((task) => task.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
      return `You have ${pending.length} pending task${pending.length === 1 ? "" : "s"}${overdue.length ? `, including ${overdue.length} overdue` : ""}.${next ? ` Your next deadline is “${next.title}” (${next.dueDate}).` : " No upcoming due dates are set."} Open My Tasks to filter by priority or deadline.`;
    }
    if (normalized.includes("deadline")) {
      const upcoming = pending.filter((task) => task.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 3);
      return upcoming.length ? `Your next deadlines are ${upcoming.map((task) => `“${task.title}” (${task.dueDate})`).join(", ")}. You can sort and filter them on My Tasks.` : "There are no pending task deadlines in the current mock data.";
    }
    if (normalized.includes("goal")) {
      return data.goals.length ? `You have ${data.goals.length} study goals. ${data.goals.map((goal) => `${goal.title}: ${goal.progress}%`).join("; ")}. Open Study Goals to update targets or progress.` : "There are no study goals yet. Create one from the Study Goals page.";
    }
    if (normalized.includes("progress") || normalized.includes("study hour")) {
      const hours = data.weeklyHours.reduce((sum, day) => sum + Number(day.hours || 0), 0);
      const completed = data.tasks.filter((task) => task.status === "completed").length;
      return `The current mock data shows ${hours.toFixed(1)} study hours this week and ${completed} completed tasks. Analytics includes daily study activity, completed-session subject distribution, and goal progress.`;
    }
    if (normalized.includes("pomodoro")) {
      return "The Pomodoro page starts with a 25-minute focus block, followed by a 5-minute break. After four focus blocks it offers a 15-minute long break. You can change the durations on that page.";
    }
    if (normalized.includes("session") || normalized.includes("schedule")) {
      return `There are ${sessions.length} study sessions that are not marked complete. Open Study Planner to view the daily or weekly schedule and manage each session.`;
    }
    if (normalized.includes("note")) {
      return `There are ${data.notes.length} notes in the mock workspace. Open My Notes to search, filter by subject, pin, edit, or create notes.`;
    }
    if (normalized.includes("plan") || normalized.includes("today")) {
      return `You have ${pending.length} pending tasks and ${sessions.length} sessions not marked complete. Start with ${overdue.length ? "an overdue deadline" : "the nearest deadline"}, then reserve a focus block in Study Planner. This preview does not create a schedule for you.`;
    }
    return "I can help with tasks, deadlines, study sessions, goals, notes, progress, and Pomodoro settings in this workspace. Try one of the suggested prompts below. Replies here are local preview responses; no AI service is connected.";
  }

  async function sendMessage({ message, data }) {
    await delay(350);
    if (!message?.trim()) throw new Error("Enter a message before sending.");
    if (!data) throw new Error("The local preview data is unavailable.");
    return { text: createPreviewReply(message.trim(), data), source: "local-preview" };
  }

  window.StudyMateChatService = { sendMessage };
})();
