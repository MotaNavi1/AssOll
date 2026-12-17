import { contacts } from '../data/site'
import Logo from './Logo'

export default function Footer() {
  return (
    <footer className="ftr">
      <Logo eager={false} />
      <p>{contacts.address} · <a href={contacts.phoneHref}>{contacts.phone}</a></p>
      <p className="ftr-s">© {new Date().getFullYear()} Студия штор и дизайна «АссОль»</p>
    </footer>
  )
}
