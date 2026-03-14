import * as repo from './reports.repository';
import { cacheKeys } from "../../cache/cache-keys";
import { cacheService } from "../../cache/cache.service";

export async function getRevenue(startDate?: string, endDate?: string) {
  return cacheService.getOrSet(
    cacheKeys.reportsRevenue(startDate, endDate),
    () => repo.getRevenueByOutlet(startDate, endDate),
    { ttlSec: 180, l1TtlSec: 30 },
  );
}

export async function getTopItems(outletId?: string) {
  if (outletId) {
    return cacheService.getOrSet(
      cacheKeys.reportsTopItems(outletId),
      () => repo.getTopItemsByOutlet(outletId),
      { ttlSec: 180, l1TtlSec: 30 },
    );
  }

  return cacheService.getOrSet(
    cacheKeys.reportsTopItems(),
    () => repo.getTopItemsAllOutlets(),
    { ttlSec: 180, l1TtlSec: 30 },
  );
}
