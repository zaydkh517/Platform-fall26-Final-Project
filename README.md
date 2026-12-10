# Past Super Bowls

Browse every Super Bowl, from Super Bowl I (1967) to Super Bowl LX (2026). The app opens on the most recent game, and you can flip back year by year to see the teams, the final score, the MVP and the game's stats.

The backend is Python with FastAPI, and the frontend is React with Vite.

## Running the backend

The first time, set up a virtual environment, install the dependencies and start the server:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

After that, you only need to start the server:

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8001
```

The API runs at http://localhost:8001, and you can try out every endpoint at http://localhost:8001/docs.

If it says the address is already in use, an older copy of the server is still running. Stop it with `lsof -ti :8001 | xargs kill` and start again.

## Running the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173. The dev server forwards any `/api` request to the backend, so the frontend can just call `/api/...` without a host or port.

## API

### `GET /api/super-bowls`

Returns all 60 Super Bowls, oldest first, so the last item is the most recent game.

```json
{
  "number": "LX",
  "year": 2026,
  "date": "2026-02-08",
  "espn_id": "401772988",
  "winner": "Seattle Seahawks",
  "winner_score": 29,
  "loser": "New England Patriots",
  "loser_score": 13,
  "mvp": "Kenneth Walker III"
}
```

`year` is the year the game was played, not the season. Super Bowl LX was played in February 2026 after the 2025 season, so it's `2026`.

### `GET /api/super-bowls/{year}`

Returns the same fields for one game, plus:

- `venue`: the stadium
- `leaders`: each team's top player in passing, rushing and receiving yards, sacks and tackles
- `team_stats`: each team's box score (first downs, total yards, turnovers, possession and so on), keyed by team name

The team names in `leaders` and `team_stats` match `winner` and `loser` exactly.

It returns `404` if no Super Bowl was played that year, and `502` if the game has no saved stats and ESPN can't be reached.

### `GET /api/health`

Returns `{"status": "ok", "service": "fastapi"}` if the server is running.

## Where the data comes from

The list of games lives in `backend/app/data/super-bowls.json`. The scores, teams, dates and ESPN game IDs were pulled from ESPN's public API, and the MVPs were added by hand because ESPN doesn't include them.

Stats for each game come from ESPN's game summary endpoint and are saved in `backend/app/data/espn/`, one file per game, named by ESPN game ID. The backend serves these saved files instead of calling ESPN, because ESPN blocks requests from cloud servers like Fly.io. It only calls ESPN live for a game with no saved file. ESPN only has detailed stats from Super Bowl XXIX (1995) onward, so for older games `leaders` is empty and `team_stats` has no entries. The score, teams and MVP still show for every game.

ESPN's API isn't officially documented, so it could change without notice.
