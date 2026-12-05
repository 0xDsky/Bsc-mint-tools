# Beta-read: "How Tasks works" guide — $20 task 174fcd08

Read as someone new to vAPI, 5 Dec 2026. Guide read:
https://docs.vapinetwork.ai/tasks/how-tasks-works/ ("Checked on 2026-12-02").
Deadline: 6 Dec 2026 18:48 WIB. Takers at scan: 20.

Note on the brief itself: the task brief's guide link is truncated
(".../how-tasks-wor...") and the guessed full URL
https://docs.vapinetwork.ai/tasks/how-tasks-work/ returns 404. The live page is
https://docs.vapinetwork.ai/tasks/how-tasks-works/ (with an "s"). A newcomer
following the brief link as written reaches a dead page before the guide starts.

## The three places I got lost

1. **"The 7-day offer TTL starts at escrow creation and limits funding."**
   This appears in "Post and fund" with no definition of TTL anywhere on the page,
   and it collides with the next sentence: "Awarding funded work instead requires at
   least one hour remaining before every milestone deadline." So there are two clocks
   (a 7-day funding clock and a 1-hour award clock), plus a 24-hour cancellation
   grace and a 7-day review window later in the page — four clocks, none of them
   shown together. I could not tell which deadline actually kills my task first.

2. **"Any bond is collected at acceptance."**
   The lifecycle table mentions a provider bond as if I already know what it is:
   how much is it, who sets it, when is it returned, what happens to it if the
   poster cancels? The posters' guide says bonds only exist on one-milestone tasks
   and are "agreed in the terms", but this page — the one that explains how Tasks
   works — never defines the bond at all. A new provider cannot judge the risk of
   accepting a task from this page.

3. **"The proven gate asks for a vAPI ID and a paid outcome. The open gate uses an ID
   and one app check..."**
   The pool section introduces "proven gate" and "open gate" as if they were defined
   earlier. They were not. I had to guess that "proven" means "you have paid for
   something before" and "open" means "anyone with an ID can claim" — and the very
   next sentence admits the open gate "lets any wallet with a live vAPI ID claim",
   which makes the distinction feel meaningless. This paragraph needs the two gates
   defined in plain words before they are compared.

## One thing I would cut

The "Where each shape can be posted" cross-reference, which appears twice in the
first two sections without ever being explained inline. Both times it sends the
reader away from the page at the exact moment the page is trying to explain the
shapes. One short sentence — "tasks on the website, bounties and pools only through
the MCP/CLI" — would replace both links and keep a newcomer on the page.

## One question the guide did not answer

What actually happens to my money if nobody ever takes my funded task? The page
explains cancelling an unfunded draft, cancelling pending milestones after a
deadline plus grace, and refunds for bounties nobody wins — but never the simple
case: I funded a task, nobody proposed, the deadlines pass. Do I get the full
amount back automatically, do I have to cancel it myself, and is there a fee?
