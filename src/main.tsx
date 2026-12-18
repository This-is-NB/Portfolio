import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/global.css";

const rootElement = document.querySelector("#app");
const startupReloadKey = "portfolio-startup-reload-v1";

if (!(rootElement instanceof HTMLElement)) {
  throw new Error('The application root element "#app" was not found.');
}

if (sessionStorage.getItem(startupReloadKey) !== "done") {
  sessionStorage.setItem(startupReloadKey, "done");
  window.location.reload();
} else {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
