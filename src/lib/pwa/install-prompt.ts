/**
 * Keeps the browser's install prompt for later. Chrome and Edge fire
 * beforeinstallprompt once per page load, usually before anyone opens
 * settings, so it is caught as soon as the app loads and offered only when
 * the user asks. Safari never fires it.
 */
export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let saved: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

let listening = false;
export function listenForInstallPrompt(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    saved = event as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    saved = null;
    installed = true;
    emit();
  });
}

export function subscribeInstallPrompt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getInstallPrompt = () => saved;
export const wasJustInstalled = () => installed;

/** Shows the browser's install dialog. Returns whether the user accepted. */
export async function promptInstall(): Promise<boolean> {
  const event = saved;
  if (!event) return false;
  saved = null;
  emit();
  await event.prompt();
  const { outcome } = await event.userChoice;
  return outcome === "accepted";
}
