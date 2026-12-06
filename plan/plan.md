# Portfolio improvement plan

The portfolio should let a recruiter understand Naman’s strengths in 30 seconds, give an engineering manager enough detail to assess his decisions, and reward visitors who stay to explore. Keep the 3D character, charcoal and plum background, blush accents, and expressive typography. Give the role, results, links, and controls more visual weight than the background motion.

The current portfolio is a React and TypeScript single-page site built with Vite, Sass modules, GSAP, and React Three Fiber. GitHub Pages serves the static site. The career assistant calls a separately deployed FastAPI backend. Work proceeds on `portfolio-improvements`, with a reviewable change and acceptance checks at the end of each phase.

| Phase | Result | Status |
| --- | --- | --- |
| 01 | Playable 3D companion that’s safe to leave running while browsing | Prototype builds. Browser verification and richer behavior remain open. |
| 02 | Faster introduction and clearly visible featured projects | Planned |
| 03 | Shareable case studies with evidence and engineering decisions | Planned |
| 04 | An integrated career assistant that connects answers to the site | Planned |
| 05 | Easier-to-scan experience, skills and contact, followed by a release review | Planned |

## Phase 01 — Playable 3D companion

**What.** Turn the original 3D portrait into an optional page companion. The current prototype launches a smaller version from **Meet Mini Naman**. It can idle, walk, wave, be picked up and thrown, land, and pause, resume, recall or hide. The next work is to verify those interactions and then connect the hero to the companion and add a small set of page-aware behaviors.

**Why.** The hero character already makes the site recognizable. Letting visitors play with that same character gives the animation a purpose beyond the opening scene. Keeping activation intentional gives visitors control and avoids loading a second visible 3D scene on every visit.

**How.**

1. **Verify and tune the prototype.** `src/features/companion/PortfolioCompanion.tsx` reuses the rig and motions from `src/components/PortraitStage.tsx`. Keep the interaction position independent of the camera and model pose. Check the visible model against its grab area, then tune page-edge bounds and launch velocity on mouse and touch. Trigger waves on a tap and reserve throws for an actual drag.
2. **Make the hero and companion feel connected.** Add an optional invitation near the hero. After activation from the hero, start the companion near the portrait before moving it toward its resting area. Use a simple entrance from the resting area when activation happens after scrolling. Use an immediate handoff for reduced motion. Verify the visual result before deciding whether to share the hero canvas or keep the existing opt-in companion canvas.
3. **Give the character rules for where it can go.** Start with the lower edge of the viewport and one explicitly marked ledge, such as the noninteractive top edge of a featured project card. Recalculate its position on scroll and resize. When a ledge moves away, return the companion to its safe resting area. Keep navigation, links, and the assistant launcher clear. Opening the assistant suspends the companion and restores it to a safe position on close.
4. **Add animation in order of value.** Inspect the existing GLB clips and procedural motions first. Tune fall and landing, then add sitting and one distinctive behavior such as coding or a rare wave. Add climbing after the ledge behavior is reliable. Use optional states for sleeping and other reactions based on what the rig supports. Measure the extra rendering cost before deciding whether mobile needs a simpler model or rendered sprites.

**Done when.** A visitor can launch, wave, drag, toss, recall and hide the companion on desktop and touch. Pointer cancellation, scroll and resize leave it recoverable. Controls work by keyboard, and reduced motion has no automatic roaming. The chat panel and portfolio links stay usable. The production build has already passed for the prototype. Visual and interaction checks are still open.

## Phase 02 — Hero, navigation and project discovery

**What.** Make the first screen show Naman’s role, focus and proof of impact. Make Work and Resume easy to reach. Present the strongest projects together so a visitor can see the range of work without waiting for a rotating project to appear.

**Why.** The current headline is broad and the animated intro takes several scrolls. The Work section rotates through 13 projects while showing one detail panel. Both features are memorable, but they make it easy for a visitor to miss the production systems and AI projects that matter most.

**How.**

1. In `HeroSection.tsx` and its Sass module, retain the name and portrait. Replace generic supporting copy with the current role, Java and Spring backend work, and applied AI. Put the verified **15–16 hours to 2–3 minutes** data-processing result near the introduction. Make **Explore work** the primary action, with **Resume** alongside it.
2. Shorten the animated story on small screens and add a visible way to skip to Work. Keep the milestones readable when motion is reduced. Verify the section jumps against the header and confirm that keyboard users can reach the destination in a sensible order.
3. In `WorkSection.tsx` and `data/projects.ts`, identify five featured projects. Start with enterprise procurement and compliance, backend performance, repository intelligence, conversational sprint planning and RCA, and the live career assistant. Give each card a plain-language purpose, Naman’s specific contribution, a result or concrete capability, and at most a few relevant stack tags. Only show actions that lead somewhere meaningful.
4. Present projects as comparable cards on desktop and a single column on mobile. Put older work in a secondary collection. If the collection needs filtering, start with **All**, **Backend & Systems**, **AI** and **Experiments**, using standard buttons with a clear selected state. If the carousel stays as a showcase, keep it separate from the only path to project details and expose previous, next and pause controls.

**Done when.** Role, project link and resume fit in a typical laptop viewport. A visitor can reach the projects directly and identify at least one backend project and one AI project from the initial list. Links and filters work with keyboard and touch. The hero and project list remain readable at a narrow viewport and with motion reduced.

## Phase 03 — Case studies and credible project evidence

**What.** Create three initial case studies for the enterprise workflow platform, backend performance work, and one enterprise AI initiative. Add a fourth for the career assistant when we have enough verified screenshots or evaluation evidence.

**Why.** Tech tags and headline metrics get attention. A case study helps an engineering manager understand what Naman owned, which decisions he made and how the result was measured. Public enterprise work can still show this depth with sanitized diagrams and examples.

**How.**

1. Extend the project data with stable slugs, short factual summaries and optional case-study content. Give each case study a direct link that survives refresh on GitHub Pages. Start with stable sections or explicitly supported static routes and test the deployed base path.
2. Use one structure throughout. Lead with the problem and outcome, then explain ownership, constraints, architecture, one or two meaningful decisions, and how the outcome was measured. Include reviewable visual evidence where it adds information. Use a simplified approval and audit flow for the enterprise platform, and before/after processing diagrams for performance work.
3. Keep the data-processing job that went from **15–16 hours to 2–3 minutes** separate from the export service that went from **25+ minutes to seconds**. If using repository-intelligence evaluation results, document what was compared, the metric definitions and any limitations. Where exact scope cannot be verified, describe the improvement qualitatively.
4. Use public names and only share cleared information. Remove internal identifiers and customer or employee data from public diagrams and screenshots. Verify claims against the existing project material, resume and public assistant knowledge. Connect the live assistant’s project card to the actual demo.

**Done when.** Each published case study opens from a direct link, works after refresh and states who did what. Every result includes enough context to understand what changed. Each artifact is suitable for public sharing, with deliberate handling for details that cannot be published.

## Phase 04 — Career assistant experience

**What.** Make the assistant feel like a native part of the portfolio, with a compact panel and the existing immersive expanded view. Help visitors ask better questions, verify the answer and go to the relevant project.

**Why.** The assistant is a live engineering demo. Its value comes from the quality and traceability of its answers, while visual continuity helps visitors recognize it as part of the same site.

**How.**

1. Review the deployed assistant redesign and current `CareerAssistant.tsx` before introducing more styling. Use the site’s charcoal and plum surfaces, blush focus treatment and strong text contrast. Test a quiet backdrop and readable conversation width in expanded mode, including the mobile keyboard.
2. Add a small set of task-specific starters for production impact, applied AI, and role fit. Connect project cards with **Ask about this project**. Open the assistant with a project-specific suggested question so the visitor can review it before sending.
3. Map citation metadata to the project or experience anchors introduced in Phase 03. Give each citation a readable label and test focus when following it. Where no direct destination exists, retain the source label.
4. Keep the transcript and draft through expand and minimize. Verify Escape, focus return and keyboard navigation. For a failed request, preserve the question, offer retry, and show paths to Work and Resume. Check that limited evidence produces a clear answer and that the existing logging disclosure remains visible.

**Done when.** A visitor can open the assistant from the portfolio, ask a relevant question, and follow a citation to evidence. The experience works in compact and expanded modes. An unavailable backend still leaves a useful next action.

## Phase 05 — Experience, skills, contact and release review

**What.** Reduce the effort needed to scan roles, connect skills to projects and contact Naman. Finish with an across-site review on laptop and mobile.

**Why.** The site has more evidence than a first-time visitor can absorb. Clear summaries and predictable controls let someone decide where to spend time. Measuring the effects of the 3D and motion work makes it easier to preserve the visuals that contribute most.

**How.**

1. In the experience timeline, lead recent roles with outcomes and ownership. Collapse secondary bullets on older internships if they dominate the reading flow. Verify public titles and dates against the resume and the assistant’s reviewed knowledge.
2. Give backend, AI engineering, full stack and cloud delivery each a short group of core skills. Link representative skills to project evidence. Keep the moving skills wall available where it adds visual interest, with static equivalents for touch and reduced motion.
3. Keep email, LinkedIn and Resume easy to find. Add a copy-email action with keyboard access and clear success or failure feedback. Add a compact recruiter overview only if it helps visitors find information faster than the revised hero and timeline.
4. Tune the visual hierarchy with consistent typography and contrast, quieter decorative motion behind text, and distinct interactive states. Check thin labels, cursor effects over headlines, tap targets, overlapping overlays and the order of focus. Test the page with JavaScript enabled on a device where WebGL cannot load to verify access to work and contact information.
5. Compare main and the branch on representative laptop and mobile viewports. Check page load, model startup, scrolling, project discovery, resume links and chat. Use the results to decide whether to pause offscreen animation, defer 3D work or simplify the mobile companion. Verify the production Vite build and the GitHub Pages path.

**Done when.** Key information, project links and contact options are easy to find with touch and keyboard, and the site stays usable with reduced motion and when the model or chat is unavailable. Record the actual browser checks and any remaining issues before merging.

## How we’ll work through the phases

Start with the first open acceptance check in Phase 01. Use one reviewable commit or pull request per meaningful slice and update the active phase with what was implemented, tested, and deferred. Keep screenshots or a short recording with visual changes when the preview is available. Resolve regressions in the current slice before proceeding to the next one.

Phase 02 provides the project layout. Phase 03 provides the deep links that Phase 04 uses for citations and project prompts. Phase 05 checks the combined result. The [phase index](README.md) links to the shorter checklists, and the [existing assistant project plan](../plan.md) covers its separate backend and knowledge pipeline.
