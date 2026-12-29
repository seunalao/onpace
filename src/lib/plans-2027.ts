// The two real 2027 plans, ready to load into the app with one tap
// (Roadmap page > "Load my 2027 plan"). Each person loads their own,
// so the goals land in their own tab and stay theirs.
// Edit freely: changing this file only affects future imports.

import type { GoalType } from "./pace";

export type PlanItem = {
  title: string;
  due: string; // YYYY-MM-DD
  period: "quarter" | "month";
  /** Makes it a checkpoint: "have this much by the due date". */
  value?: number;
};

export type PlanGoal = {
  title: string;
  type: GoalType;
  area: string;
  target?: number;
  unit?: string;
  /** Where you already are on day one, logged as the first progress entry. */
  startValue?: number;
  identity?: string;
  habit: {
    title: string;
    frequency: "daily" | "weekly";
    times?: number;
    stack?: string;
  };
  items: PlanItem[];
};

export type PlanTemplate = {
  key: string;
  label: string;
  planTitle: string;
  quarterThemes: string[];
  focusNote?: string;
  /** Sunday first, then Monday to Saturday. */
  rhythm?: string[];
  weeklyChecks: string[];
  goals: PlanGoal[];
  /** Roadmap items that do not belong to one goal. */
  items: PlanItem[];
};

const START = "2027-01-01";
export const PLAN_START = START;
export const PLAN_END = "2027-12-31";
const Q1 = "2027-03-31";
const Q2 = "2027-06-30";
const Q3 = "2027-09-30";
const Q4 = "2027-12-31";
const JAN = "2027-01-31";
const FEB = "2027-02-28";
const MAR = "2027-03-31";
const q = (due: string, title: string, value?: number): PlanItem => ({ title, due, period: "quarter", value });
const m = (due: string, title: string, value?: number): PlanItem => ({ title, due, period: "month", value });

const oluwaseun: PlanTemplate = {
  key: "oluwaseun-2027",
  label: "Oluwaseun's 2027 plan",
  planTitle: "My year of learning AI, speaking French, growing Hyphin's products and showing the work.",
  quarterThemes: ["Build the base", "Launch", "Grow what works", "Prove it"],
  focusNote:
    "When the week gets too full: protect AI study first, it is non-negotiable. Then protect French classes and daily practice. Keep Neebo moving, even if it is one small task. Slow down Kontest outreach and social posts.",
  rhythm: [
    "French class in Yaba, 12 to 2 pm. AI study, 5 to 7 pm. Then my weekly review.",
    "AI study, 12 to 2 pm. Neebo in the evening. French, 30 minutes.",
    "AI study, 12 to 2 pm. Kontest in the evening: contact organisers and follow up. French, 30 minutes.",
    "Office day. French listening or flashcards only, 30 minutes.",
    "AI study, 12 to 2 pm. Neebo in the evening. French, 30 minutes.",
    "Office day. French listening or flashcards only, 30 minutes.",
    "Record and schedule 2 posts in the morning. French class in Yaba, 12 to 2 pm.",
  ],
  weeklyChecks: [
    "Completed all 4 AI study blocks",
    "Attended both French classes",
    "Practised French for 30 minutes on 5 weekdays",
    "Shipped or tested one thing in Neebo",
    "Contacted at least one Kontest organiser",
    "Published 2 posts",
    "Checked my savings and land fund",
    "Planned my priorities for the coming week",
  ],
  goals: [
    {
      title: "Complete the AI infrastructure bootcamp and publish 2 AI case studies",
      type: "milestones",
      area: "Career",
      habit: { title: "AI study block", frequency: "weekly", times: 4, stack: "Mon, Tue and Thu 12 to 2 pm, Sun 5 to 7 pm" },
      items: [
        m("2027-01-08", "Sit the Rise Academy assessment, 4 to 8 January"),
        m(FEB, "Keep up with every bootcamp module"),
        m(MAR, "Finish the bootcamp"),
        q(Q1, "Finish the 3-month infrastructure bootcamp"),
        q(Q2, "Ship one AI feature inside Neebo"),
        q(Q3, "Deploy, monitor and improve my AI work with real users"),
        q(Q4, "Publish 2 case studies and run one small workshop"),
      ],
    },
    {
      title: "Reach French B2, with B1 as my year-end minimum",
      type: "milestones",
      area: "Personal growth",
      habit: { title: "French practice, 30 minutes", frequency: "weekly", times: 5, stack: "Weekdays: listening or flashcards" },
      items: [
        m(JAN, "Start weekend French classes"),
        m(MAR, "Complete French A1"),
        q(Q1, "Complete A1 and build a 30-minute daily habit"),
        q(Q2, "Reach A2"),
        q(Q3, "Work through B1 and take a mock exam"),
        q(Q4, "Sit the B1 exam, or B2 if my mock scores are ready"),
      ],
    },
    {
      title: "Neebo: 2,000 sign-ups, with 400 active monthly",
      type: "count",
      area: "Career",
      target: 2000,
      unit: "sign-ups",
      habit: { title: "Neebo session", frequency: "weekly", times: 2, stack: "Monday and Thursday evenings" },
      items: [
        m(JAN, "Agree Neebo ownership in writing with my Hyphin co-founder"),
        m(JAN, "Choose the pilot Block and its lead"),
        m(FEB, "Start the four-week Neebo pilot"),
        m(FEB, "Seed 10 to 15 real Asks and Gives"),
        m(MAR, "Check whether 30% of pilot users are active in week four"),
        m(MAR, "Interview people who stopped using Neebo"),
        q(Q1, "Run a four-week pilot in one Block with 30 to 50 people", 30),
        q(Q2, "Launch publicly: 4 Blocks and 300 sign-ups", 300),
        q(Q3, "Reach 12 Blocks and 1,000 total sign-ups", 1000),
        q(Q4, "Reach 25 Blocks, 2,000 sign-ups and 400 monthly active users", 2000),
      ],
    },
    {
      title: "Run 26 paid Kontest events",
      type: "count",
      area: "Career",
      target: 26,
      unit: "events",
      habit: { title: "Contact and follow up with Kontest organisers", frequency: "weekly", times: 1, stack: "Tuesday evening" },
      items: [
        m(FEB, "Run the first paid Kontest event"),
        m(MAR, "Run 2 more paid Kontest events"),
        q(Q1, "Finish testing and run 3 paid events", 3),
        q(Q2, "Run 5 more paid events, with one repeat organiser", 8),
        q(Q3, "Run 8 more events; invite voters to Neebo with consent", 16),
        q(Q4, "Run 10 more events around the festive season", 26),
      ],
    },
    {
      title: "Publish 104 social posts, 2 every week",
      type: "count",
      area: "Career",
      target: 104,
      unit: "posts",
      habit: { title: "Record and schedule 2 posts", frequency: "weekly", times: 1, stack: "Saturday morning, in one sitting" },
      items: [
        m(JAN, "Publish my first post"),
        m(FEB, "Record posts in one sitting each Saturday"),
        q(Q1, "Publish 26 posts", 26),
        q(Q2, "Recruit Block leads; test small ads if pilot users return"),
        q(Q3, "Repeat the formats that bring active users"),
        q(Q4, "Share my year in review"),
      ],
    },
    {
      title: "Save ₦2,000,000, separate from land money",
      type: "amount",
      area: "Financial",
      target: 2000000,
      unit: "₦",
      habit: { title: "Check my savings and land fund", frequency: "weekly", times: 1, stack: "During my Sunday weekly review" },
      items: [
        m(JAN, "Automate savings"),
        q(Q1, "Save ₦500,000", 500000),
        q(Q2, "Reach ₦1 million", 1000000),
        q(Q3, "Reach ₦1.5 million", 1500000),
        q(Q4, "Reach ₦2 million", 2000000),
      ],
    },
    {
      title: "Buy a piece of land, then plant one crop",
      type: "milestones",
      area: "Financial",
      habit: { title: "", frequency: "weekly", times: 1 },
      items: [
        q(Q1, "Set a separate land budget"),
        q(Q2, "Shortlist and inspect land"),
        q(Q3, "Verify title and survey, then buy land"),
        q(Q4, "Plant one crop if season and water allow"),
      ],
    },
  ],
  items: [
    m(JAN, "Check my employment contract for side-business rules"),
    m(MAR, "Review Q1 and adjust the Q2 targets"),
  ],
};

const godsfavour: PlanTemplate = {
  key: "godsfavour-2027",
  label: "Godsfavour's 2027 plan",
  planTitle: "My year of career growth, financial independence, discipline and spiritual consistency.",
  quarterThemes: ["Build the foundation", "Create momentum", "Scale what is working", "Finish strong"],
  weeklyChecks: [
    "Sent at least 5 job applications or intentional career outreaches",
    "Submitted 5 tailored Upwork proposals",
    "Published at least one video",
    "Worked out 3 times",
    "Read my book consistently",
    "Read and studied Scripture daily",
    "Reviewed my finances and savings",
    "Planned my priorities for the coming week",
  ],
  goals: [
    {
      // Seun, 29 Dec 2026: her current income is about ₦450,000 a month.
      // The starting point is a checkpoint at the start, so the plan line runs
      // from ₦450,000 to ₦1,350,000 a month. Log each raise or new income as progress.
      title: "Triple my income: ₦450,000 to ₦1,350,000 a month",
      type: "amount",
      area: "Career",
      target: 1350000,
      unit: "₦",
      startValue: 450000,
      habit: { title: "Send a job application or career outreach", frequency: "weekly", times: 5 },
      items: [
        m(START, "Starting income: ₦450,000 a month", 450000),
        q(Q1, "Update my CV and LinkedIn profile for finance opportunities"),
        q(Q1, "Reposition my Upwork profile and start pitching"),
        q(Q1, "Begin intentional outreach to companies and finance professionals"),
        q(Q2, "Secure interviews and pursue higher-paying opportunities"),
        q(Q2, "Land at least one international freelance client"),
        q(Q3, "Push towards my target finance role"),
        q(Q3, "Grow my freelance client base"),
        q(Q4, "Review my career and income milestones"),
        q(Q4, "Push to achieve my triple-income target", 1350000),
      ],
    },
    {
      title: "Save ₦4,000,000",
      type: "amount",
      area: "Financial",
      target: 4000000,
      unit: "₦",
      habit: { title: "Review my finances and savings", frequency: "weekly", times: 1, stack: "Every Sunday" },
      items: [
        q(Q1, "Establish my savings and budgeting system"),
        q(Q2, "Review my income growth and savings progress"),
        q(Q3, "Assess my progress towards the ₦4 million savings goal"),
        q(Q4, "Complete my ₦4 million savings goal"),
      ],
    },
    {
      title: "Read 6 books",
      type: "count",
      area: "Personal growth",
      target: 6,
      unit: "books",
      habit: { title: "Read my book", frequency: "daily" },
      items: [q(Q2, "Complete at least three books by June", 3), q(Q4, "Complete my six-book target", 6)],
    },
    {
      // Her plan: 36 workout sessions per quarter (144 for the year).
      title: "Work out 36 times a quarter",
      type: "habit",
      area: "Physical",
      target: 144,
      habit: { title: "Work out", frequency: "weekly", times: 3 },
      items: [
        q(Q1, "36 workouts by the end of March", 36),
        q(Q2, "72 workouts by the end of June", 72),
        q(Q3, "108 workouts by the end of September", 108),
        q(Q4, "144 workouts by the end of December", 144),
      ],
    },
    {
      title: "Publish 48 videos",
      type: "count",
      area: "Career",
      target: 48,
      unit: "videos",
      habit: { title: "Publish a video", frequency: "weekly", times: 1 },
      items: [
        q(Q1, "Start publishing videos consistently"),
        q(Q2, "Improve my video content quality and consistency"),
        q(Q3, "Strengthen my personal brand and visibility"),
      ],
    },
    {
      title: "Establish my business",
      type: "milestones",
      area: "Career",
      habit: { title: "", frequency: "weekly", times: 1 },
      items: [
        q(Q1, "Research and validate my business idea"),
        q(Q2, "Launch my business or start generating revenue from it"),
        q(Q3, "Improve business sales and revenue"),
        q(Q4, "Review my business performance"),
      ],
    },
    {
      title: "Read and study Scripture daily",
      type: "habit",
      area: "Spiritual",
      habit: { title: "Read and study Scripture", frequency: "daily" },
      items: [],
    },
  ],
  items: [
    q(Q1, "Build a realistic study, fitness and devotional routine"),
    q(Q3, "Review my investment in skills and professional development"),
    q(Q4, "Evaluate my personal, spiritual and professional growth"),
    q(Q4, "Set my priorities for 2028"),
  ],
};

export const PLANS: PlanTemplate[] = [oluwaseun, godsfavour];
