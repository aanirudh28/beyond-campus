import type { Guide } from '@/lib/guides'

export const guesstimateQuestionsGuide: Guide = {
  slug: 'guesstimate-questions-with-answers',
  title: 'Guesstimate Questions with Answers: 7 Solved Examples, the Framework and 15 to Practise',
  seoTitle: 'Guesstimate Questions with Answers (7 Solved, India) + Free PDF Books',
  description:
    'What a guesstimate is, the four ways to break one down, India numbers to start from, seven fully solved guesstimate questions (chai, weddings, smartphones, diapers, a cafe, petrol pumps, salons), 15 practice questions with hints and the free SRCC guesstimates book.',
  category: 'CONSULTING',
  datePublished: '2026-12-24',
  dateModified: '2026-12-24',
  readMinutes: 12,
  md: String.raw`
**A guesstimate is an interview question that asks you to estimate a number you cannot look up, such as "how many cups of chai are sold in Mumbai every day", using logic, sensible assumptions and simple arithmetic.** The interviewer does not care about the exact answer. They are grading how you break the problem down, whether your assumptions are reasonable and whether you check your result.

Guesstimates come up in consulting interviews, Founder’s Office and strategy roles, product and analytics rounds, and the case round of many fresher hiring drives. This page gives you the method, seven solved guesstimate questions with full working, and fifteen more to practise.

## Guesstimate vs market sizing

The two words are used almost interchangeably. A **market sizing** question asks for the size of a market, usually in units or rupees ("what is the annual market for diapers in India?"). A **guesstimate** is broader: it can be any number, such as the number of petrol pumps in a city or the daily revenue of one cafe. The method is the same.

## How interviewers grade a guesstimate

| What they look for | What it sounds like |
|---|---|
| Clarifying the question | "Do we mean all tea, or only tea sold outside the home?" |
| A clear structure before any maths | "I’ll start from population, segment by age, then estimate usage." |
| Reasonable, stated assumptions | "I’ll assume half of working-age adults buy tea outside at least once a day." |
| Clean arithmetic with round numbers | 1.4 billion, not 1.428 billion |
| A sanity check | "That works out to one stall per 300 people, which feels right for Mumbai." |

Say your structure out loud before you calculate. Most candidates who struggle with guesstimates jump into numbers and lose the interviewer by the second step.

## The four ways to break down any guesstimate

| Approach | Start from | Best for |
|---|---|---|
| Demand side (population) | People or households, then who uses it and how often | Consumer products: chai, phones, diapers |
| Supply side (capacity) | How much one unit can serve, times the number of units | Shops, pumps, salons, restaurants, airports |
| Life cycle (cohort) | People entering a life stage each year | Weddings, births, first jobs, college admissions |
| Installed base and replacement | Total items in use divided by how long each lasts | Phones, cars, ACs, laptops |

Strong answers often use one approach to estimate and a second to cross-check.

## India numbers to start from

Round numbers are fine. Interviewers want a defensible starting point, not a census.

| Number | Round figure to use |
|---|---|
| India population | 140 crore (1.4 billion) |
| Average household size | 4 to 4.5 people |
| Households in India | About 30 crore |
| Urban share of population | About 35% |
| Births per year | About 2.3 crore |
| Size of one age group (people of any single age) | About 2.3 crore |
| Mumbai metro population | About 2 crore |
| Bengaluru population | About 1.3 crore |
| Working-age share (15 to 64) | About 65% to 70% |

## 7 guesstimate questions with answers

### 1. How many cups of chai are sold outside homes in Mumbai every day?

**Clarify:** tea bought at stalls, offices and cafes; not tea made at home.

**Structure:** population, then the share who buy tea outside, then cups per person.

| Step | Assumption | Result |
|---|---|---|
| Mumbai population | 2 crore | 20 million |
| Working-age adults | 70% | 14 million |
| Buy tea outside on a typical day | 50% | 7 million |
| Cups per buyer per day | 1.5 | **About 1.05 crore cups a day** |

**Cross-check from the supply side:** if there is one tea stall or counter for every 300 people, that is about 67,000 outlets. At 150 cups each per day, that gives about 1 crore cups. Both routes land in the same place, which is what you want to say out loud.

### 2. How many weddings take place in India every year?

**Approach:** life cycle. Every year, one age group reaches marrying age.

| Step | Assumption | Result |
|---|---|---|
| People in one age group | About 2.3 crore | 23 million |
| Share who marry at some point | 90% | About 2.1 crore people |
| Two people per wedding | Divide by 2 | **About 1 crore weddings a year** |

This is a good one to show the interviewer you know when a simple approach is enough. You do not need to estimate the average age of marriage, because each year roughly one full age group reaches it.

### 3. How many smartphones are sold in India each year?

**Approach:** installed base and replacement.

| Step | Assumption | Result |
|---|---|---|
| Population aged 12 and above | 80% of 140 crore | 112 crore |
| Share who use a smartphone | 60% | About 67 crore users |
| Average replacement cycle | 4 years | About 17 crore phones a year |
| Less hand-me-downs and second-hand phones | 10% | **About 15 crore new phones a year** |

**Sanity check:** this is close to the roughly 150 million phones industry trackers report India ships in a year. In the interview you will not have that number. Say instead: "That is about one new phone a year for every nine people, which feels plausible."

### 4. How many diapers are used in India in a year?

**Approach:** demand side, segmented by urban and rural, because usage is very different.

| Step | Assumption | Result |
|---|---|---|
| Babies under 2.5 years | 2.3 crore births x 2.5 years | About 5.5 crore |
| Urban babies using diapers | 35% urban x 50% usage | 17.5% of babies |
| Rural babies using diapers | 65% rural x 10% usage | 6.5% of babies |
| Babies using diapers | 24% of 5.5 crore | About 1.3 crore |
| Diapers per baby per day | 3 (many use them only at night or outside) | About 4 crore a day |
| Per year | x 365 | **About 1,450 crore (14.5 billion) diapers** |

The segmentation is the point of this question. A candidate who assumes every baby uses six diapers a day ends up five times too high.

### 5. What is the daily revenue of a busy cafe in a metro mall?

**Approach:** supply side. Seats, how often they fill, and what each customer spends.

| Step | Assumption | Result |
|---|---|---|
| Seats | 40 | |
| Average stay | 45 minutes, so each seat turns about 1.33 times an hour | |
| Peak hours (4 hours at 80% full) | 40 x 0.8 x 1.33 x 4 | About 170 customers |
| Off-peak hours (8 hours at 30% full) | 40 x 0.3 x 1.33 x 8 | About 130 customers |
| Takeaway orders | About 100 | About 400 customers in all |
| Average spend per customer | ₹300 | **About ₹1.2 lakh a day** |

That is about ₹36 lakh a month and ₹4 to 4.5 crore a year. If the interviewer asks a follow-up on profit, rent and staff are the two costs to estimate next.

### 6. How many petrol pumps does a city of 1 crore people need?

**Approach:** demand for fuel fills, divided by how many fills one pump can handle.

| Step | Assumption | Result |
|---|---|---|
| Households | 1 crore / 4 | 25 lakh |
| Two-wheelers | 0.8 per household | 20 lakh |
| Cars | 0.25 per household | About 6 lakh |
| Fills per vehicle | Once a week | About 3.75 lakh fills a day |
| One pump at full use | 8 nozzles x 16 hours x 15 fills an hour | About 1,900 fills a day |
| Realistic use | 40% | About 770 fills a day |
| Pumps for private vehicles | 3.75 lakh / 770 | About 490 |
| Add commercial vehicles | +20% | **About 600 petrol pumps** |

Utilisation is the assumption interviewers like to push on. Pumps are crowded in the evening and empty at 3 pm, so 40% average use is defensible.

### 7. How many hair salons are there in Pune?

**Approach:** demand side for visits, supply side for capacity.

| Step | Assumption | Result |
|---|---|---|
| Pune population | 70 lakh, about half men | 36 lakh men, 34 lakh women |
| Men’s haircuts | Every 5 weeks | About 1 lakh a day |
| Women using salons | 50%, a visit every 8 weeks | About 30,000 a day |
| Salon visits a day | | About 1.3 lakh |
| One salon’s capacity | 3 chairs x 10 hours x 1.5 customers an hour x 60% use | About 27 customers a day |
| Salons | 1.3 lakh / 27 | **About 5,000 salons** |

State that you are counting small neighbourhood barbers as salons. Clarifying what counts is worth as many marks as the maths.

## 15 guesstimate questions to practise

Try each one in under five minutes, out loud, then compare your structure with the hint.

| Question | Hint: approach to start with |
|---|---|
| How many cars are sold in India in a year? | Installed base and replacement, plus first-time buyers |
| How many people use the Delhi Metro on a weekday? | Demand side: commuters by mode of transport |
| How many pizzas are delivered in Bengaluru on a Saturday? | Demand side: households that order, and how often |
| How many ATMs does India need? | Supply side: withdrawals a day, divided by what one ATM handles |
| How many flights take off from Mumbai airport every day? | Supply side: runway slots per hour and operating hours |
| What is the annual revenue of a multiplex screen? | Supply side: seats, shows, occupancy, ticket and food spend |
| How many students sit for the CA Foundation exam each year? | Life cycle: commerce students in Class 12 and the share who choose CA |
| How many laptops are sold in India in a year? | Installed base by segment: students, offices, homes |
| How many tennis balls are sold in India in a year? | Demand side: cricket players, not tennis players |
| How many dentists does a city of 50 lakh need? | Visits a year, divided by what one dentist sees |
| How much toothpaste is sold in India in a year? | Demand side: users, grams per brushing, times per day |
| How many ride-hailing trips happen in Hyderabad daily? | Demand side: commuters by mode, plus airport and late-night trips |
| How many wedding photographers are there in India? | Weddings a year, divided by weddings one photographer covers |
| What is the market for school bags in India? | Life cycle: school students, replacement every one to two years |
| How many coaching institutes are there in Kota? | Students, divided by average students per institute |

## Common mistakes to avoid

- **Precise numbers too early.** Use 140 crore, not 142.86 crore. Round numbers keep the maths in your head and the interviewer with you.
- **Not segmenting.** Urban and rural, men and women, two-wheelers and cars. Segments are where the insight lives.
- **Silent calculating.** Talk while you work. A guesstimate is a conversation, not a written test.
- **No sanity check.** End every answer with one line that tests it: per person, per household or against a number you know.
- **Defending a bad assumption.** If the interviewer pushes back, adjust it and redo that one step. Flexibility is part of the score.

## Free guesstimate books and casebooks (PDF)

If you searched for an IIM guesstimate book or a guesstimate PDF, these are the free resources to use:

- **SRCC Guesstimates Book, Volumes 1 to 6:** six volumes of solved guesstimates, worked in the same style as this page. Free on our [consulting resources page](/resources/consulting).
- **IIM Ahmedabad, IIM Bangalore, IIM Calcutta, IIM Lucknow and ISB casebooks:** full case interviews. Practise guesstimates first, then move to full cases. All free on the same [consulting resources page](/resources/consulting).
- **Timed market sizing practice:** our [market sizing aptitude questions](/aptitude/market-sizing) test the same skill in a multiple-choice format, useful before online tests.

## Common questions

**What is a guesstimate in an interview?** A question that asks you to estimate a number you cannot look up, such as the number of cars sold in India in a year, using logic and assumptions. The interviewer grades your structure and reasoning, not the final number.

**How do you solve a guesstimate?** Clarify what is being counted, choose an approach (demand side, supply side, life cycle or replacement), state round-number assumptions, calculate out loud and finish with a sanity check.

**How long should a guesstimate answer take?** Usually five to ten minutes in an interview. Practise getting a clear structure on the table within the first minute.

**Which roles ask guesstimate questions?** Consulting (including the knowledge and capability teams at BCG, Bain and McKinsey that hire graduates), Founder’s Office, strategy, product, analytics and some finance roles. Read [how to break into consulting without an IIM tag](/guides/consulting-internship-without-an-iim) and the [Founder’s Office guide](/guides/founders-office-roles-for-freshers).

**Do I need to memorise India’s statistics?** Only a handful: population, households, urban share and births a year. The table above is enough for almost every guesstimate.

**Where can I practise guesstimates with feedback?** Practise out loud with a friend using the list above. If you want a mentor to run guesstimates and cases with you before interviews, the [Placement Cohort](/cohort) includes mentor-led interview prep.
`,
}
