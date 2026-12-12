// home.js runs on index.html: playlist shelf, search, recently played and the request form.

const grid = document.querySelector("#grid");
const noResults = document.querySelector("#no-results");
const searchBox = document.querySelector("#search");
const form = document.querySelector("#request-form");
const formMessage = document.querySelector("#form-msg");
const spotifyStart = "https://open.spotify.com/playlist/";

// ---------- playlists

function renderPlaylists(playlists, term) {
  if (playlists.length === 0) {
    noResults.textContent = `No playlists match "${term}"`;
    noResults.hidden = false;
  } else {
    noResults.hidden = true;
  }

  grid.innerHTML = playlists.map(playlist => `
    <article class="playlist-card">
      <a class="card-link" href="playlist.html?id=${playlist.id}">
        <img src="${playlist.cover}" alt="" width="240" height="240" loading="lazy">
        <h3>${playlist.name}</h3>
      </a>
      <p class="meta">${playlist.tracks.length} songs · by ${playlist.owner}</p>
      <p class="stamp">Synced ${lastSync}</p>
      <button class="play card-play" type="button" data-id="${playlist.id}" aria-label="Play ${playlist.name}">${icon("play")}</button>
    </article>`).join("");
}

// one listener on the grid handles every card's play button
grid.addEventListener("click", event => {
  const button = event.target.closest(".card-play");
  if (!button) {
    return;
  }
  const playlist = library.find(item => item.id === button.dataset.id);
  playQueue(playlist.tracks, 0, playlist.id);
});

function matchesSearch(playlist, term) {
  if (playlist.name.toLowerCase().includes(term)) {
    return true;
  }
  return playlist.tracks.some(track =>
    track.title.toLowerCase().includes(term) || track.artist.toLowerCase().includes(term));
}

searchBox.addEventListener("input", () => {
  const typed = searchBox.value.trim();
  const term = typed.toLowerCase();
  const matches = library.filter(playlist => matchesSearch(playlist, term));
  renderPlaylists(matches, typed);
});

// ---------- recently played

function renderRecent() {
  const list = document.querySelector("#recent");
  const recent = loadData("tv-recent", []);
  const items = [];

  recent.forEach(item => {
    const song = findSong(item.song);
    if (!song) {
      return;
    }
    const playlist = library.find(p => p.id === item.playlist);
    let title = song.title;
    if (playlist) {
      title = `<a href="playlist.html?id=${playlist.id}">${song.title}</a>`;
    }
    let className = "";
    if (song.id === currentTrackId()) {
      className = "active";
    }
    items.push(`
      <li class="${className}">
        <span class="song">${title}</span>
        <span class="artist">${song.artist}</span>
        <span class="time">${formatTime(song.duration)}</span>
      </li>`);
  });

  if (items.length === 0) {
    list.innerHTML = `<li class="empty">Nothing yet. Play a song and it will show up here.</li>`;
  } else {
    list.innerHTML = items.join("");
  }
}

// player.js calls this whenever a new song starts
function onTrackChange() {
  renderRecent();
}

// ---------- playlist requests

function renderRequests() {
  const table = document.querySelector("#requests");
  const requests = loadData("tv-requests", []);

  if (requests.length === 0) {
    table.innerHTML = `<tr><td colspan="4" class="empty">No requests yet</td></tr>`;
    return;
  }

  // requests come from what people typed, so escape them before showing them
  table.innerHTML = requests.map(request => `
    <tr>
      <td><a href="${escapeHtml(request.link)}" rel="noopener">${escapeHtml(request.playlist)}</a></td>
      <td>${escapeHtml(request.name)}</td>
      <td class="time">${escapeHtml(request.date)}</td>
      <td>${escapeHtml(request.status)}</td>
    </tr>`).join("");
}

function showFormMessage(text, ok) {
  formMessage.textContent = text;
  formMessage.classList.toggle("ok", ok);
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const fields = [form.elements.name, form.elements.playlist, form.elements.link];
  fields.forEach(field => field.removeAttribute("aria-invalid"));

  const emptyFields = fields.filter(field => field.value.trim() === "");
  if (emptyFields.length > 0) {
    emptyFields.forEach(field => field.setAttribute("aria-invalid", "true"));
    showFormMessage("Fill in every field", false);
    return;
  }

  const link = form.elements.link.value.trim();
  if (!link.startsWith(spotifyStart)) {
    form.elements.link.setAttribute("aria-invalid", "true");
    showFormMessage(`That doesn't look like a Spotify playlist link. It should start with ${spotifyStart}`, false);
    return;
  }

  const request = {
    name: form.elements.name.value,
    playlist: form.elements.playlist.value.trim(),
    link: link,
    date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    status: "Queued"
  };
  const requests = loadData("tv-requests", []);
  requests.push(request);
  saveData("tv-requests", requests);

  renderRequests();
  showFormMessage(`"${request.playlist}" is queued for tonight's sync`, true);
  form.reset();
});

// ---------- start

team.forEach(member => {
  form.elements.name.insertAdjacentHTML("beforeend", `<option>${member}</option>`);
});

renderPlaylists(library, "");
renderRecent();
renderRequests();
