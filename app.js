(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateKey = (date) => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const shiftDate = (date, amount) => {
    const d = new Date(date);
    d.setDate(d.getDate() + amount);
    return dateKey(d);
  };
  const weekStart = (date) => {
    const d = new Date(date);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    d.setHours(0, 0, 0, 0);
    return d;
  };
  const weekEnd = (date) => {
    const d = weekStart(date);
    d.setDate(d.getDate() + 6);
    return d;
  };
  const dateFromKey = (key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  };
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const formatDate = (key, options = { month: "short", day: "numeric" }) =>
    dateFromKey(key).toLocaleDateString(undefined, options);
  const currentTime = () => new Date().toISOString();
  const uid = () => {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    if (!globalThis.crypto?.getRandomValues) throw new Error("Secure random IDs require a modern browser.");
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
  const notify = (message) => {
    const toast = document.querySelector("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(notify.timeout);
    notify.timeout = setTimeout(() => toast.classList.remove("show"), 2800);
  };
  const storageKey = "sinioo-agenda-v1";
  const preferencesKey = "sinioo-agenda-preferences-v1";
  const availableThemes = new Set(["sinioo", "ocean", "violet"]);
  const profilePhotoTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
  const maxProfilePhotoBytes = 1024 * 1024;
  const defaultPreferences = { displayName: "Personal workspace", theme: "sinioo", darkMode: false, profilePhoto: "" };
  const seedData = () => {
    const now = currentTime();
    return {
      agendas: [
        { id: uid(), title: "Morning team check-in", description: "Align on priorities and share a few updates.", date: dateKey(today), time: "09:30", deadline: "", priority: "normal", status: "pending", createdAt: now, completedAt: null },
        { id: uid(), title: "Review Q4 campaign concepts", description: "Gather feedback on the latest creative direction.", date: dateKey(today), time: "11:00", deadline: shiftDate(today, 1), priority: "high", status: "pending", createdAt: now, completedAt: null },
        { id: uid(), title: "Send project notes to the team", description: "Share key decisions and next steps from the planning session.", date: shiftDate(today, 1), time: "14:00", deadline: shiftDate(today, 2), priority: "high", status: "pending", createdAt: now, completedAt: null },
        { id: uid(), title: "Share the revised project outline", description: "Collect final notes and send the outline to the team.", date: shiftDate(today, -1), time: "16:00", deadline: shiftDate(today, -1), priority: "high", status: "pending", createdAt: now, completedAt: null },
        { id: uid(), title: "Organise reference materials", description: "A quick tidy-up of the project folder.", date: shiftDate(today, -1), time: "15:30", deadline: "", priority: "low", status: "completed", createdAt: now, completedAt: currentTime() },
        { id: uid(), title: "Prepare next week's focus list", description: "", date: shiftDate(today, 3), time: "", deadline: shiftDate(today, 5), priority: "normal", status: "pending", createdAt: now, completedAt: null }
      ],
      documents: [
        { id: uid(), title: "Weekly team notes", content: "<h2>Project updates</h2><p>Share a quick summary of progress, decisions and what comes next.</p><ul><li>Review current priorities</li><li>Capture open questions</li><li>Agree on next steps</li></ul>", updatedAt: now },
        { id: uid(), title: "Ideas & inspiration", content: "<p>A place to collect ideas as they come. Keep it simple, stay curious, and build on the things that spark a little energy.</p>", updatedAt: now }
      ]
    };
  };
  const persistState = (nextState) => {
    window.localStorage.setItem(storageKey, JSON.stringify(nextState));
  };
  const loadLocalData = () => {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) {
      const initialState = seedData();
      persistState(initialState);
      return initialState;
    }
    const parsed = JSON.parse(stored);
    if (!parsed || !Array.isArray(parsed.agendas) || !Array.isArray(parsed.documents)) {
      throw new Error("Saved agenda data is not valid.");
    }
    return { agendas: parsed.agendas, documents: parsed.documents };
  };
  let state;
  try {
    state = loadLocalData();
  } catch (error) {
    state = seedData();
    setTimeout(() => notify(`Could not load saved data from this browser: ${error.message}`), 0);
  }
  const saveAgendaRecord = async (item) => {
    const agendas = state.agendas.some((agenda) => agenda.id === item.id)
      ? state.agendas.map((agenda) => agenda.id === item.id ? item : agenda)
      : [...state.agendas, item];
    persistState({ ...state, agendas });
    return item;
  };
  const saveDocumentRecord = async (item) => {
    const documents = state.documents.some((doc) => doc.id === item.id)
      ? state.documents.map((doc) => doc.id === item.id ? item : doc)
      : [...state.documents, item];
    persistState({ ...state, documents });
    return item;
  };
  const deleteRecord = async (table, id) => {
    if (table !== "agendas" && table !== "documents") throw new Error("Unknown record type.");
    persistState({ ...state, [table]: state[table].filter((item) => item.id !== id) });
  };
  const loadPreferences = () => {
    const stored = window.localStorage.getItem(preferencesKey);
    if (!stored) return { ...defaultPreferences };
    const parsed = JSON.parse(stored);
    if (
      !parsed ||
      typeof parsed.displayName !== "string" ||
      !availableThemes.has(parsed.theme) ||
      (parsed.darkMode !== undefined && typeof parsed.darkMode !== "boolean") ||
      (parsed.profilePhoto !== undefined && typeof parsed.profilePhoto !== "string")
    ) {
      throw new Error("Workspace settings are not valid.");
    }
    const profilePhoto = parsed.profilePhoto === undefined ? "" : parsed.profilePhoto;
    if (profilePhoto && !/^data:image\/(?:jpeg|png|webp);base64,/.test(profilePhoto)) {
      throw new Error("The saved profile photo is not valid.");
    }
    return {
      displayName: parsed.displayName,
      theme: parsed.theme,
      darkMode: parsed.darkMode === true,
      profilePhoto
    };
  };
  const readProfilePhoto = (file) => new Promise((resolve, reject) => {
    if (!profilePhotoTypes.has(file.type)) {
      reject(new Error("Choose a JPG, PNG, or WebP image."));
      return;
    }
    if (file.size > maxProfilePhotoBytes) {
      reject(new Error("Choose an image smaller than 1 MB."));
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result !== "string") {
        reject(new Error("The selected photo could not be read."));
        return;
      }
      resolve(reader.result);
    });
    reader.addEventListener("error", () => reject(reader.error || new Error("The selected photo could not be read.")));
    reader.readAsDataURL(file);
  });
  const savePreferences = () => {
    window.localStorage.setItem(preferencesKey, JSON.stringify(preferences));
  };
  let preferences;
  try {
    preferences = loadPreferences();
  } catch (error) {
    preferences = { ...defaultPreferences };
    setTimeout(() => notify(`Could not load workspace settings: ${error.message}`), 0);
  }
  const isOverdue = (item) => item.status !== "completed" && Boolean(item.deadline) && item.deadline < dateKey(today);
  const countAgendaStatuses = (items) => items.reduce((counts, item) => {
    if (item.status === "completed") counts.completed += 1;
    else if (isOverdue(item)) counts.overdue += 1;
    else counts.inProgress += 1;
    return counts;
  }, { completed: 0, inProgress: 0, overdue: 0 });
  const dayName = (date, options = { weekday: "short" }) => date.toLocaleDateString(undefined, options);
  const weekDates = () => Array.from({ length: 7 }, (_, index) => {
    const date = weekStart(today);
    date.setDate(date.getDate() + index);
    return date;
  });
  const dateInWeek = (key) => {
    if (!key) return false;
    const date = dateFromKey(key);
    return date >= weekStart(today) && date <= weekEnd(today);
  };
  const sortByDate = (a, b) => a.date.localeCompare(b.date) || (a.time || "99:99").localeCompare(b.time || "99:99");
  const displayTime = (time) => {
    if (!time) return "Any time";
    const [hour, minute] = time.split(":").map(Number);
    return new Date(2000, 0, 1, hour, minute).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  };
  const daysUntil = (date) => Math.round((dateFromKey(date) - today) / 86400000);
  const relativeDay = (date) => {
    const days = daysUntil(date);
    if (days === 0) return "Today";
    if (days === 1) return "Tomorrow";
    if (days === -1) return "Yesterday";
    return formatDate(date, { weekday: "short", month: "short", day: "numeric" });
  };

  const navButtons = [...document.querySelectorAll(".nav-link")];
  const views = [...document.querySelectorAll(".view")];
  const content = document.querySelector(".content");
  let currentViewName = "dashboard";
  let lastContentScrollTop = 0;
  const viewHistory = [];
  const syncNavigationControls = () => {
    const appShell = document.querySelector("#app-shell");
    const sidebar = document.querySelector("#sidebar");
    const desktop = window.matchMedia("(min-width: 821px)").matches;
    const sidebarOpen = desktop ? !appShell.classList.contains("sidebar-collapsed") : sidebar.classList.contains("open");
    const navigationControl = document.querySelector("#mobile-menu");
    document.querySelector("#back-button").hidden = currentViewName === "dashboard";
    navigationControl.hidden = currentViewName !== "dashboard" || (!desktop && sidebarOpen);
    navigationControl.setAttribute("aria-expanded", String(sidebarOpen));
  };
  const renderAll = () => {
    renderDashboard();
    renderAgenda();
    renderAnalytics();
    renderDocuments();
  };
  document.querySelectorAll(".brand-mark img, .splash-from img").forEach((image) => {
    const showFallback = () => image.parentElement.classList.add("logo-unavailable");
    image.addEventListener("error", showFallback, { once: true });
    if (image.complete && image.naturalWidth === 0) showFallback();
  });
  const showView = (name, { recordHistory = true } = {}) => {
    const viewName = document.querySelector(`#view-${name}`) ? name : "dashboard";
    if (viewName !== currentViewName && recordHistory) {
      viewHistory.push(currentViewName);
      if (viewHistory.length > 20) viewHistory.shift();
    }
    currentViewName = viewName;
    views.forEach((view) => view.classList.toggle("active", view.id === `view-${viewName}`));
    navButtons.forEach((button) => button.classList.toggle("active", button.dataset.view === viewName));
    const label = { dashboard: "Overview", agenda: "Agenda board", calendar: "Calendar", analytics: "Analytics", documents: "Documents", settings: "Settings" }[viewName];
    document.querySelector("#current-section").textContent = label;
    const appShell = document.querySelector("#app-shell");
    const sidebar = document.querySelector("#sidebar");
    const desktop = window.matchMedia("(min-width: 821px)").matches;
    if (!desktop) sidebar.classList.remove("open");
    appShell.classList.toggle("sidebar-menu-open", !desktop && sidebar.classList.contains("open"));
    syncNavigationControls();
    appShell.classList.remove("header-hidden");
    lastContentScrollTop = 0;
    content.scrollTo({ top: 0, behavior: "smooth" });
  };
  content.addEventListener("scroll", () => {
    const scrollTop = content.scrollTop;
    const appShell = document.querySelector("#app-shell");
    if (scrollTop <= 8 || scrollTop < lastContentScrollTop - 4) {
      appShell.classList.remove("header-hidden");
    } else if (scrollTop > lastContentScrollTop + 4) {
      appShell.classList.add("header-hidden");
    }
    lastContentScrollTop = scrollTop;
  }, { passive: true });
  const applyPreferences = () => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.dataset.mode = preferences.darkMode ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]').content = preferences.darkMode ? "#101a29" : "#ffffff";
    document.querySelector("#settings-name").value = preferences.displayName;
    document.querySelector("#profile-name").textContent = preferences.displayName;
    document.querySelector("#greeting-name").textContent = preferences.displayName === "Personal workspace" ? "" : `, ${preferences.displayName}`;
    const initial = preferences.displayName.trim().charAt(0).toUpperCase() || "S";
    const profilePhoto = preferences.profilePhoto;
    const sidebarPhoto = document.querySelector("#sidebar-profile-photo");
    const sidebarInitial = document.querySelector("#profile-avatar-initial");
    const settingsPhoto = document.querySelector("#profile-photo-image");
    const settingsInitial = document.querySelector("#profile-photo-initial");
    [sidebarPhoto, settingsPhoto].forEach((image) => {
      image.hidden = !profilePhoto;
      if (profilePhoto) image.src = profilePhoto;
      else image.removeAttribute("src");
    });
    sidebarInitial.textContent = initial;
    sidebarInitial.hidden = Boolean(profilePhoto);
    settingsInitial.textContent = initial;
    settingsInitial.hidden = Boolean(profilePhoto);
    document.querySelector("#profile-photo-preview").setAttribute("aria-label", profilePhoto ? "Profile photo" : `Profile photo placeholder for ${preferences.displayName}`);
    document.querySelector("#remove-profile-photo").hidden = !profilePhoto;
    document.querySelector("#dark-mode-toggle").checked = preferences.darkMode;
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      const selected = button.dataset.themeChoice === preferences.theme;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  };
  const settingsForm = document.querySelector("#settings-form");
  settingsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const displayName = settingsForm.elements.displayName.value.trim();
    if (!displayName) {
      document.querySelector("#settings-status").textContent = "Please enter a display name.";
      return;
    }
    const previousName = preferences.displayName;
    preferences.displayName = displayName;
    try {
      savePreferences();
      applyPreferences();
      document.querySelector("#settings-status").textContent = "Profile saved in this browser.";
    } catch (error) {
      preferences.displayName = previousName;
      applyPreferences();
      document.querySelector("#settings-status").textContent = `Could not save your profile: ${error.message}`;
    }
  });
  const profilePhotoInput = document.querySelector("#profile-photo-input");
  profilePhotoInput.addEventListener("change", async () => {
    const file = profilePhotoInput.files[0];
    if (!file) return;
    const status = document.querySelector("#settings-status");
    const previousPhoto = preferences.profilePhoto;
    try {
      preferences.profilePhoto = await readProfilePhoto(file);
      try {
        savePreferences();
      } catch (error) {
        preferences.profilePhoto = previousPhoto;
        applyPreferences();
        throw error;
      }
      applyPreferences();
      status.textContent = "Profile photo saved in this browser.";
    } catch (error) {
      status.textContent = `Could not save your profile photo: ${error.message}`;
    } finally {
      profilePhotoInput.value = "";
    }
  });
  document.querySelector("#remove-profile-photo").addEventListener("click", () => {
    const previousPhoto = preferences.profilePhoto;
    preferences.profilePhoto = "";
    try {
      savePreferences();
      applyPreferences();
      document.querySelector("#settings-status").textContent = "Profile photo removed.";
    } catch (error) {
      preferences.profilePhoto = previousPhoto;
      applyPreferences();
      document.querySelector("#settings-status").textContent = `Could not remove your profile photo: ${error.message}`;
    }
  });
  document.querySelector("#dark-mode-toggle").addEventListener("change", (event) => {
    const previousMode = preferences.darkMode;
    preferences.darkMode = event.currentTarget.checked;
    try {
      savePreferences();
      applyPreferences();
      document.querySelector("#settings-status").textContent = `Dark mode ${preferences.darkMode ? "enabled" : "disabled"}.`;
    } catch (error) {
      preferences.darkMode = previousMode;
      applyPreferences();
      document.querySelector("#settings-status").textContent = `Could not save dark mode: ${error.message}`;
    }
  });
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextTheme = button.dataset.themeChoice;
      const previousTheme = preferences.theme;
      preferences.theme = nextTheme;
      try {
        savePreferences();
        applyPreferences();
      } catch (error) {
        preferences.theme = previousTheme;
        applyPreferences();
        notify(`Could not save your appearance setting: ${error.message}`);
      }
    });
  });
  const openModal = (id) => {
    const modal = document.querySelector(`#${id}`);
    modal.hidden = false;
    const firstFocusable = modal.querySelector("input:not([type=hidden]), [contenteditable=true], button:not([disabled])");
    setTimeout(() => firstFocusable?.focus(), 30);
  };
  const closeModal = (modal) => {
    modal.hidden = true;
    if (modal.id === "document-modal") {
      document.querySelector("#preview-toggle")?.classList.remove("active");
      document.querySelector("#document-editor").hidden = false;
      document.querySelector("#document-preview").hidden = true;
    }
  };

  const renderDashboard = () => {
    const hour = new Date().getHours();
    document.querySelector("#greeting").textContent = hour < 12 ? "YOUR DAY, AT A GLANCE" : hour < 18 ? "A MOMENT FOR YOURSELF" : "WINDING DOWN FOR TODAY";
    document.querySelector("#greeting-time").textContent = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    document.querySelector("#today-label").textContent = new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    const todayItems = state.agendas.filter((item) => item.date === dateKey(today)).sort(sortByDate);
    document.querySelector("#today-summary").textContent = todayItems.length ? `${todayItems.length} ${todayItems.length === 1 ? "activity" : "activities"} on your schedule` : "Your schedule for today";
    document.querySelector("#today-list").innerHTML = todayItems.map((item) => `
      <div class="today-item ${item.status === "completed" ? "completed" : ""} ${isOverdue(item) ? "overdue" : ""}">
        <span class="item-time">${escapeHtml(displayTime(item.time))}</span><span class="item-line"></span>
        <div class="item-details"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.description || (item.deadline ? `Deadline ${formatDate(item.deadline)}` : "No additional details"))}</p></div>
        <span class="item-status ${item.status === "completed" ? "status-completed" : isOverdue(item) ? "status-overdue" : ""}">${item.status === "completed" ? "Done" : isOverdue(item) ? "Overdue" : ""}</span>
      </div>`).join("");
    document.querySelector("#today-empty").hidden = todayItems.length > 0;
    const openCount = state.agendas.filter((item) => item.status !== "completed").length;
    document.querySelector("#nav-open-count").textContent = openCount;
    document.querySelector("#dashboard-stat-pending").textContent = openCount;
    document.querySelector("#dashboard-stat-overdue").textContent = state.agendas.filter((item) => item.status !== "completed" && isOverdue(item)).length;
    const upcoming = state.agendas.filter((item) => item.status !== "completed")
      .map((item) => ({ ...item, dueDate: item.deadline || item.date }))
      .filter((item) => item.dueDate >= dateKey(today) && daysUntil(item.dueDate) <= 14)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 4);
    document.querySelector("#upcoming-list").innerHTML = upcoming.map((item) => `
      <div class="upcoming-item"><div class="date-badge"><span>${escapeHtml(dateFromKey(item.dueDate).toLocaleDateString(undefined, { month: "short" }))}</span><strong>${dateFromKey(item.dueDate).getDate()}</strong></div>
      <div class="upcoming-copy"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(relativeDay(item.dueDate))}${item.deadline ? " · Deadline" : ""}</span></div><i class="priority-dot ${item.priority === "normal" ? "" : item.priority}"></i></div>`).join("");
    document.querySelector("#upcoming-empty").hidden = upcoming.length > 0;
    const weekly = state.agendas.filter((item) => dateInWeek(item.date));
    const completed = weekly.filter((item) => item.status === "completed").length;
    document.querySelector("#dashboard-stat-weekly").textContent = weekly.length;
    document.querySelector("#dashboard-stat-completed").textContent = completed;
    const rate = weekly.length ? Math.round(completed / weekly.length * 100) : 0;
    document.querySelector("#focus-percent").textContent = `${rate}%`;
    document.querySelector("#focus-count").textContent = `${completed} of ${weekly.length}`;
    document.querySelector("#progress-ring").style.background = `conic-gradient(var(--purple) ${rate}%, #efedf5 0)`;
    document.querySelector("#week-range").textContent = `${formatDate(dateKey(weekStart(today)), { month: "short", day: "numeric" })} – ${formatDate(dateKey(weekEnd(today)), { month: "short", day: "numeric" })}`;
    const days = weekDates();
    const dayActivities = days.map((date) => {
      const key = dateKey(date);
      const activities = state.agendas.filter((item) => item.date === key);
      return { date, key, activities, counts: countAgendaStatuses(activities) };
    });
    const max = Math.max(3, ...dayActivities.map(({ activities }) => activities.length));
    const barHeight = (value) => value ? Math.max(12, value / max * 190) : 3;
    document.querySelector("#week-chart").innerHTML = dayActivities.map(({ date, key, counts }) => `
      <div class="day-column ${key === dateKey(today) ? "today" : ""}" role="group" aria-label="${escapeHtml(dayName(date, { weekday: "long" }))}">
        <div class="bar-pair">
          <span class="bar in-progress" role="img" aria-label="${counts.inProgress} in progress" title="${counts.inProgress} in progress" style="height:${barHeight(counts.inProgress)}px"></span>
          <span class="bar finished" role="img" aria-label="${counts.completed} completed" title="${counts.completed} completed" style="height:${barHeight(counts.completed)}px"></span>
          <span class="bar overdue" role="img" aria-label="${counts.overdue} overdue" title="${counts.overdue} overdue" style="height:${barHeight(counts.overdue)}px"></span>
        </div><span class="day-name">${dayName(date)}</span>
      </div>`).join("");
    document.querySelector("#week-total").textContent = `${completed} of ${weekly.length} complete`;
  };

  let agendaPeriod = "all";
  let agendaSelectedDate = "";
  let calendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const renderCalendar = () => {
    const firstOfMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
    const calendarCellCount = (mondayOffset + new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate()) > 35 ? 42 : 35;
    const eventsByDate = new Map();
    const addCalendarEvent = (date, item, kind) => {
      if (!date) return;
      const events = eventsByDate.get(date) || [];
      events.push({ item, kind });
      eventsByDate.set(date, events);
    };
    state.agendas.forEach((item) => {
      addCalendarEvent(item.date, item, "activity");
      if (item.deadline && item.deadline !== item.date) addCalendarEvent(item.deadline, item, "deadline");
    });
    const colorClass = ({ item, kind }) => {
      if (item.status === "completed") return "calendar-event-completed";
      if (isOverdue(item)) return "calendar-event-overdue";
      if (kind === "deadline") return "calendar-event-deadline";
      if (item.priority === "high") return "calendar-event-high";
      if (item.priority === "low") return "calendar-event-low";
      return "calendar-event-normal";
    };
    document.querySelector("#calendar-month-label").textContent = calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    document.querySelector("#calendar-grid").innerHTML = Array.from({ length: calendarCellCount }, (_, index) => {
      const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1 - mondayOffset + index);
      const key = dateKey(date);
      const events = eventsByDate.get(key) || [];
      const visibleEvents = events.slice(0, 2);
      const selected = key === agendaSelectedDate;
      const fullDate = date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
      const eventDescription = events.map(({ item, kind }) => `${kind === "deadline" ? "Deadline" : "Activity"}: ${item.title}`).join("; ");
      const classes = ["calendar-day"];
      if (date.getMonth() !== calendarMonth.getMonth()) classes.push("outside-month");
      if (key === dateKey(today)) classes.push("today");
      if (selected) classes.push("selected");
      return `<button class="${classes.join(" ")}" type="button" data-calendar-date="${key}" aria-label="${escapeHtml(fullDate)}. ${escapeHtml(eventDescription || "No scheduled activities or deadlines")}" aria-pressed="${selected}"${key === dateKey(today) ? ' aria-current="date"' : ""}>
        <span class="calendar-day-number">${date.getDate()}</span>
        <span class="calendar-events">${visibleEvents.map((entry) => {
          const label = entry.kind === "deadline" ? `Due: ${entry.item.title}` : entry.item.title;
          return `<span class="calendar-event ${colorClass(entry)}" title="${escapeHtml(label)}">${escapeHtml(label)}</span>`;
        }).join("")}${events.length > visibleEvents.length ? `<span class="calendar-more">+${events.length - visibleEvents.length} more</span>` : ""}</span>
      </button>`;
    }).join("");
    const selectedEvents = agendaSelectedDate ? eventsByDate.get(agendaSelectedDate) || [] : [];
    document.querySelector("#calendar-selection-label").textContent = agendaSelectedDate
      ? `${selectedEvents.length} ${selectedEvents.length === 1 ? "activity or deadline" : "activities or deadlines"} for ${formatDate(agendaSelectedDate, { weekday: "long", month: "short", day: "numeric" })}.`
      : "Select a date to view its activities and deadlines.";
    document.querySelector("#calendar-show-all").hidden = !agendaSelectedDate;

    const focusDate = agendaSelectedDate || dateKey(today);
    const focusEvents = (eventsByDate.get(focusDate) || []).slice().sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "activity" ? -1 : 1;
      return (a.item.time || "").localeCompare(b.item.time || "");
    });
    document.querySelector("#calendar-day-heading").textContent = agendaSelectedDate ? "Selected day" : "Today's focus";
    document.querySelector("#calendar-day-caption").textContent = formatDate(focusDate, { weekday: "long", month: "long", day: "numeric" });
    document.querySelector("#calendar-day-list").innerHTML = focusEvents.length
      ? focusEvents.map(({ item, kind }) => {
        const detail = kind === "deadline" ? "Deadline" : displayTime(item.time);
        return `<div class="calendar-day-item"><i class="calendar-day-item-dot ${colorClass({ item, kind })}" aria-hidden="true"></i><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(detail)}</small></span></div>`;
      }).join("")
      : '<div class="calendar-day-empty">Nothing planned for this day.</div>';

    const isInCalendarMonth = (key) => {
      if (!key) return false;
      const date = dateFromKey(key);
      return date.getFullYear() === calendarMonth.getFullYear() && date.getMonth() === calendarMonth.getMonth();
    };
    const monthAgendas = state.agendas.filter((item) => isInCalendarMonth(item.date) || isInCalendarMonth(item.deadline));
    const completedCount = monthAgendas.filter((item) => item.status === "completed").length;
    const pendingCount = monthAgendas.length - completedCount;
    const overdueCount = monthAgendas.filter((item) => isOverdue(item)).length;
    const completionRate = monthAgendas.length ? Math.round(completedCount / monthAgendas.length * 100) : 0;
    const monthLabel = calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    const periodText = `Activities scheduled or due in ${monthLabel}`;
    document.querySelector("#calendar-gauge-period").textContent = periodText;
    document.querySelector("#calendar-gauge-modal-period").textContent = periodText;
    document.querySelector("#calendar-gauge-expand").setAttribute(
      "aria-label",
      `Expand task completion gauge: ${completionRate}% complete, ${completedCount} completed, ${pendingCount} pending, ${overdueCount} overdue`
    );
    ["#calendar-gauge-ring", "#calendar-gauge-modal-ring"].forEach((selector) => {
      document.querySelector(selector).style.setProperty("--gauge-rate", `${completionRate}%`);
    });
    document.querySelector("#calendar-gauge-rate").textContent = `${completionRate}%`;
    document.querySelector("#calendar-gauge-modal-rate").textContent = `${completionRate}%`;
    document.querySelector("#calendar-gauge-completed").textContent = completedCount;
    document.querySelector("#calendar-gauge-modal-completed").textContent = completedCount;
    document.querySelector("#calendar-gauge-pending").textContent = pendingCount;
    document.querySelector("#calendar-gauge-modal-pending").textContent = pendingCount;
    document.querySelector("#calendar-gauge-overdue").textContent = overdueCount;
    document.querySelector("#calendar-gauge-modal-overdue").textContent = overdueCount;
  };
  const renderAgenda = () => {
    const query = document.querySelector("#agenda-search").value.trim().toLowerCase();
    const filter = document.querySelector("#agenda-filter").value;
    const matchesPeriod = (item) => {
      if (agendaPeriod === "date") return item.date === agendaSelectedDate || item.deadline === agendaSelectedDate;
      if (agendaPeriod === "day") return item.date === dateKey(today);
      if (agendaPeriod === "week") return dateInWeek(item.date);
      if (agendaPeriod === "month") {
        const date = dateFromKey(item.date);
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
      }
      return true;
    };
    const items = state.agendas.filter((item) => {
      const matchesSearch = `${item.title} ${item.description}`.toLowerCase().includes(query);
      const matchesStatus = filter === "all" || (filter === "overdue" ? isOverdue(item) : item.status === filter);
      return matchesSearch && matchesStatus && matchesPeriod(item);
    }).sort(sortByDate);
    const labels = { all: "All agendas", day: "Today's agendas", week: "This week's agendas", month: "This month's agendas" };
    const periodLabel = agendaPeriod === "date"
      ? `Scheduled or due on ${formatDate(agendaSelectedDate, { weekday: "short", month: "short", day: "numeric" })}`
      : labels[agendaPeriod];
    document.querySelector("#agenda-date-label").textContent = `${periodLabel} · ${items.length}`;
    document.querySelectorAll(".view-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.period === agendaPeriod));
    document.querySelector("#agenda-list").innerHTML = items.map((item) => `
      <article class="agenda-row ${item.status === "completed" ? "is-completed" : ""} ${isOverdue(item) ? "overdue-row" : ""}">
        <button class="agenda-check" data-complete="${escapeHtml(item.id)}" aria-label="${item.status === "completed" ? "Mark as in progress" : "Mark as completed"}" title="${item.status === "completed" ? "Mark in progress" : "Mark complete"}"><span>${item.status === "completed" ? "✓" : ""}</span></button>
        <div class="agenda-copy"><div class="agenda-title-line"><strong>${escapeHtml(item.title)}</strong><span class="priority-label priority-${escapeHtml(item.priority)}">${escapeHtml(item.priority)}</span></div>
          ${item.description ? `<p class="agenda-description">${escapeHtml(item.description)}</p>` : ""}
          <div class="agenda-meta"><span>▦ ${escapeHtml(relativeDay(item.date))}${item.date !== dateKey(today) ? ` · ${escapeHtml(formatDate(item.date))}` : ""}</span><span>◷ ${escapeHtml(displayTime(item.time))}</span>${item.deadline ? `<span class="deadline-label">⚑ ${isOverdue(item) ? "Overdue · " : ""}Due ${escapeHtml(formatDate(item.deadline))}</span>` : ""}</div></div>
        <div class="agenda-row-actions"><button class="row-action" data-edit-agenda="${escapeHtml(item.id)}" title="Edit agenda" aria-label="Edit ${escapeHtml(item.title)}">✎</button><button class="row-action delete" data-delete-agenda="${escapeHtml(item.id)}" title="Delete agenda" aria-label="Delete ${escapeHtml(item.title)}">×</button></div>
      </article>`).join("");
    document.querySelector("#agenda-empty").hidden = items.length > 0;
    document.querySelector("#agenda-empty").querySelector("strong").textContent = state.agendas.length ? "No agendas match this view." : "Your next great day starts here.";
    document.querySelector("#agenda-empty").querySelector("p").textContent = state.agendas.length ? "Try changing the filters or searching for something else." : "Add an agenda to plan your schedule and keep important dates in view.";
    renderCalendar();
  };

  let selectedAnalyticsCategory = "";
  let analyticsCategories = { created: [], completed: [], pending: [], overdue: [] };
  const analyticsCategoryLabels = {
    created: "Agendas created this week",
    completed: "Activities completed this week",
    pending: "Still in progress",
    overdue: "Overdue agendas"
  };
  const renderAnalyticsDrilldown = () => {
    const panel = document.querySelector("#analytics-drilldown");
    const items = analyticsCategories[selectedAnalyticsCategory] || [];
    document.querySelectorAll("[data-analytics-category]").forEach((card) => {
      const selected = card.dataset.analyticsCategory === selectedAnalyticsCategory;
      card.classList.toggle("is-selected", selected);
      card.setAttribute("aria-expanded", String(selected));
    });
    panel.hidden = !selectedAnalyticsCategory;
    if (!selectedAnalyticsCategory) return;

    document.querySelector("#analytics-drilldown-title").textContent = analyticsCategoryLabels[selectedAnalyticsCategory];
    document.querySelector("#analytics-drilldown-summary").textContent = `${items.length} ${items.length === 1 ? "agenda" : "agendas"} in this category.`;
    document.querySelector("#analytics-drilldown-list").innerHTML = items.slice().sort(sortByDate).map((item) => {
      const status = item.status === "completed" ? "completed" : isOverdue(item) ? "overdue" : "pending";
      const statusLabel = status === "completed" ? "Completed" : status === "overdue" ? "Overdue" : "In progress";
      const scheduled = `${formatDate(item.date, { weekday: "short", month: "short", day: "numeric" })} · ${displayTime(item.time)}`;
      const deadline = item.deadline ? ` · Due ${formatDate(item.deadline)}` : "";
      return `<article class="analytics-agenda-item">
        <div class="analytics-agenda-copy"><strong>${escapeHtml(item.title)}</strong>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}<small>${escapeHtml(scheduled + deadline)}</small></div>
        <span class="priority-label priority-${escapeHtml(item.priority)}">${escapeHtml(item.priority)}</span>
        <span class="analytics-agenda-status analytics-agenda-status-${status}">${statusLabel}</span>
      </article>`;
    }).join("");
    document.querySelector("#analytics-drilldown-empty").hidden = items.length > 0;
  };

  const renderAnalytics = () => {
    const start = weekStart(today);
    const end = weekEnd(today);
    const weekly = state.agendas.filter((item) => dateInWeek(item.date));
    const created = state.agendas.filter((item) => item.createdAt && new Date(item.createdAt) >= start && new Date(item.createdAt) < new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1));
    const completed = weekly.filter((item) => item.status === "completed");
    const pending = state.agendas.filter((item) => item.status !== "completed");
    const overdue = pending.filter(isOverdue);
    analyticsCategories = { created, completed, pending, overdue };
    const rate = weekly.length ? Math.round(completed.length / weekly.length * 100) : 0;
    document.querySelector("#analytics-week-range").textContent = `${formatDate(dateKey(start), { month: "short", day: "numeric" })} – ${formatDate(dateKey(end), { month: "short", day: "numeric" })}`;
    document.querySelector("#stat-created").textContent = created.length;
    document.querySelector("#stat-created-foot").textContent = state.agendas.length ? `${state.agendas.length} agendas in your workspace` : "A good week starts with a plan.";
    document.querySelector("#stat-completed").textContent = completed.length;
    document.querySelector("#stat-pending").textContent = pending.length;
    document.querySelector("#stat-overdue").textContent = overdue.length;
    document.querySelector("#stat-overdue-foot").textContent = overdue.length ? "A quick check-in could help." : "You have it under control.";
    document.querySelector("#completion-rate").textContent = `${rate}%`;
    document.querySelector("#completion-ring").style.background = `conic-gradient(var(--purple) ${rate}%, #efedf5 0)`;
    document.querySelector("#completion-numbers").textContent = `${completed.length} of ${weekly.length} agendas`;
    const allCompleted = state.agendas.filter((item) => item.status === "completed").length;
    const agendaRate = state.agendas.length ? Math.round(allCompleted / state.agendas.length * 100) : 0;
    const withDeadlines = state.agendas.filter((item) => item.deadline);
    const metDeadlines = withDeadlines.filter((item) => item.status === "completed" && (!item.completedAt || dateKey(new Date(item.completedAt)) <= item.deadline)).length;
    const deadlineRate = withDeadlines.length ? Math.round(metDeadlines / withDeadlines.length * 100) : 0;
    document.querySelector("#agenda-progress-label").textContent = `${agendaRate}%`;
    document.querySelector("#agenda-progress-bar").style.width = `${agendaRate}%`;
    document.querySelector("#deadline-progress-label").textContent = `${deadlineRate}%`;
    document.querySelector("#deadline-progress-bar").style.width = `${deadlineRate}%`;
    const days = weekDates();
    const dayActivities = days.map((date) => {
      const activities = state.agendas.filter((item) => item.date === dateKey(date));
      return { date, activities, counts: countAgendaStatuses(activities) };
    });
    const max = Math.max(3, ...dayActivities.map(({ activities }) => activities.length));
    const barHeight = (value) => value ? Math.max(12, value / max * 170) : 3;
    document.querySelector("#analytics-chart").innerHTML = dayActivities.map(({ date, counts }) => `
      <div class="day-column ${dateKey(date) === dateKey(today) ? "today" : ""}" role="group" aria-label="${escapeHtml(dayName(date, { weekday: "long" }))}">
        <div class="bar-pair">
          <span class="bar in-progress" role="img" aria-label="${counts.inProgress} in progress" title="${counts.inProgress} in progress" style="height:${barHeight(counts.inProgress)}px"></span>
          <span class="bar finished" role="img" aria-label="${counts.completed} completed" title="${counts.completed} completed" style="height:${barHeight(counts.completed)}px"></span>
          <span class="bar overdue" role="img" aria-label="${counts.overdue} overdue" title="${counts.overdue} overdue" style="height:${barHeight(counts.overdue)}px"></span>
        </div><span class="day-name">${dayName(date)}</span>
      </div>`).join("");
    renderAnalyticsDrilldown();
  };

  const renderDocuments = () => {
    const query = document.querySelector("#document-search").value.trim().toLowerCase();
    const documents = state.documents.filter((doc) => `${doc.title} ${plainText(doc.content)}`.toLowerCase().includes(query))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    document.querySelector("#document-count").innerHTML = `Your documents <span>${state.documents.length}</span>`;
    document.querySelector("#document-grid").innerHTML = documents.map((doc) => {
      const plain = plainText(doc.content).replace(/\s+/g, " ").trim();
      const updated = doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";
      return `<article class="document-card" data-open-document="${escapeHtml(doc.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(doc.title)}">
        <div class="document-card-top"><span class="document-card-icon">▤</span><div class="document-card-actions"><button class="row-action delete" data-delete-document="${escapeHtml(doc.id)}" title="Delete document" aria-label="Delete ${escapeHtml(doc.title)}">×</button></div></div>
        <h3>${escapeHtml(doc.title)}</h3><p class="document-excerpt">${escapeHtml(plain || "A blank page, ready for your next idea.")}</p>
        <div class="document-card-foot"><span>Edited ${escapeHtml(updated)}</span><span>Open →</span></div></article>`;
    }).join("");
    document.querySelector("#documents-empty").hidden = documents.length > 0;
    document.querySelector("#documents-empty").querySelector("strong").textContent = state.documents.length ? "No documents found." : "A blank page is full of possibility.";
    document.querySelector("#documents-empty").querySelector("p").textContent = state.documents.length ? "Try a different search term." : "Create a document for your next idea, meeting notes or project brief.";
  };

  function plainText(html) {
    const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    return doc.body.textContent || "";
  }

  const sanitizeContent = (html) => {
    const parsed = new DOMParser().parseFromString(String(html || ""), "text/html");
    const allowed = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE"]);
    const clean = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          clean(child);
          if (!allowed.has(child.tagName)) {
            child.replaceWith(...child.childNodes);
          } else {
            [...child.attributes].forEach((attribute) => child.removeAttribute(attribute.name));
          }
        } else if (child.nodeType !== Node.TEXT_NODE) {
          child.remove();
        }
      });
    };
    clean(parsed.body);
    return parsed.body.innerHTML;
  };

  const agendaModal = document.querySelector("#agenda-modal");
  const agendaForm = document.querySelector("#agenda-form");
  const agendaFields = agendaForm.elements;
  const resetAgendaForm = () => {
    agendaForm.reset();
    agendaFields.id.value = "";
    agendaFields.date.value = dateKey(today);
    agendaFields.priority.value = "normal";
    agendaFields.status.value = "pending";
    document.querySelector("#agenda-modal-title").textContent = "New agenda";
    document.querySelector("#agenda-submit").textContent = "Save agenda";
    document.querySelector("#agenda-error").textContent = "";
  };
  const editAgenda = (id) => {
    const item = state.agendas.find((agenda) => agenda.id === id);
    if (!item) return;
    resetAgendaForm();
    agendaFields.id.value = item.id;
    agendaFields.title.value = item.title;
    agendaFields.description.value = item.description || "";
    agendaFields.date.value = item.date;
    agendaFields.time.value = item.time || "";
    agendaFields.deadline.value = item.deadline || "";
    agendaFields.priority.value = item.priority;
    agendaFields.status.value = item.status;
    document.querySelector("#agenda-modal-title").textContent = "Edit agenda";
    document.querySelector("#agenda-submit").textContent = "Save changes";
    openModal("agenda-modal");
  };
  const toggleAgenda = (id) => {
    const item = state.agendas.find((agenda) => agenda.id === id);
    if (!item) return;
    const next = {
      ...item,
      status: item.status === "completed" ? "pending" : "completed",
      completedAt: item.status === "completed" ? null : currentTime()
    };
    saveAgendaRecord(next).then((saved) => {
      Object.assign(item, saved);
      renderAll();
      notify(saved.status === "completed" ? "Nice work — agenda completed." : "Agenda moved back to in progress.");
    }).catch((error) => {
      notify(`Could not update agenda: ${error.message}`);
    });
  };
  agendaForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = new FormData(agendaForm);
    const title = String(formData.get("title") || "").trim();
    const date = String(formData.get("date") || "");
    const deadline = String(formData.get("deadline") || "");
    if (!title || !date) {
      document.querySelector("#agenda-error").textContent = "Please add a title and date.";
      return;
    }
    if (deadline && deadline < date) {
      document.querySelector("#agenda-error").textContent = "The deadline cannot be earlier than the scheduled date.";
      return;
    }
    const existing = state.agendas.find((item) => item.id === formData.get("id"));
    const status = String(formData.get("status"));
    const item = {
      id: existing?.id || uid(),
      title,
      description: String(formData.get("description") || "").trim(),
      date,
      time: String(formData.get("time") || ""),
      deadline,
      priority: String(formData.get("priority") || "normal"),
      status,
      createdAt: existing?.createdAt || currentTime(),
      completedAt: status === "completed" ? (existing?.status === "completed" ? existing.completedAt : currentTime()) : null
    };
    const submit = document.querySelector("#agenda-submit");
    submit.disabled = true;
    try {
      const saved = await saveAgendaRecord(item);
      if (existing) Object.assign(existing, saved);
      else state.agendas.push(saved);
      closeModal(agendaModal);
      renderAll();
      notify(existing ? "Agenda updated." : "Agenda added to your board.");
    } catch (error) {
      document.querySelector("#agenda-error").textContent = `Could not save agenda: ${error.message}`;
    } finally {
      submit.disabled = false;
    }
  });

  const documentModal = document.querySelector("#document-modal");
  const documentForm = document.querySelector("#document-form");
  const editor = document.querySelector("#document-editor");
  const preview = document.querySelector("#document-preview");
  const docFields = documentForm.elements;
  const resetDocumentForm = () => {
    documentForm.reset();
    docFields.id.value = "";
    editor.innerHTML = "";
    editor.hidden = false;
    preview.hidden = true;
    preview.innerHTML = "";
    document.querySelector("#document-modal-title").textContent = "New document";
    document.querySelector("#document-submit").textContent = "Save document";
    document.querySelector("#document-error").textContent = "";
    document.querySelector("#preview-toggle").classList.remove("active");
    document.querySelector("#saved-status").textContent = "Saved in this browser";
  };
  const editDocument = (id) => {
    const doc = state.documents.find((documentItem) => documentItem.id === id);
    if (!doc) return;
    resetDocumentForm();
    docFields.id.value = doc.id;
    docFields.title.value = doc.title;
    editor.innerHTML = sanitizeContent(doc.content);
    document.querySelector("#document-modal-title").textContent = "Edit document";
    document.querySelector("#document-submit").textContent = "Save changes";
    openModal("document-modal");
  };
  documentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const title = String(docFields.title.value || "").trim();
    const content = sanitizeContent(editor.innerHTML);
    if (!title) {
      document.querySelector("#document-error").textContent = "Please give your document a title.";
      return;
    }
    const existing = state.documents.find((item) => item.id === docFields.id.value);
    const documentItem = { id: existing?.id || uid(), title, content, updatedAt: currentTime() };
    const submit = document.querySelector("#document-submit");
    submit.disabled = true;
    try {
      const saved = await saveDocumentRecord(documentItem);
      if (existing) Object.assign(existing, saved);
      else state.documents.push(saved);
      closeModal(documentModal);
      renderDocuments();
      notify(existing ? "Document updated." : "Document saved.");
    } catch (error) {
      document.querySelector("#document-error").textContent = `Could not save document: ${error.message}`;
    } finally {
      submit.disabled = false;
    }
  });
  document.querySelectorAll(".editor-toolbar [data-format]").forEach((button) => {
    button.addEventListener("click", () => {
      editor.focus();
      const command = button.dataset.format;
      if (command === "formatBlock") document.execCommand(command, false, `<${button.dataset.value}>`);
      else document.execCommand(command, false);
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });
  document.querySelector("#preview-toggle").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const show = preview.hidden;
    preview.innerHTML = `<h1>${escapeHtml(docFields.title.value || "Untitled document")}</h1>${sanitizeContent(editor.innerHTML)}`;
    preview.hidden = !show;
    editor.hidden = show;
    button.classList.toggle("active", show);
    button.textContent = show ? "Edit" : "Preview";
  });
  document.querySelector("#export-pdf").addEventListener("click", () => {
    if (!String(docFields.title.value || "").trim()) {
      document.querySelector("#document-error").textContent = "Add a document title before exporting.";
      docFields.title.focus();
      return;
    }
    preview.innerHTML = `<h1>${escapeHtml(docFields.title.value.trim())}</h1>${sanitizeContent(editor.innerHTML)}`;
    editor.hidden = true;
    preview.hidden = false;
    const previewButton = document.querySelector("#preview-toggle");
    previewButton.classList.add("active");
    previewButton.textContent = "Edit";
    window.print();
  });

  document.addEventListener("click", (event) => {
    const viewButton = event.target.closest("[data-view]");
    if (viewButton) { showView(viewButton.dataset.view); return; }
    const analyticsCard = event.target.closest("[data-analytics-category]");
    if (analyticsCard) {
      const category = analyticsCard.dataset.analyticsCategory;
      selectedAnalyticsCategory = selectedAnalyticsCategory === category ? "" : category;
      renderAnalyticsDrilldown();
      return;
    }
    if (event.target.closest("#analytics-drilldown-close")) {
      selectedAnalyticsCategory = "";
      renderAnalyticsDrilldown();
      return;
    }
    const action = event.target.closest("[data-action]");
    if (action?.dataset.action === "new-agenda") {
      resetAgendaForm();
      openModal("agenda-modal");
      return;
    }
    if (action?.dataset.action === "new-document") {
      resetDocumentForm();
      openModal("document-modal");
      return;
    }
    const closeButton = event.target.closest("[data-close]");
    if (closeButton) { closeModal(closeButton.closest(".modal-backdrop")); return; }
    const completeButton = event.target.closest("[data-complete]");
    if (completeButton) { toggleAgenda(completeButton.dataset.complete); return; }
    const editButton = event.target.closest("[data-edit-agenda]");
    if (editButton) { editAgenda(editButton.dataset.editAgenda); return; }
    const deleteAgendaButton = event.target.closest("[data-delete-agenda]");
    if (deleteAgendaButton) {
      const item = state.agendas.find((agenda) => agenda.id === deleteAgendaButton.dataset.deleteAgenda);
      if (item && window.confirm(`Delete "${item.title}"? This cannot be undone.`)) {
        deleteRecord("agendas", item.id).then(() => {
          state.agendas = state.agendas.filter((agenda) => agenda.id !== item.id);
          renderAll();
          notify("Agenda deleted.");
        }).catch((error) => notify(`Could not delete agenda: ${error.message}`));
      }
      return;
    }
    const deleteDocumentButton = event.target.closest("[data-delete-document]");
    if (deleteDocumentButton) {
      event.stopPropagation();
      const doc = state.documents.find((documentItem) => documentItem.id === deleteDocumentButton.dataset.deleteDocument);
      if (doc && window.confirm(`Delete "${doc.title}"? This cannot be undone.`)) {
        deleteRecord("documents", doc.id).then(() => {
          state.documents = state.documents.filter((documentItem) => documentItem.id !== doc.id);
          renderDocuments();
          notify("Document deleted.");
        }).catch((error) => notify(`Could not delete document: ${error.message}`));
      }
      return;
    }
    const openDoc = event.target.closest("[data-open-document]");
    if (openDoc) { editDocument(openDoc.dataset.openDocument); return; }
    if (event.target.classList.contains("modal-backdrop")) closeModal(event.target);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") document.querySelectorAll(".modal-backdrop:not([hidden])").forEach(closeModal);
    const analyticsCard = event.target.closest?.("[data-analytics-category]");
    if (analyticsCard && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      analyticsCard.click();
      return;
    }
    const card = event.target.closest?.("[data-open-document]");
    if (card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      editDocument(card.dataset.openDocument);
    }
  });
  navButtons.forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
  document.querySelector("#mobile-menu").addEventListener("click", () => {
    const sidebar = document.querySelector("#sidebar");
    const appShell = document.querySelector("#app-shell");
    if (window.matchMedia("(min-width: 821px)").matches) {
      sidebar.classList.remove("open");
      appShell.classList.remove("sidebar-menu-open");
      appShell.classList.toggle("sidebar-collapsed");
    } else {
      appShell.classList.remove("sidebar-collapsed");
      const open = sidebar.classList.toggle("open");
      appShell.classList.toggle("sidebar-menu-open", open);
    }
    syncNavigationControls();
  });
  document.querySelector(".main-area").addEventListener("click", (event) => {
    const sidebar = document.querySelector("#sidebar");
    if (
      window.matchMedia("(min-width: 821px)").matches ||
      !sidebar.classList.contains("open") ||
      event.target.closest?.("#mobile-menu, #back-button")
    ) return;
    sidebar.classList.remove("open");
    document.querySelector("#app-shell").classList.remove("sidebar-menu-open");
    syncNavigationControls();
  });
  window.addEventListener("resize", () => {
    const appShell = document.querySelector("#app-shell");
    const sidebar = document.querySelector("#sidebar");
    const desktop = window.matchMedia("(min-width: 821px)").matches;
    if (desktop) sidebar.classList.remove("open");
    appShell.classList.toggle("sidebar-menu-open", !desktop && sidebar.classList.contains("open"));
    syncNavigationControls();
  });
  document.querySelector("#back-button").addEventListener("click", () => {
    showView(viewHistory.pop() || "dashboard", { recordHistory: false });
  });
  document.querySelector("#calendar-gauge-expand").addEventListener("click", () => openModal("calendar-gauge-modal"));
  document.querySelector("#agenda-search").addEventListener("input", renderAgenda);
  document.querySelector("#agenda-filter").addEventListener("change", renderAgenda);
  document.querySelectorAll(".view-tab").forEach((button) => button.addEventListener("click", () => {
    agendaPeriod = button.dataset.period;
    agendaSelectedDate = "";
    renderAgenda();
  }));
  const changeCalendarMonth = (offset) => {
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + offset, 1);
    if (agendaPeriod === "date") {
      agendaPeriod = "all";
      agendaSelectedDate = "";
    }
    renderAgenda();
  };
  document.querySelector("#calendar-prev").addEventListener("click", () => changeCalendarMonth(-1));
  document.querySelector("#calendar-next").addEventListener("click", () => changeCalendarMonth(1));
  document.querySelector("#calendar-today").addEventListener("click", () => {
    calendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    agendaSelectedDate = dateKey(today);
    agendaPeriod = "date";
    renderAgenda();
  });
  document.querySelector("#calendar-show-all").addEventListener("click", () => {
    agendaSelectedDate = "";
    agendaPeriod = "all";
    renderAgenda();
  });
  document.querySelector("#calendar-grid").addEventListener("click", (event) => {
    const dateButton = event.target.closest("[data-calendar-date]");
    if (!dateButton) return;
    agendaSelectedDate = dateButton.dataset.calendarDate;
    const selectedDate = dateFromKey(agendaSelectedDate);
    calendarMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    agendaPeriod = "date";
    renderAgenda();
  });
  document.querySelector("#document-search").addEventListener("input", renderDocuments);
  document.querySelectorAll(".modal-backdrop").forEach((modal) => modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal(modal);
  }));

  const splashScreen = document.querySelector("#splash-screen");
  const welcomeScreen = document.querySelector("#welcome-screen");
  const authScreen = document.querySelector("#auth-screen");
  const appShell = document.querySelector("#app-shell");
  const showEntryScreen = (screen) => {
    splashScreen.hidden = screen !== "splash";
    welcomeScreen.hidden = screen !== "welcome";
    authScreen.hidden = screen !== "auth";
    appShell.hidden = screen !== "workspace";
  };
  document.querySelector("#welcome-continue").addEventListener("click", () => showEntryScreen("auth"));
  document.querySelector("#auth-back").addEventListener("click", () => showEntryScreen("welcome"));
  document.querySelector("#auth-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const displayName = event.currentTarget.elements.displayName.value.trim();
    if (!displayName) {
      notify("Please enter your name.");
      return;
    }
    const previousName = preferences.displayName;
    preferences.displayName = displayName;
    try {
      savePreferences();
      applyPreferences();
    } catch (error) {
      preferences.displayName = previousName;
      applyPreferences();
      notify(`Could not create your local profile: ${error.message}`);
      return;
    }
    showEntryScreen("workspace");
    renderAll();
    showView("dashboard");
    notify("Your local workspace is ready.");
  });
  document.querySelector("#return-to-welcome").addEventListener("click", () => showEntryScreen("welcome"));
  renderAll();
  applyPreferences();
  showView("dashboard");
  showEntryScreen("splash");
  window.setTimeout(() => showEntryScreen("auth"), 900);
})();
