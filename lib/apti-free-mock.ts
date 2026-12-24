// The free public placement mock at /aptitude/free-mock-test. Original questions
// written for this page (not from the private Apti bank), shaped like the first
// aptitude round at Big 4, banks and consulting firms: quant, logical, verbal, DI.
// Every answer is worked in its solution; keep it that way when editing.

export type MockSection = 'Quantitative Aptitude' | 'Logical Reasoning' | 'Verbal Ability' | 'Data Interpretation'

export interface MockQuestion {
  id: string
  section: MockSection
  topic: string
  topicHref?: string // an existing /aptitude/<topic> page, for internal links
  stem: string
  table?: { head: string[]; rows: string[][] }
  options: string[]
  answer: number // index into options
  solution: string
  shortcut?: string
}

const DI_TABLE = {
  head: ['Year', 'Revenue (₹ crore)', 'Profit (₹ crore)'],
  rows: [
    ['2022', '120', '18'],
    ['2023', '150', '24'],
    ['2024', '180', '27'],
  ],
}

export const MOCK_MINUTES = 20

export const MOCK_QUESTIONS: MockQuestion[] = [
  {
    id: 'q1', section: 'Quantitative Aptitude', topic: 'Percentages',
    stem: 'The price of a phone rises by 20% and then falls by 20%. What is the net change in its price?',
    options: ['No change', '4% decrease', '4% increase', '2% decrease'],
    answer: 1,
    solution: 'Take the price as 100. After a 20% rise it is 120. A 20% fall on 120 is 24, so the price becomes 96. That is a 4% decrease.',
    shortcut: 'Successive changes of +a% and −a% always give a net loss of a²/100 %. Here 20²/100 = 4%.',
  },
  {
    id: 'q2', section: 'Quantitative Aptitude', topic: 'Profit and loss',
    stem: 'A shopkeeper marks a shirt 40% above its cost price and then gives a 25% discount on the marked price. What is the profit percentage?',
    options: ['15% profit', '5% profit', '5% loss', '10% profit'],
    answer: 1,
    solution: 'Let cost be 100. Marked price = 140. A 25% discount on 140 is 35, so the selling price is 105. Profit = 5 on a cost of 100, which is 5%.',
    shortcut: 'Multiply the factors: 1.40 × 0.75 = 1.05, so 5% profit.',
  },
  {
    id: 'q3', section: 'Quantitative Aptitude', topic: 'Time and work',
    stem: 'A can finish a piece of work in 12 days and B can finish it in 18 days. Working together, how many days will they take?',
    options: ['7.2 days', '7.5 days', '6 days', '15 days'],
    answer: 0,
    solution: 'In one day A does 1/12 and B does 1/18 of the work. Together: 1/12 + 1/18 = 3/36 + 2/36 = 5/36 per day. Time = 36/5 = 7.2 days.',
    shortcut: 'For two people: (a × b) / (a + b) = (12 × 18) / 30 = 7.2.',
  },
  {
    id: 'q4', section: 'Quantitative Aptitude', topic: 'Time, speed and distance', topicHref: '/aptitude/time-speed-distance',
    stem: 'A train 150 m long runs at 54 km/h. How long does it take to cross a platform 300 m long?',
    options: ['20 seconds', '25 seconds', '30 seconds', '36 seconds'],
    answer: 2,
    solution: 'Convert speed: 54 km/h × 5/18 = 15 m/s. To cross the platform the train covers its own length plus the platform: 150 + 300 = 450 m. Time = 450 / 15 = 30 seconds.',
    shortcut: 'km/h to m/s: multiply by 5/18. Platform questions always add both lengths.',
  },
  {
    id: 'q5', section: 'Quantitative Aptitude', topic: 'Simple and compound interest',
    stem: 'What is the difference between compound interest and simple interest on ₹10,000 at 10% per annum for 2 years (compounded annually)?',
    options: ['₹50', '₹100', '₹110', '₹210'],
    answer: 1,
    solution: 'Simple interest = 10,000 × 10% × 2 = ₹2,000. Compound amount = 10,000 × 1.1 × 1.1 = ₹12,100, so compound interest = ₹2,100. Difference = ₹100.',
    shortcut: 'For 2 years, CI − SI = P × (r/100)² = 10,000 × 0.01 = ₹100.',
  },
  {
    id: 'q6', section: 'Quantitative Aptitude', topic: 'Ratios and ages',
    stem: 'The ages of A and B are in the ratio 3 : 5. After 6 years the ratio will be 9 : 13. What is A’s present age?',
    options: ['12 years', '15 years', '18 years', '9 years'],
    answer: 0,
    solution: 'Let the ages be 3x and 5x. Then (3x + 6) / (5x + 6) = 9 / 13. Cross-multiply: 39x + 78 = 45x + 54, so 6x = 24 and x = 4. A is 3 × 4 = 12 years old.',
    shortcut: 'Test the options: if A = 12, B = 20; in 6 years 18 : 26 = 9 : 13. Correct.',
  },
  {
    id: 'q7', section: 'Logical Reasoning', topic: 'Number series',
    stem: 'Find the next number in the series: 3, 7, 15, 31, 63, ?',
    options: ['125', '127', '129', '126'],
    answer: 1,
    solution: 'Each term is double the previous plus 1: 3×2+1 = 7, 7×2+1 = 15, and so on. 63 × 2 + 1 = 127.',
    shortcut: 'The gaps are 4, 8, 16, 32, so the next gap is 64: 63 + 64 = 127.',
  },
  {
    id: 'q8', section: 'Logical Reasoning', topic: 'Coding-decoding', topicHref: '/aptitude/coding-decoding',
    stem: 'In a certain code, CAT is written as DBU. How is DOG written in that code?',
    options: ['EPH', 'ENH', 'CPF', 'EPG'],
    answer: 0,
    solution: 'Each letter moves one place forward: C→D, A→B, T→U. Apply the same to DOG: D→E, O→P, G→H, giving EPH.',
  },
  {
    id: 'q9', section: 'Logical Reasoning', topic: 'Syllogisms',
    stem: 'Statements: All managers are graduates. Some graduates are athletes.\nConclusions: I. Some managers are athletes. II. Some athletes are graduates.\nWhich conclusion follows?',
    options: ['Only I follows', 'Only II follows', 'Both follow', 'Neither follows'],
    answer: 1,
    solution: 'II follows: "some graduates are athletes" can be reversed to "some athletes are graduates". I does not follow: the athletes who are graduates may be graduates who are not managers, so no link between managers and athletes is certain.',
    shortcut: 'A "some" statement can always be reversed. A conclusion that links two groups through a "some" in the middle is never certain.',
  },
  {
    id: 'q10', section: 'Logical Reasoning', topic: 'Blood relations',
    stem: 'Pointing to a man, Riya says: "He is the son of my grandfather’s only son." How is the man related to Riya?',
    options: ['Cousin', 'Brother', 'Uncle', 'Father'],
    answer: 1,
    solution: 'Riya’s grandfather’s only son must be Riya’s father. The son of Riya’s father is Riya’s brother.',
    shortcut: '"Only son" of a grandparent is always the parent. Collapse it first, then read the rest.',
  },
  {
    id: 'q11', section: 'Verbal Ability', topic: 'Vocabulary',
    stem: 'Choose the word closest in meaning to METICULOUS.',
    options: ['Careless', 'Thorough', 'Hasty', 'Timid'],
    answer: 1,
    solution: 'Meticulous means showing great attention to detail, which is closest to thorough. Careless and hasty are near-opposites.',
  },
  {
    id: 'q12', section: 'Verbal Ability', topic: 'Error spotting',
    stem: 'Find the part of the sentence with an error:\n"Neither the manager (A) / nor the interns (B) / was aware of the change (C) / No error (D)"',
    options: ['A', 'B', 'C', 'D'],
    answer: 2,
    solution: 'With "neither ... nor", the verb agrees with the subject closest to it. That is "the interns", which is plural, so the sentence needs "were aware", not "was aware". The error is in part C.',
  },
  {
    id: 'q13', section: 'Verbal Ability', topic: 'Sentence completion',
    stem: 'Fill in the blank: "The board rejected the proposal ______ it lacked a clear financial plan."',
    options: ['although', 'because', 'unless', 'despite'],
    answer: 1,
    solution: 'The second half gives the reason for the rejection, so the connector must show cause: "because". "Although" and "despite" show contrast, and "unless" shows a condition.',
  },
  {
    id: 'q14', section: 'Data Interpretation', topic: 'Growth rates',
    stem: 'Using the table, by what percentage did revenue grow from 2023 to 2024?',
    table: DI_TABLE,
    options: ['20%', '25%', '30%', '16.7%'],
    answer: 0,
    solution: 'Revenue rose from 150 to 180, an increase of 30. Growth = 30 / 150 × 100 = 20%. The trap is dividing by the new value (30 / 180 = 16.7%).',
    shortcut: 'Growth is always divided by the starting value.',
  },
  {
    id: 'q15', section: 'Data Interpretation', topic: 'Margins',
    stem: 'Using the same table, in which year was the profit margin (profit as a % of revenue) the highest?',
    table: DI_TABLE,
    options: ['2022', '2023', '2024', 'Same in all years'],
    answer: 1,
    solution: 'Margins: 2022 = 18 / 120 = 15%. 2023 = 24 / 150 = 16%. 2024 = 27 / 180 = 15%. The highest margin is in 2023, even though 2024 had the highest profit.',
    shortcut: 'Highest profit and highest margin are different questions. Compute the ratio every time.',
  },
]

export const MOCK_SECTIONS: MockSection[] = ['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability', 'Data Interpretation']
