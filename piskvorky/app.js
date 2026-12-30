
const CELL_SIZE = 36;
    let board = new Map();
    let moveHistory = [];
    let currentPlayer = 'X';
    let gameActive = true;
    let gameMode = 'ai';
    let aiDifficulty = 3;
    let startingPlayer = 'X';
    let scores = { X: 0, O: 0 };
    let winningLine = null;

    let camera = { x: 0, y: 0, zoom: 1 };
    let isDragging = false;
    let dragStart = { x: 0, y: 0 };
    let totalDragDistance = 0;

    let canvas, ctx, turnSymbol, turnText, scoreX, scoreO, aiThinking, winModal, modalTitle, modalMessage;

    function initPiskvorky() {
      canvas = document.getElementById('game-canvas');
      if (!canvas) return;
      ctx = canvas.getContext('2d');

      turnSymbol = document.getElementById('turn-symbol');
      turnText = document.getElementById('turn-text');
      scoreX = document.getElementById('score-x');
      scoreO = document.getElementById('score-o');
      aiThinking = document.getElementById('ai-thinking');
      winModal = document.getElementById('win-modal');
      modalTitle = document.getElementById('modal-title');
      modalMessage = document.getElementById('modal-message');

      setupPiskvorkyEvents();
      resizeCanvas();
      updateUI();

      const observer = new ResizeObserver(() => {
        resizeCanvas();
      });
      if (canvas.parentElement) {
        observer.observe(canvas.parentElement);
      }
    }

    function resizeCanvas() {
      if (!canvas || !canvas.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      drawBoard();
    }

    function drawBoard() {
      if (!ctx || !canvas) return;
      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.scale(dpr, dpr);

      const centerX = width / 2 + camera.x;
      const centerY = height / 2 + camera.y;

      const scaledCell = CELL_SIZE * camera.zoom;
      const startCol = Math.floor(-centerX / scaledCell) - 1;
      const endCol = Math.ceil((width - centerX) / scaledCell) + 1;
      const startRow = Math.floor(-centerY / scaledCell) - 1;
      const endRow = Math.ceil((height - centerY) / scaledCell) + 1;

      
      const strokeColor = '#111111';
      const gridColor = '#c2bea3';

      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let c = startCol; c <= endCol; c++) {
        const x = centerX + c * scaledCell;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let r = startRow; r <= endRow; r++) {
        const y = centerY + r * scaledCell;
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      ctx.fillStyle = strokeColor;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 3 * camera.zoom, 0, Math.PI * 2);
      ctx.fill();

      board.forEach((val, key) => {
        const [gx, gy] = key.split(',').map(Number);
        const px = centerX + gx * scaledCell;
        const py = centerY + gy * scaledCell;

        if (px + scaledCell < 0 || px - scaledCell > width || py + scaledCell < 0 || py - scaledCell > height) return;
        drawSymbol(val, px, py, scaledCell, strokeColor);
      });

      if (moveHistory.length > 0) {
        const lastMove = moveHistory[moveHistory.length - 1];
        const px = centerX + lastMove.x * scaledCell;
        const py = centerY + lastMove.y * scaledCell;

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        const pad = scaledCell * 0.1;
        ctx.strokeRect(px + pad, py + pad, scaledCell - 2 * pad, scaledCell - 2 * pad);
        ctx.setLineDash([]);
      }

      if (winningLine && winningLine.length >= 5) {
        const p1 = winningLine[0];
        const p2 = winningLine[winningLine.length - 1];

        const x1 = centerX + (p1.x + 0.5) * scaledCell;
        const y1 = centerY + (p1.y + 0.5) * scaledCell;
        const x2 = centerX + (p2.x + 0.5) * scaledCell;
        const y2 = centerY + (p2.y + 0.5) * scaledCell;

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 4 * camera.zoom;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      if(cursor && document.activeElement===canvas){
        ctx.strokeStyle=strokeColor;ctx.lineWidth=2;
        ctx.strokeRect(centerX+cursor.x*scaledCell+2,centerY+cursor.y*scaledCell+2,scaledCell-4,scaledCell-4);
      }
      ctx.restore();
    }

    function drawSymbol(symbol, px, py, size, strokeColor) {
      const pad = size * 0.22;
      ctx.lineWidth = 2.5 * camera.zoom;
      ctx.strokeStyle = strokeColor;
      ctx.lineCap = 'round';

      if (symbol === 'X') {
        ctx.beginPath();
        ctx.moveTo(px + pad, py + pad);
        ctx.lineTo(px + size - pad, py + size - pad);
        ctx.moveTo(px + size - pad, py + pad);
        ctx.lineTo(px + pad, py + size - pad);
        ctx.stroke();
      } else if (symbol === 'O') {
        const radius = (size - 2 * pad) / 2;
        ctx.beginPath();
        ctx.arc(px + size / 2, py + size / 2, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function getGridCoords(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      const centerX = width / 2 + camera.x;
      const centerY = height / 2 + camera.y;

      const scaledCell = CELL_SIZE * camera.zoom;

      const gx = Math.floor((x - centerX) / scaledCell);
      const gy = Math.floor((y - centerY) / scaledCell);

      return { x: gx, y: gy };
    }

        let cursor=null;
    function keyboardBoard(){
      canvas.tabIndex=0;
      canvas.setAttribute('aria-label','Piškvorky. Šipkami vyber pole, Enterem zahraj.');
      canvas.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown ArrowLeft ArrowRight Enter');
      function showCursor(){
        if(!cursor)cursor=getGridCoords(...['x','y'].map((k,i)=>{
          const r=canvas.getBoundingClientRect();
          return i?r.top+r.height/2:r.left+r.width/2;
        }));
        const r=canvas.getBoundingClientRect(),size=CELL_SIZE*camera.zoom;
        for(const [key,len] of [['x',r.width],['y',r.height]]){
          const start=len/2+camera[key]+cursor[key]*size;
          camera[key]+=Math.max(0,-start)+Math.min(0,len-start-size);
        }
        const occupied=board.get(cursor.x+','+cursor.y)||'volné';
        canvas.setAttribute('aria-label','Piškvorky. Sloupec '+cursor.x+', řada '+cursor.y+', '+occupied+'. Šipky posouvají výběr, Enter hraje.');
        drawBoard();
      }
      const clearCursor=()=>{cursor=null;drawBoard()};
      canvas.addEventListener('blur',clearCursor);
      canvas.addEventListener('pointerdown',clearCursor);
      canvas.addEventListener('focus',()=>{if(canvas.matches(':focus-visible'))showCursor()});
      canvas.addEventListener('keydown',e=>{
        if(e.ctrlKey||e.altKey||e.metaKey||!gameActive)return;
        const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        if(!Object.hasOwn(dirs,e.key)&&e.key!=='Enter')return;
        e.preventDefault();
        if(!cursor)showCursor();
        if(e.key==='Enter'){
          if(e.repeat||(gameMode==='ai'&&currentPlayer==='O'))return;
          makeMove(cursor.x,cursor.y,currentPlayer);
        }else{
          cursor.x+=dirs[e.key][0];cursor.y+=dirs[e.key][1];
        }
        showCursor();
      });
    }
    function setupPiskvorkyEvents() {
      keyboardBoard();
      canvas.addEventListener('mousedown', (e) => {
        isDragging = true;
        totalDragDistance = 0;
        dragStart = { x: e.clientX - camera.x, y: e.clientY - camera.y };
      });

      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const newCamX = e.clientX - dragStart.x;
        const newCamY = e.clientY - dragStart.y;
        totalDragDistance += Math.hypot(newCamX - camera.x, newCamY - camera.y);
        camera.x = newCamX;
        camera.y = newCamY;
        drawBoard();
      });

      window.addEventListener('mouseup', () => { isDragging = false; });

      canvas.addEventListener('click', (e) => {
        if (totalDragDistance > 5 || !gameActive) return;
        if (gameMode === 'ai' && currentPlayer === 'O') return;

        const coords = getGridCoords(e.clientX, e.clientY);
        makeMove(coords.x, coords.y, currentPlayer);
      });

      let touchStartDist = 0;
      let isPinching = false;

      canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          isDragging = true;
          isPinching = false;
          totalDragDistance = 0;
          dragStart = { x: e.touches[0].clientX - camera.x, y: e.touches[0].clientY - camera.y };
        } else if (e.touches.length === 2) {
          isDragging = false;
          isPinching = true;
          touchStartDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      canvas.addEventListener('touchmove', (e) => {
        if (isDragging && e.touches.length === 1) {
          const newCamX = e.touches[0].clientX - dragStart.x;
          const newCamY = e.touches[0].clientY - dragStart.y;
          totalDragDistance += Math.hypot(newCamX - camera.x, newCamY - camera.y);
          camera.x = newCamX;
          camera.y = newCamY;
          drawBoard();
        } else if (isPinching && e.touches.length === 2 && touchStartDist > 0) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const factor = dist / touchStartDist;
          camera.zoom = Math.min(Math.max(camera.zoom * factor, 0.4), 2.5);
          touchStartDist = dist;
          drawBoard();
        }
      }, { passive: true });

      canvas.addEventListener('touchend', (e) => {
        if (isDragging && !isPinching && totalDragDistance <= 8 && e.changedTouches.length > 0 && gameActive) {
          if (gameMode === 'pvp' || (gameMode === 'ai' && currentPlayer === 'X')) {
            const touch = e.changedTouches[0];
            const coords = getGridCoords(touch.clientX, touch.clientY);
            makeMove(coords.x, coords.y, currentPlayer);
          }
        }
        if (e.touches.length === 0) {
          isDragging = false;
          isPinching = false;
        }
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        camera.zoom = Math.min(Math.max(camera.zoom * zoomFactor, 0.4), 2.5);
        drawBoard();
      }, { passive: false });

      document.getElementById('btn-restart').addEventListener('click', restartGame);
      document.getElementById('modal-restart').addEventListener('click', () => {
        winModal.classList.add('hidden');
        restartGame();
      });
      document.getElementById('btn-undo').addEventListener('click', undoMove);
      document.getElementById('btn-recenter').addEventListener('click', recenterBoard);

      const btnModeAi = document.getElementById('mode-ai');
      const btnModePvp = document.getElementById('mode-pvp');
      const diffContainer = document.getElementById('difficulty-container');

      btnModeAi.addEventListener('click', () => {
        gameMode = 'ai';
        btnModeAi.classList.add('active');
        btnModePvp.classList.remove('active');
        diffContainer.style.display = 'flex';
        document.getElementById('start-x').textContent = 'Hráč (X)';
        document.getElementById('start-o').textContent = 'AI (O)';
        restartGame();
      });

      btnModePvp.addEventListener('click', () => {
        gameMode = 'pvp';
        btnModePvp.classList.add('active');
        btnModeAi.classList.remove('active');
        diffContainer.style.display = 'none';
        document.getElementById('start-x').textContent = 'Hráč 1 (X)';
        document.getElementById('start-o').textContent = 'Hráč 2 (O)';
        restartGame();
      });

      document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          aiDifficulty = parseInt(btn.dataset.level);
          restartGame();
        });
      });

      document.querySelectorAll('.start-player-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.start-player-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          startingPlayer = btn.dataset.player;
          restartGame();
        });
      });
    }

    function makeMove(x, y, player) {
      const key = `${x},${y}`;
      if (board.has(key)) return false;

      board.set(key, player);
      moveHistory.push({ x, y, player });

      drawBoard();

      const win = checkWin(x, y, player);
      if (win) {
        winningLine = win;
        gameActive = false;
        scores[player]++;
        updateUI();
        drawBoard();
        
        winTimer=setTimeout(() => { showWinModal(player); }, 300);
        return true;
      }

      currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
      updateUI();

      if (gameActive && gameMode === 'ai' && currentPlayer === 'O') {
        triggerAIMove();
      }

      return true;
    }

    function checkWin(x, y, player) {
      const directions = [
        [{x: 1, y: 0}, {x: -1, y: 0}],
        [{x: 0, y: 1}, {x: 0, y: -1}],
        [{x: 1, y: 1}, {x: -1, y: -1}],
        [{x: 1, y: -1}, {x: -1, y: 1}]
      ];

      for (let dir of directions) {
        let line = [{ x, y }];

        for (let step = 1; step < 5; step++) {
          const nx = x + dir[0].x * step;
          const ny = y + dir[0].y * step;
          if (board.get(`${nx},${ny}`) === player) line.push({ x: nx, y: ny });
          else break;
        }

        for (let step = 1; step < 5; step++) {
          const nx = x + dir[1].x * step;
          const ny = y + dir[1].y * step;
          if (board.get(`${nx},${ny}`) === player) line.unshift({ x: nx, y: ny });
          else break;
        }

        if (line.length >= 5) return line;
      }

      return null;
    }

    let aiTimer,winTimer;
    function cancelTurns(){
      clearTimeout(aiTimer);clearTimeout(winTimer);
      aiThinking.classList.add('hidden');aiThinking.classList.remove('flex');
    }
    function triggerAIMove() {
      clearTimeout(aiTimer);
      aiThinking.classList.remove('hidden');
      aiThinking.classList.add('flex');

      const delay = aiDifficulty >= 4 ? 300 : 150;

      aiTimer=setTimeout(() => {
        if(!gameActive||currentPlayer!=='O'||gameMode!=='ai')return;
        let bestMove = computeAIMove();
        aiThinking.classList.add('hidden');
        aiThinking.classList.remove('flex');

        if (bestMove) {
          makeMove(bestMove.x, bestMove.y, 'O');
        }
      }, delay);
    }

    function computeAIMove() {
      if (board.size === 0) return { x: 0, y: 0 };

      const candidateMoves = getCandidateMoves();
      if (candidateMoves.length === 0) return { x: 0, y: 0 };

      if (aiDifficulty === 1 && Math.random() < 0.7) {
        return candidateMoves[Math.floor(Math.random() * candidateMoves.length)];
      }

      let bestScore = -Infinity;
      let bestMoves = [];

      for (let move of candidateMoves) {
        let score = evaluateMove(move.x, move.y, aiDifficulty);
        score += Math.random() * 0.1;

        if (score > bestScore) {
          bestScore = score;
          bestMoves = [move];
        } else if (Math.abs(score - bestScore) < 0.01) {
          bestMoves.push(move);
        }
      }

      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    function getCandidateMoves() {
      const candidates = new Set();
      const radius = 2;

      board.forEach((val, key) => {
        const [x, y] = key.split(',').map(Number);
        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            if (dx === 0 && dy === 0) continue;
            const nx = x + dx;
            const ny = y + dy;
            const nkey = `${nx},${ny}`;
            if (!board.has(nkey)) candidates.add(nkey);
          }
        }
      });

      return Array.from(candidates).map(k => {
        const [x, y] = k.split(',').map(Number);
        return { x, y };
      });
    }

    function evaluateMove(x, y, level) {
      let score = 0;
      const aiScore = evaluatePositionForPlayer(x, y, 'O');
      const playerBlockScore = evaluatePositionForPlayer(x, y, 'X');

      if (level === 2) score = aiScore * 1.0 + playerBlockScore * 0.8;
      else if (level === 3) score = aiScore * 1.1 + playerBlockScore * 1.0;
      else if (level === 4) score = aiScore * 1.2 + playerBlockScore * 1.15;
      else score = aiScore * 1.3 + playerBlockScore * 1.25;

      return score;
    }

    function evaluatePositionForPlayer(x, y, player) {
      const directions = [
        [{x: 1, y: 0}, {x: -1, y: 0}],
        [{x: 0, y: 1}, {x: 0, y: -1}],
        [{x: 1, y: 1}, {x: -1, y: -1}],
        [{x: 1, y: -1}, {x: -1, y: 1}]
      ];

      let totalVal = 0;

      for (let dir of directions) {
        let count = 1;
        let openEnds = 0;

        let i = 1;
        while (i < 5) {
          const key = `${x + dir[0].x * i},${y + dir[0].y * i}`;
          if (board.get(key) === player) count++;
          else if (!board.has(key)) { openEnds++; break; }
          else break;
          i++;
        }

        let j = 1;
        while (j < 5) {
          const key = `${x + dir[1].x * j},${y + dir[1].y * j}`;
          if (board.get(key) === player) count++;
          else if (!board.has(key)) { openEnds++; break; }
          else break;
          j++;
        }

        if (count >= 5) totalVal += 100000;
        else if (count === 4 && openEnds === 2) totalVal += 10000;
        else if (count === 4 && openEnds === 1) totalVal += 2500;
        else if (count === 3 && openEnds === 2) totalVal += 1500;
        else if (count === 3 && openEnds === 1) totalVal += 200;
        else if (count === 2 && openEnds === 2) totalVal += 100;
        else if (count === 2 && openEnds === 1) totalVal += 20;
      }

      return totalVal;
    }

    function updateUI() {
      if (!turnSymbol || !turnText) return;
      turnSymbol.textContent = currentPlayer;
      if (gameMode === 'ai') {
        turnText.textContent = currentPlayer === 'X' ? '(Vy)' : '(AI)';
      } else {
        turnText.textContent = currentPlayer === 'X' ? '(Hráč 1)' : '(Hráč 2)';
      }

      scoreX.textContent = scores.X;
      scoreO.textContent = scores.O;
    }

    function showWinModal(winner) {
      if (gameMode === 'ai') {
        if (winner === 'X') {
          modalTitle.textContent = 'Skvělá práce! 🎉';
          modalMessage.textContent = 'Porazili jste AI v této partii!';
        } else {
          modalTitle.textContent = 'AI Zvítězila 🤖';
          modalMessage.textContent = 'Tentokrát byla AI rychlejší. Zkuste to znovu!';
        }
      } else {
        modalTitle.textContent = 'Vítězství! 🎉';
        modalMessage.textContent = `Hráč ${winner} vyhrál tuto hru!`;
      }
      winModal.classList.remove('hidden');
    }

    function restartGame() {
      cursor=null;
      cancelTurns();winModal.classList.add('hidden');
      board.clear();
      moveHistory = [];
      gameActive = true;
      winningLine = null;
      currentPlayer = startingPlayer;

      updateUI();
      drawBoard();

      if (gameMode === 'ai' && currentPlayer === 'O') {
        triggerAIMove();
      }
    }

    function undoMove() {
      if (moveHistory.length === 0 || !gameActive) return;

      if (gameMode === 'ai') {
        if(!moveHistory.some(m=>m.player==='X'))return;
        cancelTurns();
        let m;
        do {m=moveHistory.pop();board.delete(m.x+','+m.y)}while(m.player!=='X');
        currentPlayer = 'X';
      } else {
        const last = moveHistory.pop();
        board.delete(`${last.x},${last.y}`);
        currentPlayer = last.player;
      }

      winningLine = null;
      gameActive = true;
      updateUI();
      drawBoard();
    }

    function recenterBoard() {
      camera.x = 0;
      camera.y = 0;
      camera.zoom = 1;
      drawBoard();
    }

        document.addEventListener('DOMContentLoaded', () => {
      initPiskvorky();
});
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline režim není dostupný',error));
}
for(const el of document.querySelectorAll('button[title],a[title]')){
  if(!el.hasAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title);
}
