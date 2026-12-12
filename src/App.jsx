import { Routes, Route, Navigate } from "react-router-dom";

import Navigation from "./components/Navigation";
import Footer from "./components/Footer";
import LayoutEditor from "./components/LayoutEditor";
import LayoutRuntime from "./components/LayoutRuntime";
import MediaManager from "./components/MediaManager";

import Home from "./pages/Home";
import Portfolio from "./pages/Portfolio";
import About from "./pages/About";
import Contact from "./pages/Contact";
import ProjectGallery from "./pages/ProjectGallery";

import { IS_LAYOUT_FRAME } from "./layout/frame";

import "./styles/responsive.css";
import "./styles/responsive-final.css";

function App() {
  return (
    <>
      <LayoutRuntime />

      <Navigation />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/portfolio" element={<Portfolio />} />

        <Route
          path="/portfolio/:companySlug/:categoryId/:subcategoryId"
          element={<ProjectGallery />}
        />

        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />

      {import.meta.env.DEV && !IS_LAYOUT_FRAME && (
        <>
          <LayoutEditor />
          <MediaManager />
        </>
      )}
    </>
  );
}

export default App;