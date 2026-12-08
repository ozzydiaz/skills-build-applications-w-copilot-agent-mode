import { useState, type FormEvent } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Suggestion = { title: string; focus?: string; minutes?: number; difficulty?: string; reason: string };
const loadSuggestions = (path: string) => getJson<{ suggestions: Suggestion[] }>(path);

export default function Workouts() {
  const [email, setEmail] = useState('mona@example.com');
  const [selectedEmail, setSelectedEmail] = useState(email);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSelectedEmail(email.trim());
  }

  return <CapabilityCard<Suggestion>
    title="Workout suggestions"
    description="Recommend workouts from activity patterns."
    path={`/api/workouts/suggestions/${encodeURIComponent(selectedEmail)}`}
    load={loadSuggestions}
    resultKey="suggestions"
    emptyText="No workout suggestions found."
    renderItem={(workout) => <><strong>{workout.title}</strong>{workout.focus && ` (${workout.focus})`}{workout.minutes && ` - ${workout.minutes} minutes`}{workout.difficulty && `, ${workout.difficulty}`}: {workout.reason}</>}
  >
    <form onSubmit={submit} className="mb-3">
      <label htmlFor="workout-email" className="form-label">User email</label>
      <div className="d-flex gap-2">
        <input id="workout-email" className="form-control" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <button className="btn btn-primary" type="submit">Show suggestions</button>
      </div>
    </form>
  </CapabilityCard>;
}
