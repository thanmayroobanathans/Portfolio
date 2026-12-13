---
title: "pitwall-f1"
summary: "Formula 1, forecast before every race and graded in public afterwards."
repo: "formula-1-prediction"
status: building
featured: true
order: 10
stack: ["Python", "GitHub Actions", "GitHub Pages"]
tags: ["racing", "data", "python"]
live: "https://thanmayroobanathans.github.io/formula-1-prediction/"
features: ["Win, podium, points and retirement probabilities before every Grand Prix", "Public, timestamped forecasts graded after each race", "Tyre degradation and fuel-effect analysis", "Pace comparisons with honest intervals", "Championship odds"]
---

## Why it exists

Before each Grand Prix it commits, in writing and with a timestamp, to how likely each driver is to win, reach the podium, score points or retire. After the race it marks its own work, and nothing is edited after the fact.

## How it works

It uses free data only. Race pace is modelled circuit by circuit, then each race is simulated twenty thousand times so the share of races a driver wins becomes their probability. A new idea joins the forecasts only if it beats the current model on past races. It also covers tyre degradation, fuel effect, pace comparisons and championship odds.
