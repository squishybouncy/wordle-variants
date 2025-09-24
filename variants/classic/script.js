(async function() {
// --- ELEMENTS ---
const grid = document.getElementById('grid');
const keyboard = document.getElementById('keyboard');
const message = document.getElementById('message');
const lengthSelect = document.getElementById('length-select');
const retryBtn = document.getElementById('retry-btn');

// --- GAME STATE ---
let WORD_LENGTH = parseInt(lengthSelect.value);
const MAX_TRIES = 6;
let WORDS = [];
let ANSWER = '';
let currentRow = 0;
let currentCol = 0;
let board = [];

// --- HELPER FUNCTIONS ---

// Create empty board array
function createEmptyBoard() {
  board = Array.from({ length: MAX_TRIES }, () => Array(WORD_LENGTH).fill(''));
}

// Reset and generate grid
function resetGrid() {
  grid.innerHTML = '';
  grid.style.setProperty('--word-length', WORD_LENGTH); // dynamic number of columns

  for (let r = 0; r < MAX_TRIES; r++) {
    for (let c = 0; c < WORD_LENGTH; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.id = `cell-${r}-${c}`;
      grid.appendChild(cell);
    }
  }
}

// --- Create Keyboard with proper rows ---
function loadKeyboard() {
  keyboard.innerHTML = '';

  const row1 = "QWERTYUIOP".split('');
  const row2 = "ASDFGHJKL".split('');
  const row3 = "ZXCVBNM".split('');

  const row1Div = document.createElement('div'); row1Div.className = 'keyboard-row';
  const row2Div = document.createElement('div'); row2Div.className = 'keyboard-row';
  const row3Div = document.createElement('div'); row3Div.className = 'keyboard-row';

  row1.forEach(k => createKeyButton(k, row1Div));
  row2.forEach(k => createKeyButton(k, row2Div));

  // Row 3: Enter key + letters + Backspace
  createKeyButton("ENTER", row3Div);
  row3.forEach(k => createKeyButton(k, row3Div));
  createKeyButton("⌫", row3Div);

  keyboard.appendChild(row1Div);
  keyboard.appendChild(row2Div);
  keyboard.appendChild(row3Div);
}

// Create individual key button
function createKeyButton(k, parentRow) {
  const keyBtn = document.createElement('div');
  keyBtn.textContent = k;
  keyBtn.className = 'key';
  keyBtn.addEventListener('click', () => handleKey(k));
  parentRow.appendChild(keyBtn);
}

// Load words JSON
async function loadWordList(length) {
  try {
    const response = await fetch(`words/${length}-letter-words.json`);
    WORDS = await response.json();
    ANSWER = WORDS[Math.floor(Math.random() * WORDS.length)].toUpperCase();
    console.log("Answer:", ANSWER);
  } catch(err) {
    console.error("Failed to load word list", err);
    message.textContent = "Failed to load words.";
  }
}

// Initialize game
async function initGame() {
  WORD_LENGTH = parseInt(lengthSelect.value);
  currentRow = 0;
  currentCol = 0;
  createEmptyBoard();
  resetGrid();
  loadKeyboard();
  message.textContent = '';
  await loadWordList(WORD_LENGTH);
}

// --- KEY HANDLER ---
function handleKey(key) {
  if (key === "ENTER") {
    if (currentCol === WORD_LENGTH) checkWord();
  } else if (key === "⌫") {
    if (currentCol > 0) {
      currentCol--;
      board[currentRow][currentCol] = '';
      updateGrid();
    }
  } else if (/^[A-Z]$/.test(key)) {
    if (currentCol < WORD_LENGTH) {
      board[currentRow][currentCol] = key;
      currentCol++;
      updateGrid();
    }
  }
}

// Update grid display
function updateGrid() {
  for (let r = 0; r <= currentRow; r++) {
    for (let c = 0; c < WORD_LENGTH; c++) {
      const cell = document.getElementById(`cell-${r}-${c}`);
      cell.textContent = board[r][c];
    }
  }
}

// Check word and give feedback
function checkWord() {
  const guess = board[currentRow].join('');
  if (!WORDS.includes(guess.toLowerCase())) {
    message.textContent = "Not in word list!";
    return;
  }

  const answerArr = ANSWER.split('');
  const cellColors = Array(WORD_LENGTH).fill('absent');

  // Correct letters
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === ANSWER[i]) {
      cellColors[i] = 'correct';
      answerArr[i] = null;
    }
  }

  // Present letters
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (cellColors[i] === 'correct') continue;
    const idx = answerArr.indexOf(guess[i]);
    if (idx >= 0) {
      cellColors[i] = 'present';
      answerArr[idx] = null;
    }
  }

  // Update grid cells
  for (let i = 0; i < WORD_LENGTH; i++) {
    const cell = document.getElementById(`cell-${currentRow}-${i}`);
    cell.classList.add(cellColors[i]);
  }

  // Update keyboard
  for (let i = 0; i < WORD_LENGTH; i++) {
    const keyBtn = Array.from(document.getElementsByClassName('key')).find(k => k.textContent === guess[i]);
    if (keyBtn) keyBtn.classList.add(cellColors[i]);
  }

  if (guess === ANSWER) {
    message.textContent = "🎉 You guessed it!";
    disableKeyboard();
  } else {
    currentRow++;
    currentCol = 0;
    if (currentRow >= MAX_TRIES) {
      message.textContent = `💀 Game Over! Word was ${ANSWER}`;
      disableKeyboard();
    }
  }
}

// Disable keyboard after game over
function disableKeyboard() {
  Array.from(document.getElementsByClassName('key')).forEach(k => {
    const clone = k.cloneNode(true);
    k.replaceWith(clone);
  });
}

// Physical keyboard support
document.addEventListener('keydown', e => {
  if (e.key === "Enter") handleKey("ENTER");
  else if (e.key === "Backspace") handleKey("⌫");
  else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
});

// Word length selector
lengthSelect.addEventListener('change', initGame);

// Retry button resets the game
retryBtn.addEventListener('click', () => {
  initGame();
  retryBtn.blur();
});

// Start default game
initGame();
})();