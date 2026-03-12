import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyFavicon } from "./lib/siteSettings";

function setupChunkLoadRecovery() {
  let hasReloaded = false;
  const reloadOnce = () => {
    if (hasReloaded) return;
    hasReloaded = true;
    window.location.reload();
  };

  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    reloadOnce();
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
      reloadOnce();
    }
  });
}

// Apply custom favicon if set
applyFavicon();
setupChunkLoadRecovery();

createRoot(document.getElementById("root")!).render(<App />);
