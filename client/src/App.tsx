import { useGetHealth } from './api/generated/health/health'

function App() {
  const { data, isPending, isError } = useGetHealth()

  if (isPending) return <p>Проверка сервера…</p>
  if (isError) return <p>Сервер недоступен</p>

  return <p>Сервер: {data.data.status}</p>
}

export default App
