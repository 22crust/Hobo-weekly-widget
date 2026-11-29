import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { initContentFontSizeOnBoot } from "../shared/contentFontSize";

initContentFontSizeOnBoot();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
