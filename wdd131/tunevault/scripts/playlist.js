// playlist.js runs on playlist.html?id=...
// It finds the playlist named in the URL and builds its page.

const main = document.querySelector("#playlist-main");
const params = new URLSearchParams(window.location.search);
const playlist = library.find(item => item.id === params.get("id"));

// 82 minutes -> "1 hr 22 min"
function totalTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours} hr ${minutes} min`;
  }
  return `${minutes} min`;
}

function heartButton(favoriteId, label) {
  const on = isFavorite(favoriteId);
  let className = "ghost fav";
  if (on) {
    className += " on";
  }
  return `<button class="${className}" type="button" data-fav="${favoriteId}" aria-pressed="${on}" aria-label="${label}">${icon("heart")}</button>`;
}

function trackRow(track, index) {
  return `
    <tr data-index="${index}" data-song="${track.id}">
      <td class="num">${index + 1}</td>
      <td>
        <button class="track-title" type="button">${track.title}</button>
        <a class="credit" href="${track.credit.url}" rel="license noopener">${track.credit.text}</a>
      </td>
      <td class="artist">${track.artist}</td>
      <td class="album">${track.album}</td>
      <td class="time">${formatTime(track.duration)}</td>
      <td>${heartButton(track.id, `Favorite ${track.title}`)}</td>
    </tr>`;
}

function showNotFound() {
  main.insertAdjacentHTML("beforeend", `
    <section class="not-found">
      <h1>We couldn't find that playlist</h1>
      <p>It may still be syncing, so check back after tonight's sync.</p>
      <p><a href="index.html#playlists">Back to all playlists</a></p>
    </section>`);
}

function showPlaylist() {
  document.title = `${playlist.name} | TuneVault`;
  const seconds = playlist.tracks.reduce((sum, track) => sum + track.duration, 0);
  const playlistOn = isFavorite(`playlist:${playlist.id}`);
  let favClass = "secondary fav";
  if (playlistOn) {
    favClass += " on";
  }

  main.insertAdjacentHTML("beforeend", `
    <section class="playlist-head">
      <img class="cover" src="${playlist.cover}" alt="${playlist.name} cover art" width="240" height="240">
      <div>
        <p class="kicker">Playlist</p>
        <h1>${playlist.name}</h1>
        <p class="meta">Synced by ${playlist.owner} · ${playlist.tracks.length} songs · ${totalTime(seconds)}</p>
        <p class="stamp">Synced ${lastSync}</p>
        <div class="actions">
          <button class="primary" id="play-all" type="button">${icon("play")}Play</button>
          <button class="secondary" id="shuffle" type="button">${icon("shuffle")}Shuffle</button>
          <button class="${favClass}" type="button" data-fav="playlist:${playlist.id}" aria-pressed="${playlistOn}">${icon("heart")}Favorite</button>
        </div>
      </div>
    </section>

    <table class="tracks">
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Title</th>
          <th scope="col">Artist</th>
          <th scope="col">Album</th>
          <th scope="col" class="time">Time</th>
          <th scope="col"><span class="visually-hidden">Favorite</span></th>
        </tr>
      </thead>
      <tbody>
        ${playlist.tracks.map(trackRow).join("")}
      </tbody>
    </table>
    <p class="section-note">Want to change this playlist? Edit it on Spotify. Changes show up here after the next nightly sync.</p>`);

  document.querySelector("#play-all").addEventListener("click", () => {
    playQueue(playlist.tracks, 0, playlist.id);
  });
  document.querySelector("#shuffle").addEventListener("click", () => {
    playQueue(shuffle(playlist.tracks), 0, playlist.id);
  });

  main.addEventListener("click", event => {
    const heart = event.target.closest("[data-fav]");
    if (heart) {
      const on = toggleFavorite(heart.dataset.fav);
      heart.classList.toggle("on", on);
      heart.setAttribute("aria-pressed", on);
      return;
    }

    // clicking anywhere on a row plays that song, except the credit link
    const row = event.target.closest("tbody tr");
    if (row && !event.target.closest("a")) {
      playQueue(playlist.tracks, Number(row.dataset.index), playlist.id);
    }
  });
}

// player.js calls this whenever a new song starts.
// Match by song id, so it still works after Shuffle changes the order.
function onTrackChange(track) {
  document.querySelectorAll(".tracks tbody tr").forEach(row => {
    row.classList.toggle("active", row.dataset.song === track.id);
  });
}

if (playlist) {
  showPlaylist();
} else {
  showNotFound();
}
