import { contacts, img } from '../data/site'

export default function Footer() {
  return (
    <footer className="ftr">
      <img src={img('logo.png')} alt="АссОль — студия штор и дизайна" width={1500} height={495} loading="lazy" />
      <p>{contacts.address} · <a href={contacts.phoneHref}>{contacts.phone}</a></p>
      <p className="ftr-s">© {new Date().getFullYear()} Студия штор и дизайна «АссОль»</p>
    </footer>
  )
}
