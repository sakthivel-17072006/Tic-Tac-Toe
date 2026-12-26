# Tic-Tac-Toe Arena
Real-time two-player game: React, Node.js, Express, Socket.IO.

## Run (Node 18+)
    npm install
    npm start
Open http://localhost:3000 in two tabs. Create a room in one, join with its code in the other.

## Deploy
Push to GitHub, then create a Node web service (e.g. on Render):
build `npm install`, start `npm start`. Frontend and backend deploy together.

## Next steps
Scores are kept in scores.json, keyed by name. On many hosts this file is lost on redeploy.
Move it to MongoDB or PostgreSQL and add login for real player profiles and match history.
