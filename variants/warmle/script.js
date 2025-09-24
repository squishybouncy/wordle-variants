/* variants/warmle/script.js */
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
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('');

  // --- UTILITIES ---
  function createEmptyBoard() {
    board = Array.from({ length: MAX_TRIES }, () => Array(WORD_LENGTH).fill(''));
  }

  function resetGrid() {
    grid.innerHTML = '';
    grid.style.setProperty('--word-length', WORD_LENGTH);
    for (let r = 0; r < MAX_TRIES; r++) {
      for (let c = 0; c < WORD_LENGTH; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.id = `cell-${r}-${c}`;
        grid.appendChild(cell);
      }
    }
  }

  // --- ALPHABETICAL KEYBOARD (single row) ---
  function loadKeyboard() {
    keyboard.innerHTML = '';
    const rowDiv = document.createElement('div');
    rowDiv.className = 'keyboard-row';

    createKeyButton("✓", rowDiv);
    alphabet.forEach(k => createKeyButton(k, rowDiv));
    createKeyButton("⌫", rowDiv);

    keyboard.appendChild(rowDiv);
  }

  function createKeyButton(k, parentRow) {
    const keyBtn = document.createElement('div');
    keyBtn.textContent = k;
    keyBtn.className = 'key';
    keyBtn.addEventListener('click', () => handleKey(k));
    parentRow.appendChild(keyBtn);
  }

  // --- LOAD WORD LIST ---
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

  // --- INIT GAME ---
  async function initGame() {
    WORD_LENGTH = parseInt(lengthSelect.value);
    currentRow = 0;
    currentCol = 0;
    createEmptyBoard();
    resetGrid();
    loadKeyboard();
    message.textContent = '';
    // clear any key color classes except base 'key'
    Array.from(document.getElementsByClassName('key')).forEach(k => {
      k.className = 'key';
    });
    await loadWordList(WORD_LENGTH);
    updateNextLetterHints(); // initial hint state (will do nothing for row 0)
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
        updateNextLetterHints();
      }
    } else if (/^[A-Z]$/.test(key)) {
      if (currentCol < WORD_LENGTH) {
        board[currentRow][currentCol] = key;
        currentCol++;
        updateGrid();
        updateNextLetterHints();
      }
    }
  }

  function updateGrid() {
    for (let r = 0; r <= currentRow; r++) {
      for (let c = 0; c < WORD_LENGTH; c++) {
        const cell = document.getElementById(`cell-${r}-${c}`);
        cell.textContent = board[r][c];
      }
    }
  }

  // --- CHECK WORD (applies warmle coloring then moves to next row) ---
  function checkWord() {
    const guess = board[currentRow].join('');
    if (!WORDS.includes(guess.toLowerCase())) {
      message.textContent = "Not in word list!";
      return;
    }

    // color each tile & keyboard key based on distance to answer at same position
    for (let i = 0; i < WORD_LENGTH; i++) {
      const cell = document.getElementById(`cell-${currentRow}-${i}`);
      const letterGuess = guess[i];
      const letterAnswer = ANSWER[i];

      if (letterGuess === letterAnswer) {
        cell.classList.add('correct');
        updateKeyboardKey(letterGuess, 'correct');
      } else {
        const distance = Math.abs(letterGuess.charCodeAt(0) - letterAnswer.charCodeAt(0));
        let colorClass = '';
        if (distance === 1) colorClass = 'red';
        else if (distance <= 3) colorClass = 'light-red';
        else if (distance <= 7) colorClass = 'light-blue';
        else colorClass = 'blue';

        cell.classList.add(colorClass);
        updateKeyboardKey(letterGuess, colorClass);
      }
    }

    // win / next row logic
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
      // Immediately update hints based only on the previous row (currentRow-1)
      updateNextLetterHints();
    }
  }

  // --- UPDATE KEYBOARD KEY COLORS ---
  function updateKeyboardKey(letter, colorClass) {
    const keyBtn = Array.from(document.getElementsByClassName('key')).find(k => k.textContent === letter);
    if (!keyBtn) return;

    // correct overrides everything (per your rule)
    if (colorClass === 'correct') {
      keyBtn.className = 'key correct';
      return;
    }

    // do not overwrite a correct key
    if (keyBtn.classList.contains('correct')) return;

    // otherwise set the key to the given distance color (this will be overwritten by hints later)
    keyBtn.className = 'key ' + colorClass;
  }

  // --- DISABLE KEYBOARD ---
  function disableKeyboard() {
    Array.from(document.getElementsByClassName('key')).forEach(k => {
      const clone = k.cloneNode(true);
      k.replaceWith(clone);
    });
  }

  // --- PHYSICAL KEYBOARD ---
  document.addEventListener('keydown', e => {
    if (e.key === "Enter") handleKey("ENTER");
    else if (e.key === "Backspace") handleKey("⌫");
    else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
  });

  // --- CORE: updateNextLetterHints()
  //
  // Behavior:
  // - If currentRow === 0 : no graying (no previous row).
  // - Otherwise: look at previous row's letter at the same column (pos = currentCol).
  //   Let prev = that letter, let ans = ANSWER[pos], D = |prev - ans|.
  //   Allowed letters = all letters L with |L - prev| <= D.
  // - For the next input position, keys inside allowed set -> default (reset to 'key'),
  //   keys outside allowed set -> set to 'key gray'.
  // - Keys already marked 'correct' are left as green.
 function updateNextLetterHints() {
  const keys = Array.from(document.getElementsByClassName('key'));

  // Reset non-correct keys to default first
  keys.forEach(k => {
    if (!k.classList.contains('correct')) {
      k.className = 'key';
    }
  });

  if (currentRow === 0) return;
  if (currentCol >= WORD_LENGTH) return;

  const prevRowIdx = currentRow - 1;
  const pos = currentCol;
  const prevLetter = board[prevRowIdx][pos];
  if (!prevLetter) return;

  // Find the color class used for that previous letter cell
  const prevCell = document.getElementById(`cell-${prevRowIdx}-${pos}`);
  const classList = prevCell.classList;
  let maxRange = 0;

  if (classList.contains('correct')) {
    // Special rule: only show the single green key, everything else gray
    keys.forEach(k => {
      if (k.textContent.length === 1) {
        if (k.textContent === prevLetter) {
          k.className = 'key correct';
        } else {
          k.className = 'key gray';
        }
      }
    });
    return;
  } else if (classList.contains('red'))       maxRange = 1;
  else if (classList.contains('light-red'))   maxRange = 3;
  else if (classList.contains('light-blue'))  maxRange = 7;
  else if (classList.contains('blue'))        maxRange = 26;
  else                                        maxRange = 26; // fallback if no color

  // Gray letters outside the allowed range relative to prevLetter
  const baseCharCode = prevLetter.charCodeAt(0);
  keys.forEach(k => {
    if (k.textContent.length !== 1) return; // skip ENTER/backspace
    if (k.classList.contains('correct')) return; // keep confirmed greens
    const dist = Math.abs(k.textContent.charCodeAt(0) - baseCharCode);
    if (dist > maxRange) {
      k.className = 'key gray';
    }
  });
}


  // --- LENGTH SELECTOR ---
  lengthSelect.addEventListener('change', initGame);

  // --- RETRY BUTTON ---
  retryBtn.addEventListener('click', () => {
    initGame();
    retryBtn.blur();
  });

  // --- START GAME ---
  initGame();
})();
