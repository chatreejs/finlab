import { createSlice, nanoid, PayloadAction } from '@reduxjs/toolkit';

import {
  IBonus,
  IPromotion,
  ISalaryEntry,
  ISalaryTrackerState,
  IScenario,
  ISimulationSettings,
} from './interfaces';

/** At most this many scenarios, one per categorical chart color */
export const MAX_SCENARIOS = 8;

export const initialSalaryTrackerState: ISalaryTrackerState = {
  currency: 'THB',
  salaries: [],
  bonuses: [],
  simulation: {
    years: 10,
    raiseMonth: 1,
    bonusMonth: 12,
    inflation: 2,
    highInflation: 5,
  },
  scenarios: [
    {
      id: 'steady',
      name: 'Steady',
      annualRaise: 3,
      bonusMonths: 1,
      promotions: [],
    },
    {
      id: 'fast-track',
      name: 'Fast track',
      annualRaise: 5,
      bonusMonths: 2,
      promotions: [],
    },
  ],
};

type WithOptionalId<T extends { id: string }> = Omit<T, 'id'> & {
  id?: string;
};

const withId = <T extends { id: string }>(item: WithOptionalId<T>) => ({
  payload: { ...item, id: item.id ?? nanoid() } as T,
});

const findScenario = (state: ISalaryTrackerState, id: string) =>
  state.scenarios.find((scenario) => scenario.id === id);

const salaryTrackerSlice = createSlice({
  name: 'salaryTracker',
  initialState: initialSalaryTrackerState,
  reducers: {
    setCurrency(state, action: PayloadAction<string>) {
      state.currency = action.payload;
    },

    /** Adds or replaces a salary change. Each month has at most one change. */
    upsertSalary: {
      reducer(state, action: PayloadAction<ISalaryEntry>) {
        const entry = action.payload;
        state.salaries = state.salaries.filter(
          (e) => e.id !== entry.id && e.from !== entry.from,
        );
        state.salaries.push(entry);
        state.salaries.sort((a, b) => a.from.localeCompare(b.from));
      },
      prepare: (entry: WithOptionalId<ISalaryEntry>) => withId(entry),
    },
    removeSalary(state, action: PayloadAction<string>) {
      state.salaries = state.salaries.filter((e) => e.id !== action.payload);
    },

    upsertBonus: {
      reducer(state, action: PayloadAction<IBonus>) {
        const bonus = action.payload;
        state.bonuses = state.bonuses.filter((b) => b.id !== bonus.id);
        state.bonuses.push(bonus);
        state.bonuses.sort((a, b) => a.month.localeCompare(b.month));
      },
      prepare: (bonus: WithOptionalId<IBonus>) => withId(bonus),
    },
    removeBonus(state, action: PayloadAction<string>) {
      state.bonuses = state.bonuses.filter((b) => b.id !== action.payload);
    },

    updateSimulation(
      state,
      action: PayloadAction<Partial<ISimulationSettings>>,
    ) {
      Object.assign(state.simulation, action.payload);
    },

    addScenario: {
      reducer(state, action: PayloadAction<IScenario>) {
        if (state.scenarios.length < MAX_SCENARIOS)
          state.scenarios.push(action.payload);
      },
      prepare: (scenario: WithOptionalId<IScenario>) => withId(scenario),
    },
    updateScenario(
      state,
      action: PayloadAction<{
        id: string;
        changes: Partial<Omit<IScenario, 'id' | 'promotions'>>;
      }>,
    ) {
      const scenario = findScenario(state, action.payload.id);
      if (scenario) Object.assign(scenario, action.payload.changes);
    },
    /** Removes a scenario, unless it is the last one */
    removeScenario(state, action: PayloadAction<string>) {
      if (state.scenarios.length > 1)
        state.scenarios = state.scenarios.filter(
          (s) => s.id !== action.payload,
        );
    },

    upsertPromotion: {
      reducer(
        state,
        action: PayloadAction<{ scenarioId: string; promotion: IPromotion }>,
      ) {
        const scenario = findScenario(state, action.payload.scenarioId);
        if (!scenario) return;
        const { promotion } = action.payload;
        scenario.promotions = scenario.promotions.filter(
          (p) => p.id !== promotion.id,
        );
        scenario.promotions.push(promotion);
        scenario.promotions.sort((a, b) => a.month.localeCompare(b.month));
      },
      prepare(scenarioId: string, promotion: WithOptionalId<IPromotion>) {
        return {
          payload: {
            scenarioId,
            promotion: { ...promotion, id: promotion.id ?? nanoid() },
          },
        };
      },
    },
    removePromotion(
      state,
      action: PayloadAction<{ scenarioId: string; id: string }>,
    ) {
      const scenario = findScenario(state, action.payload.scenarioId);
      if (scenario)
        scenario.promotions = scenario.promotions.filter(
          (p) => p.id !== action.payload.id,
        );
    },
  },
});

export const {
  setCurrency,
  upsertSalary,
  removeSalary,
  upsertBonus,
  removeBonus,
  updateSimulation,
  addScenario,
  updateScenario,
  removeScenario,
  upsertPromotion,
  removePromotion,
} = salaryTrackerSlice.actions;

export default salaryTrackerSlice.reducer;
