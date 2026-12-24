(() => {
const localDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const dueDate = (daysFromNow) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return localDate(date);
};

const completedTasks = Array.from({ length: 18 }, (_, index) => ({
  id: `completed-${index + 1}`,
  title: [
    "Review lecture notes",
    "Complete practice questions",
    "Read assigned chapter",
    "Submit weekly reflection",
    "Prepare class discussion",
    "Revise key concepts",
  ][index % 6],
  subject: ["Data Structures", "Database Systems", "Mathematics", "Programming"][index % 4],
  dueDate: dueDate(-index - 1),
  priority: "Low",
  status: "completed",
}));

const initialData = {
  user: {
    name: "Alex Rivera",
    initials: "AR",
    program: "B.S. Computer Science",
  },
  tasks: [
    {
      id: "task-1",
      title: "Submit Software Engineering Report",
      description: "Finalize the architecture review and submit the report as a PDF.",
      subject: "Software Design & Architecture",
      dueDate: dueDate(0),
      priority: "Urgent",
      status: "pending",
    },
    {
      id: "task-2",
      title: "Complete Database Assignment",
      description: "Finish the normalization exercises and run the provided SQL queries.",
      subject: "Database Management Systems",
      dueDate: dueDate(1),
      priority: "High",
      status: "pending",
    },
    {
      id: "task-3",
      title: "Prepare COAL Presentation",
      description: "Prepare slides and examples for the class presentation.",
      subject: "Computer Organization & Assembly",
      dueDate: dueDate(3),
      priority: "Medium",
      status: "pending",
    },
    {
      id: "task-4",
      title: "Practice Python Exercises",
      description: "Complete the remaining loop and function exercises.",
      subject: "Programming Fundamentals",
      dueDate: dueDate(5),
      priority: "Low",
      status: "pending",
    },
    {
      id: "task-5",
      title: "Review graph traversal",
      description: "Compare breadth-first search and depth-first search.",
      subject: "Data Structures",
      dueDate: dueDate(6),
      priority: "Medium",
      status: "pending",
    },
    {
      id: "task-6",
      title: "Read chapter on normalization",
      description: "Review the chapter and note key normalization rules.",
      subject: "Database Management Systems",
      dueDate: dueDate(8),
      priority: "Low",
      status: "pending",
    },
    ...completedTasks,
  ],
  sessions: [
    {
      id: "session-1",
      title: "Data Structures",
      subject: "Data Structures",
      detail: "Trees & Graph Traversal",
      time: "09:00",
      endTime: "10:00",
      date: localDate(new Date()),
      duration: 60,
      status: "Completed",
    },
    {
      id: "session-2",
      title: "Database Systems",
      subject: "Database Systems",
      detail: "Normalization",
      time: "11:00",
      endTime: "12:00",
      date: localDate(new Date()),
      duration: 60,
      status: "In Progress",
    },
    {
      id: "session-3",
      title: "Mathematics",
      subject: "Mathematics",
      detail: "Linear Algebra Problem Set",
      time: "14:00",
      endTime: "14:45",
      date: localDate(new Date()),
      duration: 45,
      status: "Upcoming",
    },
    {
      id: "session-4",
      title: "Programming Fundamentals",
      subject: "Programming Fundamentals",
      detail: "Dynamic Programming Drills",
      time: "16:00",
      endTime: "16:50",
      date: localDate(new Date()),
      duration: 50,
      status: "Upcoming",
    },
  ],
  notes: [
    { id: "note-1", title: "Database normalization", subject: "Database Systems", content: "Review 1NF, 2NF, 3NF and identify functional dependencies.", pinned: true, updatedAt: new Date().toISOString() },
    { id: "note-2", title: "Graph traversal", subject: "Data Structures", content: "Compare breadth-first search and depth-first search.", pinned: false, updatedAt: new Date().toISOString() },
  ],
  chatSessions: [
    {
      id: "chat-welcome",
      title: "Plan my study day",
      updatedAt: new Date().toISOString(),
      messages: [
        { id: "chat-welcome-1", role: "assistant", text: "Hi Alex! I can help organize your tasks, deadlines, study sessions, notes, and goals. What would you like to work on?", createdAt: new Date().toISOString() },
        { id: "chat-welcome-2", role: "user", text: "Show my pending tasks", createdAt: new Date().toISOString() },
        { id: "chat-welcome-3", role: "assistant", text: "You can review your open tasks on My Tasks, where they are sorted by deadline. I can summarize the current mock task list whenever you ask.", createdAt: new Date().toISOString() },
      ],
    },
  ],
  goals: [
    { id: "goal-1", title: "Weekly study target", period: "weekly", unit: "hours", targetValue: 20, currentValue: 18.5, deadline: dueDate(6), detail: "18.5 / 20 hours completed", progress: 93, color: "purple" },
    { id: "goal-2", title: "Assignment completion", period: "weekly", unit: "assignments", targetValue: 5, currentValue: 4, deadline: dueDate(6), detail: "4 / 5 assignments completed", progress: 80, color: "green" },
    { id: "goal-3", title: "Programming practice", period: "monthly", unit: "days", targetValue: 30, currentValue: 22, deadline: dueDate(30), detail: "22 / 30 days completed", progress: 73, color: "violet" },
  ],
  weeklyHours: [
    { day: "Mon", hours: 2.5 },
    { day: "Tue", hours: 3.2 },
    { day: "Wed", hours: 1.8 },
    { day: "Thu", hours: 4.0 },
    { day: "Fri", hours: 2.8 },
    { day: "Sat", hours: 2.2 },
    { day: "Sun", hours: 2.0 },
  ],
  notifications: [
    { id: "notice-1", title: "Deadline coming up", message: "Software Engineering Report is due today.", read: false },
    { id: "notice-2", title: "Study session soon", message: "Mathematics starts at 2:00 PM.", read: false },
    { id: "notice-3", title: "Goal progress", message: "You have reached 93% of your weekly study target.", read: true },
  ],
  preferences: {
    studyReminders: true,
    deadlineAlerts: true,
    weeklySummary: false,
  },
  subjects: ["Data Structures", "Database Systems", "Mathematics", "Programming Fundamentals", "Software Engineering"],
};

window.StudyMateData = { initialData };
})();
