---
title: "Which Support Questions Deserve a Video Tutorial?"
excerpt: "Choose the questions worth filming after onboarding, and keep simpler or rapidly changing answers in searchable text. A worked support backlog shows how to allocate production."
category: SaaS Video Marketing
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-28
translationGroup: support-question-video-tutorial-prioritisation
image: /blog/support-question-video-tutorial-prioritisation/support-question-video-tutorial-prioritisation.webp
imageAlt: "Two people wearing headsets in front of laptops"
ogImage: /blog/support-question-video-tutorial-prioritisation/support-question-video-tutorial-prioritisation-og.webp
related: [saas-onboarding-videos, saas-demo-video-maintenance-patch-or-reshoot, saas-product-demo-video-script]
seoTitle: "Which Support Questions Need Video Tutorials? | CONVRT Studio"
metaDescription: "Prioritise SaaS support videos by ticket frequency, visual complexity and update cost. Use a practical scoring worksheet and a task-based brief."
---

A customer success team has enough budget for three short software tutorials. The support inbox contains hundreds of questions, ranging from forgotten passwords to failed data imports. Should the team simply film the three questions that appear most often?

Frequency matters, but it does not determine the right format. A common question with a one-sentence answer is usually better served by searchable text. A moderately frequent question that requires users to understand a moving interface, a sequence of actions or a visible confirmation may deserve a video. A question caused by a product defect may deserve an engineering ticket before any production budget is spent.

The best support video backlog combines demand, the visual value of a demonstration, the cost of keeping it accurate and the consequences of getting the answer wrong. Here is a practical way to make that decision using your own support data.

## Start with the problem behind the support ticket

After onboarding, customers may return to your help centre because they need to complete an occasional task, recover from an error or use a feature they have never tried. The audience differs from the people watching a first-run welcome film. The user already has a specific problem and may need the answer while working in the software. If your immediate objective is new-user activation, begin with a separate [onboarding video plan](https://www.convrt.studio/blog/saas-onboarding-videos).

Export a fixed period of support cases, such as the most recent full month. Group them by the underlying task and cause rather than the title of the ticket. A question labelled 'report problem' may cover several issues: the user cannot locate a filter, lacks permission, or has encountered a genuine service error. Filming one answer for all three could make support worse.

For each group record the number of cases, distinct affected accounts where available, whether the same user contacted support again about the issue, the relevant product version and plan, and what actually resolved the problem. Remove duplicates and separate incident spikes from ordinary demand. Include important questions with few tickets if the consequences of a failed task are substantial.

The Consortium for Service Innovation's [KCS v6 Solve Loop](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/030?trk=article-ssr-frontend-pulse_little-text-block) describes capturing knowledge during support interactions, finding existing answers and improving them when reused. Its [Knowledge Domain Analysis guidance](https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide/030/040/010/060) connects patterns of knowledge use with gaps in documentation and underlying problems that can be removed. This is a service-management methodology, not a controlled study demonstrating that support videos reduce tickets. The application here is straightforward: investigate the cause and the existing answer before choosing a production format.

A large ticket cluster may mean that a good written answer is difficult to find. Make the article discoverable under the customer's actual search terms before spending money on filming it. If people contact support because the software's error message is misleading, give the product team that evidence too. A tutorial can be a temporary aid for a genuine recoverable workflow; it should not disguise the defect.

## Choose the answer format before you choose a production format

The support answer is the asset that matters. A video, screenshot or text page is a way to deliver it. Choose the simplest format that allows a user to resolve the problem without unnecessary waiting, ambiguity or risk.

| Format | Best suited to | Example in a fictional reporting tool | Maintenance implication |
|---|---|---|---|
| Searchable text | A rule, definition, short path or prerequisite | Which roles can export a report? | Update the affected sentence or table |
| Text with annotated screenshots | A static control that is difficult to locate | Where is the date-range selector? | Replace the changed image and check the text |
| Short screen-recorded clip plus written steps | A moving interaction, sequence or visible state change | Map columns during a CSV import | Update the relevant screen and narration if changed |
| Longer guided walkthrough | A connected task with multiple meaningful decisions | Configure a recurring report with permissions and delivery checks | Maintain distinct chapters or modules |
| Product or support intervention | A bug, ambiguous permission state, security issue or account-specific investigation | A customer receives an unexpected access denial | Fix the cause or route to authorised support |

A video is particularly useful when time and motion carry information. A still image can show where a control is; a clip can show the order in which inputs change, what feedback appears and how the final state differs from the starting state. Conversely, if the customer only needs a permitted file type or a keyboard shortcut, forcing them through a clip adds work.

Do not make the clip the only answer. [W3C guidance on captions](https://www.w3.org/WAI/media/av/captions/) and [transcripts](https://www.w3.org/WAI/media/av/transcripts/) explains how different users access audiovisual information. Plan for accurate captions, clear spoken descriptions of meaningful visual changes and an accessible written alternative. The applicable accessibility requirements depend on the kind of media and context; adding a transcript alone is not a claim of full compliance.

## Use a demand, visual value and maintenance worksheet

The following scoring system is a proposed prioritisation aid for production buyers, not an industry standard. Set thresholds based on your own ticket volumes and staff capacity. Score only questions with a verified answer and a representative workflow. Do not rank an unverified procedure into the filming queue simply because the arithmetic looks attractive.

| Factor | 1 | 2 | 3 |
|---|---|---|---|
| Demand D, example monthly case counts | Fewer than 15 | 15 to 39 | 40 or more |
| Visual value V | Text conveys the answer fully | A still image helps | Timing, motion or sequence is important |
| Update burden U | Stable workflow, one version | Some likely label or screen changes | Frequent redesigns or many divergent versions |

For eligible candidates, calculate priority = D + 2V - U. Weighting visual value twice is an explicit choice: we want to spend a video budget on problems that particularly benefit from a demonstration. If your own data or objectives favour a different weighting, change it before ranking the backlog and document why. The highest possible score is 8 and the lowest is 0. No particular score guarantees that a video is worthwhile.

Apply hard gates first. If the task is unsafe to demonstrate, contains private information, depends on a support-only permission or has no confirmed resolution, stop and obtain the appropriate product or security review. A recurring product fault belongs in the defect process. Where a temporary workaround is authorised, label the affected versions, give the workaround an expiry or review date and make the support escalation route explicit. Questions answerable fully in text stay in text even if demand is high.

Here is a fictional backlog for an established reporting SaaS. Counts represent deduplicated cases in one month; they are invented solely to demonstrate the decision process.

| Question | Cases | D | V | U | Score | Recommended first action |
|---|---:|---:|---:|---:|---:|---|
| Which role can download reports? | 76 | 3 | 1 | 1 | 4 | Searchable permission table; no filming |
| How do I map CSV columns before importing? | 48 | 3 | 3 | 1 | 8 | Short clip with exact mapping and preview |
| How do I locate a date filter? | 34 | 2 | 2 | 2 | 4 | Annotated image and text |
| How do I schedule a monthly report? | 31 | 2 | 3 | 2 | 6 | Modular clip, with prerequisite text |
| How do I recover from a known duplicate-row warning? | 19 | 2 | 3 | 1 | 7 | Short clip demonstrating the verified safe correction |
| Where is the redesigned dashboard menu? | 50 | 3 | 2 | 3 | 4 | Temporary screenshot; revisit after release |
| Why does a report fail during a service incident? | 63 | 3 | - | - | - | Incident response; no scored production item |

The three initial video candidates are column mapping, the verified duplicate-row correction and recurring report scheduling. The permission question has more demand than any of them, but the written table is a better first answer. The dashboard-menu item is a poor candidate for expensive narration or a presenter while the interface is changing frequently.

Notice that a high score establishes order, not an automatic production decision. For the duplicate-row question, a support specialist must verify the safe recovery path. If users could overwrite records or remove needed data, the public tutorial must not proceed without an approved reversible workflow or a clear route to human support. Do not create a real risky scenario to make a demonstration more dramatic.

## Estimate the cost of maintaining the answer, not only filming it

Suppose the three clips are initially estimated to take eight, four and six internal staff hours respectively, including script review, capture, captions and final testing. Over the next year, the team anticipates one two-hour update for column mapping, one one-hour update for duplicate-row recovery and three two-hour updates for scheduling. These are illustrative planning assumptions, not CONVRT Studio rates or forecast product changes.

| Module | Initial effort | Expected update effort | Illustrative first-year total |
|---|---:|---:|---:|
| Column mapping | 8 hours | 2 hours | 10 hours |
| Duplicate-row warning | 4 hours | 1 hour | 5 hours |
| Recurring report | 6 hours | 6 hours | 12 hours |
| Total | 18 hours | 9 hours | 27 hours |

If scheduling changes across five language or plan variants, the team should model the affected versions separately. A common master may help, but localisation still needs screen, terminology and product QA. A stable screenshot embedded in a short text guide may be much cheaper to update than a scene with a presenter describing the exact current screen.

When estimating a paid production engagement, ask which editable assets and replacement captures are included, which are separately charged and who approves future changes. Keep narration independent of changeable interface labels where doing so does not undermine clarity. The [patch-versus-reshoot guide](https://www.convrt.studio/blog/saas-demo-video-maintenance-patch-or-reshoot) explains how to approach an affected module rather than automatically replacing an entire film.

## Turn the highest-priority ticket into a production brief

For the fictional CSV mapping question, the user's problem is not 'learn imports'. They already have a file and need to understand which columns match the required destination fields before committing an import. The proof of success is a correct preview, not a montage of attractive dashboard screens.

| Suggested segment | What to capture | What the viewer learns |
|---|---|---|
| 0–6 seconds | Show the fictional example file and the intended preview | The exact task and outcome |
| 6–18 seconds | Open the mapping screen with the representative user role | Where to start and which permissions are required |
| 18–35 seconds | Map two named fictional columns, highlight feedback | The sequence and visible confirmation |
| 35–48 seconds | Show the preview with a deliberate unmatched column | How to identify the mismatch without committing bad data |
| 48–60 seconds | Resolve it in the test account and show the approved next step | How to know the mapping is ready for review |

The durations are planning estimates, not a rule. The product owner must approve the actual workflow and verify that the preview behaves as shown. Use a fictional or approved sample file with no real customer data, and avoid capturing notifications, account tokens or private URLs. Do not simulate a successful import and present it as a live outcome. If the demo ends at preview, tell the viewer that clearly.

Keep the visible steps readable at the resolution customers will actually use. Record clean full-size screen footage, not a screenshot of a compressed video call. Narration should state the relevant field names, action and expected feedback. Add a written path and accessible caption file; the clip can then sit within the relevant existing help article rather than creating a second contradictory answer. For the full recording and script process, see the [product demo script framework](https://www.convrt.studio/blog/saas-product-demo-video-script).

Before approval, ask a support specialist to confirm every step, a representative user to complete the task without help, and a product owner to name the release and changes that would invalidate the clip. Add the source footage, caption file and review date to the handoff if included in the agreed scope. Keep a single authoritative answer for the task, with linked variants only where needed.

## Measure whether the answer actually helps

Video plays may tell you whether people use the clip, but not whether their problem was resolved. Select an outcome for each tutorial: for example, reaching the correct preview and completing the verified import, or configuring the intended schedule. Choose a follow-up measure such as repeated contacts for the same issue within a defined period. Track escalation and failed attempts as guardrails so a reduction in tickets does not hide frustrated customers giving up.

Imagine 600 distinct active accounts eligible to perform the import during a baseline month and 600 during a subsequent comparable month. Suppose 48 and 36 accounts respectively open a case about the same mapped issue. That is 8% versus 6% of eligible accounts. This is an illustrative calculation, not a measured improvement. Product changes, account mix, seasonality and support routing may explain the difference. Ticket counts and affected-account counts must not be mixed; repeated contacts require a separate metric.

If you have the ability to assign eligible users to comparable help experiences, test an existing text-and-image answer against that same answer with the clip added. Preserve all necessary support access and do not withhold essential instructions. Measure successful task completion and repeat contacts among assigned eligible users or accounts, not only people who voluntarily played the film. Where random assignment is not feasible, compare similar cohorts with stable release context and report the uncertainty. Review actual support feedback as well as quantitative outcomes.

A useful video backlog remains small enough to maintain. Revisit the top questions after product changes and retire clips that no longer represent the actual workflow. If you have a verified set of tasks that genuinely needs moving demonstrations, bring the ticket worksheet, approved answers and release ownership to a [CONVRT Studio SaaS video production](https://www.convrt.studio/saas-video-production) discussion. Confirm the scope of support tutorials and maintenance in the individual agreement rather than assuming every support format is included.
