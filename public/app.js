const { useState, useEffect, useRef } = React;
const html = htm.bind(React.createElement);
const socket = io();

const Mark = ({ m }) => html`<svg viewBox="0 0 100 100" fill="none" strokeWidth="18" strokeLinecap="round" role="img" aria-label=${m}>
  ${m === 'X' ? html`<path d="M22 22L78 78M78 22L22 78" stroke="#ff6b6b"/>` : html`<circle cx="50" cy="50" r="31" stroke="#3ee6c1"/>`}</svg>`;

function Confetti() {
  const ref = useRef();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = ref.current, g = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const bits = Array.from({ length: 150 }, (_, i) => ({ x: Math.random() * c.width, y: -Math.random() * c.height,
      v: 3 + Math.random() * 4, col: ['#ff6b6b', '#3ee6c1', '#ffd23f', '#fff'][i % 4] }));
    let id, t = 0;
    const tick = () => {
      g.clearRect(0, 0, c.width, c.height);
      bits.forEach(b => { b.y += b.v; g.fillStyle = b.col; g.fillRect(b.x + Math.sin(b.y / 30) * 12, b.y, 8, 12); });
      if (++t < 300) id = requestAnimationFrame(tick); else g.clearRect(0, 0, c.width, c.height);
    };
    tick();
    return () => cancelAnimationFrame(id);
  }, []);
  return html`<canvas ref=${ref}/>`;
}

function App() {
  const [name, setName] = useState('');
  const [code, setCode] = useState(new URLSearchParams(location.search).get('room') || '');
  const [mark, setMark] = useState(null);
  const [game, setGame] = useState(null);
  const [leaders, setLeaders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    socket.on('state', setGame);
    socket.on('leaders', setLeaders);
    socket.on('disconnect', () => { setMark(null); setGame(null); setError('Connection lost. Join again.'); });
  }, []);

  const join = e => {
    e.preventDefault();
    socket.emit('join', { name, code }, res => res.error ? setError(res.error) : (setError(''), setMark(res.mark)));
  };

  let status = '';
  if (game) {
    if (!game.players.X || !game.players.O) status = 'Waiting for a friend. Share code ' + game.code;
    else if (game.winner === 'draw') status = "It's a draw!";
    else if (game.winner) status = game.winner === mark ? 'You win! 🎉' : game.players[game.winner].name + ' wins';
    else status = game.turn === mark ? 'Your turn' : game.players[game.turn].name + ' is thinking…';
  }

  return html`<main>
    <h1>Tic-Tac-Toe Arena</h1>
    ${!game || !mark ? html`
      <div className="hero"><${Mark} m="X"/><${Mark} m="O"/></div>
      <form onSubmit=${join}>
        <input placeholder="Your name" aria-label="Your name" maxLength="14" value=${name} onChange=${e => setName(e.target.value)} required/>
        <input placeholder="Room code (blank makes a new room)" aria-label="Room code" maxLength="6" value=${code} onChange=${e => setCode(e.target.value)}/>
        <button>Play</button>
      </form>
      <p role="alert">${error}</p>` : html`
      <div>Room <b>${game.code}</b></div>
      <div className="players">${['X', 'O'].map(m => html`
        <div key=${m} className=${'p' + (game.turn === m && !game.winner ? ' on' : '')}>
          <${Mark} m=${m}/><div>${game.players[m]?.name || '…'}${m === mark ? ' (you)' : ''}</div></div>`)}</div>
      <p aria-live="polite">${status}</p>
      <div className="grid">${game.cells.map((c, i) => html`
        <button key=${i} aria-label=${'Square ' + (i + 1) + ' ' + c} className=${'cell' + (game.line.includes(i) ? ' win' : '')}
          onClick=${() => socket.emit('move', i)}>${c ? html`<${Mark} m=${c}/>` : html`<svg viewBox="0 0 100 100"/>`}</button>`)}</div>
      ${game.winner && html`<button onClick=${() => socket.emit('rematch')}>Play again</button>`}
      ${game.winner === mark && html`<${Confetti}/>`}`}
    ${leaders.length > 0 && html`<h2>Leaderboard</h2><ol>${leaders.map(([n, w]) => html`<li key=${n}>${n}: ${w} ${w === 1 ? 'win' : 'wins'}</li>`)}</ol>`}
  </main>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
