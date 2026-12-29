import { Group, Menu, UnstyledButton } from '@mantine/core'
import { IconChevronDown } from '@tabler/icons-react'
import type { FilterHeaderProps } from './types'

export function FilterHeader({ label, allLabel, options, value, onChange }: FilterHeaderProps) {
  const isActive = value !== null

  return (
    <Menu position="bottom-start" shadow="md" width={220} withArrow withinPortal>
      <Menu.Target>
        <UnstyledButton c={isActive ? 'blue' : undefined} fw={isActive ? 700 : 600}>
          <Group gap={4} wrap="nowrap">
            {label}
            <IconChevronDown color={isActive ? 'var(--mantine-color-blue-6)' : undefined} size={14} />
          </Group>
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item fw={isActive ? undefined : 700} onClick={() => onChange(null)}>
          {allLabel}
        </Menu.Item>
        <Menu.Divider />
        {options.map((option) => (
          <Menu.Item
            fw={value === option.value ? 700 : undefined}
            key={option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}
