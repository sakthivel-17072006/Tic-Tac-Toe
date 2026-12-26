const express = require('express'), fs = require('fs'), http = require('http');
const { Server } = require('socket.io');
const app = express(), server = http.createServer(app), io = new Server(server);
app.use(express.static(__dirname + '/public'));

const FILE = __dirname + '/scores.json';
let scores = {};
try { scores = JSON.parse(fs.readFileSync(FILE)); } catch {}
const board = () => Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 5);

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const rooms = new Map();
const fresh = () => ({ cells: Array(9).fill(''), turn: 'X', winner: null, line: [] });
const send = code => { const r = rooms.get(code); if (r) io.to(code).emit('state', { code, ...r }); };

io.on('connection', socket => {
  socket.emit('leaders', board());

  socket.on('join', (data, reply) => {
    if (typeof reply !== 'function') return;
    const name = String(data?.name || '').trim().slice(0, 14);
    const code = String(data?.code || '').trim().toUpperCase().slice(0, 6)
      || Math.random().toString(36).slice(2, 6).toUpperCase();
    if (!name) return reply({ error: 'Enter your name first.' });
    if (socket.data.code) return reply({ error: 'You are already in a room.' });
    const r = rooms.get(code) || { players: {}, ...fresh() };
    const mark = ['X', 'O'].find(m => !r.players[m]);
    if (!mark) return reply({ error: 'That room is full. Try another code.' });
    r.players[mark] = { id: socket.id, name };
    rooms.set(code, r);
    socket.data.code = code;
    socket.join(code);
    reply({ mark });
    send(code);
  });

  const me = () => {
    const r = rooms.get(socket.data.code);
    const mark = r && ['X', 'O'].find(m => r.players[m]?.id === socket.id);
    return { r, mark };
  };

  socket.on('move', i => {
    const { r, mark } = me();
    if (!mark || r.winner || r.turn !== mark || r.cells[i] !== '' || !r.players.X || !r.players.O) return;
    r.cells[i] = mark;
    const line = LINES.find(l => l.every(k => r.cells[k] === mark));
    if (line) {
      r.winner = mark; r.line = line;
      const n = r.players[mark].name;
      scores[n] = (scores[n] || 0) + 1;
      fs.writeFileSync(FILE, JSON.stringify(scores));
      io.emit('leaders', board());
    } else if (r.cells.every(Boolean)) r.winner = 'draw';
    else r.turn = mark === 'X' ? 'O' : 'X';
    send(socket.data.code);
  });

  socket.on('rematch', () => {
    const { r, mark } = me();
    if (mark && r.winner) { Object.assign(r, fresh()); send(socket.data.code); }
  });

  socket.on('disconnect', () => {
    const { r, mark } = me();
    if (!mark) return;
    delete r.players[mark];
    Object.assign(r, fresh());
    if (!r.players.X && !r.players.O) rooms.delete(socket.data.code);
    else send(socket.data.code);
  });
});

server.listen(process.env.PORT || 3000, () => console.log('Play at http://localhost:' + (process.env.PORT || 3000)));
