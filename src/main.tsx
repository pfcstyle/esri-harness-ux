import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "../styles.css";
import "./styles/features.css";

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root application element");

createRoot(container).render(<App />);
