import { Link, useLocation } from 'react-router-dom'
import { Anchor, Stack, Text } from '@mantine/core'
import { AuthCard } from '../components/AuthCard'
import { ResendConfirmation } from '../components/ResendConfirmation'

export function CheckEmailPage() {
  const location = useLocation()
  const initialEmail = (location.state as { email?: string } | null)?.email ?? ''

  return (
    <AuthCard eyebrow="Почти готово" title="Проверьте почту">
      <Text>
        Мы отправили ссылку для подтверждения{initialEmail ? ` на ${initialEmail}` : ''}. Откройте письмо и подтвердите
        адрес.
      </Text>
      <Stack gap="md">
        <ResendConfirmation initialEmail={initialEmail} />
        <Text size="sm" ta="center">
          <Anchor component={Link} to="/login">
            Вернуться ко входу
          </Anchor>
        </Text>
      </Stack>
    </AuthCard>
  )
}
