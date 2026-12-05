# Beta-read: vAPI Router guide — $20 task 88f8326c

Read as someone new to vAPI, 5 Dec 2026. Guide read: https://docs.vapinetwork.ai/router/
(overview page, "Checked on 2026-11-24"). Deadline: 6 Dec 2026 19:30 WIB. Takers at scan: 41.

## The three places I got lost

1. **"The 100 cells show used amounts in grey, remaining Compute in orange and remaining balance in blue."**
   The page never says what the 100 cells are — 100 cells of what? A day broken into
   15-minute blocks? A grid of models? As a newcomer I cannot picture the console at
   all from this sentence, and there is no screenshot or example to anchor it.

2. **"Owner keys offer Compute, Router balance, or Compute, then Router balance."**
   This sentence reads like a copy error — the same two options listed twice, with a
   comma doing the work of an explanation. I could not tell whether there are two key
   types or three, or which one I should create first. The next sentence ("Switching
   is asynchronous... 429 budget error until reassignment completes") then warns me
   switching keys can break requests for a minute, without ever telling me when I
   would need to switch.

3. **"The hero Top up Router balance button opens Add from wallet and scrolls to Get
   more. It does not submit payment or open Send USDC."**
   I got lost in the button choreography: a "Top up" button that does not top anything
   up, a "Get more" that offers three different ways to pay (Stake vAPI, Add from
   wallet, Send USDC from an exchange), and no statement anywhere on the page of what
   a model call actually costs. I finished the page knowing the endpoint URL and
   nothing about what I would pay per request.

## One thing I would cut

The "Signed-out visitors see public pool metrics..." paragraph. It describes what
people who are not logged in see, on a guide whose reader is about to create a key
and spend money. It answers a question no new user asks at this point, and it sits
right before the "Next" links where a first-call example should be.

## One question the guide did not answer

How much does one call cost, and where do I see the price before I make it? The page
says Router balance is prepaid and Compute resets at 00:00 UTC, but gives no price
per model, no example request with its cost, and no link to a pricing table. A new
user has to create a key and spend before learning the price of anything.
