---
title: "OSINT Engine and FAHNDER"
summary: "Give it a username, email or domain, and it finds what the open internet already shows."
repo: "osint"
status: shipped
featured: true
order: 20
stack: ["Python", "Sherlock", "Holehe", "SpiderFoot", "HTML"]
tags: ["security", "python", "web"]
features: ["Username search across about 400 sites (Sherlock)", "Email registration checks (Holehe)", "Automated recon: DNS, WHOIS, subdomains, certificates, breaches (SpiderFoot)", "Picks tools for the target and runs them in parallel", "One combined HTML report", "FAHNDER: static browser runner on GitHub Pages"]
---

## Why it exists

Open-source intelligence usually means juggling several tools by hand. This puts them behind one launcher and one report.

## How it works

Sherlock checks about 400 sites for a username, Holehe finds which sites an email is registered on, and SpiderFoot runs wider recon: DNS, WHOIS, subdomains, certificates, breaches and linked accounts. The engine picks the right tools for the target, runs them in parallel and writes a single HTML report. FAHNDER is the browser version, a static runner on GitHub Pages.
