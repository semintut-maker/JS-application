/** @format */
const input = document.getElementById("repoInput");
const suggestionsContainer = document.getElementById("suggestions");
const reposListContainer = document.getElementById("reposList");

let addedRepos = [];

function renderReposList() {
  if (addedRepos.length === 0) {
    reposListContainer.innerHTML =
      '<div class="empty-message">➕ Добавленные репозитории появятся здесь</div>';
    return;
  }

  reposListContainer.innerHTML = addedRepos
    .map(
      (repo) =>
        `<div class="repo-card" data-id="${repo.id}">
      <div class="repo-info">
      <div class="repo-title">${escapeHtml(repo.full_name)}</div>
      <div class="repo-meta">
        <span>👤 ${escapeHtml(repo.owner.login)}</span>
        <span>⭐ ${repo.stargazers_count}</span>
      </div>
      </div>
        <button class="delete-btn" data-id="${repo.id}">✕</button>
    </div>`,
    )
    .join("");

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const id = parseInt(btn.dataset.id);
      addedRepos = addedRepos.filter((r) => r.id !== id);
      renderReposList();
    });
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/[&<>]/g, function (m) {
      if (m === "&") return "&amp;";
      if (m === "<") return "&lt;";
      if (m === ">") return "&gt;";
      return m;
    })
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function (c) {
      return c;
    });
}

function showSuggestions(repos) {
  if (!repos || repos.length === 0) {
    suggestionsContainer.style.display = "none";
    return;
  }

  suggestionsContainer.innerHTML = repos
    .map(
      (repo) => `
    <div class="suggestion-item" data-fullname="${repo.full_name}" data-id="${repo.id}" data-owner="${repo.owner.login}" data-stars="${repo.stargazers_count}">
      <div class="repo-name">${escapeHtml(repo.name)}</div>
      <div class="repo-full">${escapeHtml(repo.full_name)} ★ ${repo.stargazers_count}</div>
    </div>
  `,
    )
    .join("");
  suggestionsContainer.style.display = "block";

  document.querySelectorAll(".suggestion-item").forEach((el) => {
    el.addEventListener("click", () => {
      const repoId = parseInt(el.dataset.id);
      const fullName = el.dataset.fullname;
      const ownerLogin = el.dataset.owner;
      const stars = parseInt(el.dataset.stars);

      if (!addedRepos.some((r) => r.id === repoId)) {
        addedRepos.push({
          id: repoId,
          full_name: fullName,
          owner: { login: ownerLogin },
          stargazers_count: stars,
        });
        renderReposList();
      }
      input.value = "";
      suggestionsContainer.style.display = "none";
    });
  });
}

async function searchRepos(query) {
  if (!query.trim()) {
    suggestionsContainer.style.display = "none";
    return [];
  }

  try {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5&sort=stars`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("Ошибка сети");
    const data = await response.json();
    return data.items || [];
  } catch (err) {
    console.error("Ошибка загрузки:", err);
    return [];
  }
}

function debounce(func, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => func.apply(this, args), delay);
  };
}

const handleInput = debounce(async (event) => {
  const query = event.target.value;
  if (!query.trim()) {
    suggestionsContainer.style.display = "none";
    return;
  }
  const repos = await searchRepos(query);
  showSuggestions(repos);
}, 400);

document.addEventListener("click", (e) => {
  if (!input.contains(e.target) && !suggestionsContainer.contains(e.target)) {
    suggestionsContainer.style.display = "none";
  }
});

input.addEventListener("input", handleInput);

renderReposList();
