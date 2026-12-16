import { img } from '../data/site'

const facts = [
  ['Полный цикл', 'Замер, дизайн, пошив и установка — всё в одной студии.'],
  ['Консультации', 'Помогаем с текстильным дизайном и выбором солнцезащитных систем.'],
  ['Ткани в студии', 'Рулоны тканей лежат прямо у входа — можно посмотреть и потрогать.'],
]

export default function About() {
  return (
    <section className="section about" id="about">
      <div className="about-media rv">
        <img className="m1" data-par="0.06" src={img('facade.webp')} alt="Вывеска студии «АссОль» на здании" loading="lazy" />
        <img className="m2" data-par="-0.05" src={img('entrance.webp')} alt="Вход в студию: красная рамка двери и вывеска «Ткани, шторы»" loading="lazy" />
      </div>
      <div className="about-copy rv">
        <h2>О студии</h2>
        <p className="lead">«АссОль» оказывает все виды услуг по текстильному дизайну и солнцезащитным системам: замеры, дизайн, пошив, установка.</p>
        <p>Наше сообщество ВКонтакте существует с 2016 года. Вы можете прийти с размерами окна или просто с идеей: подскажем, какая ткань и какая модель подойдут вашему интерьеру.</p>
        <ul className="facts">
          {facts.map(([t, d]) => (<li key={t}><strong>{t}</strong><span>{d}</span></li>))}
        </ul>
      </div>
    </section>
  )
}
