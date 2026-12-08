let API = localStorage.getItem("smartLightingApi") || "";
let selectedLamp = null;

let lamps = [
  { id: 1, name: "Keuken", is_on: true, brightness: 80 },
  { id: 2, name: "Badkamer", is_on: false, brightness: 100 },
  { id: 3, name: "Slaapkamer", is_on: false, brightness: 50 },
  { id: 4, name: "Gang", is_on: true, brightness: 100 }
];

const screens = document.querySelectorAll(".screen");
const nav = document.querySelector(".nav");
const rooms = document.getElementById("rooms");
const selected = document.getElementById("selected");
const message = document.getElementById("msg");
const brightness = document.getElementById("brightness");

function show(page) {
  screens.forEach((screen) => {
    screen.classList.toggle("active", screen.id === page);
  });

  nav.style.display = page === "login" ? "none" : "flex";

  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  if (page === "lights" || page === "overview") {
    loadLamps();
  }

  if (page === "settings") {
    document.getElementById("api-url").value = API;
  }
}

async function loadLamps() {
  /*
    Als later een API-adres is ingevuld, haalt de app lampen
    op via GET: /api/lamps.

    Zolang er geen backend bestaat, gebruikt de GUI de tijdelijke
    lampen hierboven zodat alles al klikbaar werkt.
  */
  if (API) {
    try {
      const response = await fetch(`${API}/lamps`);

      if (!response.ok) {
        throw new Error("API niet bereikbaar");
      }

      lamps = await response.json();
      message.textContent = "Lampen geladen vanuit de database.";
    } catch (error) {
      message.textContent = "API niet bereikbaar. Tijdelijke lampen worden gebruikt.";
    }
  } else {
    message.textContent = "Klik op het lamp-icoon om aan of uit te zetten.";
  }

  renderLamps();
  updateActiveCount();
}

function renderLamps() {
  rooms.replaceChildren();

  lamps.forEach((lamp) => {
    const row = document.createElement("div");
    row.className = `room ${lamp.is_on ? "on" : ""}`;

    const name = document.createElement("span");
    name.textContent = lamp.name;

    const stateButton = document.createElement("button");
    stateButton.className = "state";
    stateButton.setAttribute(
      "aria-label",
      lamp.is_on ? "Lamp uitschakelen" : "Lamp inschakelen"
    );

    row.append(name, stateButton);

    row.addEventListener("click", () => {
      selectLamp(lamp);
    });

    stateButton.addEventListener("click", async (event) => {
      event.stopPropagation();
      await toggleLamp(lamp);
    });

    rooms.appendChild(row);
  });
}

async function toggleLamp(lamp) {
  lamp.is_on = !lamp.is_on;

  if (API) {
    try {
      const response = await fetch(`${API}/lamps/${lamp.id}/toggle`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        }
      });

      if (!response.ok) {
        throw new Error("Lamp kon niet worden aangepast");
      }

      const changedLamp = await response.json();
      lamp.is_on = changedLamp.is_on;
    } catch (error) {
      message.textContent = "API-fout: wijziging is alleen tijdelijk uitgevoerd.";
    }
  }

  selectedLamp = lamp;
  selectLamp(lamp);
  renderLamps();
  updateActiveCount();
}

function selectLamp(lamp) {
  selectedLamp = lamp;
  selected.textContent = lamp.name;
  brightness.disabled = false;
  brightness.value = lamp.brightness;
}

function updateActiveCount() {
  const activeCount = lamps.filter((lamp) => lamp.is_on).length;
  document.getElementById("active-count").textContent = activeCount;
}

brightness.addEventListener("input", () => {
  if (!selectedLamp) return;

  selectedLamp.brightness = Number(brightness.value);
  message.textContent = `${selectedLamp.name}: helderheid ${selectedLamp.brightness}%`;
});

brightness.addEventListener("change", async () => {
  if (!selectedLamp || !API) return;

  try {
    await fetch(`${API}/lamps/${selectedLamp.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        brightness: selectedLamp.brightness
      })
    });
  } catch {
    message.textContent = "Helderheid is tijdelijk aangepast.";
  }
});

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    show(button.dataset.page);
  });
});

document.getElementById("signin").addEventListener("click", () => {
  show("overview");
});

document.getElementById("logout").addEventListener("click", () => {
  show("login");
});

document.getElementById("off").addEventListener("click", async () => {
  lamps.forEach((lamp) => {
    lamp.is_on = false;
  });

  if (API) {
    try {
      await fetch(`${API}/lamps/off`, {
        method: "PATCH"
      });
    } catch {
      message.textContent = "Alle lampen zijn lokaal uitgeschakeld.";
    }
  }

  renderLamps();
  updateActiveCount();
  message.textContent = "Alle lampen zijn uitgeschakeld.";
});

document.getElementById("add").addEventListener("click", () => {
  const name = prompt("Naam van de lamp/kamer:");

  if (!name || !name.trim()) return;

  lamps.push({
    id: Date.now(),
    name: name.trim(),
    is_on: false,
    brightness: 100
  });

  renderLamps();
  updateActiveCount();
  message.textContent = `${name.trim()} is toegevoegd.`;
});

document.getElementById("timer").addEventListener("click", () => {
  show("timers");
});

document.getElementById("add-timer").addEventListener("click", () => {
  document.getElementById("timer-message").textContent =
    "Timer toevoegen kan later via de database-API.";
});

document.getElementById("save-api").addEventListener("click", () => {
  API = document.getElementById("api-url").value.trim().replace(/\/$/, "");

  localStorage.setItem("smartLightingApi", API);

  document.getElementById("api-message").textContent = API
    ? `Opgeslagen: ${API}`
    : "API-adres is leeggemaakt.";
});

document.querySelectorAll(".choice").forEach((button) => {
  button.addEventListener("click", () => {
    button.parentElement.querySelectorAll("button").forEach((item) => {
      item.classList.remove("active");
    });

    button.classList.add("active");
  });
});

document.querySelector(".switch").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("off");
});

show("login");