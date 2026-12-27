import { describe, expect, it } from 'vitest';
import {
  estimateWorkoutCalories,
  generateWeeklyWorkoutPlan,
  resolveTrainingMode,
} from './workoutEngine';
import { UserProfile } from '../types/nutrition';

const baseUser: UserProfile = {
  name: 'Rohan',
  age: 27,
  sex: 'male',
  heightCm: 176,
  weightKg: 75,
  activityLevel: 'moderate',
  dietType: 'eggetarian',
  allergies: [],
  goal: 'muscle_gain',
  unitSystem: 'metric',
  medicalConditions: [],
  reminderStartHour: 7,
  reminderEndHour: 21,
  browserNotificationsEnabled: false,
  workoutSplit: 'muscle_focus',
  workoutEquipment: 'gym',
  createdAt: '2026-12-27T00:00:00.000Z',
};

describe('Workout split structure', () => {
  it('generates Monday–Saturday training days plus Sunday active recovery', () => {
    const plan = generateWeeklyWorkoutPlan(baseUser);
    expect(plan).toHaveLength(7);
    expect(plan.map((p) => p.day)).toEqual(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
    expect(plan.slice(0, 6).every((d) => !d.isRestDay)).toBe(true);
    expect(plan[6].isRestDay).toBe(true);
  });

  it('includes separate dedicated days for Chest, Biceps, and Triceps in muscle_focus split', () => {
    const plan = generateWeeklyWorkoutPlan(baseUser, 'muscle_focus');
    const mon = plan.find((d) => d.day === 'mon')!;
    const wed = plan.find((d) => d.day === 'wed')!;
    const sat = plan.find((d) => d.day === 'sat')!;
    expect(mon.title.toLowerCase()).toContain('chest');
    expect(wed.title.toLowerCase()).toContain('biceps');
    expect(sat.title.toLowerCase()).toContain('triceps');
  });

  it('supports Push-Pull-Legs 6-day frequency split', () => {
    const plan = generateWeeklyWorkoutPlan(baseUser, 'ppl');
    expect(plan[0].title.toLowerCase()).toContain('push');
    expect(plan[1].title.toLowerCase()).toContain('pull');
    expect(plan[2].title.toLowerCase()).toContain('legs');
    expect(plan[6].isRestDay).toBe(true);
  });
});

describe('Goal-specific training logic (Lean vs Gain)', () => {
  it('maps goals to training focus modes accurately', () => {
    expect(resolveTrainingMode('fat_loss')).toBe('lean');
    expect(resolveTrainingMode('muscle_gain')).toBe('gain');
    expect(resolveTrainingMode('weight_gain')).toBe('gain');
    expect(resolveTrainingMode('maintenance')).toBe('balanced');
    expect(resolveTrainingMode('general_fitness')).toBe('balanced');
  });

  it('uses heavier compound volume & longer rest for Gain vs shorter rest & higher reps for Lean', () => {
    const gainPlan = generateWeeklyWorkoutPlan({ ...baseUser, goal: 'muscle_gain' });
    const leanPlan = generateWeeklyWorkoutPlan({ ...baseUser, goal: 'fat_loss' });

    const gainFirstCompound = gainPlan[0].exercises.find((e) => e.isCompound)!;
    const leanFirstCompound = leanPlan[0].exercises.find((e) => e.isCompound)!;

    expect(gainFirstCompound.sets).toBeGreaterThan(leanFirstCompound.sets);
    expect(gainFirstCompound.restSec).toBeGreaterThan(leanFirstCompound.restSec);
    expect(leanPlan[0].estimatedCaloriesBurned).toBeGreaterThan(0);
  });

  it('scales estimated calories burned with body weight via MET formula', () => {
    const light = estimateWorkoutCalories(6.0, 55, 50);
    const heavy = estimateWorkoutCalories(6.0, 95, 50);
    expect(heavy).toBeGreaterThan(light);
    expect(light).toBe(Math.round(6.0 * 55 * (50 / 60)));
  });

  it('applies joint-friendly swaps & extra rest for adults 50+', () => {
    const seniorPlan = generateWeeklyWorkoutPlan({ ...baseUser, age: 56 });
    const legDay = seniorPlan.find((d) => d.day === 'thu')!;
    const squat = legDay.exercises[0];
    expect(squat.jointAdjusted).toBe(true);
    expect(legDay.warmup.toLowerCase()).toContain('extended');
  });

  it('switches exercises cleanly between Gym and Home equipment modes', () => {
    const gymPlan = generateWeeklyWorkoutPlan(baseUser, 'muscle_focus', 'gym');
    const homePlan = generateWeeklyWorkoutPlan(baseUser, 'muscle_focus', 'home');
    expect(gymPlan[0].exercises[0].name).not.toBe(homePlan[0].exercises[0].name);
  });
});
