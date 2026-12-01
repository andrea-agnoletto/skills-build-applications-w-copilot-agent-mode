import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function badRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 400 });
}

function validObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.isValidObjectId(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') badRequest('A valid activity is required');
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (!validObjectId(userId) || !validObjectId(teamId) || typeof type !== 'string' || !type.trim()) {
    badRequest('Valid userId, teamId, type, and minutes are required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    badRequest('Minutes must be a positive number');
  }
  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) badRequest('Activity references an unknown user or team');
  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') badRequest('A valid team is required');
  const { name, mascot, members } = input as Record<string, unknown>;
  if (typeof name !== 'string' || !name.trim()) badRequest('Team name is required');
  if (typeof mascot !== 'string' || !mascot.trim()) badRequest('Team mascot is required');
  if (members !== undefined && !Array.isArray(members)) {
    badRequest('Team members must be valid user IDs');
  }
  const memberIds: string[] = members === undefined
    ? []
    : (members as unknown[]).filter((id): id is string => validObjectId(id));
  if (Array.isArray(members) && memberIds.length !== members.length) {
    badRequest('Team members must be valid user IDs');
  }
  if (memberIds.length > 0) {
    const count = await User.countDocuments({ _id: { $in: memberIds } });
    if (count !== memberIds.length) badRequest('Team references an unknown user');
  }
  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({ _id: { $in: totals.map((entry) => entry._id) } }).lean();
  const names = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return totals
    .map((entry) => ({
      teamName: names.get(entry._id.toString()) ?? 'Unknown team',
      totalPoints: entry.totalPoints,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }
  const recent = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const focus = user.fitnessGoal || recent?.type;
  let suggestions = focus
    ? await Workout.find({ focus }).lean()
    : await Workout.find().lean();
  if (suggestions.length === 0) suggestions = await Workout.find().lean();
  const reason = recent?.type
    ? `Based on your recent ${recent.type} activity and ${user.fitnessGoal || recent.type} goal`
    : `Based on your ${user.fitnessGoal || 'fitness'} goal`;
  return suggestions.map((workout) => ({ ...workout, reason }));
}

export { User };
