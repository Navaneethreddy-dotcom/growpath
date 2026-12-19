# GrowPath

GrowPath is a beginner-friendly investment planner for Indian investors. You enter your age, how long you want to invest, how much, your risk level and whether you have health insurance. It shows a simple split of your money across stocks, SIP mutual funds, gold, debt and cash, and an AI helper explains the plan in plain words (English, Hindi or Telugu).

> **Educational only. Not investment advice.** GrowPath uses simple rules of thumb. It never recommends a specific stock or fund, and past returns do not predict the future. Talk to a SEBI-registered advisor before investing.

![Planner](docs/planner.png)

## What it does

- **Planner** – age, years, amount (monthly SIP or one-time), risk level and health insurance give a split with an interactive donut chart. The plan opens in a pop-up and stays while you move between pages. It clears when you refresh the browser or close the tab.
- **Health insurance check** – answering "No" shows a notice to take a health cover before investing. Answering "Yes" shows a short note with a reminder to check the cover amount.
- **Ask about your plan** – a chat box inside the plan pop-up, powered by Google Gemini. The plan numbers come from the app's own code and the AI is told never to name stocks or funds or predict returns.
- **SIP Compounder** – month-by-month SIP maths with a true yearly return (12% default, based on the Nifty 50 long-run average) and an optional yearly step-up. It shows rupee examples next to the percentages and a growth chart.
- **Sectors** – 1-month, 6-month and 1-year returns for 8 sectors (Banking, IT, Pharma, Consumption, Infrastructure, Auto, Energy, Defence), each measured by one mutual fund, with example company names, search, sort and filter.
- **Risk profile quiz** – a short quiz that suggests a risk level.
- **Light and dark themes.**

| Plan pop-up | Sectors | SIP Compounder |
| --- | --- | --- |
| ![Plan](docs/plan-popup.png) | ![Sectors](docs/sectors.png) | ![SIP](docs/sip.png) |

## How it works

```mermaid
flowchart LR
    B[Browser: HTML, CSS, JavaScript] -->|POST /api/plan| P[PlanController + AllocationEngine]
    B -->|POST /api/sip| S[SipController + SipCalculator]
    B -->|GET /api/sectors| C[SectorController]
    B -->|POST /api/explain| E[ExplainController]
    C --> D[(MySQL: sector_returns)]
    E --> G[GeminiClient] --> AI[Google Gemini API]
    J[SectorRefreshService: at startup and daily] --> M[MfapiClient] --> API[api.mfapi.in]
    J --> R[ReturnCalculator] --> D
```

- **Plan rules** – equity share starts from 100 minus age, then adjusts for risk level and time horizon with a cap. Gold is 10%, cash is 5% and debt takes the rest. Stocks and SIP funds split the equity share by risk level. The rules live in `AllocationEngine` and are covered by unit tests.
- **Sector data** – each sector uses one Direct Growth mutual fund. A background job reads its NAV history from [MFAPI](https://www.mfapi.in/) (which republishes AMFI data), works out the returns and saves them in MySQL once a day. The Sectors page only reads MySQL, so it stays fast if MFAPI is slow.
- **AI helper** – the server builds the instructions from the plan numbers, limits requests (8 per minute per visitor), tries the main Gemini model and falls back to other models if it is busy. The API key stays on the server and never reaches the browser. If no key is set, the chat shows a short message and the rest of the app works normally.

## Tech stack

Java 17, Spring Boot 4.2, Spring Data JPA, MySQL 8, plain HTML, CSS and JavaScript (no framework), Google Gemini API, JUnit 5.

## Run it yourself

You need Java 17 or newer and MySQL 8.

1. **Create the database and table** in MySQL (for example in MySQL Workbench):

   ```sql
   CREATE DATABASE growpath;
   USE growpath;
   CREATE TABLE sector_returns (
       sector       VARCHAR(50) PRIMARY KEY,
       scheme_code  VARCHAR(20),
       month1       DOUBLE,
       month6       DOUBLE,
       year1        DOUBLE,
       as_of_date   DATE,
       updated_at   DATETIME
   );
   ```

2. **Create your private settings.** Copy `local.properties.example` to `local.properties` in the project folder and fill in your own values:

   ```
   spring.datasource.password=your_mysql_password_here
   growpath.gemini.api-key=your_gemini_key_here
   ```

   `local.properties` is listed in `.gitignore` and must never be committed. The Gemini key is optional: without it everything works except the chat. You can get a free key from [Google AI Studio](https://aistudio.google.com/).

3. **Start the app:**

   ```
   ./mvnw spring-boot:run        # Windows PowerShell: .\mvnw spring-boot:run
   ```

4. Open <http://localhost:9091>. The sector data fills in a few seconds after the first start.

### Settings you can change

In `src/main/resources/application.properties`:

| Setting | What it does |
| --- | --- |
| `server.port` | Port of the app (default 9091) |
| `growpath.sector-funds` | Sector and mutual fund code pairs, for example `Banking:120733,IT:120594` |
| `growpath.gemini.model` | Main Gemini model (default `gemini-3.8-flash`) |
| `growpath.gemini.fallback-models` | Comma-separated models to try if the main one is busy |

### Run the tests

```
./mvnw test
```

There are 16 tests: the allocation rules, the SIP maths, the return calculator, the AI instructions and an application start-up check.

## Project layout

```
src/main/java/com/growpath/growpath/
  AllocationEngine, PlanController, PlanRequest      plan rules and API
  SipCalculator, SipController, SipRequest           SIP maths and API
  SectorController, DbSectorProvider, SectorReturn*  sector API and storage
  MfapiClient, ReturnCalculator, SectorRefreshService  daily data refresh
  ExplainController, ExplainPrompt, GeminiClient     AI helper
src/main/resources/static/                           the web pages (HTML, CSS, JS)
src/test/java/                                       unit tests
```

## Limits to know about

- Each sector is measured by **one** mutual fund, so the number is a rough guide and also reflects that fund manager's choices.
- Company names and icons on the Sectors page are examples only and may be out of date.
- The planner is a rule of thumb, not personal advice.
- The AI helper can make mistakes.

## Roadmap

- Daily backup of the official AMFI `NAVAll.txt` file in MySQL, as a second data source.
- Let the AI helper use the health insurance answer.

## Credits

Fund data from [MFAPI](https://www.mfapi.in/), which republishes AMFI data. Explanations by Google Gemini. The 12% SIP default is based on the Nifty 50 total return history published by fund houses.