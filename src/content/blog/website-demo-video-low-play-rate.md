---
title: "Your Website Visitors Aren't Playing the Demo. Should You Refilm It?"
excerpt: "Find out whether visitors can see your SaaS demo, choose to watch it and understand its opening before spending money on a replacement."
category: SaaS Video Marketing
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-28
translationGroup: website-demo-video-low-play-rate
image: /blog/website-demo-video-low-play-rate/website-demo-video-low-play-rate.webp
imageAlt: "A hand pointing at colourful bar and line graphs on a tablet screen"
ogImage: /blog/website-demo-video-low-play-rate/website-demo-video-low-play-rate-og.webp
related: [saas-homepage-video-vs-interactive-demo, saas-product-demo-video-script, saas-demo-video-maintenance-patch-or-reshoot]
seoTitle: "Low Demo Video Play Rate: Should You Refilm? | CONVRT Studio"
metaDescription: "Diagnose low website demo video play rate with visibility, playback and retention metrics. Test two poster frames before commissioning a new film."
---

Your marketing team has spent weeks producing a two-minute software demo. The video is on the homepage, but the analytics show very few plays. Sales wants a shorter film. The founder wants a new presenter. The web team thinks the player should move above the fold.

Before booking another shoot, separate three different problems: visitors who never encounter a usable player, visitors who see it but decide not to watch, and visitors who start watching but leave before the product proves its value. Each calls for a different intervention. A new presenter cannot fix a player that fails to load on mobile, and a new thumbnail cannot repair an inaccurate demonstration.

Start with the existing film, instrument the journey to playback and test the smallest relevant change. Commission a recut or reshoot when the evidence points to the content itself, rather than its presentation.

## Measure the opportunity to watch, not just plays

A website demo has several distinct opportunities to lose an interested visitor. The page has to load; the player has to become visible and usable; the visitor has to decide to play; the opening has to explain why it is worth continuing. Finally, the page has to offer an appropriate next step. A single percentage cannot diagnose all those stages.

Video hosts have their own definitions. For example, [Wistia's analytics documentation](https://support.wistia.com/en/articles/8215868-analytics-troubleshooting) distinguishes media loads, total plays and unique plays, and uses unique plays for play rate. A media load need not mean somebody actually looked at a player. Its reporting definitions and filtering may also differ from your website analytics. Do not divide raw playback events, including replays, by unique page visitors and call that a comparable play rate.

For this diagnostic, define a session-based funnel of your own. Choose eligible sessions on the page carrying the demo and use the same video identifier, date range and consent-eligible population for all four stages. Count each qualifying stage at most once per session, in order. Decide before collecting data what makes a player visible, such as at least half the player being in the viewport for one continuous second. That is a proposed measurement rule, not an industry standard or proof of attention. Check player readiness separately; exposure to an empty placeholder is not a useful opportunity to play.

| Stage | Proposed diagnostic metric | What it tells you |
|---|---|---|
| Eligible page visit | Sessions with the assigned page and video version | Opportunity to encounter the experience |
| Visible, usable player | Qualifying exposed sessions / eligible sessions | Whether presentation gives visitors a chance to watch |
| Deliberate start | Exposed sessions with a user-initiated start / exposed sessions | Whether the invitation earns a play |
| Early progress | Starting sessions reaching the chosen proof moment / starting sessions | Whether the opening carries viewers into the demonstration |
| Business action | Qualified next steps / all eligible assigned sessions | Whether the whole page experience supports the buyer journey |

Use a separately named metric for starts per exposed session rather than treating it as the host's play rate. A site with autoplay needs a different definition of intent: playback beginning automatically does not establish a deliberate decision to watch. For the experiment below, use click-to-play in both arms. Exclude test traffic and report measurement loss; do not treat sessions unavailable because of consent or blockers as confirmed non-viewers.

If you rely on GA4, check your implementation before interpreting a dashboard. [Google's enhanced measurement documentation](https://support.google.com/analytics/answer/9216061?hl=en) specifies automatic video events for YouTube embeds with JavaScript API support. It does not promise that arbitrary self-hosted or third-party players will emit those events. A separate integration may be necessary. Confirm with a test session that your events fire once, carry the intended asset identifier and exclude personal data. A video milestone event also does not necessarily mean every preceding second was watched, especially if seeking is allowed.

## Three patterns that require different fixes

The following numbers are fictional and deliberately simplified. Each row represents a different site with 1,000 measurable eligible sessions. Counts are deduplicated and nested in the order described above. The proof moment is a selected early timestamp within the same demo. The values illustrate diagnosis, not expected rates or external benchmarks.

| Pattern | Exposed sessions | Deliberate starts | Reach proof moment | Exposure rate | Start rate among exposed | Proof reach among starters |
|---|---:|---:|---:|---:|---:|---:|
| A: Few see the player | 250 | 100 | 75 | 25% | 40% | 75% |
| B: Few choose to play | 800 | 100 | 75 | 80% | 12.5% | 75% |
| C: Early abandonment | 800 | 320 | 80 | 80% | 40% | 25% |

Patterns A and B have identical start totals. Yet A warrants investigation of page layout and loading; B warrants a test of the invitation. In C, the larger number of starts masks an opening that may be losing people before they see the important task. None establishes a cause on its own. Look at acquisition source, device, page intent and buyer role before deciding the next step. A returning customer visiting a login link may have no reason to watch a sales demo.

### Pattern A: Check the player before the production

On a real phone, open the page with a typical mobile connection and follow the route from the ad or search result. Does the video appear after the content the visitor came for? Is the play button visible, keyboard-operable and clearly labelled? Does tapping it reliably begin playback? Does a consent state change whether the embed works? Can somebody still understand the page and take the next step without watching?

[Web.dev's video performance guidance](https://web.dev/learn/performance/video-performance) explains how poster images, preload settings and embedded players affect loading. Its recommendations depend on page context: prioritising an image can also compete with more important resources, and browsers may not honour every preload hint. Ask the web team to test actual performance and player readiness; do not apply a blanket lazy-loading rule to a prominent homepage video.

If visitors rarely reach the player, test placement with the film unchanged. Keep the important text and conversion action accessible. Where the product page needs a different format altogether, use the [video-versus-interactive-demo decision guide](https://www.convrt.studio/blog/saas-homepage-video-vs-interactive-demo) rather than assuming a filmed demonstration must occupy the hero.

## Test two poster frames with exactly the same video

Suppose a fictional reporting SaaS has a 90-second demo showing a finance manager how to turn a spreadsheet export into a monthly summary. The existing poster shows a presenter at a desk. The alternative shows the finished report in the actual demo interface, at a readable scale. Both are still images from approved material. Neither makes a claim that the film cannot substantiate.

Do not change the video opening yet. The question is whether the still image makes the existing demonstration more relevant to the intended visitor. A thumbnail that promises a different task would make the experiment misleading.

| Element | Version A | Version B |
|---|---|---|
| Poster | Presenter holding the fictional report | Close-up of the completed fictional report |
| Underlying film and sound | Same 90-second master | Same 90-second master |
| Player placement and controls | Same | Same |
| Poster aspect, resolution and loading treatment | Matched | Matched |
| Surrounding headline, CTA and offer | Unchanged | Unchanged |
| Assignment | Random allocation | Random allocation |
| Primary metric | Deliberate starts per exposed session | Same definition |
| Guardrails | Exposure, early progress and qualified actions per assigned session | Same definitions |

Use the same play-button treatment and accessible name, not a larger button on one image. Match image file sizes as closely as practical so a faster-loading poster does not masquerade as a creative preference. Confirm that small screens do not crop out the report's important labels. In a separate experiment you can test the play-button wording, duration label or placement. Changing all of them together may tell you whether the package is better, but not which part did the work.

[Wistia's A/B testing guide, dated 2 October 2026](https://support.wistia.com/en/articles/8215131-a-b-testing), documents randomised embed comparison on eligible paid plans and describes both playback and engagement reporting. It also notes that assignment can involve a cookie. This is an example of a host-supported method, not evidence that one poster style beats another. Your team should check account access, measurement implementation and consent requirements before running any experiment.

### An illustrative decision, not a universal target

Assume 500 measured assigned sessions per arm, with 400 exposed sessions in each. A generates 80 deliberate starts and B generates 120. That is 20% versus 30% among exposed sessions, a ten-percentage-point difference. If 60% of starters in A and 35% in B reach the proof moment, the resulting counts are 48 and 42. A has 9.6% of assigned sessions reaching proof; B has 8.4%. More starts did not produce more proof reach in this example.

| Metric | A | B |
|---|---:|---:|
| Assigned measurable sessions | 500 | 500 |
| Exposed sessions | 400 | 400 |
| Starts | 80 | 120 |
| Starts / exposed | 20% | 30% |
| Reach proof / starts | 60% | 35% |
| Reach proof / assigned | 9.6% | 8.4% |
| Qualified actions (fictional) | 12 | 11 |
| Qualified actions / assigned | 2.4% | 2.2% |

These are arithmetic examples, not experiment results. They cannot establish statistical significance. The conditional rates also compare self-selected starters; a new poster may attract a different mix of viewers even under random assignment. The assigned-session metrics are therefore essential for judging the whole treatment. Define your minimum worthwhile improvement, experiment duration, assignment unit and analysis method beforehand. If assignment persists by visitor, analyse uncertainty at visitor level rather than treating repeat sessions as independent observations. Allow sufficient data for the main outcome; do not stop the moment a favourable percentage appears. For sparse qualified leads, use buyer feedback and treat small count differences as uncertain.

## When a recut or reshoot is justified

If the player works, the invitation is accurate and relevant people choose to watch, examine the first moments of the film. Find the timestamp at which the buyer sees a recognisable task and its outcome. Is that moment arriving after an animated introduction, a lengthy company history or an unnecessary menu tour? Compare the actual opening with the promise outside the player.

Imagine the reporting demo starts with a 12-second animated introduction, then spends another 15 seconds describing the company. The first useful screen appears at second 27. A potential recut could begin with an approved result, establish the task and show the steps in order, while keeping the original narration where it still fits. Refer to the [SaaS demo script framework](https://www.convrt.studio/blog/saas-product-demo-video-script) for a more detailed structure. Verify the new opening on a real product build and ensure that it still sets accurate expectations.

| Finding | Smallest reasonable production action |
|---|---|
| Player seldom seen or usable | Fix layout or delivery; keep video |
| Poster fails to convey the real task | Test another approved still; keep video |
| Opening delays the proof | Recut using accurate existing shots |
| One screen or spoken claim is outdated | Replace the affected module where possible |
| The film demonstrates the wrong workflow or cannot show the current product accurately | Scope a new capture or reshoot |

A small screen change may be patchable; a changed interaction or unsupported claim may require a bigger revision. Use the [patch-versus-reshoot guide](https://www.convrt.studio/blog/saas-demo-video-maintenance-patch-or-reshoot) to scope the affected material. An edit that simply hides the missing step is not a fix. If a security-sensitive product cannot be recorded with representative data, create an approved demo environment first.

## A brief to send before approving new production

Give your marketing, web and product teams one shared page: video version, audience, destination, observed exposure and play metrics, timestamp of the first meaningful result, segments affected, recording of the player working on mobile, and a proposed experiment. Document the footage and audio rights, editable source files available under your contract and who can approve the product claims. Use synthetic data for any screenshot shared with a production partner.

Ask for a separate estimate for presentation changes, a short opening edit and a new recording. Assign an owner to each and specify which metric must improve enough to justify the next step. Keep the original video available for a controlled comparison. If traffic is too low, have several representative buyers attempt to find and watch the demo and explain what they expected; treat their observations as qualitative clues rather than a measured lift.

The objective is to help qualified buyers understand your product and take an appropriate next step, not simply to make the video counter rise. If the evidence points to the film, bring that diagnosis and the approved workflow to [CONVRT Studio's SaaS video production](https://www.convrt.studio/saas-video-production) discussion so the scope addresses the actual bottleneck.
