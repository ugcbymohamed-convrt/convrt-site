---
title: "How to Record a Software Demo for a Procurement Evaluation"
excerpt: "A practical guide to recording procurement-ready software demonstrations, with a requirement-to-evidence matrix, timed workflow and submission checklist."
category: SaaS Video Marketing
status: published
author: CONVRT Studio
authorType: organization
publishedAt: 2026-12-30
translationGroup: software-demo-procurement-evaluation
image: /blog/software-demo-procurement-evaluation/software-demo-procurement-evaluation.webp
imageAlt: "Woman reading a document at a desk beside a laptop and notebook."
ogImage: /blog/software-demo-procurement-evaluation/software-demo-procurement-evaluation-og.webp
related: [saas-demo-video-maintenance-patch-or-reshoot, saas-sales-enablement-videos, saas-screen-recording-demo-environment]
seoTitle: "Software Demo for a Procurement Evaluation | CONVRT Studio"
metaDescription: "Record a software demo that maps to buyer requirements, shows verifiable workflows and exceptions, and passes the evaluator's file and access checks."
---

When a procurement team asks for a recorded software demonstration, the most useful video is one that allows an evaluator to locate the evidence for each requested capability. Start with the evaluation instructions, map every requirement to a visible action and result, and then record in a controlled environment with suitable test data. Follow the buyer's format, timing, access and naming instructions before deciding on the creative treatment.

A polished product overview can be helpful in a sales conversation. It may be less useful when the evaluator needs to establish whether a restricted user can submit a request, whether a reviewer can return it with a reason, and whether the same request can be corrected and approved. Showing a dashboard while describing those features leaves the evaluator to infer how the system behaves.

The production goal is traceability: an evaluator should know which requirement is being demonstrated, what the recording actually establishes and where to find that evidence again. This guide focuses on that production task, rather than legal advice about running or responding to a procurement process.

## Start with the buyer's requested demonstration format

There is no universal duration or delivery format for procurement videos. Even requests involving similar software can call for fundamentally different recordings. Confirm the current invitation, attachments, amendments and clarification responses before writing the script. Two documented buyer examples illustrate why.

A [30 July 2026 NHS England notice on Sell2Wales](https://www.sell2wales.gov.wales/search/show/search_view.aspx?ID=JUL642468&catID=) describes a supplier registry for ambient voice technology in health and care. Its video instructions call for individual downloadable MP4s, each limited to three minutes, using anonymised data. Suppliers must identify the capability and requirement reference and keep the buyer resource library supplied with current recordings. This is a specific registry exercise: it is not itself a procurement mechanism or an award, and participation does not give suppliers an advantage in subsequent procurement.

A separate [6 July 2026 Indiana Housing and Community Development Authority request for proposals](https://www.in.gov/ihcda/files/PN-26-28-Final-Grant-Management-Software-RFP-IHCDA-2026.pdf#page=7) for grant management software asked for a secure link to a recording of up to ten minutes. Page 7, item 10, specifies a reimbursement workflow that includes submission, review, rejection and notification, then resubmission through approval. Page 6 also describes scored live demonstrations for selected vendors. This historical US example is not a UK rule or evidence that a particular supplier won.

The first example calls for discrete capability evidence that can be filed and retrieved separately. The second requires a coherent sequence across a single business process. A production brief that assumes either structure before reading the instructions risks delivering the wrong evidence.

| Requested format | Production approach | Check before export |
|---|---|---|
| Separate capability clips | Give every clip its own context, action and observable result | Exact requirement reference, per-clip duration and downloadability |
| One recorded workflow | Maintain the identity and state of the same record as roles change | Required sequence, exceptions, total runtime and secure access |
| Recorded material plus live evaluation | Use matching scenarios and environment assumptions; rehearse live questions | Which evidence belongs in each stage and whether supporting files are allowed |

Do not submit an extra highlights reel, an alternative file format or additional links unless permitted. Ask the designated procurement contact through the approved clarification channel if the requirements are ambiguous. A production team should not improvise submission rules.

## Convert the requirements into a recording evidence matrix

The UK government's [Sourcing Playbook](https://www.gov.uk/government/publications/the-sourcing-and-consultancy-playbooks/the-sourcing-playbook-html), updated 5 November 2026, describes buyer-side evaluation against published award criteria, including relevant quality criteria. It also discusses planning for mobilisation. It does not prescribe a universal video format. For a supplier, the practical lesson is to build the recording around the actual evaluation criteria rather than a list of features the marketing team wants to promote.

Create one row for each requirement before the screen recording session. Assign an owner to verify the functionality and another person, where possible, to check that the resulting video communicates it. Record any unmet or unclear requirement honestly rather than editing around it.

### A worked evidence matrix

The following is a fictional example for a request-management product. The IDs, release, environment, timings and filenames are illustrative; they are not taken from either published buyer example. Assume the buyer permits a single workflow video and a supporting index.

| Requirement ID | Scenario | Role and starting data | On-screen evidence and timestamp/file | Verified release/environment | Access check | Owner |
|---|---|---|---|---|---|---|
| R-01 | Submit request | Requester; test record T-204 | Request becomes submitted; 00:35–01:20, R-workflow-v1.mp4 | Example release 4.2 / test tenant | Playback checked by test evaluator | Product lead |
| R-02 | Review request | Reviewer; T-204 submitted | Details open and review action visible; 01:20–02:10, same file | Example release 4.2 / test tenant | Same file; timestamp checked | Solutions lead |
| R-03 | Return incomplete request | Reviewer; T-204 under review | Reason saved and requester notification displayed; 02:10–03:20, same file | Example release 4.2 / test tenant | Notification readable at normal size | QA lead |
| R-04 | Correct and approve | Requester then reviewer; T-204 returned | Correction, resubmission and approved status; 03:20–05:10, same file | Example release 4.2 / test tenant | Both role transitions visible | Product lead |
| R-05 | Show activity history | Reviewer; T-204 approved | Sequence of recorded actions displayed; 05:10–05:45, same file | Example release 4.2 / test tenant | History readable; no sensitive data | QA lead |

In a real matrix, the verified release column should contain a release or build confirmed by your technical team, not a marketing version label. Access checks should remain pending until someone actually performs them. Keep buyer-facing indexes within the allowed submission format; the detailed matrix may be an internal production document only.

The matrix prevents a common editing mistake: removing a short state transition because it feels repetitive. If the change from returned to resubmitted is itself required evidence, preserve it even if it is less visually exciting than an animated overview.

## Prepare a demo environment that supports honest evidence

Before filming, agree the software version, enabled configuration, account permissions, test records and reset procedure. A dedicated tenant with synthetic data is usually a sensible production choice when permitted. Test every required scenario in that tenant before recording. Where the buyer mandates a particular dataset or environment, follow that instruction and confirm permission to use it.

Use fictional names, addresses, identifiers and transactions unless authorised data is explicitly required and appropriate safeguards have been agreed. Do not copy real customer records into a demonstration merely because a production editor could blur them later. Review notifications, browser tabs, file names, URLs, logs and the audio track as well as the main interface for unintended disclosure. For more detailed recording preparation, see the guide to [setting up a SaaS demo environment](https://www.convrt.studio/blog/saas-screen-recording-demo-environment).

Distinguish features available in the demonstrated release from simulated integrations, prototypes, optional modules and planned functionality. A mock notification may demonstrate the intended journey but cannot establish that an actual notification service works. Label simulations at the point they appear and explain what further verification is needed. A screen recording alone cannot establish security compliance, production capacity, uptime or a contractual commitment.

### Build a reset plan

For each scenario, document its starting state and the steps necessary to return to it. If a failed recording has already created a request, restarting with a different record could confuse the evidence. Reset the original test record when possible, or disclose the change if the scenario requires another record.

Give every role an appropriate test account. Avoid recording credentials or one-time access codes. Rehearse handoffs between requester and reviewer accounts and verify that the displayed account has the intended permissions. If role restrictions are a buyer requirement, do not demonstrate them through an unrestricted administrator account.

## Record a complete workflow, including the requested exception

Here is a six-minute illustrative production outline based on the fictional matrix above. It is not a recommended duration for every evaluation. If the buyer imposes a shorter limit, redesign the outline around that limit and seek clarification where evidence cannot fit.

| Time | Picture and narration plan |
|---|---|
| 00:00–00:35 | State R-01 to R-05, the example release, synthetic data and starting role. Show T-204 and explain the scenario. |
| 00:35–01:20 | Complete submission; pause on the resulting status and identifier. |
| 01:20–02:10 | Switch to the reviewer account, open the same request and show the review action. |
| 02:10–03:20 | Return the request with a reason; show the saved reason and the resulting notification. |
| 03:20–05:10 | Switch back, correct the missing information, resubmit, then approve as reviewer. |
| 05:10–05:45 | Open the activity history, identify the relevant entries and show the final state. |
| 05:45–06:00 | Confirm the evidence shown and state any limitations or additional checks needed. |

Use narration to orient the evaluator to the visible action. For instance: “Request T-204 is now returned. The reason is visible in the requester's account. I will correct the missing field before resubmitting.” This is illustrative script wording, not a claim about a real product. A reviewer can locate the action and understand what changed without guessing why a screen appeared.

Where separate clips are requested, use a short introduction in each file to establish the role, data and requirement. Do not split one continuous recording into arbitrary three-minute chunks and assume that each clip independently demonstrates its capability.

## Edit for legibility and continuity, not for artificial proof

Capture at a resolution that makes form labels, validation messages and record IDs readable in the delivered file. Frame the area of interest without obscuring controls or the state that establishes the result. Test the actual export, rather than judging the editing preview alone. Keep zooming deliberate and cursor movement understandable.

Remove unnecessary waiting and repeated navigation only when permitted and when the cut does not conceal evidence. If a process has been accelerated or a waiting period removed, indicate that edit where it could affect interpretation. Never join two unrelated screens to suggest that an action produced an outcome it did not produce. If the evaluator needs to assess elapsed time or uninterrupted operation, retain the relevant continuous recording.

Plan accessible media from the script stage. The [W3C Web Accessibility Initiative guide](https://www.w3.org/WAI/media/av/) explains the roles of captions, transcripts and descriptions of visual information. In practice, provide accurate synchronised captions where allowed, narrate meaningful visual changes and prepare an accessible transcript if the buyer accepts it. Check the buyer's accessibility and player requirements rather than assuming these steps alone establish compliance.

## Test the delivered file as an evaluator would receive it

The final check should use the exported file, the actual link and a permitted test account with access comparable to that of the evaluator. A link that plays while you are signed into the hosting service may fail for an external recipient. Do not use unrestricted public access to solve a problem with confidential bid material; configure the approved access mechanism instead.

| Submission check | Evidence to record internally |
|---|---|
| File identity and format | Exact name, revision, runtime and required file type |
| Access and download | Test recipient, date, permission settings, playback and download outcome where required |
| Requirement coverage | Matrix row checked against actual file and timecode |
| Content quality | Readable screen, correct audio/captions, truthful role and state changes |
| Confidentiality | Confirmed review of exported image, audio and visible metadata |
| Version control | Technical sign-off, retained master and approved submitted revision |

Check any link expiry against the buyer's evaluation period. If an updated file is permitted, follow the buyer's replacement process, preserve the original submitted revision and update the index. Do not silently overwrite evidence during evaluation. The [guide to patching or reshooting a SaaS demo](https://www.convrt.studio/blog/saas-demo-video-maintenance-patch-or-reshoot) can help plan a future revision, but the buyer's submission rules determine whether that revision may be supplied.

## What should you give a production partner?

Supply the current demonstration instructions, allowed submission format, required scenarios, test environment access, evidence matrix, technical owner and internal approval deadline. Identify which assets may leave your organisation and who will approve the final recording. Agree whether you need separate files, a single workflow, captions, a transcript or support for a live evaluation.

For broader buyer-stage content, [SaaS sales enablement videos](https://www.convrt.studio/blog/saas-sales-enablement-videos) can serve a different purpose. A procurement evaluation recording should have its own acceptance criteria: every requested capability must be traceable to accurate evidence, any gaps must be disclosed, and each required delivery check must be complete.

If you are preparing a formal software demonstration and need help turning a verified requirement matrix into a clear, legible recording, explore [SaaS video production at CONVRT Studio](https://www.convrt.studio/saas-video-production). Bring the buyer's instructions and a technical owner to the brief so that the production can be planned around the actual evidence required. A well-produced video cannot guarantee an award or replace other documentation the buyer requests.
