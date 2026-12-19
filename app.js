"use strict";

/* Owner-only publishing is enforced by GitHub, not by a password in this file.
   Visitors have no upload endpoint. Only the signed-in repository owner can
   add a video file / edit videos.json and publish it. */
const CONFIG = {
  owner: "sishantG660",
  repo: "pvideos",
  branch: "main"
};
const REPO_URL = `https://github.com/${CONFIG.owner}/${CONFIG.repo}`;

const FALLBACK = {
  channel: { name: "PVideos", owner: "Siahant", handle: "@PVideos", tagline: "One creator uploads. Everyone can watch." },
  videos: []
};

const state = {
  data: FALLBACK,
  query: "",
  category: "All",
  sort: "newest",
  savedOnly: false
};

const app = document.getElementById("app");
const toastEl = document.getElementById("toast");

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  window.clearTimeout(toast._timer);
  toast._timer = window.setTimeout(() => toastEl.classList.remove("show"), 3200);
}

function youtubeId(value) {
  const text = String(value || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  try {
    const url = new URL(text);
    if (url.hostname.includes("youtu.be")) return url.pathname.slice(1, 12);
    if (url.pathname.startsWith("/shorts/") || url.pathname.startsWith("/embed/")) {
      return url.pathname.split("/")[2] || "";
    }
    return url.searchParams.get("v") || "";
  } catch {
    return "";
  }
}

function posterFor(video) {
  if (video.poster) return video.poster;
  if (video.type === "youtube") {
    const id = youtubeId(video.src);
    if (id) return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  }
  return "";
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value || "";
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function readSet(key) {
  try { return new Set(JSON.parse(localStorage.getItem(key) || "[]")); }
  catch { return new Set(); }
}
function writeSet(key, set) {
  localStorage.setItem(key, JSON.stringify([...set]));
}
const liked = readSet("pvideos:liked");
const saved = readSet("pvideos:saved");

function categories() {
  return ["All", ...new Set(state.data.videos.map((v) => v.category).filter(Boolean))];
}

function visibleVideos() {
  const q = state.query.trim().toLowerCase();
  let list = state.data.videos.filter((video) => {
    const inCategory = state.category === "All" || video.category === state.category;
    const inSaved = !state.savedOnly || saved.has(video.id);
    const haystack = [video.title, video.description, video.category, ...(video.tags || [])].join(" ").toLowerCase();
    return inCategory && inSaved && (!q || haystack.includes(q));
  });
  list = [...list].sort((a, b) => {
    if (state.sort === "oldest") return String(a.date).localeCompare(String(b.date));
    if (state.sort === "title") return String(a.title).localeCompare(String(b.title));
    return String(b.date).localeCompare(String(a.date));
  });
  return list;
}

function thumb(video) {
  const poster = posterFor(video);
  return `<a class="thumb" href="#/watch/${encodeURIComponent(video.id)}" aria-label="Watch ${esc(video.title)}">
    ${poster
      ? `<img src="${esc(poster)}" alt="" loading="lazy">`
      : `<span class="thumb-fallback"><span><span aria-hidden="true">▶</span><b>${esc(video.title)}</b></span></span>`}
    ${video.demo ? `<span class="demo-badge">DEMO</span>` : ""}
    ${video.duration ? `<span class="duration">${esc(video.duration)}</span>` : ""}
  </a>`;
}

function card(video) {
  return `<article class="card">
    ${thumb(video)}
    <div class="card-body">
      <span class="card-avatar" aria-hidden="true">P</span>
      <div>
        <h3><a href="#/watch/${encodeURIComponent(video.id)}">${esc(video.title)}</a></h3>
        <div class="meta">${esc(state.data.channel.owner)} · ${esc(video.category || "Video")}<br>${esc(formatDate(video.date))}</div>
      </div>
    </div>
  </article>`;
}

function renderHome() {
  document.title = "PVideos — Watch";
  const videos = visibleVideos();
  app.innerHTML = `
    <section class="hero">
      <span class="pill">One creator · View-only for everyone else</span>
      <h1>${esc(state.data.channel.name)}</h1>
      <p>${esc(state.data.channel.tagline)} Browse and watch freely — publishing is locked to the channel owner’s GitHub account, so visitors cannot upload.</p>
    </section>
    <div class="chips" role="list" aria-label="Categories">
      ${categories().map((cat) => `<button class="chip ${cat === state.category ? "active" : ""}" data-category="${esc(cat)}">${esc(cat)}</button>`).join("")}
      <button class="chip ${state.savedOnly ? "active" : ""}" data-saved-toggle>Saved</button>
    </div>
    <div class="toolbar">
      <span>${videos.length} video${videos.length === 1 ? "" : "s"}${state.query ? ` for “${esc(state.query)}”` : ""}</span>
      <label>Sort
        <select id="sortSelect" aria-label="Sort videos">
          <option value="newest" ${state.sort === "newest" ? "selected" : ""}>Newest first</option>
          <option value="oldest" ${state.sort === "oldest" ? "selected" : ""}>Oldest first</option>
          <option value="title" ${state.sort === "title" ? "selected" : ""}>Title A–Z</option>
        </select>
      </label>
    </div>
    ${videos.length
      ? `<section class="grid">${videos.map(card).join("")}</section>`
      : `<div class="empty"><h2>No videos found</h2><p>Try another search, or clear the Saved filter.</p></div>`}
  `;

  app.querySelectorAll("[data-category]").forEach((btn) => {
    btn.addEventListener("click", () => { state.category = btn.dataset.category; renderHome(); });
  });
  app.querySelector("[data-saved-toggle]").addEventListener("click", () => {
    state.savedOnly = !state.savedOnly; renderHome();
  });
  document.getElementById("sortSelect").addEventListener("change", (event) => {
    state.sort = event.target.value; renderHome();
  });
}

function player(video) {
  if (video.type === "youtube") {
    const id = youtubeId(video.src);
    return `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0" title="${esc(video.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
  }
  const poster = posterFor(video);
  return `<video controls playsinline preload="metadata" ${poster ? `poster="${esc(poster)}"` : ""} src="${esc(video.src)}">
    Your browser does not support HTML video.
  </video>`;
}

function renderWatch(id) {
  const video = state.data.videos.find((v) => v.id === id);
  if (!video) {
    app.innerHTML = `<div class="empty"><h1>Video not found</h1><p><a href="#/">← Back to all videos</a></p></div>`;
    return;
  }
  document.title = `${video.title} — PVideos`;
  const related = state.data.videos.filter((v) => v.id !== id).slice(0, 12);
  app.innerHTML = `
    <div class="watch">
      <section>
        <div class="player">${player(video)}</div>
        <h1>${esc(video.title)}</h1>
        <div class="channel-row">
          <span class="avatar" aria-hidden="true">P</span>
          <div class="who"><b>${esc(state.data.channel.owner)}</b><span>${esc(state.data.channel.handle)} · ${esc(video.category || "Video")}</span></div>
          <button class="action-btn ${liked.has(video.id) ? "on" : ""}" id="likeBtn" aria-pressed="${liked.has(video.id)}">👍 Like</button>
          <button class="action-btn ${saved.has(video.id) ? "on" : ""}" id="saveBtn" aria-pressed="${saved.has(video.id)}">▣ Save</button>
          <button class="action-btn" id="shareBtn">↗ Share</button>
        </div>
        <div class="description">
          <div class="meta">${esc(formatDate(video.date))}${video.duration ? ` · ${esc(video.duration)}` : ""}${video.demo ? " · Demo video" : ""}</div>
          ${esc(video.description || "No description yet.")}
        </div>
      </section>
      <aside class="related">
        <h2>Up next</h2>
        <div class="related-list">
          ${related.length ? related.map((v) => `
            <article class="related-card">
              ${thumb(v)}
              <div>
                <h3><a href="#/watch/${encodeURIComponent(v.id)}">${esc(v.title)}</a></h3>
                <div class="meta">${esc(state.data.channel.owner)}<br>${esc(formatDate(v.date))}</div>
              </div>
            </article>`).join("") : `<p class="meta">No other videos yet.</p>`}
        </div>
      </aside>
    </div>`;

  document.getElementById("likeBtn").addEventListener("click", (event) => {
    liked.has(video.id) ? liked.delete(video.id) : liked.add(video.id);
    writeSet("pvideos:liked", liked);
    event.currentTarget.classList.toggle("on", liked.has(video.id));
    event.currentTarget.setAttribute("aria-pressed", String(liked.has(video.id)));
  });
  document.getElementById("saveBtn").addEventListener("click", (event) => {
    saved.has(video.id) ? saved.delete(video.id) : saved.add(video.id);
    writeSet("pvideos:saved", saved);
    event.currentTarget.classList.toggle("on", saved.has(video.id));
    event.currentTarget.setAttribute("aria-pressed", String(saved.has(video.id)));
    toast(saved.has(video.id) ? "Saved on this device" : "Removed from Saved");
  });
  document.getElementById("shareBtn").addEventListener("click", async () => {
    const url = `${location.origin}${location.pathname}#/watch/${encodeURIComponent(video.id)}`;
    try {
      if (navigator.share) await navigator.share({ title: video.title, url });
      else { await navigator.clipboard.writeText(url); toast("Link copied"); }
    } catch { /* user cancelled sharing */ }
  });
  window.scrollTo({ top: 0 });
}

function slugify(text) {
  return String(text || "video").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70) || "video";
}

function renderStudio() {
  document.title = "Owner studio — PVideos";
  const today = new Date().toISOString().slice(0, 10);
  app.innerHTML = `
    <section class="studio">
      <span class="pill" style="display:inline-block;padding:5px 10px;border-radius:999px;background:#272727;font-size:12px;font-weight:700;letter-spacing:.06em">OWNER ONLY</span>
      <h1>Owner studio</h1>
      <p class="lead">This page does not accept uploads from visitors. Publishing happens through your GitHub account, which is the real lock: only the signed-in owner of <b>${esc(CONFIG.owner)}/${esc(CONFIG.repo)}</b> can add files or change the video list. Everyone else can only watch.</p>

      <div class="lock-card">
        <h2>Publish a video in 3 steps</h2>
        <div class="steps">
          <div class="step"><b>1</b><strong>Add the video</strong><br>For a small MP4/WebM, upload it into the <code>videos</code> folder on GitHub. For a large video, upload it to your own YouTube channel and use its link in step 2 instead.</div>
          <div class="step"><b>2</b><strong>Describe it below</strong><br>Fill in the form. It builds an updated <code>videos.json</code> for you to download — no coding needed.</div>
          <div class="step"><b>3</b><strong>Replace videos.json</strong><br>Upload the downloaded <code>videos.json</code> to the repository root, replacing the old one. GitHub Pages republishes the site automatically.</div>
        </div>
        <p>
          <a class="btn red" target="_blank" rel="noopener" href="${REPO_URL}/upload/${CONFIG.branch}/videos">1 · Upload video file on GitHub</a>
          <a class="btn secondary" target="_blank" rel="noopener" href="${REPO_URL}/upload/${CONFIG.branch}">3 · Upload updated videos.json</a>
          <a class="btn secondary" target="_blank" rel="noopener" href="${REPO_URL}">Open repository</a>
        </p>
        <div class="warning"><strong>Size guide:</strong> GitHub browser uploads are limited to 25 MiB per file, GitHub blocks files over 100 MiB, and a published Pages site may be no larger than 1 GB. Keep repo videos short/small, and use a YouTube link for anything large — viewers still watch it here.</div>
      </div>

      <form class="form-card" id="publishForm">
        <h2>2 · Describe your video</h2>
        <div class="form-grid">
          <div class="field full"><label for="fTitle">Title *</label><input id="fTitle" required placeholder="My first video"></div>
          <div class="field">
            <label for="fType">Video source</label>
            <select id="fType">
              <option value="file">File in this repo (videos/…)</option>
              <option value="youtube">YouTube link (best for large videos)</option>
              <option value="url">Direct MP4/WebM web address</option>
            </select>
          </div>
          <div class="field">
            <label for="fSrc">File name or link *</label>
            <input id="fSrc" required placeholder="my-first-video.mp4">
            <small id="srcHelp">Just the file name you uploaded into the videos folder.</small>
          </div>
          <div class="field"><label for="fCategory">Category</label><input id="fCategory" placeholder="Vlog" value="Videos"></div>
          <div class="field"><label for="fDuration">Duration</label><input id="fDuration" placeholder="3:24"></div>
          <div class="field"><label for="fDate">Date</label><input id="fDate" type="date" value="${today}"></div>
          <div class="field"><label for="fPoster">Thumbnail image address (optional)</label><input id="fPoster" placeholder="https://…/thumbnail.jpg"></div>
          <div class="field full"><label for="fTags">Tags (comma separated)</label><input id="fTags" placeholder="travel, nepal, vlog"></div>
          <div class="field full"><label for="fDescription">Description</label><textarea id="fDescription" rows="4" placeholder="Tell viewers about this video…"></textarea></div>
        </div>
        <p>
          <button class="btn" type="submit">Build updated videos.json</button>
          <button class="btn secondary" type="button" id="copyEntry" disabled>Copy entry only</button>
          <button class="btn secondary" type="button" id="downloadJson" disabled>Download videos.json</button>
        </p>
        <label for="output" style="font-weight:700">Result</label>
        <textarea class="output" id="output" readonly placeholder="Your updated videos.json will appear here."></textarea>
        <p class="meta">After downloading, use the “Upload updated videos.json” button above and replace the existing file. To remove the demo videos, delete their entries from videos.json — or ask Muse to do it.</p>
      </form>
    </section>`;

  const typeEl = document.getElementById("fType");
  const srcEl = document.getElementById("fSrc");
  const helpEl = document.getElementById("srcHelp");
  const outputEl = document.getElementById("output");
  const copyBtn = document.getElementById("copyEntry");
  const downloadBtn = document.getElementById("downloadJson");
  let latestEntry = null;
  let latestJson = "";

  typeEl.addEventListener("change", () => {
    if (typeEl.value === "youtube") {
      srcEl.placeholder = "https://www.youtube.com/watch?v=…";
      helpEl.textContent = "Paste the link to a video on your own YouTube channel. Only you can upload there; viewers watch it here.";
    } else if (typeEl.value === "url") {
      srcEl.placeholder = "https://…/video.mp4";
      helpEl.textContent = "A direct link to an MP4/WebM file that allows playback.";
    } else {
      srcEl.placeholder = "my-first-video.mp4";
      helpEl.textContent = "Just the file name you uploaded into the videos folder.";
    }
  });

  document.getElementById("publishForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const title = document.getElementById("fTitle").value.trim();
    const type = typeEl.value;
    let src = srcEl.value.trim();
    if (type === "file" && !src.startsWith("videos/") && !/^https?:\/\//.test(src)) {
      src = `videos/${src.replace(/^\.?\//, "")}`;
    }
    if (type === "youtube" && !youtubeId(src)) {
      toast("That does not look like a YouTube link");
      return;
    }
    const baseId = slugify(title);
    let id = baseId;
    let n = 2;
    while (state.data.videos.some((v) => v.id === id)) id = `${baseId}-${n++}`;

    latestEntry = {
      id,
      title,
      description: document.getElementById("fDescription").value.trim(),
      category: document.getElementById("fCategory").value.trim() || "Videos",
      date: document.getElementById("fDate").value || today,
      duration: document.getElementById("fDuration").value.trim(),
      type,
      src,
      poster: document.getElementById("fPoster").value.trim(),
      tags: document.getElementById("fTags").value.split(",").map((t) => t.trim()).filter(Boolean)
    };
    const updated = { channel: state.data.channel, videos: [latestEntry, ...state.data.videos] };
    latestJson = JSON.stringify(updated, null, 2);
    outputEl.value = latestJson;
    copyBtn.disabled = false;
    downloadBtn.disabled = false;
    toast("Built — now download videos.json and upload it to GitHub");
  });

  copyBtn.addEventListener("click", async () => {
    if (!latestEntry) return;
    await navigator.clipboard.writeText(JSON.stringify(latestEntry, null, 2));
    toast("Video entry copied");
  });
  downloadBtn.addEventListener("click", () => {
    if (!latestJson) return;
    const blob = new Blob([latestJson], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "videos.json";
    link.click();
    URL.revokeObjectURL(link.href);
    toast("videos.json downloaded — upload it to the repo root");
  });
  window.scrollTo({ top: 0 });
}

function route() {
  const hash = location.hash || "#/";
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.remove("active"));
  if (hash.startsWith("#/watch/")) {
    renderWatch(decodeURIComponent(hash.slice("#/watch/".length)));
  } else if (hash.startsWith("#/studio")) {
    document.querySelector('[data-nav="studio"]')?.classList.add("active");
    renderStudio();
  } else {
    document.querySelector('[data-nav="home"]')?.classList.add("active");
    renderHome();
  }
}

document.getElementById("searchForm").addEventListener("submit", (event) => {
  event.preventDefault();
  state.query = document.getElementById("searchInput").value;
  state.savedOnly = false;
  if (location.hash !== "#/" && location.hash !== "") location.hash = "#/";
  else renderHome();
});
document.getElementById("searchInput").addEventListener("input", (event) => {
  state.query = event.target.value;
  if (!location.hash.startsWith("#/watch") && !location.hash.startsWith("#/studio")) renderHome();
});
document.querySelectorAll('[data-nav="saved"], [data-mobile-saved]').forEach((el) => {
  el.addEventListener("click", () => { state.savedOnly = true; state.query = ""; });
});
document.querySelector('[data-nav="latest"]')?.addEventListener("click", () => {
  state.savedOnly = false; state.sort = "newest"; state.category = "All";
});
window.addEventListener("hashchange", route);

fetch("videos.json", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error(`videos.json ${response.status}`);
    return response.json();
  })
  .then((data) => {
    state.data = {
      channel: { ...FALLBACK.channel, ...(data.channel || {}) },
      videos: Array.isArray(data.videos) ? data.videos : []
    };
  })
  .catch(() => { state.data = FALLBACK; })
  .finally(route);
