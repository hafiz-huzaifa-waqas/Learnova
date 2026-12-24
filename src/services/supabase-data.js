(() => {
  const client = window.StudyMateSupabase;
  let subjectRows = [];

  function check(result) {
    if (result.error) throw result.error;
    return result.data;
  }

  const localDate = (value) => {
    const date = new Date(value);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  const localTime = (value) => {
    const date = new Date(value);
    return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  };
  const toIso = (date, time) => new Date(`${date}T${time}:00`).toISOString();
  const subjectName = (id) => subjectRows.find((row) => row.id === id)?.name || "";

  async function ensureSubject(name) {
    const clean = String(name || "").trim();
    if (!clean) return null;
    const existing = subjectRows.find((row) => row.name === clean);
    if (existing) return existing.id;
    const row = check(await client.from("subjects").insert({ name: clean }).select().single());
    subjectRows.push(row);
    return row.id;
  }
  async function saveSubject(name) {
    const clean = String(name || "").trim();
    if (!clean) throw new Error("Enter a subject name.");
    const row = check(await client.from("subjects").insert({ name: clean }).select().single());
    subjectRows.push(row);
    return row.name;
  }
  async function deleteSubject(name) {
    const row = subjectRows.find((subject) => subject.name === name);
    if (!row) return;
    check(await client.from("subjects").delete().eq("id", row.id));
    subjectRows = subjectRows.filter((subject) => subject.id !== row.id);
  }

  function mapTask(row) {
    return { id: row.id, title: row.title, description: row.description, subject: subjectName(row.subject_id), priority: row.priority[0].toUpperCase() + row.priority.slice(1), status: row.status === "in_progress" ? "in-progress" : row.status, dueDate: row.due_at ? localDate(row.due_at) : "" };
  }
  function mapSession(row) {
    return { id: row.id, title: row.title, subject: subjectName(row.subject_id), detail: row.description, date: localDate(row.start_at), time: localTime(row.start_at), startTime: localTime(row.start_at), endTime: localTime(row.end_at), duration: row.duration_minutes, status: row.status === "completed" ? "Completed" : row.status === "cancelled" ? "Cancelled" : row.status === "in_progress" ? "In Progress" : "Upcoming" };
  }
  function mapGoal(row) {
    const progress = Math.min(100, Math.round(Number(row.current_value) / Number(row.target_value) * 100));
    return { id: row.id, title: row.title, description: row.description, period: row.period === "custom" ? "monthly" : row.period, unit: row.unit, targetValue: Number(row.target_value), currentValue: Number(row.current_value), deadline: row.end_date, progress, detail: `${row.current_value} / ${row.target_value} ${row.unit} completed`, color: row.period === "monthly" ? "violet" : "purple" };
  }

  async function load(user) {
    const [profile, preferences, subjects, tasks, sessions, notes, goals, notifications, pomodoros, chats] = await Promise.all([
      client.from("profiles").select("id,full_name,program,timezone,avatar_url").eq("id", user.id).maybeSingle(),
      client.from("user_preferences").select("preferred_study_duration,preferred_break_duration,long_break_duration,notification_preferences").eq("user_id", user.id).maybeSingle(),
      client.from("subjects").select("id,name,description,color").order("name"),
      client.from("tasks").select("id,title,description,subject_id,priority,status,due_at").order("created_at", { ascending: false }),
      client.from("study_sessions").select("id,title,description,subject_id,start_at,end_at,duration_minutes,status").order("start_at"),
      client.from("notes").select("id,title,content,subject_id,is_pinned,updated_at").order("updated_at", { ascending: false }),
      client.from("goals").select("id,title,description,period,unit,target_value,current_value,end_date,status").order("end_date"),
      client.from("notifications").select("id,title,message,read_at,notification_type").order("created_at", { ascending: false }).limit(30),
      client.from("pomodoro_sessions").select("mode,actual_minutes,started_at,completed"),
      client.from("chat_sessions").select("id,title,created_at,updated_at").order("updated_at", { ascending: false }),
    ]);
    const profileRow = check(profile);
    const pref = check(preferences);
    subjectRows = check(subjects) || [];
    const taskRows = check(tasks) || [];
    const sessionRows = check(sessions) || [];
    const noteRows = check(notes) || [];
    const goalRows = check(goals) || [];
    const notificationRows = check(notifications) || [];
    const pomoRows = check(pomodoros) || [];
    const chatRows = check(chats) || [];
    const chatIds = chatRows.map((row) => row.id);
    let messageRows = [];
    if (chatIds.length) messageRows = check(await client.from("chat_messages").select("id,session_id,role,content,created_at").in("session_id", chatIds).order("created_at")) || [];
    const messagesByChat = new Map();
    for (const row of messageRows) {
      const list = messagesByChat.get(row.session_id) || [];
      list.push({ id: row.id, role: row.role, text: row.content, createdAt: row.created_at });
      messagesByChat.set(row.session_id, list);
    }

    const name = profileRow?.full_name || user.user_metadata?.full_name || user.email?.split("@")[0] || "Student";
    const weeklyHours = Array.from({ length: 7 }, (_, index) => {
      const day = new Date();
      day.setHours(12, 0, 0, 0);
      day.setDate(day.getDate() - ((day.getDay() + 6) % 7) + index);
      const key = localDate(day);
      const sessionMinutes = sessionRows.filter((row) => row.status === "completed" && localDate(row.start_at) === key).reduce((sum, row) => sum + Number(row.duration_minutes || 0), 0);
      const focusMinutes = pomoRows.filter((row) => row.completed && row.mode === "focus" && localDate(row.started_at) === key).reduce((sum, row) => sum + Number(row.actual_minutes || 0), 0);
      return { day: new Intl.DateTimeFormat(undefined, { weekday: "short" }).format(day), hours: Number(((sessionMinutes + focusMinutes) / 60).toFixed(1)) };
    });
    return {
      user: { name, initials: name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(), program: profileRow?.program || "", email: user.email || "" },
      subjects: subjectRows.map((row) => row.name),
      tasks: taskRows.map(mapTask),
      sessions: sessionRows.map(mapSession),
      notes: noteRows.map((row) => ({ id: row.id, title: row.title, subject: subjectName(row.subject_id), content: row.content, pinned: row.is_pinned, updatedAt: row.updated_at })),
      goals: goalRows.map(mapGoal),
      weeklyHours,
      notifications: notificationRows.map((row) => ({ id: row.id, title: row.title, message: row.message, read: Boolean(row.read_at), type: row.notification_type })),
      preferences: { studyReminders: pref?.notification_preferences?.studyReminders ?? true, deadlineAlerts: pref?.notification_preferences?.deadlineAlerts ?? true, weeklySummary: pref?.notification_preferences?.weeklySummary ?? false },
      timer: { focus: pref?.preferred_study_duration || 25, shortBreak: pref?.preferred_break_duration || 5, longBreak: pref?.long_break_duration || 15, completed: pomoRows.filter((row) => row.mode === "focus" && row.completed).length },
      chats: chatRows.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updated_at, messages: messagesByChat.get(row.id) || [] })),
    };
  }

  async function saveTask(task, editing = false) {
    const subject_id = await ensureSubject(task.subject);
    const payload = { title: task.title.trim(), description: task.description || "", subject_id, priority: String(task.priority || "Medium").toLowerCase(), status: task.status === "in-progress" ? "in_progress" : task.status || "pending", due_at: task.dueDate ? new Date(`${task.dueDate}T23:59:00`).toISOString() : null };
    const row = editing ? check(await client.from("tasks").update(payload).eq("id", task.id).select().single()) : check(await client.from("tasks").insert(payload).select().single());
    return mapTask(row);
  }
  const deleteTask = async (id) => check(await client.from("tasks").delete().eq("id", id));
  async function setTaskStatus(task) {
    const status = task.status === "completed" ? "pending" : "completed";
    const row = check(await client.from("tasks").update({ status, completed_at: status === "completed" ? new Date().toISOString() : null }).eq("id", task.id).select().single());
    return mapTask(row);
  }
  async function saveSession(session, editing = false) {
    const subject_id = await ensureSubject(session.subject);
    const payload = { title: session.title || session.subject, description: session.detail || "", subject_id, start_at: toIso(session.date, session.startTime || session.time), end_at: toIso(session.date, session.endTime), status: session.status === "Completed" ? "completed" : session.status === "In Progress" ? "in_progress" : "scheduled", session_type: "study" };
    const row = editing ? check(await client.from("study_sessions").update(payload).eq("id", session.id).select().single()) : check(await client.from("study_sessions").insert(payload).select().single());
    return mapSession(row);
  }
  const deleteSession = async (id) => check(await client.from("study_sessions").delete().eq("id", id));
  async function setSessionStatus(session, status) {
    const row = check(await client.from("study_sessions").update({ status, completed_at: status === "completed" ? new Date().toISOString() : null }).eq("id", session.id).select().single());
    return mapSession(row);
  }
  async function saveNote(note, editing = false) {
    const subject_id = await ensureSubject(note.subject);
    const payload = { title: note.title.trim(), content: note.content.trim(), subject_id, is_pinned: Boolean(note.pinned) };
    const row = editing ? check(await client.from("notes").update(payload).eq("id", note.id).select().single()) : check(await client.from("notes").insert(payload).select().single());
    return { id: row.id, title: row.title, subject: subjectName(row.subject_id), content: row.content, pinned: row.is_pinned, updatedAt: row.updated_at };
  }
  const deleteNote = async (id) => check(await client.from("notes").delete().eq("id", id));
  async function saveGoal(goal, editing = false) {
    const period = goal.period === "weekly" ? "weekly" : "monthly";
    const endDate = goal.deadline || (() => { const date = new Date(); date.setDate(date.getDate() + (period === "weekly" ? 7 : 30)); return localDate(date); })();
    const payload = { title: goal.title.trim(), period, unit: goal.unit || "hours", target_value: Number(goal.targetValue), current_value: Number(goal.currentValue), end_date: endDate };
    const row = editing ? check(await client.from("goals").update(payload).eq("id", goal.id).select().single()) : check(await client.from("goals").insert(payload).select().single());
    return mapGoal(row);
  }
  const deleteGoal = async (id) => check(await client.from("goals").delete().eq("id", id));
  async function savePreferences(preferences) {
    check(await client.from("user_preferences").update({ notification_preferences: preferences }).select().single());
  }
  async function saveTimerPreferences(timer) {
    check(await client.from("user_preferences").update({ preferred_study_duration: timer.focus, preferred_break_duration: timer.shortBreak, long_break_duration: timer.longBreak }).select().single());
  }
  async function markNotificationsRead() {
    check(await client.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null));
  }
  async function createChat() {
    const row = check(await client.from("chat_sessions").insert({ title: "New chat" }).select().single());
    return { id: row.id, title: row.title, updatedAt: row.updated_at, messages: [] };
  }
  const deleteChat = async (id) => check(await client.from("chat_sessions").delete().eq("id", id));
  async function saveChatMessage(sessionId, role, content) {
    const row = check(await client.from("chat_messages").insert({ session_id: sessionId, role, content }).select().single());
    return { id: row.id, role: row.role, text: row.content, createdAt: row.created_at };
  }
  const renameChat = async (id, title) => check(await client.from("chat_sessions").update({ title }).eq("id", id));
  async function savePomodoro({ mode, plannedMinutes, actualMinutes, startedAt, completed }) {
    return check(await client.from("pomodoro_sessions").insert({ mode, planned_minutes: plannedMinutes, actual_minutes: actualMinutes, started_at: startedAt, ended_at: new Date().toISOString(), completed }).select().single());
  }

  window.StudyMateDataService = { load, saveSubject, deleteSubject, saveTask, deleteTask, setTaskStatus, saveSession, deleteSession, setSessionStatus, saveNote, deleteNote, saveGoal, deleteGoal, savePreferences, saveTimerPreferences, markNotificationsRead, createChat, deleteChat, saveChatMessage, renameChat, savePomodoro };
})();
