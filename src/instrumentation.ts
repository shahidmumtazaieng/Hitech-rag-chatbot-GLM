/**
 * Next.js Instrumentation Hook
 *
 * Previously started the Chat Engine mini-service as a child process.
 * Now the API route handles chat directly — no mini-service needed.
 */

export async function register() {
  // Chat is now handled directly in the API route via lazy-loaded chat-engine module
  console.log("[Instrumentation] Chat engine will be loaded on first API request");
}
