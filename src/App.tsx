import Splash from './components/Splash'
import Header from './components/Header'
import Hero from './components/Hero'
import About from './components/About'
import Services from './components/Services'
import Gallery from './components/Gallery'
import Contacts from './components/Contacts'
import Footer from './components/Footer'
import { useParallax, useReveal } from './hooks'

export default function App() {
  useReveal()
  useParallax()
  return (
    <>
      <Splash />
      <Header />
      <main>
        <Hero />
        <About />
        <Services />
        <Gallery />
        <Contacts />
      </main>
      <Footer />
    </>
  )
}
