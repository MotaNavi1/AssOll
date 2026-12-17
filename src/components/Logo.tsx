import { img } from '../data/site'
import { useTheme } from '../hooks'

/** Логотип: для тёмной темы — осветлённая версия без фона. */
export default function Logo({ className, eager = true }: { className?: string; eager?: boolean }) {
  const [theme] = useTheme()
  return (
    <img className={className} src={img(theme === 'dark' ? 'logo-dark.png' : 'logo.png')} alt="АссОль — студия штор и дизайна"
      width={1500} height={495} loading={eager ? undefined : 'lazy'} />
  )
}
