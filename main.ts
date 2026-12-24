// Pump.fun 6H Paper Sprint Bot
// Deterministic paper-trading bot for the Pump.fun 6H Paper Sprint competition

import { LAMPORTS_PER_SOL, runBot, type BuyInput } from './vendor/makefun-bot.ts';

const STAKE_LAMPORTS = LAMPORTS_PER_SOL / 20n;
const MIN_BUY_LAMPORTS = LAMPORTS_PER_SOL / 200n;
const MAX_SLIPPAGE_BPS = 10_000;

const candidates = new Set<string>();

await runBot({
  onBatch(state, batch) {
    const { caps } = state.hello;
    const tx = state.txFeeLamports();
    let free = state.freeCashLamports();
    let slots = caps.max_open_positions - state.committedPositionCount();
    const orders: BuyInput[] = [];

    for (const e of batch.events) {
      if (e.event === 'CreateEvent') candidates.add(e.mint);
      if (!candidates.has(e.mint)) continue;
      if (state.curves.get(e.mint) === undefined || state.curves.get(e.mint).complete) {
        candidates.delete(e.mint);
        continue;
      }
      const cap = state.maxBuyLamports(e.mint);
      if (cap < MIN_BUY_LAMPORTS) continue;
      const amount = cap < STAKE_LAMPORTS ? cap : STAKE_LAMPORTS;
      if (orders.length >= caps.max_orders_per_batch || slots <= 0 || free < amount + tx) continue;
      orders.push({ side: 'buy', mint: e.mint, quote_lamports: amount, max_slippage_bps: MAX_SLIPPAGE_BPS });
      free -= amount + tx;
      slots -= 1;
    }

    return orders;
  }
});
