let allShows = [];
let allEpisodes = [];
let selectedShow = null;
let showSearchTerm = "";
let episodeSearchTerm = "";
let selectedEpisodeId = "all";
let currentView = "shows";
let isLoadingShows = true;
let isLoadingEpisodes = false;
let hasError = false;
let errorMessage = "";

const cache = {};

function setup() {
  loadShows();
}

async function fetchData(url) {
  if (cache[url]) {
    return cache[url];
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to load data");
  }

  const data = await response.json();
  cache[url] = data;
  return data;
}

async function loadShows() {
  isLoadingShows = true;
  hasError = false;
  errorMessage = "";
  renderPage();

  try {
    const shows = await fetchData("https://api.tvmaze.com/shows");

    allShows = shows.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );

    isLoadingShows = false;
    currentView = "shows";
    renderPage();
  } catch (error) {
    isLoadingShows = false;
    hasError = true;
    errorMessage = "Sorry, something went wrong while loading shows.";
    renderPage();
  }
}

async function loadEpisodesForShow(show) {
  isLoadingEpisodes = true;
  hasError = false;
  errorMessage = "";
  selectedShow = show;
  selectedEpisodeId = "all";
  episodeSearchTerm = "";
  currentView = "episodes";
  renderPage();

  try {
    const episodes = await fetchData(
      `https://api.tvmaze.com/shows/${show.id}/episodes`
    );
    allEpisodes = episodes;
    isLoadingEpisodes = false;
    renderPage();
  } catch (error) {
    isLoadingEpisodes = false;
    hasError = true;
    errorMessage = "Sorry, something went wrong while loading episodes.";
    renderPage();
  }
}

function renderPage() {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = "";

  const pageTitle = document.createElement("h1");
  pageTitle.textContent = "TV Show Explorer";
  rootElem.appendChild(pageTitle);

  if (isLoadingShows) {
    rootElem.appendChild(createMessage("Loading shows, please wait..."));
    return;
  }

  if (hasError) {
    rootElem.appendChild(createMessage(errorMessage));
    return;
  }

  if (currentView === "shows") {
    renderShowsView(rootElem);
  } else {
    renderEpisodesView(rootElem);
  }
}

function renderShowsView(rootElem) {
  const controls = document.createElement("section");
  controls.className = "controls";

  const showSearchGroup = document.createElement("div");
  showSearchGroup.className = "control-group";

  const showSearchLabel = document.createElement("label");
  showSearchLabel.setAttribute("for", "show-search-input");
  showSearchLabel.textContent = "Search shows";

  const showSearchInput = document.createElement("input");
  showSearchInput.id = "show-search-input";
  showSearchInput.type = "text";
  showSearchInput.placeholder = "Search by show name, genre or summary";
  showSearchInput.value = showSearchTerm;
  showSearchInput.addEventListener("input", handleShowSearchInput);

  showSearchGroup.append(showSearchLabel, showSearchInput);
  controls.appendChild(showSearchGroup);

  const filteredShows = getFilteredShows();

  const resultsCount = document.createElement("p");
  resultsCount.className = "results-count";
  resultsCount.textContent = `Displaying ${filteredShows.length} / ${allShows.length} show(s)`;

  const showsContainer = document.createElement("section");
  showsContainer.className = "show-container";

  filteredShows.forEach((show) => {
    const showCard = createShowCard(show);
    showsContainer.appendChild(showCard);
  });

  const sourceParagraph = document.createElement("p");
  sourceParagraph.className = "source-text";
  sourceParagraph.innerHTML =
    'Data originally comes from <a href="https://tvmaze.com/" target="_blank" rel="noopener noreferrer">TVMaze.com</a>.';

  rootElem.append(controls, resultsCount, showsContainer, sourceParagraph);
}

function renderEpisodesView(rootElem) {
  const navigationWrapper = document.createElement("nav");
  navigationWrapper.className = "episodes-navigation";
  navigationWrapper.setAttribute("aria-label", "Episode view navigation");

  const backLink = document.createElement("a");
  backLink.href = "#";
  backLink.className = "back-link";
  backLink.textContent = "← Back to shows";
  backLink.setAttribute("aria-label", "Go back to the shows listing");
  backLink.addEventListener("click", handleBackToShows);

  navigationWrapper.appendChild(backLink);

  const selectedShowHeading = document.createElement("h2");
  selectedShowHeading.className = "selected-show-title";
  selectedShowHeading.textContent = selectedShow
    ? `Episodes for ${selectedShow.name}`
    : "Episodes";

  rootElem.append(navigationWrapper, selectedShowHeading);

  if (isLoadingEpisodes) {
    rootElem.appendChild(createMessage("Loading episodes, please wait..."));
    return;
  }

  const controls = createEpisodeControls();
  rootElem.appendChild(controls);

  const filteredEpisodes = getFilteredEpisodes();

  const resultsCount = document.createElement("p");
  resultsCount.className = "results-count";
  resultsCount.textContent = `Displaying ${filteredEpisodes.length} / ${allEpisodes.length} episode(s)`;

  const episodeContainer = document.createElement("section");
  episodeContainer.className = "episode-container";

  filteredEpisodes.forEach((episode) => {
    const episodeCard = createEpisodeCard(episode);
    episodeContainer.appendChild(episodeCard);
  });

  const sourceParagraph = document.createElement("p");
  sourceParagraph.className = "source-text";
  sourceParagraph.innerHTML =
    'Data originally comes from <a href="https://tvmaze.com/" target="_blank" rel="noopener noreferrer">TVMaze.com</a>.';

  rootElem.append(resultsCount, episodeContainer, sourceParagraph);
}

function createEpisodeControls() {
  const controlsWrapper = document.createElement("section");
  controlsWrapper.className = "controls";

  const searchGroup = document.createElement("div");
  searchGroup.className = "control-group";

  const searchLabel = document.createElement("label");
  searchLabel.setAttribute("for", "episode-search-input");
  searchLabel.textContent = "Search episodes";

  const searchInput = document.createElement("input");
  searchInput.id = "episode-search-input";
  searchInput.type = "text";
  searchInput.placeholder = "Search by episode name or summary";
  searchInput.value = episodeSearchTerm;
  searchInput.addEventListener("input", handleEpisodeSearchInput);

  searchGroup.append(searchLabel, searchInput);

  const episodeGroup = document.createElement("div");
  episodeGroup.className = "control-group";

  const episodeLabel = document.createElement("label");
  episodeLabel.setAttribute("for", "episode-select");
  episodeLabel.textContent = "Select episode";

  const episodeSelect = document.createElement("select");
  episodeSelect.id = "episode-select";
  episodeSelect.addEventListener("change", handleEpisodeSelect);

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All episodes";
  episodeSelect.appendChild(allOption);

  allEpisodes.forEach((episode) => {
    const option = document.createElement("option");
    option.value = String(episode.id);
    option.textContent = `${formatEpisodeCode(episode)} - ${episode.name}`;
    episodeSelect.appendChild(option);
  });

  episodeSelect.value = selectedEpisodeId;
  episodeGroup.append(episodeLabel, episodeSelect);

  controlsWrapper.append(searchGroup, episodeGroup);
  return controlsWrapper;
}

function createShowCard(show) {
  const card = document.createElement("article");
  card.className = "show-card";

  const titleButton = document.createElement("button");
  titleButton.type = "button";
  titleButton.className = "show-title-button";
  titleButton.textContent = show.name;
  titleButton.addEventListener("click", () => loadEpisodesForShow(show));

  const image = document.createElement("img");
  image.src = show.image?.medium || "";
  image.alt = `${show.name} poster`;

  const summary = document.createElement("div");
  summary.className = "show-summary";
  summary.innerHTML = show.summary || "No summary available.";

  const genres = document.createElement("p");
  genres.innerHTML = `<strong>Genres:</strong> ${
    show.genres.length ? show.genres.join(", ") : "Not available"
  }`;

  const status = document.createElement("p");
  status.innerHTML = `<strong>Status:</strong> ${show.status || "Not available"}`;

  const rating = document.createElement("p");
  rating.innerHTML = `<strong>Rating:</strong> ${
    show.rating?.average ?? "Not available"
  }`;

  const runtime = document.createElement("p");
  runtime.innerHTML = `<strong>Runtime:</strong> ${
    show.runtime ? `${show.runtime} minutes` : "Not available"
  }`;

  card.append(titleButton, image, summary, genres, status, rating, runtime);
  return card;
}

function createEpisodeCard(episode) {
  const card = document.createElement("article");
  card.className = "episode-card";

  const title = document.createElement("h3");
  title.textContent = `${episode.name} - ${formatEpisodeCode(episode)}`;

  const image = document.createElement("img");
  image.src = episode.image?.medium || "";
  image.alt = episode.name;

  const summary = document.createElement("div");
  summary.innerHTML = episode.summary || "";

  card.append(title, image, summary);
  return card;
}

function createMessage(messageText) {
  const message = document.createElement("p");
  message.className = "message-text";
  message.textContent = messageText;
  return message;
}

function handleShowSearchInput(event) {
  showSearchTerm = event.target.value.toLowerCase();
  renderPage();
}

function handleEpisodeSearchInput(event) {
  episodeSearchTerm = event.target.value.toLowerCase();
  renderPage();
}

function handleEpisodeSelect(event) {
  selectedEpisodeId = event.target.value;
  renderPage();
}

function handleBackToShows(event) {
  event.preventDefault();
  currentView = "shows";
  selectedEpisodeId = "all";
  episodeSearchTerm = "";
  renderPage();
}

function getFilteredShows() {
  return allShows.filter((show) => {
    const searchableGenres = show.genres.join(" ").toLowerCase();
    const searchableSummary = stripHtml(show.summary || "").toLowerCase();

    return (
      show.name.toLowerCase().includes(showSearchTerm) ||
      searchableGenres.includes(showSearchTerm) ||
      searchableSummary.includes(showSearchTerm)
    );
  });
}

function getFilteredEpisodes() {
  return allEpisodes.filter((episode) => {
    const matchesSelectedEpisode =
      selectedEpisodeId === "all" || String(episode.id) === selectedEpisodeId;

    const matchesSearch =
      episode.name.toLowerCase().includes(episodeSearchTerm) ||
      stripHtml(episode.summary || "")
        .toLowerCase()
        .includes(episodeSearchTerm);

    return matchesSelectedEpisode && matchesSearch;
  });
}

function stripHtml(htmlText) {
  const temporaryElement = document.createElement("div");
  temporaryElement.innerHTML = htmlText;
  return temporaryElement.textContent || temporaryElement.innerText || "";
}

function formatEpisodeCode(episode) {
  const season = String(episode.season).padStart(2, "0");
  const number = String(episode.number).padStart(2, "0");
  return `S${season}E${number}`;
}

window.onload = setup;
