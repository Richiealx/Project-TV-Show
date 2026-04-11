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

const ui = {};

function setup() {
  createPageStructure();
  attachEventListeners();
  loadShows();
}

function createPageStructure() {
  const rootElem = document.getElementById("root");
  rootElem.innerHTML = "";

  const pageTitle = document.createElement("h1");
  pageTitle.textContent = "TV Show Explorer";

  const messageText = document.createElement("p");
  messageText.className = "message-text";
  messageText.hidden = true;

  // Shows view
  const showsView = document.createElement("section");
  showsView.id = "shows-view";

  const showsControls = document.createElement("section");
  showsControls.className = "controls";

  const showSearchGroup = document.createElement("div");
  showSearchGroup.className = "control-group";

  const showSearchLabel = document.createElement("label");
  showSearchLabel.setAttribute("for", "show-search-input");
  showSearchLabel.textContent = "Search shows";

  const showSearchInput = document.createElement("input");
  showSearchInput.id = "show-search-input";
  showSearchInput.type = "text";
  showSearchInput.placeholder = "Search by show name, genre or summary";

  showSearchGroup.append(showSearchLabel, showSearchInput);
  showsControls.appendChild(showSearchGroup);

  const showsResultsCount = document.createElement("p");
  showsResultsCount.className = "results-count";

  const showsContainer = document.createElement("section");
  showsContainer.className = "show-container";

  // Episodes view
  const episodesView = document.createElement("section");
  episodesView.id = "episodes-view";
  episodesView.hidden = true;

  const episodesNavigation = document.createElement("nav");
  episodesNavigation.className = "episodes-navigation";
  episodesNavigation.setAttribute("aria-label", "Episode view navigation");

  const backLink = document.createElement("a");
  backLink.href = "#";
  backLink.className = "back-link";
  backLink.textContent = "← Back to shows";
  backLink.setAttribute("aria-label", "Go back to the shows listing");

  episodesNavigation.appendChild(backLink);

  const selectedShowHeading = document.createElement("h2");
  selectedShowHeading.className = "selected-show-title";
  selectedShowHeading.textContent = "Episodes";

  const episodeControls = document.createElement("section");
  episodeControls.className = "controls";

  const episodeSearchGroup = document.createElement("div");
  episodeSearchGroup.className = "control-group";

  const episodeSearchLabel = document.createElement("label");
  episodeSearchLabel.setAttribute("for", "episode-search-input");
  episodeSearchLabel.textContent = "Search episodes";

  const episodeSearchInput = document.createElement("input");
  episodeSearchInput.id = "episode-search-input";
  episodeSearchInput.type = "text";
  episodeSearchInput.placeholder = "Search by episode name or summary";

  episodeSearchGroup.append(episodeSearchLabel, episodeSearchInput);

  const episodeSelectGroup = document.createElement("div");
  episodeSelectGroup.className = "control-group";

  const episodeSelectLabel = document.createElement("label");
  episodeSelectLabel.setAttribute("for", "episode-select");
  episodeSelectLabel.textContent = "Select episode";

  const episodeSelect = document.createElement("select");
  episodeSelect.id = "episode-select";

  episodeSelectGroup.append(episodeSelectLabel, episodeSelect);
  episodeControls.append(episodeSearchGroup, episodeSelectGroup);

  const episodeResultsCount = document.createElement("p");
  episodeResultsCount.className = "results-count";

  const episodeContainer = document.createElement("section");
  episodeContainer.className = "episode-container";

  const sourceParagraph = document.createElement("p");
  sourceParagraph.className = "source-text";
  sourceParagraph.innerHTML =
    'Data originally comes from <a href="https://tvmaze.com/" target="_blank" rel="noopener noreferrer">TVMaze.com</a>.';

  showsView.append(showsControls, showsResultsCount, showsContainer);
  episodesView.append(
    episodesNavigation,
    selectedShowHeading,
    episodeControls,
    episodeResultsCount,
    episodeContainer
  );

  rootElem.append(
    pageTitle,
    messageText,
    showsView,
    episodesView,
    sourceParagraph
  );

  ui.rootElem = rootElem;
  ui.messageText = messageText;

  ui.showsView = showsView;
  ui.showSearchInput = showSearchInput;
  ui.showsResultsCount = showsResultsCount;
  ui.showsContainer = showsContainer;

  ui.episodesView = episodesView;
  ui.backLink = backLink;
  ui.selectedShowHeading = selectedShowHeading;
  ui.episodeSearchInput = episodeSearchInput;
  ui.episodeSelect = episodeSelect;
  ui.episodeResultsCount = episodeResultsCount;
  ui.episodeContainer = episodeContainer;
}

function attachEventListeners() {
  ui.showSearchInput.addEventListener("input", handleShowSearchInput);
  ui.episodeSearchInput.addEventListener("input", handleEpisodeSearchInput);
  ui.episodeSelect.addEventListener("change", handleEpisodeSelect);
  ui.backLink.addEventListener("click", handleBackToShows);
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
  updateView();

  try {
    const shows = await fetchData("https://api.tvmaze.com/shows");

    allShows = shows.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );

    isLoadingShows = false;
    currentView = "shows";
    updateView();
  } catch (error) {
    isLoadingShows = false;
    hasError = true;
    errorMessage = "Sorry, something went wrong while loading shows.";
    updateView();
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

  ui.episodeSearchInput.value = "";
  updateView();

  try {
    const episodes = await fetchData(
      `https://api.tvmaze.com/shows/${show.id}/episodes`
    );
    allEpisodes = episodes;
    isLoadingEpisodes = false;
    updateEpisodeControls();
    updateView();
  } catch (error) {
    isLoadingEpisodes = false;
    hasError = true;
    errorMessage = "Sorry, something went wrong while loading episodes.";
    updateView();
  }
}

function updateView() {
  ui.messageText.hidden = true;
  ui.showsView.hidden = currentView !== "shows";
  ui.episodesView.hidden = currentView !== "episodes";

  if (isLoadingShows) {
    showMessage("Loading shows, please wait...");
    return;
  }

  if (hasError) {
    showMessage(errorMessage);
    return;
  }

  if (currentView === "shows") {
    renderShowsView();
  } else {
    renderEpisodesView();
  }
}

function renderShowsView() {
  const filteredShows = getFilteredShows();

  ui.showsResultsCount.textContent = `Displaying ${filteredShows.length} / ${allShows.length} show(s)`;
  renderShowCards(filteredShows);
}

function renderEpisodesView() {
  ui.selectedShowHeading.textContent = selectedShow
    ? `Episodes for ${selectedShow.name}`
    : "Episodes";

  if (isLoadingEpisodes) {
    ui.episodeResultsCount.textContent = "";
    ui.episodeContainer.innerHTML = "";
    showMessage("Loading episodes, please wait...");
    return;
  }

  ui.messageText.hidden = true;

  const filteredEpisodes = getFilteredEpisodes();
  ui.episodeResultsCount.textContent = `Displaying ${filteredEpisodes.length} / ${allEpisodes.length} episode(s)`;

  renderEpisodeCards(filteredEpisodes);
}

function renderShowCards(shows) {
  ui.showsContainer.innerHTML = "";

  shows.forEach((show) => {
    const showCard = createShowCard(show);
    ui.showsContainer.appendChild(showCard);
  });
}

function renderEpisodeCards(episodes) {
  ui.episodeContainer.innerHTML = "";

  episodes.forEach((episode) => {
    const episodeCard = createEpisodeCard(episode);
    ui.episodeContainer.appendChild(episodeCard);
  });
}

function updateEpisodeControls() {
  ui.episodeSelect.innerHTML = "";

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "All episodes";
  ui.episodeSelect.appendChild(allOption);

  allEpisodes.forEach((episode) => {
    const option = document.createElement("option");
    option.value = String(episode.id);
    option.textContent = `${formatEpisodeCode(episode)} - ${episode.name}`;
    ui.episodeSelect.appendChild(option);
  });

  ui.episodeSelect.value = selectedEpisodeId;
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

function showMessage(messageText) {
  ui.messageText.textContent = messageText;
  ui.messageText.hidden = false;
}

function handleShowSearchInput(event) {
  showSearchTerm = event.target.value.toLowerCase();
  renderShowsView();
}

function handleEpisodeSearchInput(event) {
  episodeSearchTerm = event.target.value.toLowerCase();
  renderEpisodesView();
}

function handleEpisodeSelect(event) {
  selectedEpisodeId = event.target.value;
  renderEpisodesView();
}

function handleBackToShows(event) {
  event.preventDefault();
  currentView = "shows";
  selectedEpisodeId = "all";
  episodeSearchTerm = "";
  ui.episodeSearchInput.value = "";
  ui.episodeSelect.value = "all";
  updateView();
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
