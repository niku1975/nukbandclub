"use strict";

const OPEN = 9 * 60;
const CLOSE = 22 * 60;
const STEP = 30;
const STORAGE_KEY = "nuk-hot-music-bookings-v07";
const taipeiDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit"
});
const weekday = new Intl.DateTimeFormat("zh-TW", { timeZone: "UTC", weekday: "short" });

function getDays(now = new Date()) {
  const parts = Object.fromEntries(taipeiDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return Array.from({ length: 7 }, (_, offset) => {
    const day = new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day + offset));
    return {
      key: day.toISOString().slice(0, 10),
      label: `${day.getUTCMonth() + 1}/${day.getUTCDate()}`,
      weekday: weekday.format(day)
    };
  });
}

function clock(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(value => String(value).padStart(2, "0")).join(":");
}

function validRange(start, end) {
  return Number.isInteger(start) && Number.isInteger(end) &&
    start >= OPEN && start < end && end <= CLOSE && start % STEP === 0 && end % STEP === 0;
}

function getBookings(days) {
  const examples = [
    { date: days[0].key, start: 600, end: 660, name: "示範團員 A" },
    { date: days[2].key, start: 840, end: 930, name: "示範團員 B" },
    { date: days[4].key, start: 1080, end: 1140, name: "示範團員 C" }
  ];
  let saved = [];
  try {
    saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    // The schedule still shows examples when browser storage is unavailable.
  }

  const bookings = [];
  // A saved test takes precedence if a rolling example moves onto its date.
  for (const entry of [...(Array.isArray(saved) ? saved : []), ...examples]) {
    if (entry && days.some(day => day.key === entry.date) && validRange(entry.start, entry.end) &&
        typeof entry.name === "string" && entry.name.trim() && entry.name.length <= 30 &&
        !findConflict(bookings, entry)) {
      bookings.push(entry);
    }
  }
  return { bookings, saved: bookings.filter(entry => !examples.includes(entry)) };
}

function findConflict(bookings, request) {
  return bookings.find(entry => entry.date === request.date &&
    request.start < entry.end && entry.start < request.end);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function showFeedback(id, message) {
  const node = document.getElementById(id);
  node.textContent = message;
  node.hidden = !message;
}

function renderSchedule(days) {
  const { bookings } = getBookings(days);
  const table = document.getElementById("schedule");
  document.getElementById("week-range").textContent = days[0].label + " – " + days[6].label;
  table.replaceChildren();
  const header = table.createTHead().insertRow();
  const time = element("th", "時間");
  time.scope = "col";
  header.append(time);
  days.forEach((day, index) => {
    const cell = element("th", "", index === 0 ? "today" : "");
    cell.scope = "col";
    cell.setAttribute("aria-label", day.key + " " + day.weekday);
    cell.append(element("span", day.weekday, "weekday"),
      element("strong", String(Number(day.key.slice(-2))), "date-label"));
    if (index === 0) cell.append(element("small", "今天"));
    header.append(cell);
  });

  const body = table.createTBody();
  for (let start = OPEN; start <= CLOSE; start += STEP) {
    const row = body.insertRow();
    const hour = element("th", start % 60 === 0 ? clock(start) : "");
    hour.scope = "row";
    if (start % 60 !== 0) hour.setAttribute("aria-label", clock(start));
    row.append(hour);
    if (start === CLOSE) {
      row.className = "closing";
      row.insertCell().colSpan = days.length;
      break;
    }
    for (const day of days) {
      const entry = findConflict(bookings, { date: day.key, start, end: start + STEP });
      if (entry) {
        if (entry.start !== start) continue;
        const cell = row.insertCell();
        cell.className = "reserved";
        cell.rowSpan = (entry.end - entry.start) / STEP;
        const range = clock(entry.start) + "–" + clock(entry.end);
        const card = element("button", "", "booking-card");
        card.type = "button";
        card.setAttribute("aria-label", day.label + " " + entry.name + " " + range);
        card.append(element("strong", entry.name));
        if (cell.rowSpan > 1) card.append(element("span", range.replace(/:00/g, "")));
        card.addEventListener("click", () => {
          document.getElementById("detail-name").textContent = entry.name;
          document.getElementById("detail-time").textContent = day.key + " " + day.weekday + " · " + range;
          document.getElementById("details").showModal();
        });
        cell.append(card);
      } else {
        row.insertCell();
      }
    }
  }
}

function setupForm(days) {
  const form = document.getElementById("booking-form");
  const date = document.getElementById("date");
  const start = document.getElementById("start");
  const end = document.getElementById("end");
  const guest = document.getElementById("guest");
  const params = new URLSearchParams(location.search);
  for (const day of days) date.add(new Option(`${day.label} ${day.weekday}`, day.key));
  if (days.some(day => day.key === params.get("date"))) date.value = params.get("date");
  for (let minute = OPEN; minute < CLOSE; minute += STEP) {
    start.add(new Option(clock(minute), minute));
    if (clock(minute) === params.get("start")) start.value = minute;
  }

  function updateEnd() {
    const previous = Number(end.value);
    end.replaceChildren();
    for (let minute = Number(start.value) + STEP; minute <= CLOSE; minute += STEP) {
      end.add(new Option(clock(minute), minute));
    }
    if (validRange(Number(start.value), previous)) end.value = previous;
  }

  updateEnd();
  start.addEventListener("change", updateEnd);
  form.addEventListener("input", () => showFeedback("form-feedback", ""));
  form.addEventListener("submit", event => {
    event.preventDefault();
    const currentDays = getDays();
    const request = { date: date.value, start: Number(start.value), end: Number(end.value), name: guest.value.trim() };
    if (!currentDays.some(day => day.key === request.date) || !validRange(request.start, request.end)) {
      showFeedback("form-feedback", "請選擇台北時間今日起七天內的日期與有效時段。若日期已更新，請重新整理。");
      return;
    }
    if (!request.name || request.name.length > 30) {
      showFeedback("form-feedback", "請填寫 1 至 30 字的測試名稱。");
      guest.focus();
      return;
    }
    const { bookings, saved } = getBookings(currentDays);
    const conflict = findConflict(bookings, request);
    if (conflict) {
      showFeedback("form-feedback", `時段與 ${clock(conflict.start)}–${clock(conflict.end)} 的預約重疊。請調整開始或結束時間。`);
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...saved, request]));
    } catch {
      showFeedback("form-feedback", "瀏覽器目前無法儲存測試預約。請在允許網站儲存的分頁重試。");
      return;
    }
    location.assign("./index.html?demo=saved");
  });
  form.hidden = false;
}

if (document.body.dataset.page === "schedule") {
  renderSchedule(getDays());
  if (new URLSearchParams(location.search).get("demo") === "saved") {
    showFeedback("feedback", "測試預約已加入，可在目前分頁的時段表查看。");
    history.replaceState(null, "", location.pathname);
  }
  window.addEventListener("pageshow", event => {
    if (event.persisted) renderSchedule(getDays());
  });
} else if (document.body.dataset.page === "booking") {
  setupForm(getDays());
}
