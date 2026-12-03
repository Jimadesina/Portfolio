/*
  dev/agentation.js — local-only feedback toolbar (https://agentation.com)

  index.html loads this file only when the page is served from localhost, so
  visitors to the live site never download it. It mounts Agentation in the
  bottom-right corner: click it, click anything on the page, write a note, and
  copy the result to paste into your coding agent.

  React and Agentation come from esm.sh, pinned to one React version so the page
  only ever has a single copy of React. There is still no build step.

  Notes sync to the agentation-mcp server at ENDPOINT (run by Claude Code as an
  MCP server: `claude mcp add agentation -- npx -y agentation-mcp server`).
  Set ENDPOINT to "" to go back to copy-and-paste only.
*/
import { createElement } from "https://esm.sh/react@19.1.0";
import { createRoot } from "https://esm.sh/react-dom@19.1.0/client?deps=react@19.1.0";
import { Agentation } from "https://esm.sh/agentation@3.1.2?deps=react@19.1.0,react-dom@19.1.0";

const ENDPOINT = "http://localhost:4747"; // agentation-mcp server; "" to only copy notes

const host = document.createElement("div");
host.id = "agentation-root";
document.body.appendChild(host);

createRoot(host).render(
  createElement(Agentation, {
    appName: "Portfolio",
    ...(ENDPOINT ? { endpoint: ENDPOINT } : {})
  })
);
