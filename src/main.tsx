import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyFavicon } from "./lib/siteSettings";
import { injectCSPMeta, generateCSRFToken } from "./lib/security";
import { initTheme } from "./lib/themeEngine";

function setupChunkLoadRecovery() {
  const RECOVERY_KEY = "imegamart_chunk_recovery_ts";

  const recover = () => {
    try {
      const now = Date.now();
      const lastRecovery = Number(sessionStorage.getItem(RECOVERY_KEY) || 0);
      const recoveredRecently = now - lastRecovery < 15000;

      if (recoveredRecently) {
        sessionStorage.removeItem(RECOVERY_KEY);
        window.location.replace("/");
        return;
      }

      sessionStorage.setItem(RECOVERY_KEY, String(now));
    } catch {
      // ignore storage access issues and continue with reload fallback
    }

    window.location.reload();
  };

  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    recover();
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    const message = typeof reason === "string" ? reason : reason?.message;

    if (
      typeof message === "string" &&
      (message.includes("Failed to fetch dynamically imported module") ||
        message.includes("Importing a module script failed"))
    ) {
      event.preventDefault();
      recover();
    }
  });
}

// Apply custom favicon and theme
applyFavicon();
initTheme();
setupChunkLoadRecovery();

// Security initialization
injectCSPMeta();
generateCSRFToken();

createRoot(document.getElementById("root")!).render(<App />);
