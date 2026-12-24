(() => {
  const client = window.StudyMateSupabase;

  async function sendMessage({ message, sessionId }) {
    const prompt = String(message || "").trim();
    if (!prompt) throw new Error("Enter a message before sending.");
    if (!sessionId) throw new Error("Start a conversation before sending a message.");

    const { data, error } = await client.functions.invoke("study-assistant", {
      body: { sessionId, message: prompt },
    });
    if (error) {
      let detail = "";
      try {
        detail = (await error.context?.clone?.().json())?.error || "";
      } catch {
        // The Edge Function may not have returned a JSON error response.
      }
      throw new Error(detail || "The study assistant could not reach its AI service. Please retry shortly.");
    }
    if (typeof data?.reply !== "string" || !data.reply.trim()) {
      throw new Error("The assistant returned an invalid response. Please try again.");
    }
    return { text: data.reply.trim() };
  }

  window.StudyMateChatService = { sendMessage };
})();
