// ================= FIREBASE CONFIG =================

// REPLACE WITH YOUR FIREBASE CONFIG
const firebaseConfig = {
 apiKey: "AIzaSyCYkGQ-jOAhZk3f-H7KyJx-jpRzLXAd5hc",
  authDomain: "focusflow-8d377.firebaseapp.com",
  projectId: "focusflow-8d377",
  storageBucket: "focusflow-8d377.firebasestorage.app",
  messagingSenderId: "959275586598",
  appId: "1:959275586598:web:a2778b4d1edd71ab4382e7"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

let currentUser = null;

// ================= AUTH CHECK =================

auth.onAuthStateChanged((user) => {
  if (user) {
    currentUser = user;

    loadGoal();
    loadSteps();
    loadNotes();
    loadTodos();
    loadStats();
    checkDailyStreak();

  } else {
    if (window.location.pathname.includes("index.html")) {
      window.location.href = "login.html";
    }
  }
});

// ================= SIGNUP =================

function signup() {

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  auth.createUserWithEmailAndPassword(email, password)

    .then(() => {

      alert("Account Created 🚀");

      window.location.href = "index.html";

    })

    .catch((error) => {

      alert(error.message);

    });
}

// ================= LOGIN =================

function login() {

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  auth.signInWithEmailAndPassword(email, password)

    .then(() => {

      alert("Welcome Back 🔥");

      window.location.href = "index.html";

    })

    .catch((error) => {

      alert(error.message);

    });
}

// ================= LOGOUT =================

function logout() {

  auth.signOut()

    .then(() => {

      window.location.href = "login.html";

    });
}

// ================= DAILY STREAK =================

function checkDailyStreak() {

  const today = new Date().toDateString();

  const lastLogin = localStorage.getItem("lastLogin");

  if (lastLogin !== today) {

    let streak = Number(localStorage.getItem("streak") || 0);

    streak++;

    localStorage.setItem("streak", streak);
    localStorage.setItem("lastLogin", today);

    document.getElementById("streakCount").innerText = streak;

    rewardPlayer(5, 1);

    alert("🔥 Daily Streak: " + streak);
  }
}

// ================= PLAYER STATS =================

let stars = 0;
let hearts = 5;
let xp = 0;

function rewardPlayer(addStars, addXP) {

  stars += addStars;
  xp += addXP;

  saveStats();
  updateStatsUI();
}

function updateStatsUI() {

  if (document.getElementById("stars")) {
    document.getElementById("stars").innerText = stars;
  }

  if (document.getElementById("hearts")) {
    document.getElementById("hearts").innerText = hearts;
  }

  if (document.getElementById("xp")) {
    document.getElementById("xp").innerText = xp;
  }
}

// ================= SAVE STATS =================

async function saveStats() {

  if (!currentUser) return;

  await db.collection("users")
    .doc(currentUser.uid)
    .set({
      stars,
      hearts,
      xp
    }, { merge: true });
}

// ================= LOAD STATS =================

async function loadStats() {

  if (!currentUser) return;

  const doc = await db.collection("users")
    .doc(currentUser.uid)
    .get();

  if (doc.exists) {

    const data = doc.data();

    stars = data.stars || 0;
    hearts = data.hearts || 5;
    xp = data.xp || 0;

    updateStatsUI();
  }
}

// ================= GOAL SYSTEM =================

async function saveGoal() {

  const goal = document.getElementById("goalInput").value;

  if (!goal) return;

  await db.collection("users")
    .doc(currentUser.uid)
    .set({
      goal
    }, { merge: true });

  document.getElementById("goalTitle").innerText = goal;

  rewardPlayer(10, 20);

  alert("🎯 Goal Saved");
}

async function loadGoal() {

  const doc = await db.collection("users")
    .doc(currentUser.uid)
    .get();

  if (doc.exists) {

    const data = doc.data();

    if (data.goal) {
      document.getElementById("goalTitle").innerText = data.goal;
    }
  }
}

// ================= STEP SYSTEM =================

async function addStep() {

  const step = document.getElementById("stepInput").value;

  if (!step) return;

  await db.collection("users")
    .doc(currentUser.uid)
    .collection("steps")
    .add({
      text: step,
      completed: false,
      created: Date.now()
    });

  document.getElementById("stepInput").value = "";

  rewardPlayer(5, 10);

  loadSteps();
}

async function loadSteps() {

  const container = document.getElementById("stepsList");

  if (!container) return;

  container.innerHTML = "";

  const snapshot = await db.collection("users")
    .doc(currentUser.uid)
    .collection("steps")
    .orderBy("created")
    .get();

  let roadmapSteps = [];

  snapshot.forEach((doc) => {

    const data = doc.data();

    roadmapSteps.push(data.text);

    container.innerHTML += `

      <div class="step-card ${data.completed ? "completed" : ""}">

        <div class="step-left">

          <input type="checkbox"
          ${data.completed ? "checked" : ""}
          onchange="toggleStep('${doc.id}', ${data.completed})">

          <span>${data.text}</span>

        </div>

      </div>

    `;
  });

  generateRoadmap(roadmapSteps);
}

// ================= TOGGLE STEP =================

async function toggleStep(id, currentState) {

  await db.collection("users")
    .doc(currentUser.uid)
    .collection("steps")
    .doc(id)
    .update({
      completed: !currentState
    });

  if (!currentState) {

    rewardPlayer(15, 25);

    showRewardAnimation();
  }

  loadSteps();
}

// ================= REWARD ANIMATION =================

function showRewardAnimation() {

  const reward = document.createElement("div");

  reward.className = "reward-popup";

  reward.innerHTML = "⭐ +15 XP";

  document.body.appendChild(reward);

  setTimeout(() => {

    reward.remove();

  }, 2000);
}

// ================= ROADMAP =================

function generateRoadmap(steps) {

  const roadmap = document.getElementById("roadmap");

  if (!roadmap) return;

  roadmap.innerHTML = "";

  steps.forEach((step, index) => {

    roadmap.innerHTML += `

      <div class="road-node">

        <div class="road-circle">

          ${index + 1}

        </div>

        <p>${step}</p>

      </div>

    `;
  });
}

// ================= NOTES =================

async function saveNote() {

  const note = document.getElementById("noteInput").value;

  if (!note) return;

  await db.collection("users")
    .doc(currentUser.uid)
    .collection("notes")
    .add({
      text: note,
      created: Date.now()
    });

  document.getElementById("noteInput").value = "";

  rewardPlayer(5, 10);

  loadNotes();
}

// ================= LOAD NOTES =================

async function loadNotes() {

  const notesList = document.getElementById("notesList");

  if (!notesList) return;

  notesList.innerHTML = "";

  const snapshot = await db.collection("users")
    .doc(currentUser.uid)
    .collection("notes")
    .orderBy("created", "desc")
    .get();

  snapshot.forEach((doc) => {

    const data = doc.data();

    notesList.innerHTML += `

      <div class="note-card">

        <p>${data.text}</p>

      </div>

    `;
  });
}

// ================= TODO SYSTEM =================

async function addTodo() {

  const todo = document.getElementById("todoInput").value;

  if (!todo) return;

  await db.collection("users")
    .doc(currentUser.uid)
    .collection("todos")
    .add({
      text: todo,
      done: false
    });

  document.getElementById("todoInput").value = "";

  rewardPlayer(5, 10);

  loadTodos();
}

// ================= LOAD TODOS =================

async function loadTodos() {

  const todoList = document.getElementById("todoList");

  if (!todoList) return;

  todoList.innerHTML = "";

  const snapshot = await db.collection("users")
    .doc(currentUser.uid)
    .collection("todos")
    .get();

  snapshot.forEach((doc) => {

    const data = doc.data();

    todoList.innerHTML += `

      <div class="todo-card">

        <input type="checkbox"
        ${data.done ? "checked" : ""}
        onchange="toggleTodo('${doc.id}', ${data.done})">

        <span>${data.text}</span>

      </div>

    `;
  });
}

// ================= TOGGLE TODO =================

async function toggleTodo(id, currentState) {

  await db.collection("users")
    .doc(currentUser.uid)
    .collection("todos")
    .doc(id)
    .update({
      done: !currentState
    });

  if (!currentState) {
    rewardPlayer(10, 20);
  }

  loadTodos();
}

// ================= FOCUS TIMER =================

let timer;
let timeLeft = 1500;

function startTimer() {

  clearInterval(timer);

  timer = setInterval(() => {

    timeLeft--;

    updateTimerUI();

    if (timeLeft <= 0) {

      clearInterval(timer);

      rewardPlayer(20, 40);

      alert("⏰ Focus Session Completed!");
    }

  }, 1000);
}

function updateTimerUI() {

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const timerText =
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0");

  if (document.getElementById("timer")) {
    document.getElementById("timer").innerText = timerText;
  }
}

// ================= NAVIGATION =================

function showSection(id) {

  const sections = document.querySelectorAll(".app-section");

  sections.forEach((section) => {

    section.style.display = "none";

  });

  document.getElementById(id).style.display = "block";
}