# Water Reserve Planner

[Open calculator](https://water-reserve-planner.humaneadage4096.chatgpt.site)

**Scenario** · Refill is delayed by one day. The comparison keeps all other inputs fixed. Save plan downloads the current inputs and labels as unencrypted JSON. Open saved plan validates the file and recalculates results. Pinned comparisons are temporary.

Check whether your stored water will last until the next refill and see how many litres you may need to make up.

Set aside your emergency reserve first. Enter the usable litres left, the days until delivery and your estimated daily use for each activity. The planner shows how many full days you can cover. Pin the plan and increase the wait by a day to check the effect of a delay.

## Exact depletion

A supply of 100 litres at 25 litres per day lasts exactly four days. Zero remaining at refill means there is no buffer.

[Calculation](site/engine.js) · [Regression test](tests/engine.test.js) · [Portfolio](https://github.com/lordprincebtc100-hub/data-analysis-portfolio)

## What you can do

Calculate total use per activity, full days covered and the surplus or shortage at refill. Optionally set a protected amount within entered water and a configurable additional delay, to compare scheduled and delayed coverage without counting the reserve as available. Users can add, remove and edit rows, calculate, clear, load a worked example and print the result.

**Outside v1** — Water quality, safe consumption advice, delivery bookings and sensor data. No account, cloud sync or third-party integration.

## Acceptance example

Open the app and select **Try example**. These are fictional inputs for checking the calculation. At 33 litres per day, four days need 132 litres. With 120 available you are 12 litres short.

The example passes when the headline reads **12.00 L**, all rows appear in the breakdown and editing any input hides the previous result. No adoption or impact figures have been assumed.

### Compare two options

Select **Pin for comparison** after calculating. Edit an amount or time, then calculate again. The pinned copy includes the original inputs and results. Print both together or remove the pinned copy. Clear and Try example replace both plans after confirmation. Reloading may discard the session. Check your print preview for clipped fields before sharing.

## Architecture and actual data model

```mermaid
flowchart LR
    User --> Form
    Form --> Validation
    Validation --> Engine
    Engine --> Report
    Report --> Print[Browser print dialog]
    Validation --> Errors[Correct invalid fields]
```

The HTTPS host serves static files only. The DOM holds one editable plan plus an optional read-only comparison with the fields below and 1–50 rows. Each row has an optional 45-character label and the numeric fields listed below. Position determines display order. These are the implemented local form fields. There are no database tables, persistent collections or external schemas.

| Plan field | Input |
|---|---|
| Usable water (L) | 0 to 10000000, up to 2 decimal places |
| Days until refill | 1 to 3650, up to 0 decimal places |

| Row field | Input |
|---|---|
| Litres per day | 0 to 1000000, up to 2 decimal places |

`site/engine.js` parses decimal text to scaled integers, validates ranges and calculates the report. `site/app.js` reads the form and renders text safely. A recalculation visits each row a bounded number of times. Runtime and report space grow linearly with the row count.

**Trust boundary** — No login or backend. Anyone with access to the tab can read the plan. No app storage, analytics or submission endpoints. The host may log page requests. Browser history restoration and print files are outside the app’s control. Use a private device, avoid identifiers and protect printouts.

## Failure handling

Empty tanks are valid. All-zero demand has no meaningful duration and is rejected. Use measured needs and leave a safety margin. Missing fields, negatives, unsupported precision and out-of-range inputs block calculation. Use a decimal point without grouping separators. Row labels may repeat and each entry counts separately. Removing the last row leaves a blank row. Replacing an edited plan asks for confirmation.

No runtime API calls means no API quota or retry loop. If a static asset fails, restore connectivity and reload before entering data. For host HTTP 429 responses, respect Retry-After and avoid repeated refreshes. A failed print can be retried while the plan is open. Unsaved work can be lost on navigation.

## Phased build and verification

| Phase | Acceptance check |
|---|---|
| Setup | Serve site locally. The form opens on a phone and desktop without credentials. |
| Vertical slice | Run the worked example above, check every row and print preview. |
| Edge cases | Run npm test, clear a required field and check for an error. Cancel a reset and verify the entries remain. |
| Deployment | Publish only site over HTTPS. Repeat the example from the public URL, check the console and confirm the report prints. Roll back by redeploying the previous known good site folder. |

## Run and deploy

Use Node 22+ for tests and Python 3 for local hosting. There are no runtime dependencies.

```sh
npm test
python3 -m http.server 8080 --bind 127.0.0.1 --directory site
```

Open http://127.0.0.1:8080. For GitHub Pages select GitHub Actions under Settings → Pages, then run **Test and publish** manually from main. Pushes run tests only.

## Release and privacy

Keep an independent emergency reserve. Never use the estimate to set safe consumption limits. See the [deployment, data handling and recovery checklist](RELEASE.md).

## Protected-amount and delay acceptance check

Enter fictional 150 L as total considered volume, scheduled refill after four
days, and planned use 25 L/day. In the optional scenario specify 50 L protected
within that volume and delay one day. The plan uses only 100 L, shows exactly zero
remaining at the original four-day date, a 25 L planned shortfall by day 5, and
first day not fully covered is day 5. The protected 50 L is not used in this
arithmetic. A reserve exceeding entered water is rejected. If you already
excluded the reserve from the original usable-water input, enter zero to avoid
double subtraction. The scenario does not infer consumption requirements,
water quality, delivery commitments or safety; use independent guidance and actual
arrangements. Optional controls are not saved in plan JSON; print or pin results
to retain scenario output.
