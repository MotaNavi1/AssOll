import { setTheme, useTheme, type Theme } from '../hooks'

const items: { id: Theme; label: string; icon: JSX.Element }[] = [
  { id: 'light', label: 'Светлая тема', icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>) },
  { id: 'teal', label: 'Бело-бирюзовая тема', icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3c3.5 4 6 7 6 10.2A6 6 0 0 1 6 13.2C6 10 8.5 7 12 3z" /></svg>) },
  { id: 'dark', label: 'Тёмная тема', icon: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>) },
]

export default function ThemeSwitch() {
  const [theme] = useTheme()
  return (
    <div className="themes" role="group" aria-label="Тема оформления">
      {items.map((i) => (
        <button key={i.id} aria-pressed={theme === i.id} aria-label={i.label} title={i.label} onClick={() => setTheme(i.id)}>{i.icon}</button>
      ))}
    </div>
  )
}
