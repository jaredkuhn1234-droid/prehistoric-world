const exhibit = document.querySelector(".marine-investigation");
const tabList = exhibit.querySelector("[data-hunt-tabs]");
const tabs = Array.from(tabList.querySelectorAll("a"));
const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
let activeTab;

function select(tab) {
  activeTab = tab;
  tabs.forEach((item, index) => {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;
    panels[index].hidden = !selected;
  });
}

function activate(tab) {
  if (activeTab === tab) return;
  if (location.hash !== tab.hash) history.pushState(null, "", tab.hash);
  select(tab);
}

function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function selectFromURL() {
  const linked = tabs.find(tab => tab.hash === location.hash);
  if (linked || !activeTab || location.hash === "#marine-fossil" || !location.hash) {
    select(linked || tabs[0]);
  }
  return linked;
}

tabList.setAttribute("role", "tablist");
tabList.setAttribute("aria-label", "Feeding evidence");
tabs.forEach((tab, index) => {
  const panel = panels[index];
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.tabIndex = 0;
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  tab.addEventListener("click", event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    activate(tab);
  });
  tab.addEventListener("keydown", event => {
    const destinations = {
      ArrowLeft: tabs[(index + tabs.length - 1) % tabs.length],
      ArrowRight: tabs[(index + 1) % tabs.length],
      Home: tabs[0],
      End: tabs.at(-1),
    };
    const next = destinations[event.key];
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  });
});

for (const link of exhibit.querySelectorAll("[data-hunt-jump]")) {
  const index = tabs.findIndex(tab => tab.hash === link.hash);
  if (index === -1) continue;
  link.addEventListener("click", event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    activate(tabs[index]);
    panels[index].focus({ preventScroll: true });
    tabList.scrollIntoView({ block: "start", behavior: "instant" });
  });
}

addEventListener("hashchange", selectFromURL);
if (selectFromURL()) {
  addEventListener("load", () => {
    if (tabs.some(tab => tab.hash === location.hash)) {
      exhibit.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, { once: true });
}
tabList.hidden = false;

const verdictForm = exhibit.querySelector(".hunt-verdict-form");
const feedback = verdictForm.querySelector(".hunt-feedback");
const finding = exhibit.querySelector(".hunt-finding");
const responses = {
  certain: "A match between teeth and scars supports an identification. The study treats the attacker’s identity as an inference.",
  match: "Yes. The healing shows the urchin survived the injury. Tooth shape and spacing support the best match among the animals compared.",
  fatal: "Look again at the CT evidence. New skeletal material grew around the scars, so the urchin was alive after the injury.",
};

verdictForm.addEventListener("submit", event => {
  event.preventDefault();
  const verdict = new FormData(verdictForm).get("verdict");
  feedback.textContent = responses[verdict];
  if (verdict === "match") finding.open = true;
});
verdictForm.addEventListener("change", () => {
  feedback.textContent = "";
});
verdictForm.hidden = false;
