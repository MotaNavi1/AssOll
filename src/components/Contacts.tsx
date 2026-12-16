import { contacts, img, team } from '../data/site'

export default function Contacts() {
  return (
    <section className="section contacts" id="contacts">
      <div className="sec-head rv"><h2>Контакты</h2></div>
      <div className="ct-grid">
        <div className="ct-info rv">
          <h3>{contacts.name}</h3>
          <dl>
            <dt>Адрес</dt><dd>{contacts.address}</dd>
            <dt>Телефон</dt><dd><a href={contacts.phoneHref}>{contacts.phone}</a></dd>
            <dt>График работы</dt><dd>{contacts.hours}</dd>
            <dt>Почта</dt><dd><a href={`mailto:${contacts.email}`}>{contacts.email}</a></dd>
            <dt>ВКонтакте</dt><dd><a href={contacts.vk} target="_blank" rel="noopener noreferrer">vk.com/shtori35</a></dd>
          </dl>
          <div className="hero-actions">
            <a className="btn" href={contacts.route} target="_blank" rel="noopener noreferrer">Построить маршрут</a>
            <a className="btn btn-ghost" href={contacts.phoneHref}>Позвонить</a>
          </div>
          <ul className="team">
            {team.map((p) => (
              <li key={p.name}>
                <strong>{p.name}</strong><span>{p.role}{p.note ? ` · ${p.note}` : ''}</span>
                <a href={p.href}>{p.phone}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className="ct-map rv">
          <iframe title="Студия «АссОль» на Яндекс Картах" src={contacts.mapEmbed} loading="lazy" allowFullScreen />
          <a className="map-link" href={contacts.yandexOrg} target="_blank" rel="noopener noreferrer">Открыть в Яндекс Картах</a>
        </div>
      </div>

      <div className="find rv">
        <img src={img('facade.webp')} alt="Фасад здания: спуск к входу в цокольный этаж и бирюзовая вывеска «Ткани, шторы»" loading="lazy" />
        <img src={img('entrance.webp')} alt="Входная дверь в красной рамке, рядом витрина со шторами" loading="lazy" />
        <div className="find-text">
          <h3>Как нас найти</h3>
          <ol>
            <li>Адрес: Ленинградская улица, 136. Ближайшая остановка — «Ярославская улица» (около 90 м).</li>
            <li>Студия находится в цокольном этаже: ищите бирюзовую вывеску «Ткани · Шторы» и спуск вдоль ограждения.</li>
            <li>Дверь — в красной рамке, рядом витрина со шторами.</li>
            <li>Сразу слева от входа — рулоны тканей.</li>
          </ol>
        </div>
      </div>
    </section>
  )
}
