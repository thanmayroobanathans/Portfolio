---
title: Brier score
status: evergreen
planted: 2026-12-13
tags: [forecasting, statistics]
example: true
---

The Brier score measures how good probability forecasts were, after the fact:

$$
\mathrm{BS} = \frac{1}{N}\sum_{i=1}^{N} (f_i - o_i)^2
$$

where $f_i$ is the forecast probability and $o_i$ is 1 if the event happened and 0 if it did not. Lower is better; 0 is perfect.

A forecast of 50% on everything scores 0.25 on yes/no events, which makes a useful baseline. Beating it means the model knows something.

See also: [[calibration]], [[pitwall-f1]].
