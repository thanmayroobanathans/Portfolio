---
title: Calibration
status: seed
planted: 2026-12-13
tags: [forecasting, statistics]
example: true
---

A forecaster is calibrated when the things they call 70% likely happen about 70% of the time.

Calibration is checked by grouping past forecasts into buckets (all the 60–70% calls, all the 70–80% calls) and comparing each bucket's average forecast with how often those events actually happened.

It pairs with sharpness: saying 50% about everything is calibrated and useless. The [[brier-score]] rewards both at once.

Used in: [[Monte Carlo race simulation]].
