const storageKey = 'toxicReportAppData';
const authKey = 'toxicReportAuth';
const themeKey = 'toxicReportTheme';
const adminEmail = 'yasprocool@gmail.com';

const views = {
  login: document.getElementById('loginSection'),
  home: document.getElementById('homeSection'),
  category: document.getElementById('categorySection'),
  profile: document.getElementById('profileSection'),
  report: document.getElementById('reportSection'),
};

const navButtons = Array.from(document.querySelectorAll('.nav-button[data-page]'));
const userEmailLabel = document.getElementById('userEmailLabel');
const authButton = document.getElementById('authButton');
const themeToggle = document.getElementById('themeToggle');
const loginSection = document.getElementById('loginSection');
const loginEmail = document.getElementById('loginEmail');
const loginSubmit = document.getElementById('loginSubmit');
const loginMessage = document.getElementById('loginMessage');
const categoryTitle = document.getElementById('categoryTitle');
const categoryDescription = document.getElementById('categoryDescription');
const reportGrid = document.getElementById('reportGrid');
const emptyNotice = document.getElementById('emptyNotice');
const profileTitle = document.getElementById('profileTitle');
const profileMeta = document.getElementById('profileMeta');
const profileLink = document.getElementById('profileLink');
const backToCategory = document.getElementById('backToCategory');
const profileContent = document.getElementById('profileContent');
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const reportForm = document.getElementById('reportForm');
const reportMessage = document.getElementById('reportMessage');

const state = {
  pending: [],
  approved: [],
  currentPage: 'home',
  currentCategory: 'home',
  currentUser: null,
};

function loadState() {
  const stored = localStorage.getItem(storageKey);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      state.pending = parsed.pending || [];
      state.approved = parsed.approved || [];
    } catch (error) {
      console.warn('Could not parse saved data', error);
    }
  }

  const authStored = localStorage.getItem(authKey);
  if (authStored) {
    try {
      state.currentUser = JSON.parse(authStored);
    } catch (error) {
      console.warn('Could not parse auth data', error);
    }
  }

  const themeStored = localStorage.getItem(themeKey);
  if (themeStored) {
    state.theme = themeStored;
  }
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify({ pending: state.pending, approved: state.approved }));
}

function saveAuth() {
  localStorage.setItem(authKey, JSON.stringify(state.currentUser));
}

function saveTheme() {
  localStorage.setItem(themeKey, state.theme);
}

function notifyAdmin(report) {
  const subject = encodeURIComponent(`New Toxicplayers report: ${report.username}`);
  const body = encodeURIComponent(
    `A new report was submitted on Toxicplayers.com.%0A%0A` +
      `Player: ${report.username}%0A` +
      `Category: ${report.category}%0A` +
      `Evidence: ${report.type === 'video' ? '1 video' : '3 photos'}%0A` +
      `Submitted at: ${new Date(report.createdAt).toLocaleString()}%0A%0A` +
      `Visit the site to review the report and verify it.`
  );
  const mailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(adminEmail)}&su=${subject}&body=${body}`;
  window.open(mailUrl, '_blank');
}

function applyTheme() {
  document.body.classList.toggle('theme-light', state.theme === 'light');
  if (themeToggle) {
    themeToggle.textContent = state.theme === 'light' ? 'Dark mode' : 'Light mode';
  }
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  saveTheme();
  applyTheme();
}

function isVideoFile(file) {
  return file.type.startsWith('video/');
}

function isImageFile(file) {
  return file.type.startsWith('image/');
}

function validateFiles(files) {
  if (files.length === 1 && isVideoFile(files[0])) {
    return { valid: true, type: 'video' };
  }
  if (files.length === 3 && Array.from(files).every(isImageFile)) {
    return { valid: true, type: 'photos' };
  }
  return { valid: false };
}

function toDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function parseProfileHash(hash = window.location.hash) {
  const cleaned = hash.replace(/^#/, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts[0] === 'player' && parts[1]) {
    return decodeURIComponent(parts[1]);
  }
  return null;
}

function handleRoute(hash = window.location.hash) {
  if (!state.currentUser) {
    setActivePage('login');
    return;
  }

  const username = parseProfileHash(hash);
  if (username) {
    const report = [...state.pending, ...state.approved].find(
      (r) => r.username.toLowerCase() === username.toLowerCase()
    );
    if (report) {
      renderProfilePage(report, false);
      return;
    }
    setActivePage('home');
    return;
  }

  const normalized = hash.replace(/^#/, '');
  if (normalized === '' || normalized === 'home') {
    setActivePage('home');
    return;
  }

  if (['Roblox', 'Minecraft', 'Fortnite', 'report'].includes(normalized)) {
    setActivePage(normalized);
    return;
  }

  setActivePage('home');
}

function setActivePage(page) {
  state.currentPage = page;
  Object.values(views).forEach((view) => view.classList.add('hidden'));
  if (!state.currentUser) {
    loginSection.classList.remove('hidden');
    return;
  }

  if (page === 'home') {
    state.currentCategory = 'home';
    views.home.classList.remove('hidden');
  } else if (page === 'report') {
    state.currentCategory = 'report';
    views.report.classList.remove('hidden');
  } else if (page === 'profile') {
    views.profile.classList.remove('hidden');
  } else {
    state.currentCategory = page;
    views.category.classList.remove('hidden');
    renderCategoryPage(page);
  }

  navButtons.forEach((button) => {
    const target = button.dataset.page;
    const activeTarget = page === 'profile' ? state.currentCategory : page;
    button.classList.toggle('active', target === activeTarget);
  });
}

function updateAuthUI() {
  if (state.currentUser) {
    userEmailLabel.textContent = `Signed in as ${state.currentUser.email}`;
    authButton.textContent = 'Sign out';
    loginSection.classList.add('hidden');
    if (state.currentPage === 'login') {
      setActivePage('home');
    }
  } else {
    userEmailLabel.textContent = '';
    authButton.textContent = 'Sign in with Google';
    setActivePage('login');
  }
}

function renderSummary() {
  // Summary card content is static on home and does not show counts.
}

function renderCategoryPage(category) {
  categoryTitle.textContent = category;
  categoryDescription.textContent = `All reported players for ${category}. Admin reviews evidence and verifies reports.`;

  const searchValue = searchInput?.value.trim().toLowerCase() || '';
  let reports = [...state.pending, ...state.approved]
    .filter((report) => report.category === category)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (searchValue) {
    reports = reports.filter((report) => report.username.toLowerCase().includes(searchValue));
  }

  reportGrid.innerHTML = '';
  emptyNotice.textContent = '';

  if (reports.length === 0) {
    emptyNotice.textContent = searchValue
      ? 'No players matched your search.'
      : 'No reports have been submitted for this category yet.';
    return;
  }

  reports.forEach((report) => {
    reportGrid.appendChild(createCategoryReportCard(report));
  });
}

function renderProfilePage(report, pushState = true) {
  state.currentCategory = report.category;
  profileTitle.textContent = `${report.username} — ${report.category}`;
  profileMeta.textContent = `${report.type === 'video' ? 'Video evidence' : 'Photo evidence'} • ${report.approved ? 'Verified' : 'Pending verification'} • ${new Date(report.createdAt).toLocaleString()}`;
  profileLink.innerHTML = `Profile URL: <strong>Toxicplayers.com/#player/${encodeURIComponent(report.username)}</strong>`;
  profileContent.innerHTML = '';

  const status = document.createElement('div');
  status.className = 'report-meta';
  status.textContent = report.approved ? 'This report has been verified by admin.' : 'This report is awaiting admin verification.';
  profileContent.appendChild(status);

  const evidenceGrid = document.createElement('div');
  evidenceGrid.className = 'evidence-grid';

  if (report.evidence.length === 0) {
    const noEvidence = document.createElement('div');
    noEvidence.className = 'message';
    noEvidence.textContent = 'No evidence remains for this report.';
    profileContent.appendChild(noEvidence);
  } else {
    report.evidence.forEach((item, index) => {
      const itemWrapper = document.createElement('div');
      itemWrapper.className = 'evidence-item';

      if (item.type === 'video') {
        const video = document.createElement('video');
        video.controls = true;
        video.src = item.src;
        itemWrapper.appendChild(video);
      } else {
        const img = document.createElement('img');
        img.src = item.src;
        img.alt = `${report.username} evidence`;
        itemWrapper.appendChild(img);
      }

      if (state.currentUser?.email === adminEmail) {
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.className = 'delete-evidence';
        removeButton.textContent = 'Remove evidence';
        removeButton.addEventListener('click', (event) => {
          event.stopPropagation();
          removeEvidence(report.id, index);
        });
        itemWrapper.appendChild(removeButton);
      }

      evidenceGrid.appendChild(itemWrapper);
    });
    profileContent.appendChild(evidenceGrid);
  }

  if (state.currentUser?.email === adminEmail) {
    const actions = document.createElement('div');
    actions.className = 'report-actions';

    if (!report.approved) {
      const approveButton = document.createElement('button');
      approveButton.className = 'approve';
      approveButton.textContent = 'Verify report';
      approveButton.addEventListener('click', () => verifyReport(report.id));
      actions.appendChild(approveButton);

      const rejectButton = document.createElement('button');
      rejectButton.className = 'reject';
      rejectButton.textContent = 'Reject report';
      rejectButton.addEventListener('click', () => rejectReport(report.id));
      actions.appendChild(rejectButton);
    }

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete';
    deleteButton.textContent = 'Delete report';
    deleteButton.addEventListener('click', (event) => {
      event.stopPropagation();
      deleteReport(report.id);
    });
    actions.appendChild(deleteButton);

    profileContent.appendChild(actions);
  }

  if (pushState) {
    const hash = `#player/${encodeURIComponent(report.username)}`;
    window.location.hash = hash;
  }
  setActivePage('profile');
}

window.addEventListener('popstate', () => {
  handleRoute(window.location.pathname);
});

function createCategoryReportCard(report) {
  const card = document.createElement('article');
  card.className = 'report-card';

  const title = document.createElement('h3');
  title.textContent = report.username;
  card.appendChild(title);

  const status = document.createElement('div');
  status.className = 'report-meta';
  status.textContent = `${report.type === 'video' ? 'Video evidence' : 'Photo evidence'} • ${report.approved ? 'Verified' : 'Pending verification'} • ${new Date(report.createdAt).toLocaleString()}`;
  card.appendChild(status);

  const badge = document.createElement('div');
  badge.textContent = report.approved ? 'Verified' : 'Needs admin verification';
  badge.style.marginBottom = '12px';
  badge.style.color = report.approved ? 'var(--success)' : 'var(--accent)';
  card.appendChild(badge);

  const summary = document.createElement('div');
  summary.className = 'report-meta';
  summary.textContent = `${report.type === 'video' ? 'Video evidence' : 'Photo evidence'} • ${report.approved ? 'Verified' : 'Pending verification'}`;
  card.appendChild(summary);

  const viewButton = document.createElement('button');
  viewButton.type = 'button';
  viewButton.className = 'view-profile';
  viewButton.textContent = 'View profile';
  viewButton.addEventListener('click', (event) => {
    event.stopPropagation();
    renderProfilePage(report);
  });
  card.appendChild(viewButton);
  card.classList.add('clickable-card');
  card.addEventListener('click', () => renderProfilePage(report));

  if (!report.approved) {
    const actions = document.createElement('div');
    actions.className = 'report-actions';

    if (state.currentUser?.email === adminEmail) {
      const approveButton = document.createElement('button');
      approveButton.className = 'approve';
      approveButton.textContent = 'Verify report';
      approveButton.addEventListener('click', (event) => {
        event.stopPropagation();
        verifyReport(report.id);
      });
      actions.appendChild(approveButton);

      const rejectButton = document.createElement('button');
      rejectButton.className = 'reject';
      rejectButton.textContent = 'Reject report';
      rejectButton.addEventListener('click', (event) => {
        event.stopPropagation();
        rejectReport(report.id);
      });
      actions.appendChild(rejectButton);
    } else {
      const message = document.createElement('div');
      message.className = 'message';
      message.textContent = 'Only the admin can verify this evidence.';
      actions.appendChild(message);
    }

    card.appendChild(actions);
  }

  if (state.currentUser?.email === adminEmail) {
    const adminActions = document.createElement('div');
    adminActions.className = 'report-actions';

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete report';
    deleteButton.addEventListener('click', (event) => {
      event.stopPropagation();
      deleteReport(report.id);
    });
    adminActions.appendChild(deleteButton);
    card.appendChild(adminActions);
  }

  return card;
}

function verifyReport(id) {
  const index = state.pending.findIndex((report) => report.id === id);
  if (index === -1) return;
  const [report] = state.pending.splice(index, 1);
  report.approved = true;
  state.approved.unshift(report);
  saveState();
  renderSummary();

  if (state.currentPage === 'profile') {
    renderProfilePage(report, false);
  } else {
    setActivePage(state.currentPage);
  }
}

function rejectReport(id) {
  const index = state.pending.findIndex((report) => report.id === id);
  if (index === -1) return;
  state.pending.splice(index, 1);
  saveState();
  renderSummary();

  if (state.currentPage === 'profile') {
    setActivePage(state.currentCategory || 'home');
  } else {
    setActivePage(state.currentPage);
  }
}

function deleteReport(id) {
  let index = state.pending.findIndex((report) => report.id === id);
  if (index !== -1) {
    state.pending.splice(index, 1);
  } else {
    index = state.approved.findIndex((report) => report.id === id);
    if (index !== -1) {
      state.approved.splice(index, 1);
    }
  }

  saveState();
  renderSummary();
  if (state.currentCategory && state.currentCategory !== 'home' && state.currentCategory !== 'report') {
    window.location.hash = `#${state.currentCategory}`;
    setActivePage(state.currentCategory);
  } else {
    setActivePage('home');
  }
}

function removeEvidence(reportId, evidenceIndex) {
  const report = state.pending.find((item) => item.id === reportId) || state.approved.find((item) => item.id === reportId);
  if (!report) return;
  report.evidence.splice(evidenceIndex, 1);
  saveState();
  renderProfilePage(report, false);
}

async function handleReportSubmit(event) {
  event.preventDefault();
  reportMessage.textContent = '';
  reportMessage.className = 'message';

  const username = document.getElementById('username').value.trim();
  const category = document.getElementById('category').value;
  const files = Array.from(document.getElementById('evidenceFiles').files);

  if (!username) {
    reportMessage.textContent = 'Please enter the player username.';
    reportMessage.classList.add('error');
    return;
  }
  if (!category) {
    reportMessage.textContent = 'Please choose a category.';
    reportMessage.classList.add('error');
    return;
  }

  const validation = validateFiles(files);
  if (!validation.valid) {
    reportMessage.textContent = 'Upload exactly 3 images or 1 video file for evidence.';
    reportMessage.classList.add('error');
    return;
  }

  try {
    const evidencePromises = files.map(async (file) => {
      const src = await toDataUrl(file);
      return { type: isVideoFile(file) ? 'video' : 'image', src };
    });
    const evidence = await Promise.all(evidencePromises);

    const report = {
      id: Date.now().toString(),
      username,
      category,
      type: validation.type,
      evidence,
      createdAt: new Date().toISOString(),
      approved: false,
    };

    state.pending.unshift(report);
    saveState();
    notifyAdmin(report);
    renderSummary();
    setActivePage('report');
    reportForm.reset();
    reportMessage.textContent = 'Submitted successfully. Admin notification was opened in Gmail.';
  } catch (error) {
    reportMessage.textContent = 'Unable to read evidence files. Please try again.';
    reportMessage.classList.add('error');
  }
}

function signIn(email) {
  const normalized = email.trim().toLowerCase();
  if (!normalized.endsWith('@gmail.com')) {
    loginMessage.textContent = 'Please use a valid Gmail address.';
    loginMessage.className = 'message error';
    return;
  }
  state.currentUser = { email: normalized };
  saveAuth();
  loginMessage.textContent = '';
  setActivePage('home');
  updateAuthUI();
}

function signOut() {
  state.currentUser = null;
  localStorage.removeItem(authKey);
  updateAuthUI();
}

loginSubmit.addEventListener('click', () => signIn(loginEmail.value));
authButton.addEventListener('click', () => {
  if (state.currentUser) {
    signOut();
  } else {
    setActivePage('login');
  }
});

themeToggle?.addEventListener('click', toggleTheme);

navButtons.forEach((button) => {
  button.addEventListener('click', () => setActivePage(button.dataset.page));
});

backToCategory.addEventListener('click', () => {
  setActivePage(state.currentCategory);
});

reportForm.addEventListener('submit', handleReportSubmit);

searchButton.addEventListener('click', () => {
  if (state.currentCategory !== 'home' && ['Roblox', 'Minecraft', 'Fortnite'].includes(state.currentCategory)) {
    renderCategoryPage(state.currentCategory);
  }
});
searchInput?.addEventListener('keyup', (event) => {
  if (event.key === 'Enter') {
    searchButton.click();
  }
});
window.addEventListener('hashchange', () => handleRoute(window.location.hash));
loadState();
applyTheme();
renderSummary();
updateAuthUI();
handleRoute(window.location.hash);
