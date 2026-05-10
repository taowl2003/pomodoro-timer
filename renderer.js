const phaseLabel = document.getElementById('phaseLabel');
const timeDisplay = document.getElementById('timeDisplay');
const sessionInfo = document.getElementById('sessionInfo');
const phaseHint = document.getElementById('phaseHint');
const longBreakHint = document.getElementById('longBreakHint');
const progressRing = document.getElementById('progressRing');
const startPauseBtn = document.getElementById('startPauseBtn');
const resetBtn = document.getElementById('resetBtn');
const workInput = document.getElementById('workInput');
const shortBreakInput = document.getElementById('shortBreakInput');
const longBreakInput = document.getElementById('longBreakInput');
const longBreakEveryInput = document.getElementById('longBreakEveryInput');
const presetButtons = Array.from(document.querySelectorAll('.preset'));

const phaseNames = {
  work: '专注时间',
  shortBreak: '短休息',
  longBreak: '长休息'
};

const phaseDescriptions = {
  work: '保持专注',
  shortBreak: '短暂放松',
  longBreak: '彻底休整'
};

let timerId = null;
let state = createInitialState();

function createInitialState() {
  return {
    phase: 'work',
    secondsLeft: Number(workInput.value) * 60,
    totalSeconds: Number(workInput.value) * 60,
    completedWorkSessions: 0,
    running: false
  };
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getSettings() {
  return {
    workMinutes: Number(workInput.value),
    shortBreakMinutes: Number(shortBreakInput.value),
    longBreakMinutes: Number(longBreakInput.value),
    longBreakEvery: Number(longBreakEveryInput.value)
  };
}

function getPhaseSeconds(phase) {
  const settings = getSettings();

  if (phase === 'work') return settings.workMinutes * 60;
  if (phase === 'shortBreak') return settings.shortBreakMinutes * 60;
  return settings.longBreakMinutes * 60;
}

function syncPresetState() {
  const settings = getSettings();

  presetButtons.forEach((button) => {
    const active =
      Number(button.dataset.work) === settings.workMinutes &&
      Number(button.dataset.shortBreak) === settings.shortBreakMinutes &&
      Number(button.dataset.longBreak) === settings.longBreakMinutes &&
      Number(button.dataset.longBreakEvery) === settings.longBreakEvery;

    button.classList.toggle('active', active);
  });
}

function updateView() {
  const settings = getSettings();
  const progress = state.totalSeconds === 0 ? 0 : ((state.totalSeconds - state.secondsLeft) / state.totalSeconds) * 100;
  const remainingToLongBreak = settings.longBreakEvery - (state.completedWorkSessions % settings.longBreakEvery || settings.longBreakEvery);

  phaseLabel.textContent = phaseNames[state.phase];
  timeDisplay.textContent = formatTime(state.secondsLeft);
  sessionInfo.textContent = `已完成 ${state.completedWorkSessions} 个番茄`;
  phaseHint.textContent = phaseDescriptions[state.phase];
  longBreakHint.textContent = remainingToLongBreak === 0 ? '下一轮就是长休息' : `还需 ${remainingToLongBreak} 轮`;
  startPauseBtn.textContent = state.running ? '暂停' : '开始';
  progressRing.style.setProperty('--ring-progress', `${Math.max(progress, 0)}%`);
  document.body.classList.toggle('break-mode', state.phase !== 'work');
  document.title = `${timeDisplay.textContent} · ${phaseNames[state.phase]}`;
  syncPresetState();
}

function stopTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  state.running = false;
  updateView();
}

function setPhase(phase) {
  state.phase = phase;
  state.totalSeconds = getPhaseSeconds(phase);
  state.secondsLeft = state.totalSeconds;
}

function moveToNextPhase() {
  const settings = getSettings();

  if (state.phase === 'work') {
    state.completedWorkSessions += 1;
    setPhase(state.completedWorkSessions % settings.longBreakEvery === 0 ? 'longBreak' : 'shortBreak');
  } else {
    setPhase('work');
  }

  updateView();

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(phaseNames[state.phase], {
      body: state.phase === 'work' ? '开始新的专注阶段。' : '该休息一下了。'
    });
  }
}

function tick() {
  if (state.secondsLeft > 0) {
    state.secondsLeft -= 1;
    updateView();
    return;
  }

  moveToNextPhase();
}

function startTimer() {
  if (state.running) return;

  state.running = true;
  updateView();
  timerId = setInterval(tick, 1000);

  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

function resetTimer() {
  stopTimer();
  state = createInitialState();
  updateView();
}

function applySettingsToCurrentPhase() {
  state.totalSeconds = getPhaseSeconds(state.phase);
  state.secondsLeft = state.totalSeconds;
  updateView();
}

startPauseBtn.addEventListener('click', () => {
  if (state.running) {
    stopTimer();
    return;
  }

  startTimer();
});

resetBtn.addEventListener('click', resetTimer);

[workInput, shortBreakInput, longBreakInput, longBreakEveryInput].forEach((input) => {
  input.addEventListener('change', () => {
    if (state.running) return;
    applySettingsToCurrentPhase();
  });
});

presetButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (state.running) return;

    workInput.value = button.dataset.work;
    shortBreakInput.value = button.dataset.shortBreak;
    longBreakInput.value = button.dataset.longBreak;
    longBreakEveryInput.value = button.dataset.longBreakEvery;
    resetTimer();
  });
});

updateView();
