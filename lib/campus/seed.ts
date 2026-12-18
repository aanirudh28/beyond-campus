// Campus Connect starter data. Companies are well-known fresher / campus recruiters in India,
// from public hiring history. They start as Tier C ("likely fit, verify"): a human confirms
// current fresher openings with one click before they are treated as verified.

import type { CampusState, Company, Institution } from './types'

export const SECTORS: { key: string; label: string; roles: string }[] = [
  { key: 'bfsi', label: 'BFSI', roles: 'Relationship Manager, Credit / Risk Analyst, Operations Analyst, Fund Accounting, Management Trainee' },
  { key: 'consulting', label: 'Consulting & Professional Services', roles: 'Analyst, Associate Consultant, Audit / Tax Associate, Research Analyst' },
  { key: 'fmcg', label: 'FMCG & Consumer', roles: 'Sales Officer, Area Sales Trainee, Management Trainee, Supply Chain Trainee, Brand Associate' },
  { key: 'pharma', label: 'Pharma & Healthcare', roles: 'Medical Representative, Business Executive, Operations Executive, Analyst, Hospital Admin Trainee' },
  { key: 'it-gcc', label: 'IT Services & GCCs (business roles)', roles: 'Process Associate, Business Analyst, Finance & Accounting Associate, HR Operations, Customer Success' },
  { key: 'startups', label: 'E-commerce & Startups', roles: 'Business Development Associate, Category Associate, Operations Executive, Founder\'s Office Associate' },
  { key: 'analytics', label: 'Analytics, Research & KPO', roles: 'Business Analyst, Research Associate, Data Analyst, Equity / Credit Research Associate' },
]

const RAW: Record<string, [string, string][]> = {
  bfsi: [
    ['HDFC Bank', 'hdfcbank.com'], ['ICICI Bank', 'icicibank.com'], ['Axis Bank', 'axisbank.com'], ['Kotak Mahindra Bank', 'kotak.com'],
    ['IndusInd Bank', 'indusind.com'], ['Yes Bank', 'yesbank.in'], ['IDFC FIRST Bank', 'idfcfirstbank.com'], ['Federal Bank', 'federalbank.co.in'],
    ['RBL Bank', 'rblbank.com'], ['Bajaj Finance', 'bajajfinserv.in'], ['Tata Capital', 'tatacapital.com'], ['Aditya Birla Capital', 'adityabirlacapital.com'],
    ['Shriram Finance', 'shriramfinance.in'], ['Muthoot Finance', 'muthootfinance.com'], ['HDFC Life', 'hdfclife.com'], ['ICICI Prudential Life', 'iciciprulife.com'],
    ['SBI Life Insurance', 'sbilife.co.in'], ['ICICI Lombard', 'icicilombard.com'], ['Goldman Sachs', 'gs.com'], ['J.P. Morgan', 'jpmorganchase.com'],
    ['Morgan Stanley', 'morganstanley.com'], ['Deutsche Bank', 'db.com'], ['HSBC', 'hsbc.co.in'], ['Standard Chartered', 'sc.com'],
    ['Barclays', 'barclays.com'], ['Wells Fargo', 'wellsfargo.com'], ['State Street', 'statestreet.com'], ['Northern Trust', 'northerntrust.com'],
    ['BNY', 'bny.com'], ['American Express', 'americanexpress.com'], ['Fidelity International', 'fidelityinternational.com'], ['Aon', 'aon.com'],
    ['Paytm', 'paytm.com'], ['PhonePe', 'phonepe.com'], ['Razorpay', 'razorpay.com'], ['Zerodha', 'zerodha.com'], ['Groww', 'groww.in'],
    ['Motilal Oswal', 'motilaloswal.com'],
  ],
  consulting: [
    ['Deloitte', 'deloitte.com'], ['EY', 'ey.com'], ['KPMG', 'kpmg.com'], ['PwC India', 'pwc.in'], ['Grant Thornton Bharat', 'grantthornton.in'],
    ['BDO India', 'bdo.in'], ['RSM India', 'rsmindia.in'], ['Nexdigm', 'nexdigm.com'], ['Protiviti', 'protiviti.com'], ['Alvarez & Marsal', 'alvarezandmarsal.com'],
    ['Kroll', 'kroll.com'], ['Ankura', 'ankura.com'], ['ZS Associates', 'zs.com'], ['McKinsey & Company (knowledge teams)', 'mckinsey.com'],
    ['BCG (knowledge teams)', 'bcg.com'], ['Bain Capability Network', 'bain.com'], ['Kearney', 'kearney.com'], ['Accordion', 'accordion.com'],
    ['Gartner', 'gartner.com'], ['Everest Group', 'everestgrp.com'], ['Crowe', 'crowe.com'], ['Accenture Strategy & Consulting', 'accenture.com'],
    ['Capgemini Invent', 'capgemini.com'], ['IBM Consulting', 'ibm.com'], ['Genpact Consulting', 'genpact.com'],
  ],
  fmcg: [
    ['Hindustan Unilever', 'hul.co.in'], ['ITC', 'itcportal.com'], ['Nestlé India', 'nestle.in'], ['P&G India', 'pg.com'], ['Dabur', 'dabur.com'],
    ['Marico', 'marico.com'], ['Godrej Consumer Products', 'godrejcp.com'], ['Britannia', 'britannia.co.in'], ['Colgate-Palmolive India', 'colgatepalmolive.co.in'],
    ['Tata Consumer Products', 'tataconsumer.com'], ['Emami', 'emamiltd.in'], ['Reckitt', 'reckitt.com'], ['Mondelez India', 'mondelezinternational.com'],
    ['PepsiCo India', 'pepsico.com'], ['Coca-Cola India', 'coca-colacompany.com'], ['Asian Paints', 'asianpaints.com'], ['Pidilite', 'pidilite.com'],
    ['Jyothy Labs', 'jyothylabs.com'], ['Parle Agro', 'parleagro.com'], ['Haldiram\'s', 'haldirams.com'], ['Mars', 'mars.com'],
    ['United Breweries', 'unitedbreweries.com'], ['Diageo India', 'diageoindia.com'], ['L\'Oréal India', 'loreal.com'], ['Titan Company', 'titancompany.in'],
    ['Bata India', 'bata.com'], ['Reliance Retail', 'relianceretail.com'], ['Trent (Westside, Zudio)', 'trentlimited.com'], ['DMart (Avenue Supermarts)', 'dmartindia.com'],
    ['Amul', 'amul.com'], ['Bisleri', 'bisleri.com'],
  ],
  pharma: [
    ['Sun Pharma', 'sunpharma.com'], ['Cipla', 'cipla.com'], ['Dr. Reddy\'s', 'drreddys.com'], ['Lupin', 'lupin.com'], ['Zydus Lifesciences', 'zyduslife.com'],
    ['Aurobindo Pharma', 'aurobindo.com'], ['Torrent Pharma', 'torrentpharma.com'], ['Glenmark', 'glenmarkpharma.com'], ['Alkem', 'alkemlabs.com'],
    ['Mankind Pharma', 'mankindpharma.com'], ['Abbott India', 'abbott.co.in'], ['GSK India', 'gsk-india.com'], ['Pfizer', 'pfizer.com'], ['Novartis', 'novartis.com'],
    ['Sanofi', 'sanofi.com'], ['AstraZeneca', 'astrazeneca.com'], ['Novo Nordisk', 'novonordisk.com'], ['Biocon', 'biocon.com'], ['Syngene', 'syngeneintl.com'],
    ['Intas Pharmaceuticals', 'intaspharma.com'], ['Micro Labs', 'microlabsltd.com'], ['Himalaya Wellness', 'himalayawellness.in'], ['IQVIA', 'iqvia.com'],
    ['Indegene', 'indegene.com'], ['Apollo Hospitals', 'apollohospitals.com'], ['Manipal Hospitals', 'manipalhospitals.com'], ['Narayana Health', 'narayanahealth.org'],
    ['Fortis Healthcare', 'fortishealthcare.com'], ['Siemens Healthineers', 'siemens-healthineers.com'], ['Tata 1mg', '1mg.com'], ['MedPlus', 'medplusindia.com'],
  ],
  'it-gcc': [
    ['Accenture', 'accenture.com'], ['TCS', 'tcs.com'], ['Infosys', 'infosys.com'], ['Infosys BPM', 'infosysbpm.com'], ['Wipro', 'wipro.com'],
    ['HCLTech', 'hcltech.com'], ['Tech Mahindra', 'techmahindra.com'], ['Cognizant', 'cognizant.com'], ['Capgemini', 'capgemini.com'], ['IBM', 'ibm.com'],
    ['Genpact', 'genpact.com'], ['WNS', 'wns.com'], ['Concentrix', 'concentrix.com'], ['Teleperformance', 'teleperformance.com'], ['LTIMindtree', 'ltimindtree.com'],
    ['Mphasis', 'mphasis.com'], ['Hexaware', 'hexaware.com'], ['Firstsource', 'firstsource.com'], ['Target in India', 'target.com'], ['Walmart Global Tech', 'walmart.com'],
    ['Lowe\'s India', 'lowes.com'], ['Shell Business Operations', 'shell.com'], ['SAP Labs India', 'sap.com'], ['Dell Technologies', 'dell.com'], ['Oracle', 'oracle.com'],
    ['Amazon Operations', 'amazon.com'],
  ],
  startups: [
    ['Flipkart', 'flipkart.com'], ['Amazon India', 'amazon.in'], ['Swiggy', 'swiggy.com'], ['Zomato (Eternal)', 'zomato.com'], ['Blinkit', 'blinkit.com'],
    ['Zepto', 'zeptonow.com'], ['Meesho', 'meesho.com'], ['Myntra', 'myntra.com'], ['Nykaa', 'nykaa.com'], ['BigBasket', 'bigbasket.com'], ['Uber', 'uber.com'],
    ['Ola', 'olacabs.com'], ['Rapido', 'rapido.bike'], ['Urban Company', 'urbancompany.com'], ['Lenskart', 'lenskart.com'], ['boAt', 'boat-lifestyle.com'],
    ['Honasa Consumer (Mamaearth)', 'honasa.in'], ['CRED', 'cred.club'], ['Dream11', 'dream11.com'], ['upGrad', 'upgrad.com'], ['Physics Wallah', 'pw.live'],
    ['Unacademy', 'unacademy.com'], ['Delhivery', 'delhivery.com'], ['Shiprocket', 'shiprocket.in'], ['OYO', 'oyorooms.com'], ['MakeMyTrip', 'makemytrip.com'],
    ['Licious', 'licious.in'], ['Udaan', 'udaan.com'], ['ShareChat', 'sharechat.com'], ['Freshworks', 'freshworks.com'], ['Zoho', 'zoho.com'],
  ],
  analytics: [
    ['Mu Sigma', 'mu-sigma.com'], ['Fractal', 'fractal.ai'], ['LatentView Analytics', 'latentview.com'], ['Tiger Analytics', 'tigeranalytics.com'],
    ['Tredence', 'tredence.com'], ['EXL', 'exlservice.com'], ['Evalueserve', 'evalueserve.com'], ['Acuity Knowledge Partners', 'acuitykp.com'],
    ['CRISIL', 'crisil.com'], ['ICRA', 'icra.in'], ['Moody\'s', 'moodys.com'], ['S&P Global', 'spglobal.com'], ['MSCI', 'msci.com'], ['FactSet', 'factset.com'],
    ['Morningstar', 'morningstar.com'], ['NielsenIQ', 'nielseniq.com'], ['Kantar', 'kantar.com'], ['Ipsos', 'ipsos.com'], ['Dun & Bradstreet', 'dnb.com'],
    ['Course5 Intelligence', 'course5i.com'], ['Sigmoid', 'sigmoid.com'], ['Affine', 'affine.ai'], ['Quantiphi', 'quantiphi.com'],
  ],
}

export function seedCompanies(): Company[] {
  const out: Company[] = []
  for (const [sector, list] of Object.entries(RAW)) {
    list.forEach(([name, domain], i) => {
      out.push({ id: `seed-${sector}-${i}`, name, domain, sector, tier: 'C', source: 'Starter list: known fresher hirer, verify current openings', contacts: [] })
    })
  }
  return out
}

export const CHRIST_CAMPUSES = [
  'Central Campus, Hosur Road, Bengaluru',
  'Bannerghatta Road Campus, Bengaluru',
  'Kengeri Campus, Bengaluru',
  'Yeshwanthpur Campus, Bengaluru',
  'Delhi NCR Campus',
  'Pune Lavasa Campus',
]

export function blankInstitution(id: string, overrides: Partial<Institution> = {}): Institution {
  return {
    id,
    name: '',
    campus: '',
    city: '',
    placementHead: '',
    designation: 'Placement Officer',
    senderEmail: '',
    phone: '',
    programs: '',
    batchSize: '',
    driveWindow: '',
    highlights: '',
    sectors: SECTORS.map(s => s.key),
    mailClient: 'gmail',
    ...overrides,
  }
}

export function initialState(): CampusState {
  const inst = blankInstitution('inst-christ-central', {
    name: 'CHRIST (Deemed to be University)',
    campus: CHRIST_CAMPUSES[0],
    city: 'Bengaluru',
    programs: 'BBA, BCom, BCom (Honours), MBA',
    driveWindow: 'January to March 2027',
  })
  return { version: 1, companies: seedCompanies(), institutions: [inst], activeId: inst.id, outreach: {} }
}
