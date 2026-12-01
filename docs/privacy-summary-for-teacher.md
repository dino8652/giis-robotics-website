# What the GIIS Robotics Club website collects (for school review)

**Draft prepared from how the site actually works. It is a factual summary, not legal advice, and it
does not say the site complies with any law. The school should decide that.**

## Who it is for
Students, parents, teachers and alumni who sign up on giisrobotics.com to get a Club Pass, event
notifications and an optional weekly email. Sign-in is by emailed 6-digit code; there are no passwords.

## What is collected, and why
| Data | Why |
|---|---|
| Email address | Sign-in codes, and the emails the person chose |
| First name, last name (optional) | Greeting, name on the Club Pass |
| Role (student, parent, teacher, alumni, other) | Which events and wording apply |
| Grade (students only) | Event eligibility (e.g. RWCC Circuit Cruisers is Grades 6–10) |
| Interests, "how I'd like to take part", experience level, hours per week | Deciding which events to tell the person about |
| Events they asked to be notified about | Sending only those alerts |
| Email choice (weekly + event alerts, event alerts only, none) | Respecting their preference |
| Pass number, card finish and emblem, issue date, event check-ins | The Club Pass and attendance at club events |
| Date joined | Basic record |

Not collected: phone numbers, addresses, photos, payment details, location, or government IDs.

## Where it is stored and who else sees it
- **Resend (email provider, US-based):** holds the list above, as "contacts", and sends the emails.
- **Vercel (website host):** serves the site; its server logs include visitors' IP addresses.
- **Upstash (rate limiting):** temporary counters (kept up to one hour) keyed by IP address and email
  address, used to stop abuse. No other personal data.
- **AI provider for REV (OpenRouter):** receives only what a visitor types into the REV chat
  box. REV is never given account details.
- Nothing is sold or shared for advertising.

## Under-13s
Students in Grade 7 or below must tick "A parent or guardian said yes" before an account is created.
This is a tick-box only; the site does not verify the parent. **Question for the school: is that enough?**

## Control over data
- **See and download:** the account page has "Download my data" (a JSON file of everything held).
- **Change:** name, role, grade, interests and email choices can be edited at any time.
- **Stop emails:** one setting on the account page, and an unsubscribe link in every newsletter.
- **Delete:** "Delete my account" removes the person's record from Resend and makes their card stop working.
- **Sessions:** signed-in sessions last 7 days and use a secure, signed cookie. Sign-out is available.

## Retention
Data is kept until the person deletes their account. There is no automatic expiry. **Question for the
school: should accounts be cleared at the end of each school year, or after a period of inactivity?**

## Questions for the school to answer
1. Is the under-13 tick-box adequate, or is parental verification (for example an emailed confirmation to the parent) required?
2. Are students allowed to give their school or personal email? Which do you want to encourage?
3. Do you need a privacy notice link on the sign-up page, and who is the contact for data requests? (The site currently names giisrobotics@gmail.com.)
4. Is it acceptable that Resend (US) and Vercel (global) process this data outside Singapore?
5. How long should accounts be kept?
