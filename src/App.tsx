import Navbar from './components/Navbar'
import SmoothScroll from './components/SmoothScroll'
import Hero from './sections/Hero'
import Projects from './sections/Projects'
import About from './sections/About'
import Blog from './sections/Blog'
import Connect from './sections/Connect'
import BottomBlur from './components/BottomBlur'

function App() {
  return (
    <SmoothScroll>
      <Navbar />
      <Hero />
      <Projects />
      <About />
      <Blog />
      <Connect />

      <BottomBlur />
    </SmoothScroll>
  )
}

export default App
