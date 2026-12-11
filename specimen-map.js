function projectWesternNorthAmerica([lon, lat]) {
  return [(lon + 130) * 100 / 45, (59 - lat) * 100 / 30];
}

export function mountSpecimenMap(sites, project = projectWesternNorthAmerica) {
  const controls = document.querySelector("#map-controls");
  const markers = document.querySelector("#map-markers");
  const leaders = document.querySelector("#map-leaders");
  const detail = document.querySelector("#map-detail");
  const buttons = [];
  const dots = [];

  function select(index) {
    const site = sites[index];
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    dots.forEach((marker, i) => marker.classList.toggle("selected", i === index));
    const location = document.createElement("span");
    const title = document.createElement("h3");
    const context = document.createElement("p");
    const description = document.createElement("p");
    const source = document.createElement("a");
    location.className = "eyebrow";
    location.textContent = site.place;
    title.textContent = site.specimen;
    context.className = "formation";
    context.textContent = site.formation;
    description.textContent = site.detail;
    [source.textContent, source.href] = site.source;
    detail.replaceChildren(location, title, context, description, source);
    if (site.related) {
      const paragraph = document.createElement("p");
      const link = document.createElement("a");
      [link.textContent, link.href] = site.related;
      paragraph.append(link);
      detail.append(paragraph);
    }
  }

  sites.forEach((site, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = site.short;
    button.setAttribute("aria-controls", detail.id);
    button.addEventListener("click", () => select(index));
    buttons.push(button);
    controls.append(button);

    const anchor = project(site.point, site);
    const [dx, dy] = site.offset || [0, 0];
    const x = anchor[0] + dx;
    const y = anchor[1] + dy;
    const marker = document.createElement("span");
    marker.className = "exhibit-marker";
    marker.textContent = String(index + 1);
    marker.title = site.specimen;
    marker.style.left = x + "%";
    marker.style.top = y + "%";
    marker.addEventListener("click", () => {
      select(index);
      button.focus({ preventScroll: true });
    });
    dots.push(marker);
    markers.append(marker);

    if (site.offset) {
      const leader = document.createElementNS("http://www.w3.org/2000/svg", "line");
      leader.setAttribute("x1", anchor[0]);
      leader.setAttribute("y1", anchor[1]);
      leader.setAttribute("x2", x);
      leader.setAttribute("y2", y);
      leaders.append(leader);
    }
  });

  document.querySelectorAll("[data-map-site]").forEach(link => {
    const index = sites.findIndex(site => site.key === link.dataset.mapSite);
    if (index !== -1) link.addEventListener("click", () => select(index));
  });

  select(0);
}
