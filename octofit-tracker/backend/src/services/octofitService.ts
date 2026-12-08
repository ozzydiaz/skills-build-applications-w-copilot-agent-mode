import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function badRequest(message: string): Error & { status: number } {
  return Object.assign(new Error(message), { status: 400 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isObjectIdOrHexString(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input) || !isId(input.userId) || !isId(input.teamId) ||
      typeof input.type !== 'string' || !input.type.trim() ||
      typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes < 1) {
    throw badRequest('A valid user, team, activity type, and positive minutes are required');
  }
  const [user, team] = await Promise.all([User.exists({ _id: input.userId }), Team.exists({ _id: input.teamId })]);
  if (!user || !team) throw badRequest('User and team must exist');
  return Activity.create({
    user: input.userId,
    team: input.teamId,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input) || typeof input.name !== 'string' || !input.name.trim() ||
      typeof input.mascot !== 'string' || !input.mascot.trim() ||
      (input.members !== undefined && (!Array.isArray(input.members) || !input.members.every(isId)))) {
    throw badRequest('A team name, mascot, and valid member IDs are required');
  }
  const members: string[] = input.members ?? [];
  const uniqueMembers = [...new Set(members)];
  if (await User.countDocuments({ _id: { $in: uniqueMembers } }) !== uniqueMembers.length) {
    throw badRequest('Team members must exist');
  }
  return Team.create({ name: input.name.trim(), mascot: input.mascot.trim(), members });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $lookup: { from: Team.collection.name, localField: '_id', foreignField: '_id', as: 'team' } },
    { $unwind: '$team' },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);
  return totals.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw Object.assign(new Error('User not found'), { status: 404 });

  const [activities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
    Workout.find().lean(),
  ]);
  const goal = user.fitnessGoal.toLowerCase();
  const activityTypes = new Set(activities.map((activity) => activity.type.toLowerCase()));
  return workouts
    .filter((workout) => workout.focus.toLowerCase() === goal || activityTypes.has(workout.focus.toLowerCase()))
    .sort((a, b) => Number(b.focus.toLowerCase() === goal) - Number(a.focus.toLowerCase() === goal))
    .map((workout) => ({
      ...workout,
      reason: workout.focus.toLowerCase() === goal
        ? `Supports your ${user.fitnessGoal} goal.`
        : `Matches your recent ${workout.focus} activity.`,
    }));
}

export { User };
