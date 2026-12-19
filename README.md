<div align="center">
  <a href="https://jiteshpathak.github.io/wfo-calculator/">
    <img src="desk-hours-og.png" alt="Desk Hours preview: a quiet desk-window card beside the line 'Small tools for the parts of work that feel like homework.'" width="100%" />
  </a>

  <h1>Desk Hours</h1>

  <p><strong>Small tools for the parts of work that feel like homework.</strong></p>

  <p>A small collection of calm, no-signup browser tools for office life - office-day maths, notice-period sums, a brag doc, a today list and a CTC-to-in-hand decoder.</p>

  <p>
    <a href="https://jiteshpathak.github.io/wfo-calculator/"><img alt="Open Desk Hours" src="https://img.shields.io/badge/Open%20Desk%20Hours-2d5a43?style=for-the-badge" /></a>
    <a href="https://github.com/jiteshpathak/wfo-calculator/issues/new?template=policy-request.yml&title=Add%20a%20company%20policy"><img alt="Request a company policy" src="https://img.shields.io/badge/Request%20a%20policy-475569?style=for-the-badge" /></a>
  </p>
</div>

---

## The tools

| Tool | What it's for | Link |
| --- | --- | --- |
| **WFO Calculator** | Count office days without the mental spreadsheet. Company policies, holidays, leave and the odd longer break. | [Open](https://jiteshpathak.github.io/wfo-calculator/wfo/) |
| **Notice Period Planner** | Work out your last working day, an early-release buyout estimate and the first weekday free. | [Open](https://jiteshpathak.github.io/wfo-calculator/notice-period/) |
| **Brag Doc Builder** | Keep a private record of work you're proud of, then copy or download a tidy appraisal summary. | [Open](https://jiteshpathak.github.io/wfo-calculator/brag-doc/) |
| **Todos for Today** | A small today list you can finish, with a one-click standup update. Saved in this browser. | [Open](https://jiteshpathak.github.io/wfo-calculator/todos/) |
| **CTC to In-Hand Salary Decoder** | Split an Indian CTC offer into Basic, HRA, Special Allowance, employer PF, gratuity and variable pay, then compare monthly bank credit under the New and Old tax regimes. | [Open](https://jiteshpathak.github.io/wfo-calculator/ctc/) |

## Why you'll like it

- **No sign-up.** Open a tool, use it, close the tab. That's the whole account system.
- **No uploading.** The maths and your entries stay in this browser. Notice Period, Brag Doc, Todos and CTC Decoder keep inputs local; Brag Doc and Todos save entries in your browser's local storage only.
- **No noise.** Five careful tools, not thirty - with a simple tool switcher so you can move between them quickly.
- **Built for Indian IT reality.** The WFO Calculator includes reported policy examples for Capgemini, TCS, Wipro, Infosys, HCLTech, Tech Mahindra and Cognizant, plus custom rules.

## WFO Calculator

The original tool, now at [`/wfo/`](https://jiteshpathak.github.io/wfo-calculator/wfo/).

- **Know where you stand in seconds.** Enter your month, holidays, planned leave and office days completed to see required office days, effective working days and how many you still owe.
- **Use your company's actual rule.** Pick a reported company example or configure a percentage with a monthly cap, a weekly office-day pattern, a fixed number of days each month, or a fully custom rule.
- **Turn leave into a real break.** Mark public holidays and planned leave to see longer weekends and multi-day breaks using up to three extra leave days.
- **Know the pace.** See how many working days are left in the month and how many office days per week you need to average from today.

[![WFO Calculator screenshot](screenshot.png)](https://jiteshpathak.github.io/wfo-calculator/wfo/)

### Company policies included

The policy picker includes reported examples for **Capgemini, TCS, Wipro, Infosys, HCLTech, Tech Mahindra and Cognizant**, alongside generic policy types:

- Percentage of effective working days, with an optional monthly cap
- Fixed number of office days each month
- Weekly patterns such as 2, 3, 4 or 5 office days a week
- Fully custom percentage and cap

> These company examples are publicly reported policies, not official statements or endorsements. This project is not affiliated with any company listed. Policies change and can vary by role, location and team — sources and a last-checked date are shown in the app, and you should confirm your current rule with HR.

Missing your company? [Request a policy](https://github.com/jiteshpathak/wfo-calculator/issues/new?template=policy-request.yml&title=Add%20a%20company%20policy) with a public source and the date you checked it.

## Notice Period Planner

The notice planner helps with the "when is my last day?" maths: calendar days, Mon–Fri working days or weeks, optional start-date counting, first weekday free, and an optional early-release buyout estimate using your salary/divisor assumptions. It is an estimate to help a conversation with HR — not legal or payroll advice.

## Brag Doc Builder

The brag doc is a small private log for appraisal season. Add wins as they happen, keep them in this browser, and export a grouped Markdown summary when you need it. On a shared computer, clear entries when you're done.

## Todos for Today

A small today list that stays in this browser. Add what matters, tick things off as you go, and copy a tidy standup update when you need one. On a shared computer, clear entries when you're done.

## CTC to In-Hand Salary Decoder

Turn an Indian offer letter into a monthly bank number. Enter annual CTC, variable pay share, Basic and HRA percentages, PF basis and professional tax; the decoder splits out Basic, HRA, Special Allowance, employer PF, gratuity and variable pay, then estimates monthly bank credit under the New and Old tax regimes. Add rent, metro city, 80C and 80D to see how the Old regime changes. It is an estimate using FY 2026-27 rules, not payroll or tax advice.

## Privacy

No account. Calculations run in your browser and inputs stay local. Brag Doc and Todos entries are saved only in this browser's local storage. The hosted site increments a simple global visit counter once per browser tab session.

<details>
<summary>Run it locally</summary>

No build step or dependencies. Clone the repository and open `index.html` in a browser, or serve the folder from any static host.

```bash
git clone https://github.com/jiteshpathak/wfo-calculator.git
cd wfo-calculator
python -m http.server
```

Then open `http://localhost:8000/`.

</details>

## Feedback

Found a bug, or spotted a policy that needs correcting? [Open an issue](https://github.com/jiteshpathak/wfo-calculator/issues/new?template=policy-request.yml&title=Add%20a%20company%20policy) — public sources and last-checked dates are especially welcome.

<div align="center">
  <sub>Unofficial tools. Not affiliated with any company listed.</sub><br />
  <sub>If this saved you a spreadsheet, you can <a href="https://justathanks.com/jiteshpathak/">buy me a coffee</a> — always optional. Made with lots of coffee by <a href="https://github.com/jiteshpathak">jitesh</a>.</sub>
</div>
