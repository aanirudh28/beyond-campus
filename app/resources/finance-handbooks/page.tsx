import { readyFileIds } from '@/lib/handbooks-server'
import HandbooksClient from './HandbooksClient'

// Checks every 10 minutes which paid files are in Storage. Until a file is there, its book shows
// "Coming soon" and isn't sold.
export const dynamic = 'force-dynamic'

export default async function FinanceHandbooksPage() {
  return <HandbooksClient ready={await readyFileIds()} />
}
