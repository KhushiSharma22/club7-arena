export type CancellationQuote = {
  allowed: boolean;
  tier: "full" | "half" | "none";
  label: string;
  hoursBeforeStart: number;
  gameRefundPaise: number;
  cafeRefundPaise: number;
  totalRefundPaise: number;
};

/** Customer cancellations use venue local time only through the absolute booking start timestamp. */
export function cancellationQuote(input: {
  startsAt: number;
  gameAmountPaise: number;
  cafeAmountPaise: number;
  now?: number;
}): CancellationQuote {
  const now = input.now ?? Date.now();
  const remainingMs = input.startsAt - now;
  const hoursBeforeStart = Math.max(0, remainingMs / 3_600_000);
  if (remainingMs <= 0) return { allowed: false, tier: "none", label: "The booking has started; online cancellation is no longer available.", hoursBeforeStart, gameRefundPaise: 0, cafeRefundPaise: 0, totalRefundPaise: 0 };
  const tier = hoursBeforeStart >= 48 ? "full" : hoursBeforeStart >= 24 ? "half" : "none";
  const factor = tier === "full" ? 1 : tier === "half" ? 0.5 : 0;
  const gameRefundPaise = Math.floor(input.gameAmountPaise * factor);
  const cafeRefundPaise = Math.floor(input.cafeAmountPaise * factor);
  return {
    allowed: true,
    tier,
    label: tier === "full" ? "Full refund (48+ hours before the booking)." : tier === "half" ? "50% refund (24–48 hours before the booking)." : "No refund (less than 24 hours before the booking).",
    hoursBeforeStart,
    gameRefundPaise,
    cafeRefundPaise,
    totalRefundPaise: gameRefundPaise + cafeRefundPaise,
  };
}
