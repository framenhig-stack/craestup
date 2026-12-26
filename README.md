# CraestUp

> Plan your grades. Improve your CRAEST.

#### Video Demo: <URL> https://youtu.be/HtUbG9NRuMk

**Live Demo (optional):** https://craestup.vercel.app

**Author:** Franco Shigueo Mendoza Higa - `framenhig-stack` (GitHub username)

**Course / Institution:** CS50x - Harvard

## Description

CraestUp is a web application for students at the Pontificia Universidad Católica del Perú (PUCP) to organize their courses and explore how their grades could affect their standardized weighted average (CRAEST). The project was developed as a CS50x final project. Its purpose is to turn calculations that are usually done by hand—and are easy to get wrong when combining grades, credits, and statistics—into an interactive tool for planning academic scenarios. It does not replace official university records or guarantee any academic outcome: it provides a simulation based on the data entered by each user.

The application lets users add courses from a General Studies in Sciences (EEGGCC) catalog or create courses manually for subjects not included in it. For each course, users can edit the name, credits, grade, class mean ($\mu$), and standard deviation ($\sigma$). Empty fields are kept as missing data rather than zeros, so an actual grade of 0 is distinguished from a grade that has not been entered yet. Course cards display a compact summary and can be expanded to edit their details. Newly added courses open automatically to make immediate grade entry easier.

The catalog includes courses from semesters (cycles) 1 through 4 and can be filtered by semester, searched by name or course code, and narrowed by new or old curriculum. In this version, the labels correspond to the 2027 Plan (new curriculum) and the 2026 Plan (old curriculum), according to the project's documented classification. Manual entry remains available so that the catalog does not limit usage to EEGGCC. Prior history is optional: users can start from scratch or enter a cumulative CRAEST and its historical credits to project from an earlier baseline. When using prior history, only courses taken after that cutoff should be added to avoid double-counting them.

CraestUp displays whether the CRAEST is calculable or estimated and indicates when required data is missing. It also includes two planning tools. The goal simulator finds the lowest common integer grade needed across the selected courses to reach a target CRAEST; if no courses are selected, it checks the current standing. The ranking orders projected courses by the estimated mathematical impact of gaining one additional point in each course, keeping their statistics fixed and accounting for the scenario's credit weight. That ordering reflects numerical impact only—not difficulty, required study hours, or a complete academic recommendation.

Course and history state is stored locally in the browser using `localStorage`, with no account or server required. Information stays in that browser and does not sync automatically across devices. If the browser blocks storage, the app can still remain open, though changes may be lost on reload. Data can be edited or deleted directly from the interface.

## How the Calculation Works

For a course with grade $n$, class mean $\mu$, and positive standard deviation $\sigma$, the engine computes a standardized score using the transformation:

$$50 + 10 \times \frac{n - \mu}{\sigma}$$

It then calculates the credit-weighted average of the included courses and, if enabled, combines that subtotal with the prior history's CRAEST and credits. When required data is missing, the app reports that the scenario is incomplete rather than presenting a result as final. The formula and inclusion rules are implemented in the project's calculation engine; before making official decisions, results should be checked against current PUCP regulations.

## Project Structure

- `src/main.jsx`: entry point; mounts the React application.
- `src/App.jsx`: holds the scenario state (courses and history), saves changes, and derives the summary and ranking.
- `src/components/Header.jsx`: header and CraestUp branding.
- `src/components/CraestSummary.jsx`: standardized result, included credits, and calculation status.
- `src/components/HistoryCard.jsx`: toggles prior history on or off and allows editing it.
- `src/components/CourseList.jsx`: lists, creates, and deletes courses, and manages the add button, catalog picker, and expanded states.
- `src/components/CourseCard.jsx`: collapsible summary, edit form, and accessible delete confirmation.
- `src/components/CourseCatalogPicker.jsx`: search, semester/curriculum filters, catalog selection, and manual entry.
- `src/components/GoalSimulator.jsx`: target input and minimum-grade simulation.
- `src/components/StudyRanking.jsx`: impact-per-point ranking and explanations for excluded courses.
- `src/components/AnalyticsOptOut.jsx`: per-browser control to enable or disable anonymous analytics from the Privacy view.
- `src/data/courses.js`: creates blank courses with explicit missing values and sample courses.
- `src/data/pucpCatalog.json`: local EEGGCC catalog containing code, name, credits, semester, and curriculum classification.
- `src/utils/calculations.js`: pure math engine for standardization, weighted average, impact, ranking, and minimum grade.
- `src/utils/numbers.js`: parses decimal inputs using either dots or commas and keeps empty input as `null`.
- `src/utils/storage.js`: loads, normalizes, and saves courses and history in `localStorage`, including migration from the previous format.
- `src/utils/catalog.js`: normalizes text and filters the catalog by curriculum, semester, and search query.
- `src/utils/analytics.js`: optional anonymous analytics wrapper (Umami Cloud script, event allowlist, opt-out, Do Not Track).
- `*.test.js` alongside modules: automated tests for calculations, storage, numbers, course creation, catalog filtering, and analytics.
- `index.html`, `src/index.css`, and `vite.config.js`: HTML document, global styles, and Vite/Tailwind configuration.

## Design Choices

React was chosen to organize the interface into components and keep course and history state in a single scenario. Vite provides a fast local dev server and production build; Tailwind CSS keeps styling consistent and adapts the layout to small screens without adding a component library. The app is completely frontend: for this prototype, `localStorage` avoids requiring a backend, accounts, or a database. The trade-off is that data remains tied to the current browser and device.

The math engine was separated from the interface so the calculation rules can be tested directly and to reduce the risk of UI updates altering calculations. `fraction.js` helps preserve accurate decimal comparisons—for instance, when checking whether a target is reached—instead of relying solely on floating-point approximations. The ranking estimates the CRAEST increase per additional point using credits, standard deviation, and total credits; it excludes courses that do not meet the requirements for that comparison and explains why. The catalog stores curricula as explicit classifications rather than assuming equivalence just because two courses share similar names. Vitest runs tests for the engine, storage, and utilities without launching the full application.

## Anonymous Analytics

The published site uses [Umami Cloud](https://umami.is) to count anonymous product usage. The site ID is provided at build time through the `VITE_ANALYTICS_WEBSITE_ID` environment variable (see `.env.example`); it is a public identifier, not a secret. If the variable is missing, or outside production builds, analytics stays completely disabled and the app works exactly the same.

Only a small allowlist of anonymous events is sent: changing between views, loading the example, opening the catalog, adding a course (catalog or manual), enabling prior history, the first course with all numeric data complete (credits, grade, μ, and σ > 0), reaching a calculable scenario, simulating a goal (feasible, not feasible, or incomplete), viewing the ranking, and opening or sending feedback (category only). No grades, means, standard deviations, credits, course names, messages, contact details, history, or free text are ever sent, and Umami does not set cookies. Umami Cloud also records aggregated technical metrics such as page and referrer, browser, device, and approximate country; see [Umami's privacy policy](https://umami.is/privacy).

The Privacy view includes a per-browser button to disable metrics (stored in `localStorage` under `craestup.analytics.optout`), and the script is loaded with Do Not Track respected. If the browser blocks analytics or the script fails to load, the app keeps working normally.

## Run Locally

Requirements: Node.js and npm installed.

```bash
cd craestup
npm install
npm run dev
```

Vite will display the local URL to open in your browser. To run tests and build for production:

```bash
npm test
npm run build
npm run preview
```

## Limitations and Future Improvements

This version does not connect to PUCP systems, does not automatically verify grades or statistics, and does not sync data across devices. The catalog is limited to EEGGCC and the included semesters; its credits, semesters, and curricula should continue to be checked against current official curriculum sources. The formula, statuses, and weighting rules in v1.0 require verification against applicable official regulations before being used as official figures. The ranking measures mathematical impact only: it does not yet model difficulty, study time, individual likelihood of improvement, or future shifts in $\mu$ and $\sigma$. It also does not yet include a $\sigma$ preset for students who do not know the exact standard deviation; leaving the field blank is preferable to showing an undocumented estimate as if it were real.

Possible next steps include expanding and auditing the catalog against official sources, documenting verified calculation rules, evaluating transparent options for estimating $\sigma$, adding scenario import/export, and exploring optional sync with clear privacy controls.

## Tools and Attributions

CraestUp uses React and React DOM, Vite, Tailwind CSS, `fraction.js`, and Vitest; dependencies and their versions are listed in `package.json` and `package-lock.json`. The math engine includes an attribution comment noting that its migration from `calculations.py` was assisted by OpenAI Codex and that its reference cases come from the CraestUp T2 oracle. Assistance from generative tools is acknowledged here; reviewing the code, curriculum data, and results prior to publication remains the responsibility of the project team.

**Repository URL:** https://github.com/framenhig-stack/craestup.git
