import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

const app = createApp();
let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}, 60_000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([Activity.deleteMany({}), Team.deleteMany({}), User.deleteMany({}), Workout.deleteMany({})]);
});

describe('service validation and suggestions', () => {
  it('rejects invalid minutes and invalid or nonexistent team members', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    for (const minutes of [0, -1, '30', null]) {
      const response = await request(app).post('/api/activities').send({
        userId: user._id.toString(), teamId: team._id.toString(), type: 'run', minutes,
      });
      expect(response.status).toBe(400);
    }
    for (const members of [['not-an-id'], [new mongoose.Types.ObjectId().toString()]]) {
      const response = await request(app).post('/api/teams').send({ name: 'Team', mascot: 'Mona', members });
      expect(response.status).toBe(400);
    }
    expect(await Activity.countDocuments()).toBe(0);
    expect(await Team.countDocuments()).toBe(1);
  });

  it('prioritizes the goal, then matching recent activity, and excludes unrelated workouts', async () => {
    const team = await Team.create({ name: 'Octocats', mascot: 'Mona' });
    const user = await User.create({ name: 'Mona', email: 'mona@example.com', fitnessGoal: 'endurance' });
    await Activity.create({ user: user._id, team: team._id, type: 'strength', minutes: 20, points: 20, occurredAt: new Date() });
    await Workout.create([
      { title: 'Strength Circuit', focus: 'strength', minutes: 30, difficulty: 'moderate' },
      { title: 'Intervals', focus: 'endurance', minutes: 30, difficulty: 'moderate' },
      { title: 'Stretching', focus: 'mobility', minutes: 15, difficulty: 'easy' },
    ]);
    const response = await request(app).get('/api/workouts/suggestions/mona%40example.com');
    expect(response.status).toBe(200);
    expect(response.body.suggestions.map((item: { title: string }) => item.title)).toEqual(['Intervals', 'Strength Circuit']);
    expect(response.body.suggestions[0].reason).toMatch(/endurance/i);
    expect(response.body.suggestions[1].reason).toMatch(/strength.*activity/i);
  });
});
