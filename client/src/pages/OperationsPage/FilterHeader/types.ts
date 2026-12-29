export type FilterHeaderOption = { value: string; label: string }

export type FilterHeaderProps = {
  label: string
  allLabel: string
  options: FilterHeaderOption[]
  value: string | null
  onChange: (value: string | null) => void
}
