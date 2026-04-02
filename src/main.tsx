import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyFavicon } from "./lib/siteSettings";
import { generateCSRFToken } from "./lib/security";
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
      // ignore storage access issues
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

// All pre-render initialization wrapped in try-catch so app always boots
try { setupChunkLoadRecovery(); } catch (e) { console.warn("Chunk recovery setup failed:", e); }
try { applyFavicon(); } catch (e) { console.warn("Favicon init failed:", e); }
try { initTheme(); } catch (e) { console.warn("Theme init failed:", e); }
try { generateCSRFToken(); } catch (e) { console.warn("CSRF init failed:", e); }

// NOTE: CSP is handled via .htaccess HTTP header — do NOT inject CSP meta tag

createRoot(document.getElementById("root")!).render(<App />);
