(() => {
  const { button, emptyState, escapeHTML, icon } = window.StudyMateComponents;
  const suggestions = [
    "Create a study plan for today",
    "Show my pending tasks",
    "Help me organize my deadlines",
    "Summarize my study progress",
    "Suggest a Pomodoro study schedule",
    "Show my upcoming study sessions",
    "Help me achieve my weekly study goals",
  ];

  function renderMessages(messages, loading, error) {
    if (!messages.length && !loading) {
      return `<div class="chat-empty">${emptyState("What would you like to work on?", "Ask about tasks, study sessions, notes, goals, progress, or the Pomodoro timer.", "spark")}</div>`;
    }
    return `${messages.map((message) => `<article class="chat-message ${message.role === "user" ? "user" : "assistant"}"><div class="chat-message-label">${message.role === "user" ? "You" : "StudyMate preview"}</div><p>${escapeHTML(message.text)}</p></article>`).join("")}
      ${loading ? `<div class="chat-message assistant typing-message" role="status"><div class="chat-message-label">StudyMate preview</div><div class="typing-indicator"><span></span><span></span><span></span><b>Thinking through your workspace data...</b></div></div>` : ""}
      ${error ? `<div class="chat-error" role="alert"><span>${escapeHTML(error)}</span><button class="text-link" data-action="retry-chat">Try again</button></div>` : ""}`;
  }

  function render({ sessions, activeId, loading, error }) {
    const active = sessions.find((session) => session.id === activeId) || null;
    const history = sessions.length ? sessions.map((session) => `<div class="conversation-item ${session.id === activeId ? "active" : ""}">
      <button class="conversation-select" data-action="select-chat" data-id="${escapeHTML(session.id)}" aria-current="${session.id === activeId ? "page" : "false"}"><span class="conversation-icon">${icon("note", 14)}</span><span class="conversation-title">${escapeHTML(session.title)}</span></button>
      <button class="round-icon conversation-delete" data-action="delete-chat" data-id="${escapeHTML(session.id)}" aria-label="Delete ${escapeHTML(session.title)}">${icon("trash", 13)}</button>
    </div>`).join("") : emptyState("No conversations", "Start a chat to keep it here.", "spark");
    return `<main class="content page-stack assistant-page">
      ${`<div class="page-heading"><div><h1>AI Study Assistant</h1><p>Get help with your tasks, study schedule, goals, notes, and progress.</p></div>${button("New chat", { action: "new-chat", variant: "primary", iconName: "plus" })}</div>`}
      <section class="assistant-workspace">
        <aside class="panel conversation-sidebar" aria-label="Chat history"><div class="conversation-heading"><div><h2 class="panel-title">Conversations</h2><p class="panel-subtitle">${sessions.length} saved to your account</p></div><button class="text-link" data-action="clear-chat-history" ${sessions.length ? "" : "disabled"}>Clear history</button></div><div class="conversation-list">${history}</div></aside>
        <section class="panel assistant-thread" aria-label="Study assistant conversation">
          <header class="thread-header"><div><h2 class="panel-title">${escapeHTML(active?.title || "New conversation")}</h2><p class="panel-subtitle">Local guidance · uses your account workspace data</p></div><span class="preview-pill">Preview</span></header>
          <div class="chat-messages" data-chat-scroll aria-live="polite" aria-busy="${loading}">${renderMessages(active?.messages || [], loading, error)}</div>
          <div class="prompt-section"><div class="suggestion-label">Try asking</div><div class="prompt-list">${suggestions.map((prompt) => `<button class="suggestion-prompt" data-action="send-chat-prompt" data-prompt="${escapeHTML(prompt)}" ${loading ? "disabled" : ""}>${escapeHTML(prompt)}${icon("chevron", 12)}</button>`).join("")}</div></div>
          <form class="chat-composer" data-form="chat"><textarea class="field-control chat-input" name="message" data-chat-input rows="1" maxlength="1000" placeholder="Ask about your coursework, schedule, or progress..." aria-label="Message the study assistant" ${loading ? "disabled" : ""} required></textarea><button class="button button-primary" type="submit" aria-label="Send message" ${loading ? "disabled" : ""}>${icon("send", 15)}<span>Send</span></button></form>
          <p class="chat-disclaimer">Replies use local guidance and your account data. AI service integration is not part of Phase 2.</p>
        </section>
      </section>
    </main>`;
  }

  window.StudyMateChatUI = { render, suggestions };
})();
