# Beta-read: vAPI guide for task posters — $20 task 2d8ce7b6

Read as someone new to vAPI, 5 Dec 2026. Guide read:
https://docs.vapinetwork.ai/tasks/for-posters/ ("Checked on 2026-12-01").
Deadline: 6 Dec 2026 19:29 WIB. Takers at scan: 25.

## The three places I got lost

1. **"The V2 MCP hire path is not available yet; post a task, fund it and obtain award
   consent instead."**
   The guide tells me the modern way to hire does not exist yet, then describes the
   replacement in one clause ("obtain award consent") without a single step: where
   does the provider sign, what do I click, what happens if they never sign? The
   very next section ("Answer questions") assumes I already have a live task with
   providers asking things. I never learned how a task actually gets from funded to
   awarded.

2. **The dispute and rejection windows in "Review a milestone".**
   One paragraph stacks four different clocks: reject "within the review window",
   dispute "until the review deadline or 2 days after delivery, whichever comes
   first", a rejected milestone "can be disputed after two rejections" or "after one
   rejection once the deadline has passed", and if round 1 ends without a verdict
   "these windows start again from the restore". As a first-time poster I cannot
   work out the one thing I need: by what date must I act to keep my money safe if
   a delivery is bad? A worked example with dates would fix this; the paragraph as
   written does not.

3. **"The automatic vAPI checker is off for now; selecting it as verifier does not
   activate it."**
   This is buried in the middle of "Manage a pool", after the guide has already told
   me to choose a verifier. A newcomer who picks the automatic checker from the
   dropdown — the obvious choice — gets a verifier that does nothing, and only finds
   out by reading this sentence carefully. The warning belongs at the point of
   choosing, not three paragraphs into pool management.

## One thing I would cut

The pool-closing API recipe (`POST /v1/work-orders/:id/writes` with a JSON body, then
"sign and broadcast it with your wallet"). It is a raw API call dropped into a guide
for people posting work, with no example request, no response, and no warning about
what happens if the signature is wrong. It reads like a developer note pasted into
the wrong document; a link to the API reference would do the same job.

## One question the guide did not answer

Can I award a bounty from the website? The guide says plainly that "the website
has no step to award a bounty onchain" and to use `tasks.award` through the hosted
MCP — but never says what a poster without an agent setup is supposed to do instead.
A human poster reading this guide on the website learns, at the end, that the
website cannot finish the job it just taught them to start.
