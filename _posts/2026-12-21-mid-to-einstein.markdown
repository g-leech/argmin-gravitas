---
layout:     post
title:      "Line crossed"
baselink:   /mid-to-einstein
permalink:  /mid-to-einstein
date:       2026-12-21
author:     Gavin
img:        /img/mid-to-einstein/thumb.png

visible:    1
published:  true
quality:

summary:    AI went superhuman at some things in one year
confidence: 60%
warnings:   Cherrypicked abilities, some percentiles are guessed. Claude pulled the data and plotted it but I checked all of the entries and fixed some.
importance: 8
wordcount:
categories: ai
where:      Tallinn
---

A classic view of late-stage AI progress is that once you push the systems to median human-level they'll quickly jump to top-human-level. (In days?) 

On the scale of possible minds, the thought went, the two levels are nearly the same:

<style>
{% include mid-to-einstein/style.css %}
</style>

<div class="m2e-fig">
  <img src="/img/mid-to-einstein/scale.svg" alt="A long line of possible intelligence. Mouse and chimp sit near the left end. Village idiot and Einstein sit a little further along, almost on top of each other. Most of the line lies beyond them." />
  <small>After <a href="https://intelligence.org/files/AIPosNegFactor.pdf">Yudkowsky (2008)</a></small>
</div>

And so (an even more outre thought went) there's nothing stopping an exponential improvement:

<div class="m2e-fig">
  <img src="/img/Intelligence2.png" alt="" /><br>
  <small><a href="https://waitbutwhy.com/2015/01/artificial-intelligence-revolution-2.html">Urban (2015)</a></small>
</div>

(The obvious way for this exponential to happen is if the systems were self-improving.)

[Last year](/ai2025), owing to "jaggedness" and "schlep", this looked like a bad model. By late 2024 Yudkowsky was [saying](https://x.com/gleech/status/2134996788771749969) that how long it was taking to get from GPT-4 to Einstein was evidence against the gap being as narrow as he drew it.

> I agree that I underestimated this distance, at least partially out of youthful idealism.
>
> <small>Eliezer Yudkowsky, [24 Aug 2025](https://x.com/ESYudkowsky/status/1959626660212510916)</small>

But the jump happened quite a few times this year on individual capabilities:

<div class="m2e-chart">
  <a href="/img/mid-to-einstein/chart.svg"><img src="/img/mid-to-einstein/chart.svg" alt="Step chart, December 2025 to December 2026. The vertical axis is how rare the best AI result is among all people alive. Half-marathon, programming contests, 100 m sprint and research maths all end the year in the superhuman band. Forecasting ends roughly level with the best alive. Table tennis ends between 1 in a million and 1 in 100 million. Unfamiliar games (ARC-AGI-3) climbs from the bottom 1% to just above the median person. Chess has been past the range since 1997." /></a>
</div>

: the best result by an AI at one thing through 2026. The y-axis is my guess how rare that performance is among all people alive.

This year, bipedal running went all the way, from about median person to beating world records. Research maths went from awkward first-year-PhD-student problems to the Riemann hypothesis. Programming contests and forecasting were already near the top and finished narrowly above it. Table tennis has about a thousand people left to beat. To remind you of the many things it still can't do and point to the data explanation I included a relative laggard: ability to play unfamiliar games (ARC-AGI-3). But even this improvement would have been the biggest thing to ever happen in AI 15 years ago.


## Caveats

* Cherrypicked set of abilities; don't generalise to "all abilities".
* The heights are mostly guesses besides the ones which are sports tournaments. The reasoning behind each one is in the [table](#data) below.
* Very broad definition of "AI" which includes robots which probably aren't even using Transformers. But LLM robotics also good a lot better this year.
* I obviously don't have an actual percentile mapping for research mathematics. There I'm relying on the huge spike in the solve rate relative to all of humanity in 2025 (see the [Mathocalypse tracker](https://defensesindepth.bio/mathocalypse-tracker/)). But the others are peak solo performance rather than superhuman total labour equivalent.


## And?

Final proof, if you needed it, that something more powerful than imitation has been going on.

Forecasting and robotics seem to challenge the <a href="https://www.jasonwei.net/blog/asymmetry-of-verification-and-verifiers-law">verifiability thesis</a> I am usually sympathetic to, that AI only gets superhuman at things that are very very cheap to check: these two tasks are not formalisable and not that cheap. You can of course say "modus tollens; they must have built a good simulator for them" but...

I don't want to use this as strong evidence that full-blown "RSI" has finally taken off (since this could also be a shocking triumph of the data industries / in-house data collection and curation) but it is consistent with that.

You also have the option of believing that mathematics, forecasting, and running are actually not very intelligent, but...

<div class="accordion">
  <h3>Data</h3>
  <div>
    <a href="https://docs.google.com/spreadsheets/d/18-zjFIotIckrM6FA1C1Vess1t0MQIfhtj0EVDvODhZQ/edit?usp=sharing">sheet</a>
    {% include mid-to-einstein/table.html %}
</div>
</div>



## See also

* [AI in 2025: gestalt](/ai2025)
* [Timeline of emergent capabilities](/emergence)
* [A ceiling for human expertise](/ceiling)
* [Thread](https://x.com/gleech/status/2134996778797637906)
