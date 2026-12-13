---
title: Estimating race-win probability by simulation
description: An example research entry showing equations, code, a diagram and linked notes. It describes a method, not results.
date: 2026-12-13
category: simulation
status: ongoing
tags: [racing, forecasting, statistics]
related: [monte-carlo-race-simulation]
example: true
---

**Question.** Given a pace model for each driver, how should a single race-win probability be estimated, and how many simulated races are enough?

## Method

Each driver $d$ gets a race time drawn from their pace distribution, plus incidents:

$$
T_d = \mu_d + \sigma_d Z_d + I_d, \qquad Z_d \sim \mathcal{N}(0,1)
$$

The winner of each simulated race is the driver with the smallest $T_d$. Over $N$ runs, the estimate for driver $d$ is the share of wins $\hat p_d = w_d / N$.

![Simulation loop: pace model, draw race times, add incidents, record winner, repeat N times, count wins](./simulation-loop.svg)

## How many runs?

The standard error of a share is

$$
\mathrm{SE}(\hat p) = \sqrt{\frac{\hat p(1-\hat p)}{N}}
$$

so 20,000 runs keep the error on a 10% chance under about 0.25 percentage points.

```python
import numpy as np

def win_probability(mu, sigma, incidents, runs=20_000, seed=0):
    rng = np.random.default_rng(seed)
    times = mu + sigma * rng.standard_normal((runs, len(mu))) + incidents(rng, runs)
    winners = times.argmin(axis=1)
    return np.bincount(winners, minlength=len(mu)) / runs
```

## Linked notes

- [[Monte Carlo race simulation]] for the idea in plain words
- [[Brier score]] for grading the forecasts afterwards
- [[pitwall-f1]], where this runs for real
