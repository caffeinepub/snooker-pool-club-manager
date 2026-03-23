# CueMaster Pro - Per-Table-Type Pricing & Colorful Background

## Current State
- Single global hourly rate for all tables
- Table type not differentiated (pool vs snooker)
- Dark monochrome background
- Sessions billed using one shared rate

## Requested Changes (Diff)

### Add
- `tableType` field on `Table` (pool | snooker)
- Separate hourly rates: `poolRate` and `snookerRate` stored in backend
- `setPoolRate` and `setSnookerRate` admin endpoints
- `getPoolRate` and `getSnookerRate` query endpoints
- Colorful professional background (gradient with vibrant greens and blues evoking felt/club atmosphere)

### Modify
- `addTable` to accept `tableType` parameter
- `editTable` to accept `tableType` parameter
- `endSession` to use the rate for that table's type
- Admin panel: separate rate inputs for pool and snooker
- Table cards: show table type badge and type-specific rate
- Background: replace flat dark color with a rich colorful gradient

### Remove
- Single global `hourlyRate` field (replaced by two typed rates)
- `setHourlyRate` / `getHourlyRate` endpoints

## Implementation Plan
1. Update `Table` type to include `tableType : Text` ("pool" | "snooker")
2. Replace `hourlyRate` with `poolRate` and `snookerRate`
3. Add `setPoolRate`, `setSnookerRate`, `getPoolRate`, `getSnookerRate` endpoints
4. Update `addTable` and `editTable` to handle `tableType`
5. Update `endSession` to pick rate based on table type from session's table
6. Regenerate backend bindings
7. Frontend: update Admin panel with dual rate inputs and table type selector
8. Frontend: show type badge on table cards with type-specific pricing
9. Frontend: replace background with colorful professional gradient
