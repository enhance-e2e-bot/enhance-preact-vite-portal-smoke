import { h, render } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { createPortal } from "preact/compat";
import { copy as initialCopy } from "./copy.js";
import "./style.css";

const BACKEND_URL = "http://localhost:8096";

let activeCopy = initialCopy;
const portalRoot = document.createElement("div");
portalRoot.id = "preact-portal-root";
document.body.appendChild(portalRoot);

class LedgerStatus extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      const label = document.createElement("p");
      label.id = "preact-shadow-target";
      label.textContent = "open shadow status mirrors backend data";
      root.append(label);
    }
  }
}
customElements.define("ledger-status-card", LedgerStatus);

function navigate(path) {
  history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function useRoute() {
  const [route, setRoute] = useState(() => window.location.pathname + window.location.search + window.location.hash);
  useEffect(() => {
    const onChange = () => setRoute(window.location.pathname + window.location.search + window.location.hash);
    window.addEventListener("popstate", onChange);
    return () => window.removeEventListener("popstate", onChange);
  }, []);
  return route;
}

function useBackendSignals() {
  const [ledger, setLedger] = useState("loading backend ledger");
  const [eventText, setEventText] = useState("waiting for backend event stream");
  const [socketText, setSocketText] = useState("waiting for backend websocket");

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/ledger`)
      .then((response) => response.json())
      .then((data) => setLedger(data.account));

    const events = new EventSource(`${BACKEND_URL}/events`);
    events.onmessage = (event) => {
      setEventText(JSON.parse(event.data).message);
    };

    const socket = new WebSocket(`${BACKEND_URL.replace("http", "ws")}/socket`);
    socket.onmessage = (event) => {
      setSocketText(JSON.parse(event.data).message);
    };

    return () => {
      events.close();
      socket.close();
    };
  }, []);

  return { ledger, eventText, socketText };
}

function PortalActions({ copy }) {
  return createPortal(
    h(
      "aside",
      { id: "portal-shell", "data-testid": "preact portal shell" },
      h("button", { id: "preact-portal-action", type: "button" }, copy.portal)
    ),
    portalRoot
  );
}

function Dashboard({ copy }) {
  const [focusValue, setFocusValue] = useState("");
  const [replacementClicks, setReplacementClicks] = useState(0);
  const { ledger, eventText, socketText } = useBackendSignals();
  const oauthReturn = useMemo(() => encodeURIComponent(`${window.location.origin}/auth/return`), []);
  const dynamicRef = useRef(null);

  return h(
    "main",
    { id: "preact-dashboard" },
    h("section", { class: "panel hero-panel" }, [
      h("p", { id: "preact-main-copy", key: "main" }, copy.main),
      h("button", { id: "preact-action", type: "button" }, copy.action),
      h("button", { id: "route-action", type: "button", onClick: () => navigate("/accounts/Zürich-São-Paulo-東京?view=portal#résumé") }, copy.routeLabel),
      h("a", { id: "oauth-start", href: `${BACKEND_URL}/oauth/start?returnTo=${oauthReturn}` }, "Start backend OAuth redirect")
    ]),
    h("section", { class: "panel backend-panel" }, [
      h("p", { id: "backend-ledger" }, ledger),
      h("p", { id: "backend-event-stream" }, eventText),
      h("p", { id: "backend-websocket" }, socketText),
      h("ledger-status-card", { id: "preact-shadow-host" })
    ]),
    h("section", { class: "panel focus-panel" }, [
      h("label", { for: "preact-focus-probe" }, copy.focusLabel),
      h("input", {
        id: "preact-focus-probe",
        value: focusValue,
        onInput: (event) => setFocusValue(event.currentTarget.value)
      }),
      h("p", { id: "preact-focus-result" }, focusValue ? `page input: ${focusValue}` : "page input waiting")
    ]),
    h("section", { class: "panel replacement-panel" }, [
      h(
        "button",
        {
          id: "preact-replacement-target",
          key: copy.replacementKey,
          ref: dynamicRef,
          type: "button",
          onClick: () => setReplacementClicks((value) => value + 1)
        },
        `${copy.replacement} · clicks ${replacementClicks}`
      )
    ]),
    h(PortalActions, { copy })
  );
}

function RoutePage({ copy }) {
  return h("main", { id: "preact-route-page" }, [
    h("section", { class: "panel hero-panel" }, [
      h("h1", { id: "preact-route-heading" }, "Accounts Zürich São Paulo 東京"),
      h("button", { id: "preact-route-return", type: "button", onClick: () => navigate("/") }, "Return dashboard"),
      h("button", { id: "preact-route-selected", type: "button" }, copy.routeLabel)
    ]),
    h(PortalActions, { copy })
  ]);
}

function AuthReturn() {
  return h("main", { id: "preact-auth-return" }, [
    h("section", { class: "panel hero-panel" }, [
      h("h1", { id: "preact-auth-result" }, "Backend OAuth redirect returned"),
      h("p", { id: "preact-auth-safe-state" }, "safe route state rendered without credential values"),
      h("button", { id: "preact-auth-action", type: "button", onClick: () => navigate("/") }, "Back to dashboard")
    ])
  ]);
}

function App({ copy }) {
  const route = useRoute();
  if (route.startsWith("/auth/return")) {
    return h(AuthReturn);
  }
  if (route.startsWith("/accounts/")) {
    return h(RoutePage, { copy });
  }
  return h(Dashboard, { copy });
}

function renderApp(copy) {
  activeCopy = copy;
  render(h(App, { copy: activeCopy }), document.getElementById("app"));
}

renderApp(activeCopy);

if (import.meta.hot) {
  import.meta.hot.accept("./copy.js", (module) => {
    renderApp(module.copy);
  });
}
