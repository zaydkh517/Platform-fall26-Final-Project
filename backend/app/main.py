import json
from functools import lru_cache
from pathlib import Path

import logging
import ssl
from urllib.request import Request, urlopen

import certifi

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Past Super Bowls API",
    description="Super Bowl results, MVPs and game stats",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPER_BOWLS = json.loads((Path(__file__).parent / "data" / "super-bowls.json").read_text())
BY_YEAR = {sb["year"]: sb for sb in SUPER_BOWLS}
ESPN_SUMMARY_URL = "https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event={}"

logger = logging.getLogger("uvicorn.error")
SSL_CONTEXT = ssl.create_default_context(cafile=certifi.where())


@lru_cache(maxsize=None)
def espn_summary(espn_id: str) -> dict:
    # ESPN 403s datacenter IPs (Fly), so finished games are served from files saved locally
    saved = Path(__file__).parent / "data" / "espn" / f"{espn_id}.json"
    if saved.exists():
        return json.loads(saved.read_text())
    req = Request(
        ESPN_SUMMARY_URL.format(espn_id),
        headers={"User-Agent": "Mozilla/5.0", "Accept": "application/json"},
    )
    with urlopen(req, timeout=10, context=SSL_CONTEXT) as response:
        return json.load(response)

@app.get("/api/health")
def health():
    return {"status": "ok", "service": "fastapi"}


@app.get("/api/super-bowls")
def super_bowls():
    return SUPER_BOWLS

@app.get("/api/super-bowls/{year}")
def super_bowl_by_year(year: int):
    sb = BY_YEAR.get(year)
    if not sb:
        raise HTTPException(status_code=404, detail=f"Super Bowl for year {year} not found")

    try:
        data = espn_summary(sb["espn_id"])

    except (OSError, ValueError) as exc:
        logger.exception("ESPN fetch failed for %s (espn_id=%s)", year, sb["espn_id"])
        raise HTTPException(status_code=502, detail=f"Could not load game stats from ESPN ({exc})")
    
    leaders = [
        {
            "team": team["team"]["displayName"],
            "category": category["displayName"],
            "player": category["leaders"][0]["athlete"]["displayName"],
            "stats": category["leaders"][0]["displayValue"],
        }
        for team in data.get("leaders", [])
        for category in team.get("leaders", [])
        if category.get("leaders")
    ]
    team_stats = {
        team["team"]["displayName"]: {s["label"]: s["displayValue"] for s in team.get("statistics", [])}
        for team in data.get("boxscore", {}).get("teams", [])
    }
    venue = data.get("gameInfo", {}).get("venue", {}).get("fullName")

    return {**sb, "venue": venue, "leaders": leaders, "team_stats": team_stats}