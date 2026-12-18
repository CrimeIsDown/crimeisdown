type Citation = {
  index: string;
  id: string;
  system: string;
  tag: string;
  start: number;
  delayed: boolean;
};

type SavedSearch = {
  id: number;
  name: string;
  timeline?: Citation[];
  is_global: boolean;
};

function sourceLink(call: Citation) {
  const params = new URLSearchParams({
    [call.index + "[refinementList][talkgroup_tag][0]"]: call.tag,
    [call.index + "[range][start_time]"]: call.start + ":" + call.start,
  });
  return "/transcripts/search?" + params + "#hit-" + call.id;
}

export function mountTimeline(
  root: HTMLElement,
  accountId: number,
  write: (method: string, path: string, body: Citation) => Promise<Response>,
) {
  const selectionKey = "timeline-search-" + accountId;
  const panel = root.querySelector<HTMLElement>("[data-timeline]")!;
  const select = panel.querySelector("select")!;
  const list = panel.querySelector("ol")!;
  const status = panel.querySelector<HTMLElement>("[role=status]")!;
  let searches: SavedSearch[] = [];
  let busy = false;
  const selected = () =>
    searches.find((item) => String(item.id) === select.value);

  function render() {
    const current = selected();
    list.replaceChildren();
    root.toggleAttribute("data-timeline-active", Boolean(current));
    if (!current) {
      status.textContent = "Save a search above to start a private timeline.";
      return;
    }
    sessionStorage.setItem(selectionKey, select.value);
    const calls = current.timeline!;
    status.textContent = calls.length
      ? calls.length + " of 100 calls · oldest first"
      : "Add a call from the results below.";
    for (const call of calls) {
      const row = document.createElement("li");
      row.className = "mb-2";
      const time = new Date((call.start - (call.delayed ? 1800 : 0)) * 1000);
      const stamp = time.toLocaleString("en-US", {
        timeZone: "America/Chicago",
        timeZoneName: "short",
      });
      const label = document.createElement("div");
      label.textContent =
        stamp +
        (call.delayed ? " (30 min delay)" : "") +
        " · " +
        call.system +
        " / " +
        call.tag +
        " · Call " +
        call.id;
      const source = document.createElement("a");
      source.href = sourceLink(call);
      source.textContent = "Open transcript & check audio";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-sm btn-outline-danger ms-2";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove call " + call.id);
      remove.onclick = () => void edit("DELETE", call);
      row.append(label, source, remove);
      list.append(row);
    }
  }

  async function edit(method: string, call: Citation) {
    const current = selected();
    if (busy || !current) return;
    busy = select.disabled = true;
    status.textContent = "Saving…";
    try {
      const response = await write(
        method,
        "/api/savedSearches/" + current.id + "/timeline",
        call,
      );
      current.timeline = await response.json();
      render();
    } catch {
      status.textContent =
        "Could not update timeline. Check access and the 100-call limit, then reload.";
    } finally {
      busy = select.disabled = false;
    }
  }

  select.onchange = () => render();
  function linkedSearch() {
    return /^#timeline-(\d+)$/.exec(location.hash)?.[1];
  }
  window.addEventListener("hashchange", () => {
    const id = linkedSearch();
    if (id && searches.some((item) => String(item.id) === id)) {
      select.value = id;
      render();
    }
  });
  root.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
      "[data-cite]",
    );
    if (button) void edit("POST", JSON.parse(button.dataset.cite!));
  });
  return (items: SavedSearch[], preferred?: number) => {
    searches = items.filter((item) => Array.isArray(item.timeline));
    const previous = preferred
      ? String(preferred)
      : select.value || linkedSearch() || sessionStorage.getItem(selectionKey);
    panel.hidden = !searches.length && items.some((item) => !item.is_global);
    select.hidden = !searches.length;
    select.replaceChildren(
      ...searches.map((item) => new Option(item.name, String(item.id))),
    );
    if (previous && searches.some((item) => String(item.id) === previous))
      select.value = previous;
    render();
  };
}
