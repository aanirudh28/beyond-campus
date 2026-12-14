// The results wall — real placed students. Add a new entry + photo in
// public/results/ and it appears on /results automatically.
// Photos: square webp, processed from founder's student-results intake folder.

export interface StudentResult {
  slug: string
  name: string
  photo?: string   // omit to fall back to an initials avatar
  college?: string
  company: string
  companyLogo?: string   // path under /public — rendered as white monochrome
  logoH?: number         // render height for the logo, px
  role?: string          // omit until the founder confirms the title — never guess one
  alsoOffers?: string    // other offers they turned down, e.g. 'Snabbit, Nykaa'
  location?: string
  quote?: string   // only ever the student's own/approved words
  story?: string   // one factual line in OUR voice (shown without quote marks) when we have no quote. Facts only.
  daysToOffer?: number
  badge?: string   // overrides the default 'PLACED' badge text, e.g. '2 OFFERS'
  linkedin?: string
  domain: 'consulting' | 'finance' | 'marketing' | 'bd' | 'operations' | 'other'
}

// Order matters: the homepage renders the first six of these.
export const RESULTS: StudentResult[] = [
  {
    slug: 'vyom',
    name: 'Vyom',
    photo: '/results/vyom.webp',
    company: 'Tata 1mg',
    companyLogo: '/logos/tata-1mg.png',
    logoH: 30,
    role: "Founder's Office",
    alsoOffers: 'S&P Global',
    badge: '2 OFFERS',
    story: "Got offers from Tata 1mg and S&P Global, and chose the Founder's Office role at Tata 1mg.",
    domain: 'other',
  },
  {
    slug: 'karnveer',
    name: 'Karnveer Bhalla',
    photo: '/results/karnveer.webp',
    college: 'Christ University',
    company: 'Client Associates',
    companyLogo: '/logos/client-associates.png',
    logoH: 30,
    role: 'Junior Banker',
    location: 'Gurgaon',
    quote: 'Thanks. All because of your help.',
    daysToOffer: 12,
    linkedin: 'https://www.linkedin.com/in/karnveer-bhalla/',
    domain: 'finance',
  },
  {
    slug: 'suhani',
    name: 'Suhani Agarwal',
    photo: '/results/suhani.webp',
    company: 'Plum',
    companyLogo: '/logos/plum.png',
    logoH: 26,
    role: 'Marketing Executive',
    alsoOffers: 'Snabbit, Nykaa',
    badge: '3 OFFERS',
    quote: 'It didn’t hand me a job. It gave me the direction I’d been missing all those months.',
    linkedin: 'https://lnkd.in/p/gB5KtAn5',
    domain: 'other',
  },
  {
    slug: 'ayushi',
    name: 'Ayushi Kacholia',
    photo: '/results/ayushi-kacholia.webp',
    college: 'Delhi University',
    company: 'Citi',
    companyLogo: '/logos/citi.svg',
    logoH: 22,
    role: 'Commercial Banking',
    quote: 'Thank you for your constant support in my job hunting journey. Really grateful.',
    domain: 'finance',
  },
  {
    slug: 'adya',
    name: 'Adya Pandey',
    photo: '/results/adya.webp',
    college: 'LSR, Delhi',
    company: 'EY & Times of India',
    companyLogo: '/logos/ey-timesofindia.png',
    logoH: 44,
    role: "Founder's Office",
    location: 'Delhi NCR',
    quote: "Giving so much advice and being kind and helpful to someone you don't even know at all is something I would have never expected outta that crazy app LinkedIn. But it has made me believe a lot in people, and how far they can lead someone with just their words. Thank you so much!",
    badge: '2 OFFERS',
    linkedin: 'https://www.linkedin.com/in/adya-pandey-662223300/',
    domain: 'other',
  },
  {
    slug: 'susmita',
    name: 'Susmita B',
    photo: '/results/susmita.webp',
    college: 'St. Aloysius University',
    company: 'Gain.pro',
    companyLogo: '/logos/gainpro.png',
    logoH: 22,
    role: 'Analyst — PE Intelligence',
    location: 'Bangalore',
    quote: "Anirudh and Sanya both were very helpful, and I couldn't have asked for better support. From day 1, I got immense help — from my resume till the interview.",
    linkedin: 'https://www.linkedin.com/in/susmita-b-022439277/',
    domain: 'finance',
  },
  {
    slug: 'aman',
    name: 'Aman Sharma',
    photo: '/results/aman.webp',
    company: 'S&P Global',
    companyLogo: '/logos/snp-global.png',
    logoH: 20,
    role: 'FinOps',
    quote: 'Anirudh and Sanya bring a wealth of experience and provide incredibly practical advice throughout the process.',
    domain: 'finance',
  },
  {
    slug: 'ayush-shukla',
    name: 'Ayush Shukla',
    photo: '/results/ayush-iac.webp',
    company: 'IAC',
    companyLogo: '/logos/iac.png',
    logoH: 30,
    role: 'Associate, Trade and Investment',
    quote: 'Have been in touch with Anirudh for the past 5 months, and the way he hypes me up is just awesome. He has more confidence in me than I have on myself.',
    domain: 'other',
  },
  {
    slug: 'rohil',
    name: 'Rohil',
    photo: '/results/rohil.webp',
    company: 'S&P Global',
    companyLogo: '/logos/snp-global.png',
    logoH: 20,
    role: 'FinOps',
    story: 'Rohil and Aman both landed FinOps roles at S&P Global, in two separate searches.',
    domain: 'finance',
  },
  {
    slug: 'vani',
    name: 'Vani Gupta',
    photo: '/results/vani.webp',
    company: 'Pocket FM',
    companyLogo: '/logos/pocket-fm.png',
    logoH: 34,
    role: 'Program Manager',
    story: 'Program Manager at Pocket FM, the audio series app with millions of listeners.',
    domain: 'other',
  },
  {
    slug: 'lakshay',
    name: 'Lakshay Bansal',
    photo: '/results/lakshay.webp',
    company: 'Snabbit',
    companyLogo: '/logos/snabbit.png',
    logoH: 18,
    role: 'Program Management',
    story: 'Joined the program team at Snabbit, the on-demand home services startup.',
    domain: 'operations',
  },
  {
    slug: 'tulsi',
    name: 'Tulsi Bhushan',
    photo: '/results/tulsi.webp',
    company: 'MyGate',
    companyLogo: '/logos/mygate.png',
    logoH: 24,
    role: 'Account Manager',
    story: 'Account Manager at MyGate, the app that runs security and visitor entry for housing societies.',
    domain: 'other',
  },
  {
    slug: 'mehul',
    name: 'Mehul',
    photo: '/results/mehul.webp',
    company: 'District by Zomato',
    companyLogo: '/logos/district.png',
    logoH: 30,
    role: 'Central Ad Ops Analyst',
    story: "Ad ops analyst at District, Zomato's app for movies, events and dining out.",
    domain: 'other',
  },
  {
    slug: 'jahnvi',
    name: 'Jahnvi Sharma',
    photo: '/results/jahnvi.webp',
    company: 'Aon',
    companyLogo: '/logos/aon.svg',
    logoH: 22,
    role: 'Analyst',
    story: 'Analyst at Aon, the global risk, insurance and consulting firm.',
    domain: 'other',
  },
  {
    slug: 'nida',
    name: 'Nida Tanweer',
    photo: '/results/nida.webp',
    college: 'LSR, Delhi',
    company: 'Macquarie Group',
    companyLogo: '/logos/macquarie.png',
    logoH: 38,
    role: 'Corporate Actions Team',
    location: 'Gurgaon',
    quote: "I'm really thankful to Sanya for guiding me throughout my off-campus job hunt. Her support and guidance helped me navigate the process with confidence and stay on track during a challenging journey.",
    linkedin: 'https://www.linkedin.com/in/nida-tanweer-617b2b269/',
    domain: 'finance',
  },
  {
    slug: 'ayush',
    name: 'Ayush',
    photo: '/results/ayush.webp',
    company: 'Highspring',
    companyLogo: '/logos/highspring.png',
    logoH: 30,
    role: 'Associate Analyst',
    location: 'Gurgaon',
    quote: 'Anirudh and Sanya were super supportive in the entire process. They were prompt to respond. Thankful to them for being there during the entire journey.',
    domain: 'consulting',
  },
  {
    slug: 'aagman',
    name: 'Aagman',
    photo: '/results/aagman.webp',
    company: 'Blinkit',
    companyLogo: '/logos/blinkit.png',
    logoH: 22,
    role: 'Category Team',
    quote: 'Again, thank you so much! I tailored my message just the way Anirudh told me and reached out to alumni for internal referrals.',
    domain: 'operations',
  },
  {
    slug: 'bhavna',
    name: 'Bhavna Sharma',
    company: 'Nugget by Zomato',
    role: 'Strategy',
    quote: 'A big thank you to Anirudh Agarwal and Sanya Srivastava for helping me refine my resume, prepare for mock interviews, and navigate every doubt with confidence.',
    linkedin: 'https://lnkd.in/p/gfJcm8Kr',
    domain: 'consulting',
  },
  {
    slug: 'rupankar',
    name: 'Rupankar M',
    company: 'Publicis Sapient',
    role: 'Human Resources',
    quote: 'A huge thank you to Beyond Campus for the mentorship and resources',
    linkedin: 'https://lnkd.in/p/gQn_6fDB',
    domain: 'other',
  },
]

// Fastest offer on the wall, for the results-page stat. Derived so it keeps
// itself honest as students are added.
export const FASTEST_DAYS = Math.min(
  ...RESULTS.map(r => r.daysToOffer).filter((d): d is number => typeof d === 'number')
)

// Posts students wrote about us on LinkedIn, shown as real screenshots (public/linkedin/,
// cropped from LinkedIn's public embed of each post; '• • •' marks where text was skipped).
// `alt` is the visible text, word for word, for screen readers and search.
export interface LinkedInPost {
  name: string
  outcome: string     // our one-glance label for what the post is about
  url: string
  shot: string
  w: number
  h: number
  alt: string
}

export const LINKEDIN_POSTS: LinkedInPost[] = [
  {
    name: 'Rupankar M',
    outcome: 'Publicis Sapient · HR',
    url: 'https://lnkd.in/p/gQn_6fDB',
    shot: '/linkedin/rupankar.webp', w: 1108, h: 878,
    alt: "LinkedIn post by Rupankar M: From 800 cold emails to my first job in HR! I'm super excited to share that I've officially started my professional journey with Publicis Sapient. A huge thank you to Beyond Campus for the mentorship and resources, Sanya Srivastava and Anirudh Agarwal for their guidance, mock interviews, and constant insights.",
  },
  {
    name: 'Suhani Agarwal',
    outcome: 'Job seeker → Marketing mentor',
    url: 'https://lnkd.in/p/gB5KtAn5',
    shot: '/linkedin/suhani.webp', w: 1108, h: 1112,
    alt: "LinkedIn post by Suhani Agarwal: From a job seeker to a Marketing Mentor. 7 months ago, I was a job seeker in this brutal job market. That's when I joined Beyond Campus. It didn't hand me a job. It gave me the direction I'd been missing all those months.",
  },
  {
    name: 'Bhavna Sharma',
    outcome: 'Nugget by Zomato · Strategy',
    url: 'https://lnkd.in/p/gfJcm8Kr',
    shot: '/linkedin/bhavna.webp', w: 1108, h: 438,
    alt: "LinkedIn post by Bhavna Sharma: Excited to share that I've joined Nugget by Zomato in Strategy. A big thank you to Anirudh Agarwal and Sanya Srivastava for helping me refine my resume, prepare for mock interviews, and navigate every doubt with confidence.",
  },
  {
    name: 'Reesa Kaur',
    outcome: 'Cohort 1 student → Cohort 3 mentor',
    url: 'https://lnkd.in/p/gWhwSwBm',
    shot: '/linkedin/reesa.webp', w: 1108, h: 843,
    alt: "LinkedIn post by Reesa Kaur: From being a mentee in Cohort 1 to becoming a mentor in Cohort 3. Beyond Campus made it extra special with the sweetest hamper and a lovely letter. Feeling extra grateful for this little community.",
  },
]
