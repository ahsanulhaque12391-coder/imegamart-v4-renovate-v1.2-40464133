

## Problem Analysis

The user reports that only Steadfast shows in the courier system. After examining the code, I found **two root causes**:

### Root Cause 1: Fraud Check API only checks Steadfast
`public/api/fraud-check.php` (public endpoint) reads from `site_settings` table with key `courier_steadfast` — it never reads from the actual `courier_settings` table used by the rest of the system. It completely ignores Pathao and RedX.

The admin `courier.php` fraud_check action (line 228-288) also only checks Steadfast and shows Pathao as "no fraud API available". RedX is completely missing.

### Root Cause 2: Courier Config not loading all couriers in Orders page
`fetchCourierConfig()` in `courierConfig.ts` calls the courier API and maps the response. The `mapApiToConfig` function expects keys `pathao`, `steadfast`, `redx` — this works IF the `courier_settings` DB table has rows for all three. But if only Steadfast was ever saved, the API only returns Steadfast data, so `hasPathao` and `hasRedx` remain `false` in the Orders page, hiding those courier buttons.

---

## Plan

### Step 1: Fix `fraud-check.php` to use `CourierManager`
- Replace the manual `site_settings` query with `CourierManager` which reads from the correct `courier_settings` table
- Add RedX fraud check support alongside Steadfast
- Keep Pathao as "unavailable" (Pathao has no public fraud check API)

### Step 2: Fix `courier.php` fraud_check action to include RedX
- Add RedX fraud check block similar to the Steadfast one (if RedX has a fraud API endpoint)
- If not, show RedX as "unavailable" like Pathao

### Step 3: Fix `courierFraudCheck.ts` type to include `redx`
- Update `CourierFraudResult.source` type to include `'redx'`

### Step 4: Ensure Orders page shows all configured couriers
- In `AdminOrders.tsx`, after `fetchCourierConfig()`, also directly fetch enabled couriers from the API as a fallback
- This ensures even if `mapApiToConfig` has mapping issues, all enabled couriers appear in the dropdown

### Step 5: Add RedX to `RedXCourier.php` fraud check method
- Add a `fraudCheck()` method to `RedXCourier.php` (similar to SteadfastCourier) if RedX supports it

