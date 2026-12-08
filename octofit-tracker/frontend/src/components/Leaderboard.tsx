import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
const loadLeaderboard = (path: string) => getJson<{ leaderboard: LeaderboardEntry[] }>(path);

export default function Leaderboard() {
  return <CapabilityCard<LeaderboardEntry>
    title="Leaderboard"
    description="Compare team point totals."
    path="/api/leaderboard"
    load={loadLeaderboard}
    resultKey="leaderboard"
    emptyText="No leaderboard scores yet."
    renderItem={(entry) => <>#{entry.rank} {entry.teamName}: {entry.totalPoints} points</>}
  />;
}
