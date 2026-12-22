import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/700-italic.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "./style.css";
import { initBackend } from "./shim.js";

async function main() {
  const login = document.getElementById("login");
  const shell = document.getElementById("shell");
  const btn = document.getElementById("google-btn");
  const err = document.getElementById("login-err");
  let started = false;

  const start = async () => {
    if (started) return;
    started = true;
    login.hidden = true;
    shell.hidden = false;
    await import("./app.js");
  };

  let backend;
  try {
    backend = await initBackend();
  } catch (e) {
    login.hidden = false;
    btn.disabled = true;
    err.textContent = String(e && e.message || "The app isn't set up yet.");
    return;
  }
  if (backend.user) { start(); return; }
  login.hidden = false;
  btn.addEventListener("click", async () => {
    btn.disabled = true; err.textContent = "";
    try { await backend.signIn(); start(); }
    catch (e) {
      const msg = String(e && (e.message || e.code) || "");
      err.textContent = /cancel|closed|popup/i.test(msg) ? "Sign-in was cancelled." : "Couldn't sign in. Details: " + msg.slice(0, 220) + (e && e.code && msg.indexOf(e.code) < 0 ? " (" + e.code + ")" : "");
      console.error(e);
    } finally { btn.disabled = false; }
  });
}
main();
