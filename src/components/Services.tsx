import { img, services, steps } from '../data/site'

export default function Services() {
  return (
    <section className="section services" id="services">
      <div className="sec-head rv">
        <h2>Услуги</h2>
        <p>Стоимость рассчитываем индивидуально — делаем под заказ. Уточняйте по телефону.</p>
      </div>
      <div className="svc-grid">
        {services.map((s) => (
          <article key={s.title} className={`svc rv ${s.big ? 'big' : ''}`}>
            <img src={img(s.image)} alt={s.alt} loading="lazy" />
            <div className="svc-info glass">
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          </article>
        ))}
      </div>
      <ol className="steps rv" aria-label="Как мы работаем">
        {steps.map((s, i) => (
          <li key={s.t}><span className="step-n">{i + 1}</span><strong>{s.t}</strong><span>{s.d}</span></li>
        ))}
      </ol>
    </section>
  )
}
