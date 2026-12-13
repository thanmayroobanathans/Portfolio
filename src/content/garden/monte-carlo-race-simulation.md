---
title: Monte Carlo race simulation
status: developing
planted: 2026-12-13
tags: [racing, forecasting, statistics]
aliases: [race simulation]
example: true
---

A race is too messy to solve with one equation, but it is easy to *play out*. Give every driver a pace distribution, add the things that go wrong (safety cars, retirements, slow stops), run the race thousands of times, and count.

The share of simulated races a driver wins becomes the probability that they win. This is how [[pitwall-f1]] turns pace models into numbers.

## Why it works

- Each run is cheap, so the method scales to every driver, every circuit.
- Uncertainty is carried through instead of being averaged away.
- Rare events show up at roughly the rate they should.

## What it does not fix

Simulation only spreads the uncertainty you put in. If the pace model is wrong, ten thousand runs make it confidently wrong. That is why forecasts need [[calibration]] and a score like the [[brier-score]].

Next to explore: [[variance reduction]] for fewer, better runs.
