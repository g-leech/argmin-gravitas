---
layout:     post
title:      "The trouble with supplements"
baselink:   /pills
permalink:  /pills
date:       2019-12-10
author:     Gavin

img:        /img/pills/Vulnerable-ghost.png
published:  true
visible:    1

summary:    The stalled revolution in personal biochemistry.
quality:    5
categories: quantified-self, biology, rationality
confidence: 70%
importance: 4
wordcount:  500
argument:	
---

{%	include pills/links.html		%}

> there may be useful interventions, but they will be of little value on average — if the benefit is universal, then it will be small; if it is large and predictable, then it will be limited to the few with a particular disease; otherwise, it will be unpredictably idiosyncratic so those who need it will not know it. Thus, the metallic laws: the larger the change you expect, the less likely it is; the low-hanging fruit, having already been plucked, will not be tested; and the more rigorously you test the leftovers, the smaller the final net effects will be.
<center> - <a href="{{g}}">Gwern Branwen</a></center><br>

> every mouthful of food you and I have ever taken contained many billions of kinds of complex molecules whose structure and physiological effects have never been determined – and many millions of which would be toxic or fatal in large doses... we are daily ingesting thousands of substances that are far more dangerous than saccharin – but in amounts that are safe, because they are far below the various thresholds of toxicity. At present, there are hardly any substances, except some common drugs, for which we actually know the threshold.
<center> - Edwin Jaynes (<a href="{{lic}}">...</a>)</center><br>

In the last century, half a revolution happened: you can now buy <a href="{{thousands}}">many thousands of substances</a> that claim to promote health, and perhaps a couple of them do. 

The point is to fine-tune your health: to prevent idiosyncratic disorders, to treat ubiquitous "subclinical" or "subsyndromal" 
<!-- or "paucisymptomatic" -->
or (worst of all) "idiopathic" health problems. All the little things that make life worse. And so <a href="{{uk}}">most UK adults</a> take supplements (about half of those multivitamins). Several problems with this:<br>

1. _Absence of general evidence / Evidence of harm_. Many supposedly health-promoting substances have uselessly weak evidence. For instance, <a href="{{multi}}">frequent use of multivitamins</a> is probably somewhat harmful: they _increase_ mortality for the average user, maybe due to overdosing you with antioxidants. <br>

2. _Physiology is personal_. Even for substances that have general warrant, the 'heterogeneity' in their effects and side-effects can be enormous, even for quite closely matched pairs. (For instance, <a href="{{caff}}">some people</a> don't get _any_ stimulation from caffeine for genetic reasons. Morphine, the central example of a powerful and basic drug, has a <a href="{{morph}}">"number needed to treat" post-op pain of <i>2.9</i></a> - i.e. on average a high dose only works well for one in three people!) <br>

3. _Geographical and seasonal variation_: for instance, during winter, around <a href="{{d}}">a third</a> of UK adults are deficient in vitamin D.<br>

4. _Snake oil on the margin_: The supplement industry is regulated (for instance, you have to apply to the <a href="{{ec}}">European Commission</a> if you want to make a health claim for your product), but <a href="{{claims}}">misleading claims</a> and <a href="{{dilute}}">inaccurate concentrations</a> are common. (For instance, the Ayurvedic supplement <a href="{{baco}}">bacopa</a> has been known to contain unsafe levels of lead and other heavy metals.)<br>

5. Powdered supplements are often 2-4x cheaper than pills, but are fiddly and sometimes taste bad. <a href="#fn:1" id="fnref:1">1</a><br>

6. _What counts is latent_: There are now cheap places to get blood tests (or genome hits) for particular biomarkers, which you'd think would close the gap. But blood markers are only proxies for the _real_ target variables: mortality, productivity, mood, etc.

<br>
The missing half of the revolution is measurement. The sensible supplementer needs three kinds of data to avoid waste and unnecessary risk: 

* general clinical findings, 
* personal experiments (biochemistry before and after, control doses, measurements of actually valuable responses), 
* chemical assays of particular products. 

A shame that <a href="{{ioan}}">general</a> <a href="{{ioan2}}">clinical</a> <a href="{{ebm}}">findings</a> are so <a href="{{ioan3}}">unreliable</a>, and that getting strong personal data remains the province of <a href="{{selves}}">heroically nerdy</a> <a href="{{karp}}">people</a>, willing to invest dozens of hours into <a href="{{sarek}}">self-experimentation</a> (reading papers, double-blinding with self-filled capsules, data collection), including learning <a href="{{g}}">how to analyse the results</a> sensibly. There's something sad about this: that external validity is so hard in biomed (and society...) that all we can really trust is local inference, n-of-1 description.

Despite plummeting measurement costs (blood tests down by 100x, genome sequencing down by 100,000x, all the consumer QS gizmos), the money and time required for an actually-scientific supplement habit are still prohibitive. So: you take safe inexpensive things and live with the uncertainty - or, more, you rely on <a href="{{algernon}}">a prior</a> that evolution is hard to beat on body matters, and lean against taking anything except the most convincing substances. 

There are economies of scale to summarising and operationalising research, testing batches, and filling capsules. And removing gatekeeping for cheap important tests has the benefit of raising our autonomy, putting us in control of at least the minor things. So is this a gap in the market? I don't really know, I just want it to exist. (There are already well-funded <a href="{{vitl}}">toy versions</a> of a personalised service, but their offering is pretty superficial so far.)


<br><br>

<div class="accordion">
    <h3>Another general counterargument</h3>
    <div>
    	There is sometimes value in mere sufficiency. Across species, across phyla, there seems to be a pair of  modes for a metabolism: full-steam growth vs damage control. (This is an abstraction over thousands of metabolic processes of course.) From Ricon's excellent <a href="{{nintil}}">Longevity FAQ</a>:<br><br>
		<blockquote><i>
				When there is an abundance of nutrients, the signal is to focus on reproduction, while when they are scarce, the cell focuses on reducing the production of, and promoting the repair of, damage.
		</i></blockquote><br>
<!--  -->
		The underlying claim is something like "metabolism is violent, so things which boost it may end up causing damage". And similarly, it's at least possible that antioxidants dampen the body's <a href="{{mito}}">active repair mechanisms</a>.<br><br>
<!--  -->
		So aiming to close all gaps - calories, amino acids, antioxidants - may end up having <i>bad</i> metabolic effects!	
    </div>
</div>


<!-- The situation seems darker in the US, where a loophole to the safety means that people eat liver-exploding levels of "natural", "pre-existing" things apparently often 
	https://elemental.medium.com/i-made-the-u-s-dietary-supplement-law-i-think-it-needs-to-be-rewritten-d9b06f8250ef 
-->
{%  include pills/foots.html %}

## See also

* <a href="/cornaro">Metabolism is violent</a>
* <a href="/experi">Log of self-experiments</a>
* <a href="/stims">Stimulant tolerance, or, the tears of things</a>
