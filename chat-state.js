(() => {
  const createId = () => `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  function createChatState(initialSessions = []) {
    const sessions = structuredClone(initialSessions);
    let activeId = sessions[0]?.id || null;

    function getActive() {
      return sessions.find((session) => session.id === activeId) || null;
    }

    function create() {
      const session = { id: createId(), title: "New chat", updatedAt: new Date().toISOString(), messages: [] };
      sessions.unshift(session);
      activeId = session.id;
      return session;
    }

    function select(id) {
      if (!sessions.some((session) => session.id === id)) return false;
      activeId = id;
      return true;
    }

    function get(id) {
      return sessions.find((session) => session.id === id) || null;
    }

    function append(role, text, sessionId = activeId) {
      let session = get(sessionId);
      if (!session && sessionId !== activeId) return null;
      if (!session) session = create();
      const message = { id: createId(), role, text, createdAt: new Date().toISOString() };
      session.messages.push(message);
      session.updatedAt = message.createdAt;
      if (role === "user" && session.title === "New chat") {
        session.title = text.length > 34 ? `${text.slice(0, 34).trimEnd()}…` : text;
      }
      sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return message;
    }

    function remove(id) {
      const index = sessions.findIndex((session) => session.id === id);
      if (index < 0) return false;
      sessions.splice(index, 1);
      if (activeId === id) activeId = sessions[0]?.id || null;
      return true;
    }

    function clear() {
      sessions.splice(0, sessions.length);
      activeId = null;
    }

    return { sessions, get activeId() { return activeId; }, getActive, get, create, select, append, remove, clear };
  }

  window.StudyMateChatState = { create: createChatState };
})();
