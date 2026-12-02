import { useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import Admin from '../components/Admin';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import Header from '../components/Header';
import Hero from '../components/Hero';
import OtherProjects from '../components/OtherProjects';
import Projects from '../components/Projects';
import Skills from '../components/Skills';
import Tools from '../components/Tools';
import { useSkillsStore } from '../store/skillsStore';
import { loadPortfolioData } from '../utils/portfolioService';

export function App() {
  const setSkillsData = useSkillsStore((state) => state.setSkillsData);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('theme');
    if (stored) return stored === 'dark';
    return (
      window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ?? false
    );
  });

  useEffect(() => {
    let isMounted = true;

    const fetchPortfolio = async () => {
      try {
        const { data, source } = await loadPortfolioData();
        if (isMounted) {
          setSkillsData(data, source);
        }
      } catch (error) {
        console.error('Failed to load portfolio data:', error);
      }
    };

    fetchPortfolio();

    return () => {
      isMounted = false;
    };
  }, [setSkillsData]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode((prev) => !prev);

  const portfolioLayout = (
    <div className="scroll-smooth bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300">
      <Header isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />
      <Hero />
      <Skills />
      <Projects />
      <OtherProjects />
      <Tools />
      <Contact />
      <Footer />
    </div>
  );

  return (
    <Routes>
      <Route
        path="/admin"
        element={
          <Admin isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />
        }
      />
      <Route path="/" element={portfolioLayout} />
      <Route path="*" element={portfolioLayout} />
    </Routes>
  );
}

export default App;
