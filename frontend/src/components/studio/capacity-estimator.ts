export interface CapacityInput {
  /** Daily Active Users (e.g. 5,000,000) */
  dau: number;
  /** Average requests per user per day (e.g. 30) */
  requestsPerUserPerDay: number;
  /** Read-to-Write ratio (e.g. 10 means 10 reads per 1 write) */
  readToWriteRatio: number;
  /** Average request/record payload size in KB (e.g. 2 KB) */
  avgPayloadKb: number;
  /** Peak-to-average traffic multiplier (e.g. 3x) */
  peakMultiplier: number;
  /** Storage retention horizon in years (e.g. 3 years) */
  retentionYears: number;
}

export interface CapacityEstimate {
  totalDailyRequests: number;
  avgTotalRps: number;
  avgReadRps: number;
  avgWriteRps: number;
  peakTotalRps: number;
  peakReadRps: number;
  peakWriteRps: number;
  avgBandwidthMBps: number;
  peakBandwidthMBps: number;
  dailyNewStorageGb: number;
  totalStorageTb: number;
  recommendedCacheGb: number;
}

export const DEFAULT_CAPACITY_INPUT: CapacityInput = {
  dau: 5_000_000,
  requestsPerUserPerDay: 24,
  readToWriteRatio: 10,
  avgPayloadKb: 2,
  peakMultiplier: 3,
  retentionYears: 3,
};

const SECONDS_PER_DAY = 86_400;

export function estimateSystemCapacity(input: CapacityInput): CapacityEstimate {
  const dau = Math.max(0, Number(input.dau) || 0);
  const reqPerUser = Math.max(0, Number(input.requestsPerUserPerDay) || 0);
  const rwRatio = Math.max(0.1, Number(input.readToWriteRatio) || 1);
  const payloadKb = Math.max(0.1, Number(input.avgPayloadKb) || 1);
  const peakMult = Math.max(1, Number(input.peakMultiplier) || 1);
  const years = Math.max(0.1, Number(input.retentionYears) || 1);

  const totalDailyRequests = Math.round(dau * reqPerUser);
  const avgTotalRps = Math.round(totalDailyRequests / SECONDS_PER_DAY);

  const writeFraction = 1 / (rwRatio + 1);
  const readFraction = rwRatio / (rwRatio + 1);

  const avgWriteRps = Math.max(
    totalDailyRequests > 0 ? 1 : 0,
    Math.round(avgTotalRps * writeFraction)
  );
  const avgReadRps = Math.max(0, avgTotalRps - avgWriteRps);

  const peakTotalRps = Math.round(avgTotalRps * peakMult);
  const peakWriteRps = Math.round(avgWriteRps * peakMult);
  const peakReadRps = Math.round(avgtotalRead(peakTotalRps, peakWriteRps, readFraction));

  // Bandwidth in MB/s
  const avgBandwidthMBps = Number(((avgTotalRps * payloadKb) / 1024).toFixed(2));
  const peakBandwidthMBps = Number(((peakTotalRps * payloadKb) / 1024).toFixed(2));

  // New storage from writes per day (GB)
  const dailyWrites = totalDailyRequests * writeFraction;
  const dailyNewStorageGb = Number(
    ((dailyWrites * payloadKb) / (1024 * 1024)).toFixed(2)
  );
  const totalStorageTb = Number(
    ((dailyNewStorageGb * 365 * years) / 1024).toFixed(2)
  );

  // Pareto 80/20 rule: cache 20% of daily read working set
  const dailyReadVolumeGb = (totalDailyRequests * readFraction * payloadKb) / (1024 * 1024);
  const recommendedCacheGb = Math.max(
    1,
    Math.round(dailyReadVolumeGb * 0.2 * 10) / 10
  );

  return {
    totalDailyRequests,
    avgTotalRps,
    avgReadRps,
    avgWriteRps,
    peakTotalRps,
    peakReadRps,
    peakWriteRps,
    avgBandwidthMBps,
    peakBandwidthMBps,
    dailyNewStorageGb,
    totalStorageTb,
    recommendedCacheGb,
  };
}

function avgtotalRead(peakTotal: number, peakWrite: number, readFrac: number): number {
  if (peakTotal >= peakWrite) return peakTotal - peakWrite;
  return peakTotal * readFrac;
}
