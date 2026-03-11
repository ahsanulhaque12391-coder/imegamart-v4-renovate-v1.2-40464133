import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyFavicon } from "./lib/siteSettings";

// Apply custom favicon if set
applyFavicon();

createRoot(document.getElementById("root")!).render(<App />);
