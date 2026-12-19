import { createRoot } from "react-dom/client";
import Portfolio from "../src/components/Portfolio";
import { initial, pathList } from "../src/data/site";
const root = createRoot(document.getElementById("root"));
function render() {
  if (location.hash === "#featured") {
    document.getElementById("featured")?.scrollIntoView();
    return;
  }
  const raw = location.hash.slice(1).split("?")[0];
  const path = pathList(initial).includes(raw) ? raw : "/";
  root.render(<Portfolio site={initial} path={path} />);
  window.scrollTo({ top: 0, behavior: "instant" });
}
window.addEventListener("hashchange", render);
render();
