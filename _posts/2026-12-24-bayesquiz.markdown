---
layout:     post
title:      "What kind of Bayesian are you?"
baselink:   /bayesquiz
permalink:  /bayesquiz
date:       2026-12-26
author:     Gavin
img:        /img/bayesquiz/good.png

visible:    1
published:  true
quality:

summary:    
confidence: 75%
importance:
wordcount:
warnings:   Some AI text, lots of imputed positions. 
categories: stats, rationality, philosophy
---

<style>
#bayesquiz { --fg: var(--text-color); --bg: var(--bg-color); --muted: var(--grey-color); --faint: var(--grey-color-light); --rule: #e2e5e0; --green: var(--pak-green); --theme: var(--theme-color); --theme-strong: #1f4f13; --deep: var(--dark-green); --yellow: var(--yellow); --on-theme: #ffffff; --size: var(--font-size); }
#bayesquiz p, #bayesquiz ul, #bayesquiz ol, #bayesquiz dl { margin: 0; }
#bayesquiz li { margin-bottom: 0; }
#bayesquiz h2 { margin: .15em 0 0; position: relative; text-wrap: balance; }
#bayesquiz h3 { margin: 0; }
#bayesquiz .qicon { margin-top: .6em; font-size: 2.6em; line-height: 1.1; cursor: default; }
#bayesquiz h4 { margin: 0; font-family: inherit; }
#bayesquiz button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-align: inherit; }
#bayesquiz :focus-visible { outline: 2px solid var(--green); outline-offset: 2px; }
#bayesquiz hr { border: 0; border-top: 1px solid var(--rule); margin: 2.5em 0; }
#bayesquiz .refs a, #bayesquiz .notes a, #bayesquiz .score a { display: inline; }
#bayesquiz .link, #bayesquiz .name, #bayesquiz .step { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3.5px; }
#bayesquiz .link:hover, #bayesquiz .name:hover, #bayesquiz .step:hover { color: var(--green); }
#bayesquiz #bq-sheet { padding: 1.6em 1.8em; border-radius: 14px; background: var(--bg); box-shadow: 0 1px 3px rgba(0, 0, 0, .08), 0 8px 28px rgba(0, 0, 0, .12); }
#bayesquiz .step:disabled { color: var(--faint); text-decoration: none; cursor: default; }
#bayesquiz .intro { display: grid; gap: .5em; }
#bayesquiz .where { color: var(--muted); font-size: .9em; }
#bayesquiz .qhelp { display: inline-grid; place-items: center; width: 1.65em; height: 1.65em; border-radius: 50%; background: var(--theme); color: var(--on-theme); font-size: calc(var(--size) * 1.1); font-weight: 700; line-height: 1; letter-spacing: 0; vertical-align: middle; cursor: help; }
#bayesquiz .qhelp:hover, #bayesquiz .qhelp-wrap.open .qhelp { background: var(--theme-strong); }
#bayesquiz .qtip { display: none; position: absolute; left: 0; top: 100%; z-index: 5; width: min(32rem, 100%); padding-top: .5rem; white-space: normal; text-wrap: wrap; text-align: left; }
#bayesquiz .qtip-box { display: block; padding: 1em; border: 1px solid var(--fg); background: var(--bg); color: var(--fg); font-size: var(--size); font-weight: 400; letter-spacing: 0; line-height: 1.5; }
#bayesquiz .qtip .p { display: block; }
#bayesquiz .qtip .p + .p, #bayesquiz .qtip .li + .p { margin-top: .6em; }
#bayesquiz .qtip .li { display: list-item; list-style: disc; margin: .2em 0 0 1.2em; }
#bayesquiz .qhelp-wrap.open .qtip, #bayesquiz .qhelp-wrap:has(.qhelp:focus-visible) .qtip { display: block; }
@media (hover: hover) { #bayesquiz .qhelp-wrap:hover .qtip { display: block; } }
#bayesquiz .gloss { margin-top: .35em; max-width: 60ch; font-style: italic; color: var(--muted); }
#bayesquiz .opts { list-style: none; padding: 0; margin: 1.6em 0 0; display: grid; gap: 1.25em; }
#bayesquiz .opts li { display: flex; flex-wrap: wrap; align-items: baseline; gap: .3em 1em; }
#bayesquiz .opt { flex: 0 1 auto; min-width: 0; font-size: 1.1em; font-weight: 600; cursor: pointer; }
#bayesquiz .opts li.chosen .opt { color: var(--green); }
#bayesquiz .og { color: var(--muted); font-weight: 400; }
#bayesquiz .share { color: var(--muted); font-variant-numeric: tabular-nums; }
#bayesquiz .ctl, #bayesquiz .also { display: flex; flex-wrap: wrap; gap: .35em; }
#bayesquiz .also { margin-top: 1.5em; flex-direction: column; align-items: flex-start; gap: .8em; }
#bayesquiz .pick { padding: .1em .55em; border: 1px solid var(--faint); line-height: 1.4; }
#bayesquiz .pick:hover { border-color: var(--fg); }
#bayesquiz .pick[aria-pressed="true"] { background: var(--theme); border-color: var(--theme); color: var(--on-theme); }
#bayesquiz .reveal { margin-top: 1.1em; color: var(--muted); font-style: italic; }
#bayesquiz .reveal b { color: var(--fg); font-style: normal; font-weight: 600; }
#bayesquiz .nav { margin-top: 1.8em; display: flex; justify-content: space-between; gap: 1em; }
#bayesquiz #bq-next { font-weight: 600; }
#bayesquiz #bq-next.flash { animation: bq-flash .6s ease-in-out 2; }
@keyframes bq-flash { 50% { background: var(--theme); color: var(--on-theme); box-shadow: 0 0 0 .3em var(--theme); } }
#bayesquiz details.dropdown { margin-top: 1.6em; }
#bayesquiz details.fold { margin-top: 1.6em; border: 1px solid var(--rule); }
#bayesquiz details.fold + details.fold { margin-top: .5em; }
#bayesquiz details.fold > summary { padding: .5em 1em; background: var(--theme); color: var(--on-theme); cursor: pointer; user-select: none; }
#bayesquiz details.fold > summary:hover { background: var(--theme-strong); }
#bayesquiz .about-body { max-width: 65ch; padding: .3em 1em 1em; }
#bayesquiz .about-body ul { margin: .5em 0 0; padding-left: 1.4em; }
#bayesquiz .about-body li { margin-bottom: .3em; }
#bayesquiz .about-body h4 { margin-top: 1.4em; color: var(--deep); font-size: 1em; font-weight: 600; }
#bayesquiz .args dt { margin-top: .9em; font-weight: 600; }
#bayesquiz .args dd { margin: .25em 0 0; }
#bayesquiz .args dd i { color: var(--muted); }
#bayesquiz .jump ol { margin: .7em 0 0; padding-left: 2em; columns: 2 15em; column-gap: 2.5em; }
#bayesquiz .jump li { break-inside: avoid; margin-bottom: .2em; }
#bayesquiz .jump li::marker { color: var(--muted); font-variant-numeric: tabular-nums; }
#bayesquiz .jump li.here button { color: var(--green); font-weight: 600; }
#bayesquiz .jump .mark { margin-left: .3em; color: var(--green); }
#bayesquiz #bq-board > p { margin-top: 1em; }
#bayesquiz table.board { min-width: 0; margin-top: 1em; table-layout: fixed; }
#bayesquiz .board th { width: 50%; vertical-align: bottom; }
#bayesquiz .board td { padding-top: 0; border-bottom: 0; }
#bayesquiz .board th:last-child, #bayesquiz .board td:last-child { padding-right: 0; }
#bayesquiz .board td > p { margin-top: 1em; }
#bayesquiz .matches { margin: 1.1em 0 0; padding-left: 1.8em; display: grid; gap: .55em; }
#bayesquiz .matches li::marker { color: var(--muted); font-variant-numeric: tabular-nums; }
#bayesquiz .matches .name { font-size: 1.05em; }
#bayesquiz .matches .pc { margin-left: .35em; font-weight: 600; font-variant-numeric: tabular-nums; }
#bayesquiz .matches .sub { display: block; }
#bayesquiz .matches .step { display: inline-block; margin-top: .3em; }
#bayesquiz .actions { display: flex; flex-wrap: wrap; gap: 1em; }
#bayesquiz .erase { padding: .7em 1.6em; border: 2px solid var(--fg); border-radius: 10px; font-size: 1.2em; font-weight: 600; }
#bayesquiz .erase:hover { background: var(--fg); color: var(--bg); }
#bayesquiz .erase:disabled { border-color: var(--faint); color: var(--faint); background: none; cursor: default; }
#bayesquiz .pic { display: block; width: 16em; max-width: 100%; height: auto; aspect-ratio: 1; margin: 1.1em 0 0; border-radius: 50%; object-fit: cover; border: 1px solid var(--rule); }
#bayesquiz .pic.ph { display: grid; place-items: center; background: #e9f0e6; color: var(--theme); user-select: none; }
#bayesquiz .pic.ph span { font-size: 4.5em; font-weight: 200; letter-spacing: .02em; }
#bayesquiz .name[aria-current="true"] { color: var(--green); text-decoration: none; font-weight: 600; }
#bayesquiz .sub { color: var(--muted); font-size: .9em; }
#bayesquiz .back { margin-bottom: 1.6em; }
#bayesquiz .score { margin-top: 1.4em; max-width: 60ch; }
#bayesquiz .big { margin-right: .15em; color: var(--green); font-size: 2.2em; font-weight: 200; letter-spacing: -1px; line-height: 1; font-variant-numeric: tabular-nums; }
#bayesquiz blockquote { max-width: 60ch; margin: 1.5em 0 0 1em; }
#bayesquiz #bq-sheet h3 { margin-top: 1.8em; }
#bayesquiz #bq-sheet .sub { margin-top: .4em; }
#bayesquiz .table-wrap { position: relative; overflow-x: auto; margin-top: .8em; }
#bayesquiz table { width: 100%; min-width: 34em; border-collapse: collapse; }
#bayesquiz th { padding: 6px 14px 6px 0; border-bottom: 1px solid var(--rule); color: var(--muted); font-size: .9em; font-weight: 600; text-align: left; }
#bayesquiz td { padding: 10px 14px 10px 0; border-bottom: 1px solid var(--rule); vertical-align: top; }
#bayesquiz td.q { width: 26%; }
#bayesquiz tr.diff td.q { font-weight: 600; }
#bayesquiz td .why { display: block; margin-top: .25em; color: var(--muted); font-size: .9em; font-style: italic; }
#bayesquiz td.mk { width: 2em; padding-right: 0; text-align: center; color: var(--muted); }
#bayesquiz td.mk.yes { color: var(--green); }
#bayesquiz td.mk.no { color: var(--fg); font-weight: 700; }
#bayesquiz .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
#bayesquiz .notes { display: grid; gap: .9em; max-width: 65ch; color: var(--muted); font-size: .9em; }
#bayesquiz .notes details.dropdown { margin-top: 0; }
#bayesquiz .notes details p { margin-top: .6em; }
@media (max-width: 600px) { #bayesquiz h2 { font-size: 2em; } #bayesquiz #bq-sheet { padding: 1.1em 1em; } }
#bayesquiz .opts li { row-gap: .25em; position: relative; }
#bayesquiz .nw { white-space: nowrap; }
#bayesquiz .who-wrap { display: flex; align-items: center; margin-left: .35em; }
#bayesquiz .whobtn { color: var(--muted); font-size: .9em; text-decoration: underline dotted; text-underline-offset: 3px; cursor: help; }
#bayesquiz .whobtn:hover, #bayesquiz .who-wrap.open .whobtn { color: var(--fg); }
#bayesquiz .whotip { display: none; position: absolute; left: 0; top: 100%; z-index: 5; width: min(32rem, 100%); padding-top: .3rem; pointer-events: none; }
#bayesquiz .whotip .qtip-box { padding: .7em .9em; }
#bayesquiz .whotip .p { display: block; }
#bayesquiz .whotip .p + .p { margin-top: .45em; }
#bayesquiz .whotip i { color: var(--muted); }
#bayesquiz .whotip .name { text-decoration: none; }
#bayesquiz .whotip .name:hover { text-decoration: underline; }
#bayesquiz .who-wrap.open .whotip, #bayesquiz .who-wrap:has(:focus-visible) .whotip { display: block; pointer-events: auto; }
@media (hover: hover) { #bayesquiz .who-wrap:hover .whotip { display: block; } }
#bayesquiz .jump h4 { margin-top: 1.1em; color: var(--muted); font-size: .9em; font-weight: 600; }
#bayesquiz .jump ol { margin-top: .3em; }
#bayesquiz #bq-board section + section { margin-top: 2.4em; padding-top: 1.8em; border-top: 1px solid var(--rule); }
#bayesquiz #bq-board p { margin-top: .8em; }
#bayesquiz #bq-board .sub { max-width: 65ch; }
#bayesquiz .family { margin-top: .5em; color: var(--green); font-size: 1.8em; font-weight: 200; letter-spacing: -.5px; line-height: 1.2; }
#bayesquiz .family .og { font-size: .6em; letter-spacing: 0; }
#bayesquiz #bq-board .crumbs { margin-top: .2em; color: var(--muted); font-size: .9em; }
#bayesquiz .blurb { max-width: 60ch; }
#bayesquiz .tree, #bayesquiz .tree ul { list-style: none; margin: 0; padding: 0; }
#bayesquiz .tree { margin-top: 1em; }
#bayesquiz .tree ul { margin-left: .5em; padding-left: 1.1em; border-left: 1px solid var(--rule); }
#bayesquiz .tree li { position: relative; margin: .4em 0; line-height: 1.45; }
#bayesquiz .tree ul > li::before { content: ""; position: absolute; left: -1.1em; top: .72em; width: .8em; border-top: 1px solid var(--rule); }
#bayesquiz .tree .edge { color: var(--muted); font-size: .9em; font-style: italic; }
#bayesquiz .tree .edge::after { content: " →"; font-style: normal; }
#bayesquiz .tree .node { cursor: help; }
#bayesquiz .tree li.on > .node { color: var(--green); font-weight: 600; }
#bayesquiz .tree li.here > .node { padding: .05em .4em; border-radius: 3px; background: var(--theme); color: var(--on-theme); }
#bayesquiz .tree .who { color: var(--muted); font-size: .9em; }
#bayesquiz .tree .who .name { text-decoration: none; }
#bayesquiz .tree .who .name:hover { text-decoration: underline; }
#bayesquiz .goodcode { display: flex; flex-wrap: wrap; gap: .3em; }
#bayesquiz .facet { display: inline-grid; justify-items: center; width: 2.2em; padding: .3em 0 .2em; border: 1px solid var(--faint); border-radius: 4px; line-height: 1.1; }
#bayesquiz .facet:hover { border-color: var(--fg); }
#bayesquiz .facet b { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 1.35em; font-weight: 600; }
#bayesquiz .facet i { margin-top: .2em; color: var(--muted); font-size: .7em; font-style: normal; font-variant-numeric: tabular-nums; }
#bayesquiz .facet.blank b { color: var(--faint); }
#bayesquiz code { font-size: .95em; }
#bayesquiz .ecumene { display: block; width: 100%; min-width: 38em; height: auto; margin-top: .6em; }
#bayesquiz .ecumene polyline { fill: none; stroke: #7a6f62; stroke-width: 1.3; }
#bayesquiz .ecumene .inf { stroke-dasharray: 7 5; }
#bayesquiz .ecumene rect { stroke-width: 1.4; }
#bayesquiz .ecumene text { font-size: 15px; font-weight: 600; }
#bayesquiz .ecumene .subt { font-size: 11.5px; font-style: italic; font-weight: 400; }
#bayesquiz .ecumene .root rect { fill: #e9e2f0; stroke: #6b4c8a; }
#bayesquiz .ecumene .root text { fill: #4a2f6b; }
#bayesquiz .ecumene .helm rect { fill: #f4dfd0; stroke: #a0522d; }
#bayesquiz .ecumene .helm text { fill: #7a3b1d; }
#bayesquiz .ecumene .fin rect { fill: #f4dadd; stroke: #9b3b4f; }
#bayesquiz .ecumene .fin text { fill: #7a2d3e; }
#bayesquiz .ecumene .jeff rect { fill: #dbe9d7; stroke: #2f6b4a; }
#bayesquiz .ecumene .jeff text { fill: #24543a; }
#bayesquiz .ecumene .pearl rect { fill: #f2e5bf; stroke: #94701c; }
#bayesquiz .ecumene .pearl text { fill: #6e5314; }
#bayesquiz .ecumene.has-me .ch:not(.me) { opacity: .5; }
#bayesquiz .ecumene .me rect { stroke-width: 4; }
#bayesquiz .eco { position: relative; }
#bayesquiz .ecumene .ch { cursor: help; }
#bayesquiz .ecumene .ch:hover rect, #bayesquiz .ecumene .ch:focus-visible rect { stroke-width: 3; }
#bayesquiz .ecumene.has-me .ch:hover, #bayesquiz .ecumene.has-me .ch:focus-visible { opacity: 1; }
#bayesquiz .ecotip { position: absolute; left: 0; top: 0; z-index: 5; width: min(24rem, 100%); pointer-events: none; }
#bayesquiz .ecotip[hidden] { display: none; }
#bayesquiz .ecotip.pinned { pointer-events: auto; }
#bayesquiz .ecotip .qtip-box { padding: .7em .9em; }
#bayesquiz .ecotip .p { display: block; }
#bayesquiz .ecotip .p + .p { margin-top: .4em; }
#bayesquiz .ecotip b { font-weight: 600; }
#bayesquiz #bq-sheet .refs { margin: .6em 0 0; padding-left: 1.4em; }
#bayesquiz #bq-sheet .refs li { margin-bottom: .3em; }
#bayesquiz td.q .name { text-align: left; }
#bayesquiz .ctl:has(.cred) { align-items: center; gap: .6em; }
#bayesquiz input.cred { width: 10em; max-width: 45vw; margin: 0; accent-color: var(--theme); }
#bayesquiz input.cred:not([data-set]) { opacity: .5; }
#bayesquiz .credv { min-width: 2.6em; color: var(--muted); text-align: right; font-variant-numeric: tabular-nums; }
#bayesquiz .fams { list-style: none; padding: 0; margin: 1em 0 0; display: grid; gap: .4em; max-width: 36em; }
#bayesquiz .fams li { display: grid; grid-template-columns: 13em 1fr 3em; align-items: center; gap: .8em; }
#bayesquiz .fams .bar { position: relative; height: .7em; border-radius: 2px; background: var(--rule); }
#bayesquiz .fams .fill { position: absolute; inset: 0 auto 0 0; border-radius: 2px; background: var(--theme); }
#bayesquiz .fams .tick { position: absolute; top: -.2em; bottom: -.2em; width: 2px; margin-left: -1px; background: var(--fg); }
#bayesquiz .fams .fp { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
@media (max-width: 600px) { #bayesquiz .fams li { grid-template-columns: 8.5em 1fr 3em; } }
#bayesquiz .tree .pm { color: var(--muted); font-size: .8em; font-variant-numeric: tabular-nums; }
#bayesquiz th.wt, #bayesquiz td.wt { width: 3.2em; color: var(--muted); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>

<div id="bayesquiz">
<div class="intro">

<center>
	<blockquote class="twitter-tweet"><p lang="en" dir="ltr">It's kind of wild that there are not one but two cults built around Bayesian inference and they are almost entirely disjoint.</p>&mdash; David Pfau (@pfau) <a href="https://x.com/pfau/status/2089843831726346543?ref_src=twsrc%5Etfw">August 18, 2026</a></blockquote>
	<script async src="https://platform.x.com/widgets.js" charset="utf-8"></script>
</center>

<br>
<p>Two? IJ Good once jokingly said there were <a href="https://fitelson.org/probability/good_bayes.pdf">at least 46,656</a> varieties of Bayesian, because there are 11 active disagreements with multiple independent views. Here's a quiz in his honour.</p>
<br>
<p>It gives you a position in the tree of intellectual positions, a posterior over which of <span id="bq-nkinds"></span> named Bayesians (and non-Bayesians) you are nearest, a string summarising your view in Good's taxonomy, and a "church" (social grouping).</p>
<br>
<p>(You get reclassified after every answer so <b>you don't have to do the whole thing</b>.)</p>
<br>
</div>
<br>
<div id="bq-sheet" aria-live="polite"></div>
<hr>
<div id="bq-board" aria-label="Results"></div>
<hr>
<p class="actions"><button type="button" class="erase" id="bq-export">Export my answers</button><button type="button" class="erase" id="bq-erase">Erase my answers</button></p>
<br>
</div>

<script src="/files/bayesquiz/data.js" defer></script>
<script src="/files/bayesquiz/quiz.js" defer></script>
