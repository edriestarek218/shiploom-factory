// ShipLoom's own layer on top of Fusion's dashboard: a short menu, and what is waiting for you above the board.
(() => {
  const STEPS = ["Spec", "Plan", "Code", "Test", "Review", "Ship"];
  const root = document.documentElement;

  const store = (key) => { try { return JSON.parse(localStorage.getItem(key))?.data; } catch { return undefined; } };
  const project = () => store("kb-dashboard-current-project-cache");

  async function api(path, method = "GET", body) {
    const token = localStorage.getItem("fn.authToken");
    const headers = { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) };
    const query = project() ? `?projectId=${encodeURIComponent(project())}` : "";
    const response = await fetch(`/api${path}${query}`, { method, headers, body: body && JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `The server answered ${response.status}`);
    return data;
  }

  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  }

  // The names are the step ids in blueprint/build_blueprint.py; other workflows fall back to the task's column.
  function stepOf(task) {
    const id = task.workflowIrPinNodeId ?? "";
    if (["triage", "todo"].includes(task.column)) return 0;
    if (/remediation|execute|your-changes/.test(id)) return 2;
    if (/approve-ship|completion|merge/.test(id) || task.column === "in-review") return 5;
    if (/plan-re/.test(id)) return 0;
    if (/plan/.test(id)) return 1;
    if (/review/.test(id)) return 4;
    if (/verify|test/.test(id)) return 3;
    return 2;
  }

  const isWaiting = (task) => ["awaiting-user-input", "awaiting-approval", "failed"].includes(task.status);

  function questionOf(task) {
    if (task.status === "failed") return "This task stopped with an error. Open it to see why.";
    if (task.status === "awaiting-approval") return "The spec is ready. Open it to read it, then approve.";
    return task.pausedReason?.replace(/^workflow-input:[^:]*:\s*/, "") || "The agent has a question for you.";
  }

  function answerForm(task) {
    if (task.status === "failed") return null;
    const spec = task.status === "awaiting-approval";
    const error = el("p", { className: "sl-error", role: "alert" });
    const input = el("input", { placeholder: "Write what to change…", ariaLabel: `Your answer for ${task.id}` });
    const change = el("button", { type: "submit", textContent: "Send" });
    const approve = el("button", { type: "button", className: "sl-approve", textContent: "Approve" });
    const form = el("form", { className: "sl-answer" }, !spec && input, !spec && change,
      (spec || /approve/i.test(questionOf(task))) && approve);

    async function send(text) {
      const controls = [input, change, approve];
      controls.forEach((control) => (control.disabled = true));
      error.textContent = "";
      try {
        if (spec) await api(`/tasks/${task.id}/approve-plan`, "POST", {});
        else {
          await api(`/tasks/${task.id}/steer`, "POST", { text });
          await api(`/tasks/${task.id}/unpause`, "POST", {});
        }
        input.value = "";
        await refresh();
      } catch (problem) {
        error.textContent = `Not sent: ${problem.message}`;
        controls.forEach((control) => (control.disabled = false));
      }
    }
    form.onsubmit = (event) => { event.preventDefault(); if (input.value.trim()) send(input.value.trim()); };
    approve.onclick = () => send("Approve");
    const box = document.createDocumentFragment();
    box.append(form, error);
    return box;
  }

  function taskRow(task) {
    const now = stepOf(task);
    const steps = el("ol", { className: "sl-steps", ariaLabel: "Steps" });
    STEPS.forEach((name, index) => {
      const step = el("li", { textContent: name, className: index < now ? "sl-done" : "" });
      if (index === now) step.setAttribute("aria-current", "step");
      steps.append(step);
    });
    const link = `/?task=${encodeURIComponent(task.id)}&project=${encodeURIComponent(project() ?? "")}`;
    return el("div", { className: `sl-task ${isWaiting(task) ? "sl-task--waiting" : ""}` },
      el("div", {}, el("a", { className: "sl-title", href: link, textContent: `${task.title || task.description} ›` }),
        isWaiting(task) && el("p", { textContent: questionOf(task) })),
      steps, isWaiting(task) && answerForm(task));
  }

  const panel = el("section", { className: "sl-panel", ariaLabel: "Waiting for you" });
  let shown;

  async function refresh() {
    if (document.hidden || !panel.isConnected) return;
    const answer = await api("/tasks");
    const tasks = (Array.isArray(answer) ? answer : answer.tasks).filter((task) => !["done", "archived"].includes(task.column));
    const state = JSON.stringify([project(), tasks.map((task) => [task.id, task.title, task.status, task.pausedReason, stepOf(task)])]);
    // Never redraw over an answer that is being written.
    if (state === shown || [...panel.querySelectorAll("input")].some((input) => input.value)) return;
    shown = state;
    const waiting = tasks.filter(isWaiting);
    const working = tasks.filter((task) => !isWaiting(task));
    panel.replaceChildren(...[
      el("h2", { textContent: `Waiting for you (${waiting.length})` }),
      ...(waiting.length ? waiting.map(taskRow) : [el("p", { textContent: "Nothing. You will see it here when a task needs your answer." })]),
      working.length && el("h2", { textContent: `In progress (${working.length})` }),
      ...working.map(taskRow),
    ].filter(Boolean));
  }

  const more = el("button", { type: "button", className: "left-sidebar-nav__item sl-more" },
    el("span", { className: "left-sidebar-nav__icon-wrap", textContent: "⋯", ariaHidden: "true" }),
    el("span", { className: "left-sidebar-nav__label" }));
  function setMore(open) {
    root.dataset.shiploom = open ? "more" : "less";
    more.ariaExpanded = String(open);
    more.ariaLabel = more.title = more.lastChild.textContent = open ? "Less" : "More";
  }
  more.onclick = () => setMore(root.dataset.shiploom === "less");

  // Fusion draws its pages again when you move between them, so put our parts back whenever they are missing.
  function place() {
    const menu = document.querySelector(".left-sidebar-nav__section");
    if (menu && more.parentNode !== menu) {
      menu.append(more);
      setMore(root.dataset.shiploom === "more");
      const activity = menu.querySelector('[data-testid="sidebar-nav-command-center"]');
      const label = activity?.querySelector(".left-sidebar-nav__label");
      if (label) activity.title = activity.ariaLabel = label.textContent = "Activity";
    }
    const board = document.querySelector(".board-workflow-view");
    if (board && panel.parentNode !== board) {
      board.prepend(panel);
      update();
    }
  }
  const update = () => refresh().catch((problem) => console.warn("ShipLoom: could not read the tasks.", problem));

  // First start only: dark, blue and larger text instead of Fusion's own default. Settings can change it later.
  async function firstLook() {
    if (localStorage.getItem("shiploom-look")) return;
    const settings = await api("/settings/global");
    if (settings.colorTheme === "shadcn-ember") {
      await api("/settings/global", "PUT", { themeMode: "dark", colorTheme: "shadcn-blue", dashboardFontScalePct: 110 });
      localStorage.setItem("shiploom-look", "1");
      location.reload();
    }
    localStorage.setItem("shiploom-look", "1");
  }

  new MutationObserver(place).observe(document.getElementById("root"), { childList: true, subtree: true });
  place();
  setInterval(update, 5000);
  document.addEventListener("visibilitychange", update);
  firstLook().catch((problem) => console.warn("ShipLoom: could not set the first look.", problem));
})();
