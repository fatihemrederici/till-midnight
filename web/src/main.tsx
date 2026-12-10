import { createRoot } from "react-dom/client";
import { applyEffects } from "./data/effects";
import { App } from "./App";
import "./styles/index.css";

// Find the root box in index.html and draw the app there.
// No StrictMode: in development it runs effects twice, which would play every sound twice.
// Apply the effects setting before the first draw.
applyEffects();
createRoot(document.getElementById("root")!).render(<App />);
