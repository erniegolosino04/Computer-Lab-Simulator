// Shared DOM helpers and layout measurements.
const select = (selector) => document.querySelector(selector);
const room = select("#room");
const toRoomLeft = (value) => value / 10 + "%";
const toRoomTop = (value) => value / 6.3 + "%";
const pickRandom = (items) => items[Math.random() * items.length | 0];

function placeElement(element, x, y, width, height) {
  element.style.cssText += `left:${toRoomLeft(x - width / 2)};top:${toRoomTop(y - height / 2)};width:${width / 10}%;height:${height / 6.3}%`;
  return element;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;"
  })[character]);
}

// Floor plan workstation and desk coordinates.
const deskPositions = [
  [24, 18, 762, 78],
  [18, 240, 600, 288],
  [18, 294, 600, 372],
  [222, 504, 762, 594]
];

const workstationRows = [
  [48, 100, [[13, 72], [14, 186], [15, 306], [16, 420], [17, 546], [18, 696]]],
  [264, 215, [[12, 102], [11, 186], [10, 336], [9, 468]]],
  [333, 400, [[5, 102], [6, 186], [7, 336], [8, 462]]],
  [549, 480, [[1, 282], [2, 408], [3, 528], [4, 636]]]
];

const workstations = workstationRows.flatMap(([y, chairY, computers], row) =>
  computers.map(([number, x]) => ({
    number, x, y, chairX: x, chairY, row,
    student: null, locked: false, underMaintenance: false
  }))
).sort((first, second) => first.number - second.number);

const mainWorkstation = {
  number: "MAIN",
  isMain: true,
  x: 849,
  y: 288,
  chairX: 940,
  chairY: 288
};

function drawFloorPlan() {
  deskPositions.forEach(([left, top, right, bottom]) => {
    const desk = document.createElement("div");
    desk.className = "desk";
    desk.style.cssText = `left:${toRoomLeft(left)};top:${toRoomTop(top)};width:${(right - left) / 10}%;height:${(bottom - top) / 6.3}%`;
    room.append(desk);
  });

  [...workstations, mainWorkstation].forEach((workstation) => {
    const chair = placeElement(document.createElement("div"), workstation.chairX, workstation.chairY, 22, 22);
    chair.className = "chair";
    room.append(chair);

    const computer = document.createElement("button");
    computer.className = "pc" + (workstation.isMain ? " main" : "");

    if (workstation.isMain) {
      computer.textContent = "MAIN PC";
      placeElement(computer, 849, 288, 90, 108);
    } else {
      placeElement(computer, workstation.x, workstation.y, 54, 38);
    }

    computer.onclick = () => openWorkstation(workstation);
    workstation.element = computer;
    room.append(computer);
  });

  const entrance = document.createElement("div");
  entrance.className = "door";
  entrance.innerHTML = "<span>ENTRANCE</span>";
  room.append(entrance);
}

drawFloorPlan();

// Example students and activities used by the simulator.
const studentNames = [
  "Maria Santos",
  "Juan Dela Cruz",
  "Ana Reyes",
  "Carlo Mendoza",
  "Bea Villanueva",
  "Paolo Garcia",
  "Liza Navarro",
  "Miguel Torres",
  "Jessa Ramos",
  "Rico Aquino",
  "Nina Castillo",
  "Dan Flores",
  "Kate Bautista",
  "Leo Domingo",
  "Ella Cruz",
  "Mark Lopez",
  "Joy Tan",
  "Ben Uy"
];

const activities = [
  {
    app: "Notepad",
    title: "Writing a report",
    lines: [
      "Introduction to computer networks",
      "The OSI model has seven layers",
      "Switches forward frames by MAC address",
      "Conclusion and references"
    ]
  },
  {
    app: "Terminal",
    title: "Coding practice",
    lines: ["> node app.js", "Hello, world", "> npm test", "12 tests passed"]
  },
  {
    app: "Browser",
    title: "Researching online",
    lines: [
      "Searching: how routers work",
      "Reading: network basics",
      "Opened: course module 4"
    ]
  },
  {
    app: "Video player",
    title: "Watching a tutorial",
    lines: ["Playing: HTML basics (04:12)", "Playing: HTML basics (05:40)"]
  },
  {
    app: "Browser",
    title: "Social media",
    offTask: true,
    lines: ["Scrolling feed...", "Watching reels..."]
  },
  {
    app: "Desktop",
    title: "Idle",
    lines: []
  }
];

const students = [];
let openWorkstationState = null;
const shuffledStudentNames = [...studentNames].sort(() => Math.random() - 0.5);
let nextStudentNameIndex = 0;

// Workstation state helpers and activity feed.
function addActivity(message) {
  const item = document.createElement("li");
  const time = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  item.textContent = time + "  " + message;
  select("#log").prepend(item);

  while (select("#log").children.length > 40) {
    select("#log").lastChild.remove();
  }
}

function isStudentSeated(workstation) {
  return Boolean(workstation.student && workstation.student.isSeated);
}

function getWorkstationStatus(workstation) {
  if (workstation.underMaintenance) {
    return "maintenance";
  }

  if (!isStudentSeated(workstation)) {
    return "vacant";
  }

  return workstation.locked ? "locked" : "occupied";
}

const statusLabels = {
  occupied: "Occupied",
  vacant: "Vacant",
  maintenance: "Maintenance",
  locked: "Locked"
};

function isOffTask(workstation) {
  return (
    isStudentSeated(workstation) &&
    !workstation.underMaintenance &&
    activities[workstation.student.activityIndex].offTask
  );
}

function drawWorkstation(workstation) {
  const status = getWorkstationStatus(workstation);
  const offTaskClass = isOffTask(workstation) ? " off-task" : "";

  workstation.element.className = "pc " + status + offTaskClass;
  workstation.element.textContent = "PC" + workstation.number;
}

function updateStatistics() {
  const count = (status) =>
    workstations.filter((item) => getWorkstationStatus(item) === status).length;
  const occupied = count("occupied") + count("locked");

  select("#stats").innerHTML = [
    [occupied, "Occupied"],
    [count("vacant"), "Vacant"],
    [count("maintenance"), "Repair"],
    [count("locked"), "Locked"]
  ].map(([amount, label]) => `<div><b>${amount}</b><span>${label}</span></div>`).join("");
}

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

function getWalkingRoute(workstation) {
  return workstation.row <= 1
    ? [[117, 625], [117, 440], [650, 440], [650, 160],
      [workstation.chairX, 160], [workstation.chairX, workstation.chairY]]
    : [[117, 625], [117, 440], [workstation.chairX, 440],
      [workstation.chairX, workstation.chairY]];
}

async function walkStudent(element, path) {
  for (const [x, y] of path) {
    element.style.left = toRoomLeft(x);
    element.style.top = toRoomTop(y);
    await wait(880);
  }
}

function createStudent(workstation, x, y, savedStudent) {
  const name = savedStudent?.name ??
    studentNames[(workstation.number - 1) % studentNames.length];
  const element = document.createElement("div");
  element.className = "stu";
  element.style.cssText = `left:${toRoomLeft(x)};top:${toRoomTop(y)};width:1.9%;background:hsl(${Math.random() * 360 | 0} 60% 55%)`;
  room.append(element);

  return {
    name,
    id: savedStudent?.id ?? "2024-" + String(100 + workstation.number).padStart(4, "0"),
    activityIndex: savedStudent?.activityIndex ?? savedStudent?.act ?? 0,
    activityBuffer: savedStudent?.activityBuffer ?? savedStudent?.buf ?? [],
    message: "",
    isSeated: false,
    element,
    seatedSince: new Date(savedStudent?.seatedSince ?? savedStudent?.since ?? Date.now()),
    isRealStudent: Boolean(savedStudent?.isRealStudent ?? savedStudent?.real)
  };
}

function seatStudentImmediately(workstation, savedStudent) {
  workstation.student = createStudent(workstation, workstation.chairX, workstation.chairY, savedStudent);
  workstation.student.isSeated = true;
  drawWorkstation(workstation);
}

// Demo scenario: "all" = everyone arrives, "some" = a few students never come.
let absentDemoIds = new Set();
let lateDemoIds = new Set();

// Two PCs are under maintenance and visible before class begins. Students can still sit
// at them and are marked present; the PC keeps its maintenance status.
function setDemoMaintenance() {
  workstations.forEach((item) => {
    item.underMaintenance = false;
  });

  const chosen = [...workstations]
    .sort(() => Math.random() - 0.5)
    .slice(0, 2)
    .sort((first, second) => first.number - second.number);

  chosen.forEach((item) => {
    item.underMaintenance = true;
  });

  workstations.forEach(drawWorkstation);
  updateStatistics();

  if (chosen.length > 0) {
    addActivity("Under maintenance: " + chosen.map((item) => "PC" + item.number).join(", ") + ". Students can still sit there.");
  }
}

function describeDemo(prefix) {
  if (absentDemoIds.size === 0 && lateDemoIds.size === 0) {
    return prefix + ": all students will come on time.";
  }

  return `${prefix}: ${absentDemoIds.size} will stay absent, ${lateDemoIds.size} will arrive late.`;
}

function getClassIds() {
  return sections[attendance.section].map(studentIdFromNumber);
}

function chooseAbsentStudents() {
  const notHereYet = getClassIds().filter((id) =>
    !workstations.some((item) => item.student && item.student.id === id) &&
    !sessionEvents.some((record) => record.id === id)
  );

  absentDemoIds = new Set();
  lateDemoIds = new Set();

  const scenario = select("#scn").value;
  const shuffled = [...notHereYet].sort(() => Math.random() - 0.5);

  if (scenario === "some") {
    shuffled.slice(0, Math.min(shuffled.length, 3 + (Math.random() * 3 | 0)))
      .forEach((id) => absentDemoIds.add(id));
  }

  if (scenario === "mixed") {
    shuffled.slice(0, 3).forEach((id) => absentDemoIds.add(id));
    shuffled.slice(3, 3 + 3 + (Math.random() * 2 | 0)).forEach((id) => lateDemoIds.add(id));
  }

  return absentDemoIds.size;
}

function getArrivalCandidates() {
  const waiting = getClassIds().filter((id) =>
    !getTodayBan(id) &&
    !absentDemoIds.has(id) &&
    !workstations.some((item) => item.student && item.student.id === id)
  );
  const onTime = waiting.filter((id) => !lateDemoIds.has(id));

  // Late students only show up after everyone on time has arrived.
  return onTime.length > 0 ? onTime : waiting;
}

async function studentArrives() {
  const availableWorkstations = workstations.filter((item) => !item.student);
  if (availableWorkstations.length === 0) {
    return;
  }

  // Random student, random PC. Students on the absent list never arrive.
  const candidateIds = getArrivalCandidates();

  if (candidateIds.length === 0) {
    return;
  }

  const studentId = pickRandom(candidateIds);
  const workstation = pickRandom(availableWorkstations);

  const student = createStudent(workstation, 117, 625, {
    id: studentId,
    name: studentNames[Number(studentId.slice(-4)) - 101] || "Student"
  });

  workstation.student = student;
  students.push(student);
  addActivity(`Student ${student.id} enters and goes to PC${workstation.number}.`);

  await walkStudent(student.element, getWalkingRoute(workstation).slice(1));

  if (workstation.student !== student) {
    student.element.remove();
    return;
  }

  student.isSeated = true;
  recordSession(workstation);
  drawWorkstation(workstation);
  updateStatistics();
  addActivity(`Student ${student.id} sits at PC${workstation.number}.`);
  markMaintenanceSeat(workstation);

  if (lateDemoIds.has(student.id)) {
    attendance.simLate[student.id] = true;
    saveAttendance();
    addActivity(`Student ${student.id} arrived late.`);
    if (attendanceDialog.open) renderAttendance();
  }
}

async function studentLeaves(workstation) {
  const student = workstation.student;

  if (!student) {
    return;
  }

  workstation.student = null;

  if (student.sessionRecord) {
    student.sessionRecord.out = new Date().toISOString();
  }

  saveLabState();
  workstation.locked = false;
  student.isSeated = false;
  drawWorkstation(workstation);
  updateStatistics();
  addActivity(`Student ${student.id} leaves PC${workstation.number}.`);

  await walkStudent(
    student.element,
    getWalkingRoute(workstation).reverse().slice(1)
  );
  student.element.remove();
}

// Simulation updates and browser storage.
function renderClassLabel() {
  select("#cls").textContent =
    (attendance.subject || "No subject yet") + " \u00b7 " + attendance.section;
}

function updateSimulation() {
  renderClassLabel();

  workstations.forEach((workstation) => {
    if (
      isStudentSeated(workstation) &&
      !workstation.underMaintenance &&
      !workstation.locked &&
      !workstation.student.isRealStudent
    ) {
      const student = workstation.student;

      if (Math.random() < 0.1) {
        student.activityIndex =
          Math.random() < 0.12
            ? 4
            : Math.random() < 0.12
              ? 5
              : pickRandom([0, 1, 2, 3]);
      }

      const activity = activities[student.activityIndex];

      if (activity.lines.length > 0 && Math.random() < 0.7) {
        student.activityBuffer.push(pickRandom(activity.lines));

        if (student.activityBuffer.length > 7) {
          student.activityBuffer.shift();
        }
      }
    }

    drawWorkstation(workstation);
  });

  updateStatistics();
  saveLabState();

  if (workstationDialog.open) {
    refreshOpenDialog();
  }

  if (attendanceDialog.open) {
    renderAttendance();
  }
}

setInterval(updateSimulation, 1500);

setInterval(() => {
  if (!select("#sim").checked) {
    return;
  }

  const simulatedStudents = workstations.filter((item) =>
    isStudentSeated(item) && !item.student.isRealStudent
  );
  const availableWorkstations = workstations.filter((item) =>
    !item.student
  );
  const randomValue = Math.random();

  // Students stay seated until the instructor dismisses the class.
  if (!classDismissed && availableWorkstations.length > 0 && Math.random() < 0.8) {
    studentArrives();
  }
}, 4000);

let classDismissed = false;

select("#dc").onclick = () => {
  classDismissed = !classDismissed;
  select("#dc").textContent = classDismissed ? "Resume class" : "Dismiss class";

  if (classDismissed) {
    addActivity("Class dismissed. Students are leaving.");
    workstations.filter((item) => item.student).forEach((item) =>
      setTimeout(() => studentLeaves(item), Math.random() * 6000)
    );
  } else {
    addActivity("Class resumed.");
  }
};

let sessionEvents = [];

function recordSession(workstation) {
  const record = {
    pc: workstation.number,
    id: workstation.student.id,
    in: new Date().toISOString(),
    out: null
  };

  sessionEvents.push(record);
  workstation.student.sessionRecord = record;
  saveLabState();
}

function saveLabState() {
  try {
    localStorage.setItem("lab2", JSON.stringify({
      ev: sessionEvents,
      pcs: workstations.map((workstation) => ({
        m: workstation.underMaintenance,
        locked: workstation.locked,
        student: isStudentSeated(workstation)
          ? {
              name: workstation.student.name,
              id: workstation.student.id,
              act: workstation.student.activityIndex,
              buf: workstation.student.activityBuffer,
              since: workstation.student.seatedSince,
              real: workstation.student.isRealStudent
            }
          : null
      }))
    }));
  } catch (error) {
    // Storage may be unavailable in private browsing.
  }
}

function loadLabState() {
  try {
    const savedState = JSON.parse(localStorage.getItem("lab2"));
    if (!savedState) return false;
    sessionEvents = savedState.ev || [];

    savedState.pcs.forEach((savedWorkstation, index) => {
      const workstation = workstations[index];

      workstation.underMaintenance = savedWorkstation.underMaintenance ?? savedWorkstation.m;
      workstation.locked = savedWorkstation.locked;

      const savedStudent = savedWorkstation.student ?? savedWorkstation.s;
      if (savedStudent) {
        seatStudentImmediately(workstation, savedStudent);

        const activeRecord = sessionEvents.find(
          (event) => event.pc === workstation.number && !event.out
        );

        if (activeRecord) {
          workstation.student.sessionRecord = activeRecord;
        } else {
          recordSession(workstation);
        }
      }
    });

    return true;
  } catch (error) {
    return false;
  }
}

const isFreshSession = !loadLabState();

workstations.forEach(drawWorkstation);
updateStatistics();
addActivity(
  isFreshSession
    ? "Lab ready. Class has not started yet."
    : "Lab state restored from your last visit."
);

// Session log, CSV export, and printing.
function formatTime(value) {
  return value
    ? new Date(value).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      })
    : "Still seated";
}

function getSessionMinutes(record) {
  return Math.round(((record.out ? new Date(record.out) : new Date()) - new Date(record.in)) / 60000);
}

const sessionLogDialog = select("#dlg2");

function renderSessionLog() {
  select("#lt").innerHTML =
    "<tr><th>PC</th><th>Student ID</th><th>Sat down</th><th>Left</th><th>Minutes</th></tr>" +
    sessionEvents.slice().reverse().map((record) =>
      `<tr><td>PC${record.pc}</td><td>${escapeHtml(record.id)}</td><td>${formatTime(record.in)}</td><td>${formatTime(record.out)}</td><td>${getSessionMinutes(record)}</td></tr>`
    ).join("");
}

select("#ol").onclick = () => {
  renderSessionLog();
  sessionLogDialog.showModal();
};

select("#x2").onclick = () => sessionLogDialog.close();

select("#csv").onclick = () => {
  const rows = [
    ["PC", "Student ID", "Sat down", "Left", "Minutes"],
    ...sessionEvents.map((record) => [
      "PC" + record.pc,
      record.id,
      record.in,
      record.out || "",
      getSessionMinutes(record)
    ])
  ];
  const download = document.createElement("a");
  const csv = rows.map((row) => row.join(",")).join("\n");

  download.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  download.download = "lab-session-log.csv";
  download.click();
};

function printDialog(dialog) {
  dialog.classList.add("pt");
  document.body.classList.add("pl");
  window.print();
  document.body.classList.remove("pl");
  dialog.classList.remove("pt");
}

select("#clr").onclick = () => {
  sessionEvents.splice(
    0,
    sessionEvents.length,
    ...sessionEvents.filter((record) => !record.out)
  );
  saveLabState();
  renderSessionLog();
};

// Instructor sign-in state.
let isAuthenticated = false;

function hasValidSession() {
  try {
    return isAuthenticated || sessionStorage.getItem("labauth") === "1";
  } catch (error) {
    return isAuthenticated;
  }
}

const updateLoginVisibility = () =>
  select("#login").style.display = hasValidSession() ? "none" : "flex";

select("#lf").onsubmit = (event) => {
  event.preventDefault();

  const username = select("#lu").value.trim();
  const password = select("#lp").value;
  const subject = select("#login-subject").value.trim();
  const section = select("#login-section").value;

  if (!subject) {
    select("#le").textContent = "Enter the subject for this class.";
    return;
  }

  if (username === "instructor" && password === "lab123") {
    try {
      sessionStorage.setItem("labauth", "1");
    } catch (error) {
      // Session storage is optional.
    }

    isAuthenticated = true;
    signedInAt = new Date();
    try { localStorage.setItem("lab1-login-subject", subject); } catch (error) {}
    try { localStorage.setItem("lab1-login-section", section); } catch (error) {}
    if (typeof attendance !== "undefined") {
      attendance.subject = subject;
      attendance.section = section;
      attendance.startTime = getNowTimeString(); // signing in starts the class
      attendance.overrides = {};
      attendance.simLate = {};
      attendance.banned = {};
      attendance.maint = {};
      attendance.flags = {};
      attendance.alerts = [];
      saveAttendance();
      syncSubjectOptions();
      renderClassLabel();
    }
    select("#lp").value = "";
    select("#le").textContent = "";
    updateLoginVisibility();
    return;
  }

  select("#le").textContent = "Incorrect username or password.";
};

try {
  select("#login-subject").value = localStorage.getItem("lab1-login-subject") || "";
} catch (error) {
  // The instructor can still enter a subject when storage is unavailable.
}

select("#so").onclick = () => {
  isAuthenticated = false;

  try { sessionStorage.removeItem("labauth"); } catch (error) {}
  if (workstationDialog.open) workstationDialog.close();
  if (sessionLogDialog.open) sessionLogDialog.close();
  if (profileDialog.open) profileDialog.close();
  updateLoginVisibility();
};

updateLoginVisibility();

// Instructor profile.
const profileDialog = select("#dlg5");
const profileDefaults = { name: "Instructor", title: "Instructor", department: "", email: "" };
let signedInAt = new Date();

function loadProfile() {
  try {
    return { ...profileDefaults, ...JSON.parse(localStorage.getItem("lab-profile") || "{}") };
  } catch (error) {
    return { ...profileDefaults };
  }
}

function getInitials(name) {
  const letters = name.trim().split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("");
  return (letters || "I").toUpperCase();
}

function renderProfileHeader() {
  const profile = loadProfile();
  select("#pav").textContent = getInitials(profile.name);
  select("#pnm").textContent = profile.name;
}

function renderProfile() {
  const profile = loadProfile();
  const shortTime = (date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const facts = [
    ["Username", "instructor"],
    ["Laboratory", "Computer Laboratory 1"],
    ["Class", [attendance.subject, attendance.section].filter(Boolean).join(" \u00b7 ") || "-"],
    ["Class starts", shortTime(getClassStartTime())],
    ["Signed in since", shortTime(signedInAt)]
  ];

  select("#pbig").textContent = getInitials(profile.name);
  select("#pshow").textContent = profile.name;
  select("#ptitle").textContent = [profile.title, profile.department].filter(Boolean).join(" \u00b7 ");
  select("#pfn").value = profile.name;
  select("#pft").value = profile.title;
  select("#pfd").value = profile.department;
  select("#pfe").value = profile.email;
  select("#pmsg").textContent = "";
  select("#pfacts").innerHTML = facts.map(([label, value]) =>
    `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`
  ).join("");
}

select("#prof").onclick = () => {
  renderProfile();
  profileDialog.showModal();
};

select("#x5").onclick = () => profileDialog.close();

select("#pfs").onclick = () => {
  const profile = {
    name: select("#pfn").value.trim() || profileDefaults.name,
    title: select("#pft").value.trim() || profileDefaults.title,
    department: select("#pfd").value.trim(),
    email: select("#pfe").value.trim()
  };

  try {
    localStorage.setItem("lab-profile", JSON.stringify(profile));
  } catch (error) {
    // Storage may be unavailable; the profile still shows for this visit only.
  }

  renderProfileHeader();
  renderProfile();
  select("#pmsg").textContent = "Saved.";
};

renderProfileHeader();

// Workstation monitor and instructor controls.
const workstationDialog = select("#dlg");

function openWorkstation(workstation) {
  openWorkstationState = workstation;
  renderWorkstationDialog();
  workstationDialog.showModal();
}

select("#om").onclick = () => openWorkstation(mainWorkstation);
select("#x").onclick = () => workstationDialog.close();
workstationDialog.onclose = () => {
  openWorkstationState = null;
};

const attendanceDialog = select("#dlg4");

function renderWorkstationScreen(workstation) {
  if (workstation.underMaintenance && !isStudentSeated(workstation))
    return `<div class="t">PC${workstation.number}</div><div class="b">Under maintenance. Nobody is seated here.</div>`;
  if (!isStudentSeated(workstation))
    return `<div class="t">PC${workstation.number}</div><div class="b">Vacant. Nobody is seated here.</div>`;
  const student = workstation.student;
  if (workstation.underMaintenance)
    return `<div class="t">PC${workstation.number}</div><div class="m">Under maintenance. This PC cannot be used.</div><div class="b">Student ID: ${escapeHtml(student.id)}\nSeated here, but the screen is not available.</div>`;
  if (workstation.locked)
    return '<div class="t">Locked</div><div class="b">Screen locked by instructor.</div>';
  const activity = activities[student.activityIndex];
  const message = student.message ? `<div class="m">Instructor: ${escapeHtml(student.message)}</div>` : "";
  const activityText = student.activityBuffer.map(escapeHtml).join("\n") || "(no activity)";
  return `<div class="t">${activity.app}: ${activity.title}</div>${workstation.underMaintenance ? '<div class="m">This PC is under maintenance.</div>' : ""}${message}<div class="b">${activityText}</div>`;
}

function refreshOpenDialog() {
  const workstation = openWorkstationState;

  if (!workstation) {
    return;
  }

  if (workstation.isMain) {
    select("#cnt").innerHTML = select("#stats").innerHTML;
    select("#lst").innerHTML = workstations.map((item) => {
      const status = getWorkstationStatus(item);
      const studentDetails = isStudentSeated(item)
        ? item.underMaintenance
          ? `${escapeHtml(item.student.id)} · cannot use PC`
          : `${escapeHtml(item.student.id)} · ${activities[item.student.activityIndex].title}${isOffTask(item) ? " (off-task)" : ""}`
        : "";
      return `<button class="li" data-n="${item.number}"><b>PC${item.number}</b><span class="chip ${status}">${statusLabels[status]}</span><span>${studentDetails}</span></button>`;
    }).join("");

    select("#lst").querySelectorAll(".li").forEach((button) =>
      button.onclick = () => openWorkstation(workstations[button.dataset.n - 1])
    );
    return;
  }

  select("#scr").innerHTML = renderWorkstationScreen(workstation);

  if (isStudentSeated(workstation)) {
    const seatedTime = workstation.student.seatedSince.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    select("#inf").innerHTML = `${workstation.underMaintenance ? '<span class="chip maintenance">Under maintenance · cannot use</span>' : '<span class="chip occupied">Connected to main PC</span>'} <b>Student ID ${workstation.student.id}</b> · seated since ${seatedTime}`;
  } else {
    const status = getWorkstationStatus(workstation);
    select("#inf").innerHTML = `<span class="chip ${status}">${statusLabels[status]}</span>`;
  }
}

function renderWorkstationDialog() {
  const workstation = openWorkstationState;
  const body = select("#body");
  const findInBody = (selector) => body.querySelector(selector);

  if (workstation.isMain) {
    select("#ttl").textContent = "Main PC: status board";
    body.innerHTML = `
      <div class="pad">
        <div class="stats" id="cnt" style="margin:12px 0"></div>
        <div class="btns">
          <button id="la">Lock all screens</button>
          <button id="ua">Unlock all screens</button>
        </div>
        <div class="row" style="margin:8px 0">
          <input id="bm" placeholder="Message to all students" aria-label="Broadcast">
          <button id="bs">Send</button>
        </div>
        <div id="lst" style="max-height:300px;overflow:auto"></div>
      </div>
    `;

    findInBody("#la").onclick = () => {
      workstations.forEach((item) => {
        if (isStudentSeated(item)) {
          item.locked = true;
        }
        drawWorkstation(item);
      });

      addActivity("All screens locked.");
      refreshOpenDialog();
    };

    findInBody("#ua").onclick = () => {
      workstations.forEach((item) => {
        item.locked = false;
        drawWorkstation(item);
      });

      addActivity("All screens unlocked.");
      refreshOpenDialog();
    };

    findInBody("#bs").onclick = () => {
      const message = findInBody("#bm").value.trim();

      if (!message) {
        return;
      }

      workstations.filter((item) => isStudentSeated(item) && !item.underMaintenance).forEach((item) => {
        item.student.message = message;
      setTimeout(() => item.student && (item.student.message = ""), 8000);
      });

      findInBody("#bm").value = "";
      addActivity("Broadcast: " + message);
    };
  } else {
    select("#ttl").textContent = "PC" + workstation.number + " monitor";

    const hasStudent = isStudentSeated(workstation);
    const canUse = hasStudent && !workstation.underMaintenance;
    const isSeatedNow = isStudentSeated(workstation);
    const signInPanel =
      !workstation.student || isSeatedNow
        ? `
          <div class="pad">
            <h2>${isSeatedNow ? "Enter another ID (one ID per PC)" : "Student sign-in at PC" + workstation.number}</h2>
            <div class="row">
              <input
                id="sid"
                placeholder="Student ID, e.g. 2024-0100"
                aria-label="Student ID"
                autocomplete="off"
              >
              <button class="p" id="sgo">Log in</button>
            </div>
            <small id="serr" style="color:var(--lock)"></small>
          </div>
        `
        : "";
    const workspacePanel =
      workstation.student && workstation.student.isRealStudent
        ? `
          <div class="pad">
            <h2>Student workspace</h2>
            <textarea
              id="me"
              rows="3"
              style="width:100%"
              ${workstation.locked || workstation.underMaintenance ? "disabled" : ""}
              aria-label="Student workspace"
            >${escapeHtml(workstation.student.activityBuffer.join("\n"))}</textarea>
          </div>
        `
        : "";

    body.innerHTML = `
      <div class="pad" id="inf" style="padding-top:12px"></div>
      <div class="scr" id="scr"></div>
      ${signInPanel}
      ${workspacePanel}
      <div class="pad">
        <div class="btns">
          <button id="lk" ${canUse ? "" : "disabled"}>
            ${workstation.locked ? "Unlock screen" : "Lock screen"}
          </button>
          <button id="lo" ${hasStudent ? "" : "disabled"}>Log out student</button>
          <button id="mt" style="grid-column:span 2">
            ${workstation.underMaintenance ? "Return to service" : "Mark under maintenance"}
          </button>
        </div>
        <div class="row" style="margin-top:8px">
          <input
            id="sm"
            placeholder="Send message to this screen"
            ${canUse ? "" : "disabled"}
            aria-label="Message"
          >
          <button id="ss" ${canUse ? "" : "disabled"}>Send</button>
        </div>
        <div class="row" style="margin-top:8px">
          <input
            id="cm"
            placeholder="Type on this student's screen"
            ${canUse ? "" : "disabled"}
            aria-label="Remote input"
          >
          <button id="cs" ${canUse ? "" : "disabled"}>Take control</button>
        </div>
      </div>
    `;

    if (findInBody("#sgo")) {
      const signInStudent = () => {
        const studentId = findInBody("#sid").value.trim();
        const errorMessage = findInBody("#serr");

        if (!/^\d{4}-\d{4}$/.test(studentId)) {
          errorMessage.textContent = "Enter a valid ID, for example 2024-0100.";
          return;
        }

        const sectionIds = sections[attendance.section].map(studentIdFromNumber);
        if (!sectionIds.includes(studentId)) {
          errorMessage.textContent = `This ID is not on the ${attendance.section} class list.`;
          return;
        }

        if (getTodayBan(studentId)) {
          errorMessage.textContent = "This ID was removed from class for entering another student's ID. It cannot come back.";
          return;
        }

        // Same ID already signed in at another PC: block it, no change to the real owner.
        const existingWorkstation = workstations.find(
          (item) => isStudentSeated(item) && item.student.id === studentId && item !== workstation
        );

        if (existingWorkstation) {
          logDuplicateAttempt(studentId, workstation, existingWorkstation);
          errorMessage.textContent = `This ID is already signed in at PC${existingWorkstation.number}. One ID per PC.`;
          return;
        }

        // This PC already has a student: the second ID entered is marked absent.
        if (isStudentSeated(workstation)) {
          if (workstation.student.id === studentId) {
            errorMessage.textContent = "This ID is already signed in at this PC.";
            return;
          }

          const holderId = workstation.student.id;

          // Both the student who entered second and the student already seated are marked absent.
          flagStudentAbsent(
            studentId,
            workstation,
            `Enter ID in the same PC: PC${workstation.number} already belongs to ${holderId}.`,
            holderId
          );
          flagStudentAbsent(
            holderId,
            workstation,
            `Enter ID in the same PC: another ID (${studentId}) was entered at this PC.`,
            studentId
          );
          // The student who entered someone else's ID is removed and cannot come back today.
          attendance.banned[holderId] = { pc: workstation.number, time: new Date().toISOString() };
          saveAttendance();
          addActivity(`${holderId} was removed from PC${workstation.number} and cannot come back.`);
          studentLeaves(workstation);
          renderWorkstationDialog();
          const newError = body.querySelector("#serr");
          if (newError) {
            newError.textContent = `Both ${studentId} and ${holderId} are marked ABSENT. ${holderId} was removed from PC${workstation.number} and cannot come back.`;
          }
          return;
        }

        workstation.student = createStudent(
          workstation,
          workstation.chairX,
          workstation.chairY,
          {
            name: "Student",
            id: studentId,
            activityIndex: 0,
            activityBuffer: [],
            seatedSince: new Date()
          }
        );
        workstation.student.isRealStudent = true;
        workstation.student.isSeated = true;
        recordSession(workstation);
        drawWorkstation(workstation);
        updateStatistics();
        markMaintenanceSeat(workstation);
        if (attendanceDialog.open) renderAttendance();
        addActivity(`Student ${studentId} signed in at PC${workstation.number} and connected to the main PC.`);
        if (getAttendanceForStudent(studentId).status === "absent" && !getTodayFlag(studentId)) {
          addActivity(`${studentId} signed in after the cutoff time and is marked absent.`);
        }
        renderWorkstationDialog();
      };

      findInBody("#sgo").onclick = signInStudent;
      findInBody("#sid").onkeydown = (event) => {
        if (event.key === "Enter") {
          signInStudent();
        }
      };
    }

    if (findInBody("#me")) {
      findInBody("#me").oninput = (event) => {
        workstation.student.activityBuffer = event.target.value
          .split("\n")
          .slice(-7);
        workstation.student.activityIndex = 0;
        refreshOpenDialog();
      };
    }

    findInBody("#lk").onclick = () => {
      workstation.locked = !workstation.locked;
      drawWorkstation(workstation);
      updateStatistics();
      addActivity(`PC${workstation.number}${workstation.locked ? " locked." : " unlocked."}`);
      renderWorkstationDialog();
    };

    findInBody("#lo").onclick = () => {
      studentLeaves(workstation);
      setTimeout(renderWorkstationDialog, 50);
    };

    findInBody("#mt").onclick = async () => {
      if (workstation.underMaintenance) {
        workstation.underMaintenance = false;
        addActivity("PC" + workstation.number + " returned to service.");
      } else {
        workstation.underMaintenance = true;
        markMaintenanceSeat(workstation);
        addActivity(
          "PC" + workstation.number + " marked under maintenance."
        );
      }

      drawWorkstation(workstation);
      updateStatistics();
      renderWorkstationDialog();
    };

    findInBody("#ss").onclick = () => {
      const message = findInBody("#sm").value.trim();

      if (!message) {
        return;
      }

      workstation.student.message = message;
      findInBody("#sm").value = "";
      addActivity("Message sent to PC" + workstation.number + ".");

      setTimeout(() => {
        if (workstation.student) {
          workstation.student.message = "";
        }
      }, 8000);

      refreshOpenDialog();
    };

    findInBody("#cs").onclick = () => {
      const text = findInBody("#cm").value.trim();

      if (!text || workstation.locked) {
        return;
      }

      workstation.student.activityBuffer.push("[instructor] " + text);

      if (workstation.student.activityBuffer.length > 7) {
        workstation.student.activityBuffer.shift();
      }

      findInBody("#cm").value = "";
      addActivity(`Instructor typed on PC${workstation.number}.`);
      refreshOpenDialog();
    };
  }

  refreshOpenDialog();
}

const updateClock = () => select("#clock").textContent = new Date().toLocaleString([], {
  weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
});
updateClock();
setInterval(updateClock, 10000);

// Class attendance and schedule settings.
// Demo mode: every section uses the same students, 2024-0101 to 2024-0118.
const demoStudentNumbers = Array.from({ length: 18 }, (_, index) => 101 + index);
const sections = {
  "BSCS 1A": demoStudentNumbers,
  "BSCS 1B": demoStudentNumbers,
  "BSCS 1C": demoStudentNumbers,
  "BSCS 2A": demoStudentNumbers,
  "BSCS 2B": demoStudentNumbers,
  "BSCS 3A": demoStudentNumbers,
  "BSCS 4A": demoStudentNumbers,
  "BSCS 4B": demoStudentNumbers
};

select("#login-section").innerHTML = Object.keys(sections)
  .map((section) => `<option value="${section}">${section}</option>`)
  .join("");

const subjects = [
  "IT 301: Computer Networks",
  "IT 302: Web Systems",
  "IT 303: Database Management",
  "CS 101: Programming 1"
];

const attendanceStatuses = ["present", "late", "absent", "excused"];
const attendanceDialogElement = select("#dlg4");

const capitalize = (value) => value[0].toUpperCase() + value.slice(1);
const studentIdFromNumber = (number) => "2024-" + String(number).padStart(4, "0");

let attendance;

try {
  attendance = JSON.parse(localStorage.getItem("lab1att"));
} catch (error) {
  attendance = null;
}

if (!attendance) {
  const initialTime = new Date(Date.now() - 5 * 60 * 1000);
  attendance = {
    section: "BSCS 1A",
    subject: subjects[0],
    startTime:
      String(initialTime.getHours()).padStart(2, "0") +
      ":" +
      String(initialTime.getMinutes()).padStart(2, "0"),
    gracePeriod: 10,
    overrides: {}
  };
}

if (!sections[attendance.section]) attendance.section = "BSCS 1A";
attendance.overrides = attendance.overrides || {};
attendance.flags = attendance.flags || {};   // ID -> why it was auto-marked absent
attendance.alerts = attendance.alerts || []; // list of flagged sign-in attempts

// Rule: sign in within the grace period = Present, after it = Absent.
if (attendance.rule !== "cutoff") {
  attendance.gracePeriod = 15;
  attendance.rule = "cutoff";
}
if (attendance.lateUntil == null) attendance.lateUntil = 30;
attendance.simLate = attendance.simLate || {};
attendance.banned = attendance.banned || {}; // IDs removed from class for the day
attendance.maint = attendance.maint || {};   // IDs seated at a PC under maintenance

try {
  const savedSection = localStorage.getItem("lab1-login-section");
  select("#login-section").value = sections[savedSection] ? savedSection : attendance.section;
} catch (error) {
  select("#login-section").value = attendance.section;
}

function saveAttendance() {
  try { localStorage.setItem("lab1att", JSON.stringify(attendance)); }
  catch (error) { /* Storage may be unavailable. */ }
}

function getClassStartTime() {
  const [hours, minutes] = attendance.startTime.split(":");
  const start = new Date();
  start.setHours(Number(hours), Number(minutes), 0, 0);
  return start;
}

// One student ID per PC. Flagged IDs are automatically marked absent.
function getTodayFlag(studentId) {
  const flag = attendance.flags[studentId];
  return flag && new Date(flag.time).toDateString() === new Date().toDateString() ? flag : null;
}

// A student seated at a PC under maintenance is marked present (shown in the maintenance color).
function markMaintenanceSeat(workstation) {
  if (workstation.underMaintenance && workstation.student) {
    attendance.maint[workstation.student.id] = true;
    saveAttendance();
  }
}

function getTodayBan(studentId) {
  const ban = attendance.banned[studentId];
  return ban && new Date(ban.time).toDateString() === new Date().toDateString() ? ban : null;
}

function flagStudentAbsent(studentId, workstation, reason, otherId) {
  const entry = {
    id: studentId,
    pc: workstation.number,
    holder: otherId || (workstation.student ? workstation.student.id : ""),
    time: new Date().toISOString(),
    type: "absent",
    reason
  };
  attendance.flags[studentId] = entry;
  attendance.alerts.unshift(entry);
  attendance.alerts.length = Math.min(attendance.alerts.length, 50);
  saveAttendance();
  addActivity(`Flagged: ${studentId} marked absent (PC${workstation.number}). ${reason}`);
  if (attendanceDialog.open) renderAttendance();
}

function logDuplicateAttempt(studentId, workstation, otherWorkstation) {
  attendance.alerts.unshift({
    id: studentId,
    pc: workstation.number,
    holder: "PC" + otherWorkstation.number,
    time: new Date().toISOString(),
    type: "duplicate",
    reason: `ID already signed in at PC${otherWorkstation.number}`
  });
  attendance.alerts.length = Math.min(attendance.alerts.length, 50);
  saveAttendance();
  addActivity(`Blocked: ${studentId} is already at PC${otherWorkstation.number}, tried PC${workstation.number}.`);
  if (attendanceDialog.open) renderAttendance();
}

function getAttendanceForStudent(studentId) {
  const todaySessions = sessionEvents
    .filter((record) => record.id === studentId &&
      new Date(record.in).toDateString() === new Date().toDateString())
    .sort((first, second) => first.in < second.in ? -1 : 1);
  const firstSession = todaySessions[0];
  let status = "absent";

  if (firstSession) {
    const startMs = getClassStartTime().getTime();
    const arrivedMs = new Date(firstSession.in).getTime();
    const presentUntil = startMs + attendance.gracePeriod * 60000;
    const lateUntil = startMs + Math.max(attendance.lateUntil, attendance.gracePeriod) * 60000;
    status = arrivedMs <= presentUntil ? "present" : arrivedMs <= lateUntil ? "late" : "absent";
  }

  if (attendance.simLate[studentId]) {
    status = "late";
  }

  if (attendance.maint[studentId] && status === "absent") {
    status = "present";
  }

  const flag = getTodayFlag(studentId);
  if (flag) {
    status = "absent";
  }

  if (attendance.overrides[studentId]) {
    status = attendance.overrides[studentId];
  }

  const currentWorkstation = workstations.find(
    (workstation) =>
      isStudentSeated(workstation) &&
      workstation.student.id === studentId
  );
  const lastSession = todaySessions[todaySessions.length - 1];

  return {
    status,
    flag,
    isSeated: Boolean(currentWorkstation),
    maintenance: Boolean(attendance.maint[studentId]),
    firstSession,
    workstation: currentWorkstation
      ? "PC" + currentWorkstation.number
      : lastSession
        ? "PC" + lastSession.pc
        : ""
  };
}

function renderAttendance() {
  const studentIds = sections[attendance.section].map(studentIdFromNumber);
  const rows = studentIds.map((id) => ({
    id,
    ...getAttendanceForStudent(id)
  }));
  const statusVariables = {
    present: "--on",
    late: "--warn",
    absent: "--lock"
  };

  const cutoffTime = new Date(getClassStartTime().getTime() + attendance.gracePeriod * 60000);
  const shortTime = (date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  select("#acut").innerHTML = `Class starts at <b>${shortTime(getClassStartTime())}</b>. In by <b>${shortTime(cutoffTime)}</b> = Present. Late until <b>${shortTime(new Date(getClassStartTime().getTime() + Math.max(attendance.lateUntil, attendance.gracePeriod) * 60000))}</b>. After that, Absent.`;

  select("#asum").innerHTML = ["present", "late", "absent"].map((status) => {
    const count = rows.filter((row) => row.status === status).length;
    return `<div style="border-left-color:var(${statusVariables[status]})"><b>${count}</b><span>${capitalize(status)}</span></div>`;
  }).join("");

  select("#at").innerHTML =
    "<tr><th>Student ID</th><th>Status</th><th>First seen</th><th>PC</th></tr>" +
    rows.map((row) =>
      `<tr><td>${row.id}</td><td><button class="cb ${row.status}${row.maintenance && (row.status === "present" || row.status === "late") ? " maint" : ""}" data-id="${row.id}" title="Click to change">${capitalize(row.status)}</button>${row.flag ? `<br><small class="flagnote" title="${escapeHtml(row.flag.reason)}">Enter ID in the same PC (PC${row.flag.pc})</small>` : ""}</td><td>${row.firstSession ? formatTime(row.firstSession.in) : "-"}</td><td>${row.workstation ? row.workstation + (row.isSeated ? "" : " (left)") : "-"}</td></tr>`
    ).join("");

  select("#at").querySelectorAll(".cb").forEach((button) => button.onclick = () => {
    const studentId = button.dataset.id;
    const currentStatus = getAttendanceForStudent(studentId).status;
    const nextStatus = attendanceStatuses[(attendanceStatuses.indexOf(currentStatus) + 1) % attendanceStatuses.length];
    attendance.overrides[studentId] = nextStatus;
    saveAttendance();
    renderAttendance();
  });

  const todayAlerts = attendance.alerts.filter((alert) =>
    new Date(alert.time).toDateString() === new Date().toDateString() &&
    sections[attendance.section].map(studentIdFromNumber).includes(alert.id)
  );
  select("#aflag").innerHTML = todayAlerts.length
    ? "<b>Flagged sign-ins</b>" + todayAlerts.slice(0, 8).map((alert) =>
        `<div>${formatTime(alert.time)} · ${escapeHtml(alert.id)} at PC${alert.pc}: ${alert.type === "absent" ? "marked absent. " : "blocked. "}${escapeHtml(alert.reason)}</div>`
      ).join("")
    : "";

  const unlisted = workstations.filter((item) =>
    isStudentSeated(item) && !studentIds.includes(item.student.id)
  ).length;
  select("#aot").textContent = unlisted + " seated student(s) are not on this section’s list.";
}

select("#asec").innerHTML = Object.keys(sections).map((section) => `<option>${section}</option>`).join("");

function syncSubjectOptions() {
  const subjectSelect = select("#asub");
  const allSubjects = [...new Set([...subjects, attendance.subject])];
  subjectSelect.innerHTML = allSubjects.map((subject) => `<option>${subject}</option>`).join("");
}

syncSubjectOptions();
const setAttendanceFormValues = () => {
  select("#asec").value = attendance.section;
  select("#asub").value = attendance.subject;
  select("#ast").value = attendance.startTime;
  select("#agr").value = attendance.gracePeriod;
  select("#alt").value = attendance.lateUntil;
};

select("#oa").onclick = () => {
  setAttendanceFormValues();
  renderAttendance();
  attendanceDialogElement.showModal();
};

select("#x4").onclick = () => attendanceDialogElement.close();

select("#asec").onchange = (event) => {
  attendance.section = event.target.value;
  attendance.overrides = {};
  attendance.simLate = {};
  attendance.banned = {};
  attendance.maint = {};
  attendance.flags = {};
  attendance.alerts = [];
  saveAttendance();
  select("#login-section").value = attendance.section;
  try { localStorage.setItem("lab1-login-section", attendance.section); } catch (error) {}
  renderAttendance();
};

select("#asub").onchange = (event) => {
  attendance.subject = event.target.value;
  saveAttendance();
  select("#login-subject").value = attendance.subject;
};

select("#ast").onchange = (event) => {
  if (event.target.value) {
    attendance.startTime = event.target.value;
    saveAttendance();
    renderAttendance();
  }
};

select("#agr").onchange = (event) => {
  attendance.gracePeriod = Math.max(0, Number(event.target.value) || 0);
  saveAttendance();
  renderAttendance();
};

select("#alt").onchange = (event) => {
  attendance.lateUntil = Math.max(0, Number(event.target.value) || 0);
  saveAttendance();
  renderAttendance();
};

select("#arst").onclick = () => {
  attendance.overrides = {};
  attendance.simLate = {};
  attendance.banned = {};
  attendance.maint = {};
  attendance.flags = {};
  attendance.alerts = [];
  saveAttendance();
  renderAttendance();
};

// Demo controls: scenario choice and restart.
select("#scn").onchange = () => {
  chooseAbsentStudents();
  addActivity(describeDemo("Demo"));
};

select("#rd").onclick = () => {
  workstations.forEach((item) => {
    if (item.student) item.student.element.remove();
    item.student = null;
    item.locked = false;
    drawWorkstation(item);
  });

  sessionEvents = [];
  attendance.overrides = {};
  attendance.simLate = {};
  attendance.banned = {};
  attendance.maint = {};
  attendance.flags = {};
  attendance.alerts = [];
  attendance.startTime = getNowTimeString();
  classDismissed = false;
  select("#dc").textContent = "Dismiss class";

  chooseAbsentStudents();
  setDemoMaintenance();
  saveAttendance();
  saveLabState();
  updateStatistics();
  addActivity(describeDemo("Demo restarted"));

  if (attendanceDialog.open) {
    setAttendanceFormValues();
    renderAttendance();
  }
};

chooseAbsentStudents();
renderClassLabel();
if (isFreshSession) {
  setDemoMaintenance();
  saveLabState();
}

function getNowTimeString() {
  const now = new Date();
  return String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
}

select("#astn").onclick = () => {
  attendance.startTime = getNowTimeString();
  saveAttendance();
  setAttendanceFormValues();
  renderAttendance();
};

select("#acsv").onclick = () => {
  const rows = [
    ["Section", attendance.section],
    ["Subject", attendance.subject],
    ["Date", new Date().toLocaleDateString()],
    ["Class start", attendance.startTime],
    ["Present until (min after start)", attendance.gracePeriod],
    ["Late until (min after start)", attendance.lateUntil],
    [],
    ["Student ID", "Status", "First seen", "PC", "Note"],
    ...sections[attendance.section].map(studentIdFromNumber).map((id) => {
      const record = getAttendanceForStudent(id);

      return [
        id,
        capitalize(record.status),
        record.firstSession ? formatTime(record.firstSession.in) : "",
        record.workstation,
        record.flag ? "Auto-absent: " + record.flag.reason.replace(/,/g, ";") : record.maintenance ? "Seated at a PC under maintenance" : ""
      ];
    })
  ];
  const download = document.createElement("a");
  const csv = rows.map((row) => row.join(",")).join("\n");

  download.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  download.download =
    "attendance-" + attendance.section.replace(/\s/g, "") + ".csv";
  download.click();
};

