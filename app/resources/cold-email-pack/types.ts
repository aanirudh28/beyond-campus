export type Template = {
  id: number
  category: string
  label?: string // extra tag next to the category, e.g. "Finance"
  subject?: string
  body: string
  isSubjectLine?: boolean
}
