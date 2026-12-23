---
layout:     post
title:      "Mid to Einstein in a year"
baselink:   /mid-to-einstein
permalink:  /mid-to-einstein
date:       2026-12-21
author:     Gavin
img:        /img/mid-to-einstein/thumb.png

visible:    1
published:  false
quality:

summary:    AI is improving really fast at some things
confidence: 60%
warnings:   Cherrypicked abilities, some percentiles are guessed.
importance:
wordcount:
categories: ai
where:
---

A classic view of late-stage AI progress is that you'd quickly jump from median human-level to top human-level. (In days?) On the scale of possible minds, the thought went, the two levels are nearly the same:

<style>
{% include mid-to-einstein/style.css %}
</style>

<div class="m2e-fig">
  <img src="/img/mid-to-einstein/scale.svg" alt="A long line of possible intelligence. Mouse and chimp sit near the left end. Village idiot and Einstein sit a little further along, almost on top of each other. Most of the line lies beyond them." />
  <small>After <a href="https://intelligence.org/files/AIPosNegFactor.pdf">Yudkowsky (2008)</a></small>
</div>

[Last year](/ai2025), owing to "jaggedness" and "schlep", this looked like a bad model. Even its author had come round. By late 2024 Yudkowsky was [saying](https://x.com/gleech/status/2134996788771749969) that how long it was taking to get from GPT-4 to Einstein was evidence against the gap being as narrow as he drew it. And in August 2025:

<!-- The full passage from his late-2024 correspondence is the screenshot in the linked tweet; paste it here if wanted. -->

> I agree that I underestimated this distance, at least partially out of youthful idealism.
>
> <small>Eliezer Yudkowsky, [24 Aug 2025](https://x.com/ESYudkowsky/status/1959626660212510916)</small>

But it happened quite a few times this year:

<div class="m2e-chart">
  <a href="/img/mid-to-einstein/chart.svg"><img src="/img/mid-to-einstein/chart.svg" alt="Step chart, December 2025 to December 2026. The vertical axis is how rare the best AI result is among all people alive: from village idiot (bottom 1%) up through median person, top 1%, 1 in 10,000, 1 in a million and 1 in 100 million to Einstein (best alive), with a superhuman band above that. Half marathon, programming contests, 100 m sprint and research maths all end the year in the superhuman band. Forecasting ends level with the best alive. Table tennis ends between 1 in a million and 1 in 100 million. Unfamiliar games (ARC-AGI-3) climbs from the bottom 1% to just above the median person. Chess has been past the range since 1997." /></a>
</div>

Each line is the best result by an AI at one thing. Its height is my guess at how rare that level of performance is among all people alive, from the village idiot (bottom 1%) to Einstein (the best alive). Above that there is no scale; the lines are just stacked in the order they crossed.

So: running went the whole way, from about the median person in 2025 to beating both world records. Research maths went from PhD-student problems to the Riemann hypothesis in a year. Programming contests and forecasting started near the top and finished at it. Table tennis has about a thousand people left to beat, as of the last matches I can find. The laggard is unfamiliar games (ARC-AGI-3): village idiot to just past the median.


## Caveats

* Cherrypicked abilities.
* The heights are rough guesses. The reasoning behind each one is in the [table](#data) below.
* I obviously don't have an actual percentile mapping for research mathematics. There I'm relying on the huge spike in the solve rate relative to all of humanity in 2025 (see the [Mathocalypse tracker](https://defensesindepth.bio/mathocalypse-tracker/)).
* Hollow dots are unconfirmed or not like-for-like: a lab top speed is not a timed 100 m, and the BSD claim was two days old when I made this.


## Verifiability

Forecasting and robotics seem to challenge the verifiability thesis ([Tom Reed](https://x.com/mentalgeorge), [Herbie Bradley](https://x.com/herbiebradley)) I am usually sympathetic to, that AI gets good fastest at whatever is cheap to check: they're not formalisable and not that cheap. You can of course say "modus tollens; they must have built a good simulator for them" but...


## Data

Every point on the chart, with the guess behind its height. ○ marks the hollow dots. Also as a [CSV](/files/mid-to-einstein.csv) or a [sheet](https://docs.google.com/spreadsheets/d/18-zjFIotIckrM6FA1C1Vess1t0MQIfhtj0EVDvODhZQ/edit?usp=sharing).

{% include mid-to-einstein/table.html %}


## See also

* [AI in 2025: gestalt](/ai2025)
* [Timeline of emergent capabilities](/emergence)
* [A ceiling for human expertise](/ceiling)
* The [thread](https://x.com/gleech/status/2134996778797637906) this came from
