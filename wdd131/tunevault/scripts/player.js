// player.js is loaded on both pages.
// It saves data to localStorage, builds the player bar, and runs the menu and footer.

// ---------- saving data

function loadData(key, fallback) {
  let value;
  try {
    value = JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return fallback;
  }

  // only use saved data if it is the same kind of value as the fallback
  if (Array.isArray(fallback)) {
    if (Array.isArray(value)) {
      return value.filter(item => item !== null);
    }
    return fallback;
  }
  if (typeof value === typeof fallback) {
    return value;
  }
  return fallback;
}

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // storage is full or turned off, so the site just won't remember this
  }
}

// ---------- small helpers

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function icon(name) {
  return `<svg class="icon" aria-hidden="true"><use href="images/icons.svg#${name}"></use></svg>`;
}

// 65 seconds -> "1:05"
function formatTime(seconds) {
  if (!isFinite(seconds)) {
    return "0:00";
  }
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

// Fisher-Yates shuffle on a copy, so the playlist itself keeps its order
function shuffle(tracks) {
  const mixed = tracks.slice();
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = mixed[i];
    mixed[i] = mixed[j];
    mixed[j] = temp;
  }
  return mixed;
}

function isFavorite(id) {
  return loadData("tv-favorites", []).includes(id);
}

function toggleFavorite(id) {
  let favorites = loadData("tv-favorites", []);
  if (favorites.includes(id)) {
    favorites = favorites.filter(favorite => favorite !== id);
  } else {
    favorites.push(id);
  }
  saveData("tv-favorites", favorites);
  return favorites.includes(id);
}

// ---------- the player

const audio = new Audio();
let queue = [];
let currentIndex = 0;
let queuePlaylistId = "";
let draggingSeek = false;

let savedVolume = loadData("tv-volume", 0.8);
if (savedVolume < 0 || savedVolume > 1) {
  savedVolume = 0.8;
}
audio.volume = savedVolume;

document.body.insertAdjacentHTML("beforeend", `
  <section class="player" aria-label="Player">
    <div class="now">
      <img class="now-cover" src="images/tunevault-icon.svg" alt="" width="48" height="48">
      <div>
        <p class="now-title">Nothing playing</p>
        <p class="now-artist"></p>
      </div>
    </div>
    <div class="transport">
      <div class="buttons">
        <button class="ghost" id="prev" type="button" aria-label="Previous song" disabled>${icon("prev")}</button>
        <button class="play" id="toggle" type="button" aria-label="Play" disabled>${icon("play")}</button>
        <button class="ghost" id="next" type="button" aria-label="Next song" disabled>${icon("next")}</button>
      </div>
      <div class="progress">
        <span class="time" id="elapsed">0:00</span>
        <input id="seek" type="range" min="0" max="0" step="0.1" value="0" aria-label="Seek" disabled>
        <span class="time" id="length">0:00</span>
      </div>
    </div>
    <label class="volume">${icon("volume")}<span class="visually-hidden">Volume</span>
      <input id="volume" type="range" min="0" max="1" step="0.05" value="${audio.volume}">
    </label>
  </section>`);

const nowTitle = document.querySelector(".now-title");
const nowArtist = document.querySelector(".now-artist");
const nowCover = document.querySelector(".now-cover");
const toggleButton = document.querySelector("#toggle");
const seekBar = document.querySelector("#seek");
const elapsed = document.querySelector("#elapsed");
const durationLabel = document.querySelector("#length");

function playQueue(tracks, startIndex, playlistId) {
  queue = tracks;
  currentIndex = startIndex;
  queuePlaylistId = playlistId;

  document.querySelectorAll(".player button, #seek").forEach(control => {
    control.disabled = false;
  });
  loadTrack();
}

function loadTrack() {
  const track = queue[currentIndex];
  audio.src = track.file;
  audio.play().catch(() => {
    // the browser blocked autoplay; the play button still works
  });

  nowTitle.textContent = track.title;
  nowArtist.textContent = track.artist;
  const playlist = library.find(item => item.id === queuePlaylistId);
  if (playlist) {
    nowCover.src = playlist.cover;
  } else {
    nowCover.src = "images/tunevault-icon.svg";
  }

  saveRecent(track);

  // each page can define onTrackChange to highlight the song
  if (typeof onTrackChange === "function") {
    onTrackChange(track);
  }
}

// keep the last 5 songs, newest first, with no repeats
function saveRecent(track) {
  let recent = loadData("tv-recent", []);
  recent = recent.filter(item => item.song !== track.id);
  recent.unshift({ song: track.id, playlist: queuePlaylistId });
  saveData("tv-recent", recent.slice(0, 5));
}

function currentTrackId() {
  if (queue.length === 0) {
    return "";
  }
  return queue[currentIndex].id;
}

function changeTrack(amount) {
  currentIndex = currentIndex + amount;
  if (currentIndex >= queue.length) {
    currentIndex = 0;
  }
  if (currentIndex < 0) {
    currentIndex = queue.length - 1;
  }
  loadTrack();
}

function showPlaying(playing) {
  if (playing) {
    toggleButton.innerHTML = icon("pause");
    toggleButton.setAttribute("aria-label", "Pause");
  } else {
    toggleButton.innerHTML = icon("play");
    toggleButton.setAttribute("aria-label", "Play");
  }
}

toggleButton.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
});

document.querySelector("#next").addEventListener("click", () => changeTrack(1));
audio.addEventListener("ended", () => changeTrack(1));

document.querySelector("#prev").addEventListener("click", () => {
  // like most players: restart the song unless it just started
  if (audio.currentTime > 3 || currentIndex === 0) {
    audio.currentTime = 0;
  } else {
    changeTrack(-1);
  }
});

audio.addEventListener("play", () => showPlaying(true));
audio.addEventListener("pause", () => showPlaying(false));

audio.addEventListener("loadedmetadata", () => {
  seekBar.max = audio.duration;
  durationLabel.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (!draggingSeek) {
    seekBar.value = audio.currentTime;
  }
  elapsed.textContent = formatTime(audio.currentTime);
});

seekBar.addEventListener("input", () => {
  draggingSeek = true;
  elapsed.textContent = formatTime(seekBar.value);
});

seekBar.addEventListener("change", () => {
  audio.currentTime = seekBar.value;
  draggingSeek = false;
});

document.querySelector("#volume").addEventListener("input", event => {
  audio.volume = event.target.value;
  saveData("tv-volume", audio.volume);
});

// ---------- menu and footer

const menuButton = document.querySelector(".menu-toggle");
const nav = document.querySelector("#site-nav");

menuButton.addEventListener("click", () => {
  nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", nav.classList.contains("open"));
});

document.querySelector("#year").textContent = new Date().getFullYear();
document.querySelector("#modified").textContent = document.lastModified;
