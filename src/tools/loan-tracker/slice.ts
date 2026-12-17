import { createSlice, current, nanoid, PayloadAction } from '@reduxjs/toolkit';

import {
  IExtraPayment,
  ILoanDetails,
  ILoanPlan,
  ILoanPromotion,
  ILoanState,
  ILoanTrackerState,
  IRefinanceOffer,
  ITimelineEntry,
  TimelineKey,
} from './interfaces';
import { MAX_OFFERS } from './refinance';
import { SAMPLE_LOAN } from './sample-loan';

export const SAMPLE_PLAN_ID = 'sample';

export const initialLoanTrackerState: ILoanTrackerState = {
  plans: [{ ...SAMPLE_LOAN, id: SAMPLE_PLAN_ID }],
  activePlanId: SAMPLE_PLAN_ID,
};

/** The plan being viewed, or the first plan if the active one is gone */
export const getActivePlan = (state: ILoanTrackerState): ILoanPlan =>
  state.plans.find((plan) => plan.id === state.activePlanId) ?? state.plans[0];

const sortTimeline = (timeline: ITimelineEntry[]) =>
  timeline.sort((a, b) => a.from.localeCompare(b.from));

/** Names a copy "My loan (copy)", then "My loan (copy 2)" and so on */
const copyName = (name: string, plans: ILoanPlan[]): string => {
  const base = `${name} (copy`;
  const names = new Set(plans.map((plan) => plan.details.name));
  if (!names.has(`${base})`)) return `${base})`;
  let n = 2;
  while (names.has(`${base} ${n})`)) n++;
  return `${base} ${n})`;
};

const loanTrackerSlice = createSlice({
  name: 'loanTracker',
  initialState: initialLoanTrackerState,
  reducers: {
    // Plans

    /** Adds a plan and opens it */
    addPlan: {
      reducer(state, action: PayloadAction<ILoanPlan>) {
        state.plans.push(action.payload);
        state.activePlanId = action.payload.id;
      },
      prepare(loan: ILoanState) {
        return {
          payload: {
            ...structuredClone(loan),
            id: nanoid(),
          },
        };
      },
    },
    /** Copies a plan, with new ids, right after it, and opens the copy */
    duplicatePlan: {
      reducer(state, action: PayloadAction<{ sourceId: string; id: string }>) {
        const index = state.plans.findIndex(
          (plan) => plan.id === action.payload.sourceId,
        );
        if (index < 0) return;
        const source = state.plans[index];
        const copy: ILoanPlan = {
          ...structuredClone(current(source)),
          id: action.payload.id,
        };
        copy.details.name = copyName(source.details.name, state.plans);
        state.plans.splice(index + 1, 0, copy);
        state.activePlanId = copy.id;
      },
      prepare(sourceId: string) {
        return { payload: { sourceId, id: nanoid() } };
      },
    },
    /** Deletes a plan, unless it is the last one */
    deletePlan(state, action: PayloadAction<string>) {
      if (state.plans.length <= 1) return;
      const index = state.plans.findIndex((plan) => plan.id === action.payload);
      if (index < 0) return;
      state.plans.splice(index, 1);
      if (state.activePlanId === action.payload) {
        state.activePlanId = state.plans[Math.max(0, index - 1)].id;
      }
    },
    setActivePlan(state, action: PayloadAction<string>) {
      if (state.plans.some((plan) => plan.id === action.payload)) {
        state.activePlanId = action.payload;
      }
    },
    /** Replaces the active plan's settings, keeping its id */
    replaceActivePlan(state, action: PayloadAction<ILoanState>) {
      const plan = getActivePlan(state);
      Object.assign(plan, structuredClone(action.payload), { id: plan.id });
    },

    // The active plan

    setPromotion(state, action: PayloadAction<ILoanPromotion>) {
      getActivePlan(state).promotion = action.payload;
    },
    updateDetails(state, action: PayloadAction<Partial<ILoanDetails>>) {
      const plan = getActivePlan(state);
      plan.details = { ...plan.details, ...action.payload };
    },
    /** Adds an entry, or replaces the value of the entry in the same month */
    upsertTimelineEntry: {
      reducer(
        state,
        action: PayloadAction<{ key: TimelineKey; entry: ITimelineEntry }>,
      ) {
        const plan = getActivePlan(state);
        const { key, entry } = action.payload;
        const timeline = plan[key].filter(
          (e) => e.id !== entry.id && e.from !== entry.from,
        );
        timeline.push(entry);
        plan[key] = sortTimeline(timeline);
      },
      prepare(payload: {
        key: TimelineKey;
        entry: Omit<ITimelineEntry, 'id'> & { id?: string };
      }) {
        return {
          payload: {
            key: payload.key,
            entry: { ...payload.entry, id: payload.entry.id ?? nanoid() },
          },
        };
      },
    },
    removeTimelineEntry(
      state,
      action: PayloadAction<{ key: TimelineKey; id: string }>,
    ) {
      const plan = getActivePlan(state);
      const { key, id } = action.payload;
      plan[key] = plan[key].filter((e) => e.id !== id);
    },
    upsertExtraPayment: {
      reducer(state, action: PayloadAction<IExtraPayment>) {
        const plan = getActivePlan(state);
        const index = plan.extraPayments.findIndex(
          (e) => e.id === action.payload.id,
        );
        if (index >= 0) plan.extraPayments[index] = action.payload;
        else plan.extraPayments.push(action.payload);
        plan.extraPayments.sort((a, b) => a.from.localeCompare(b.from));
      },
      prepare(payload: Omit<IExtraPayment, 'id'> & { id?: string }) {
        return { payload: { ...payload, id: payload.id ?? nanoid() } };
      },
    },
    removeExtraPayment(state, action: PayloadAction<string>) {
      const plan = getActivePlan(state);
      plan.extraPayments = plan.extraPayments.filter(
        (e) => e.id !== action.payload,
      );
    },
    toggleExtraPayment(state, action: PayloadAction<string>) {
      const extra = getActivePlan(state).extraPayments.find(
        (e) => e.id === action.payload,
      );
      if (extra) extra.enabled = !extra.enabled;
    },
    /** Turns a simulated extra payment into one that was actually made */
    markExtraPaymentActual(state, action: PayloadAction<string>) {
      const extra = getActivePlan(state).extraPayments.find(
        (e) => e.id === action.payload,
      );
      if (extra) {
        extra.kind = 'actual';
        extra.enabled = true;
      }
    },
    /** Adds an offer, up to `MAX_OFFERS`, or replaces the one with its id */
    upsertRefinanceOffer: {
      reducer(state, action: PayloadAction<IRefinanceOffer>) {
        const plan = getActivePlan(state);
        const offers = (plan.refinanceOffers ??= []);
        const index = offers.findIndex((o) => o.id === action.payload.id);
        if (index >= 0) offers[index] = action.payload;
        else if (offers.length < MAX_OFFERS) offers.push(action.payload);
      },
      prepare(payload: Omit<IRefinanceOffer, 'id'> & { id?: string }) {
        return { payload: { ...payload, id: payload.id ?? nanoid() } };
      },
    },
    removeRefinanceOffer(state, action: PayloadAction<string>) {
      const plan = getActivePlan(state);
      plan.refinanceOffers = plan.refinanceOffers?.filter(
        (o) => o.id !== action.payload,
      );
    },
    toggleRefinanceOffer(state, action: PayloadAction<string>) {
      const offer = getActivePlan(state).refinanceOffers?.find(
        (o) => o.id === action.payload,
      );
      if (offer) offer.enabled = !offer.enabled;
    },
    clearSimulatedExtraPayments(state) {
      const plan = getActivePlan(state);
      plan.extraPayments = plan.extraPayments.filter(
        (e) => e.kind === 'actual',
      );
    },
  },
});

export default loanTrackerSlice.reducer;
export const {
  addPlan,
  duplicatePlan,
  deletePlan,
  setActivePlan,
  replaceActivePlan,
  setPromotion,
  updateDetails,
  upsertTimelineEntry,
  removeTimelineEntry,
  upsertExtraPayment,
  removeExtraPayment,
  toggleExtraPayment,
  markExtraPaymentActual,
  clearSimulatedExtraPayments,
  upsertRefinanceOffer,
  removeRefinanceOffer,
  toggleRefinanceOffer,
} = loanTrackerSlice.actions;
