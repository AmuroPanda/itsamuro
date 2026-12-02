
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import portfolio from "../data/portfolio";
import generatedMedia from "../data/generatedMedia";

import "../styles/portfolio.css";

function hasMedia(assetSet) {
  return Boolean(
    assetSet &&
      (assetSet.cover ||
        (assetSet.gallery && assetSet.gallery.length > 0))
  );
}

function hasSubcategoryContent(subcategory) {
  if (subcategory.projects?.length > 0) {
    return true;
  }

  const assetPath = subcategory.assetPath;

  if (!assetPath) {
    return false;
  }

  const matchingEntries = Object.entries(generatedMedia).filter(
    ([folderPath]) =>
      folderPath === assetPath ||
      folderPath.startsWith(`${assetPath}/`)
  );

  return matchingEntries.some(([, assetSet]) => hasMedia(assetSet));
}

const visiblePortfolio = portfolio.map((company) => ({
  ...company,
  categories: company.categories.map((category) => ({
    ...category,
    subcategories: category.subcategories.map((subcategory) => ({
      ...subcategory,
      hasContent: hasSubcategoryContent(subcategory),
    })),
  })),
}));

function getPortfolioSearchTarget(search) {
  const params = new URLSearchParams(search);

  const companyId = params.get("company");
  const categoryId = params.get("category");
  const subcategoryId = params.get("subcategory");

  if (!companyId || !categoryId || !subcategoryId) {
    return null;
  }

  return {
    companyId,
    categoryId,
    subcategoryId,
  };
}

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: "block", flex: "0 0 auto" }}
    >
      <path d="M4 12h16" />
      <path d="m13 5 7 7-7 7" />
    </svg>
  );
}

function Portfolio() {
  const location = useLocation();

  const [activeCompanyId, setActiveCompanyId] = useState(
    visiblePortfolio[0]?.id || ""
  );

  const [activeCategoryId, setActiveCategoryId] = useState(
    visiblePortfolio[0]?.categories[0]?.id || ""
  );

  const activeCompany = visiblePortfolio.find(
    (company) => company.id === activeCompanyId
  );

  const selectedCategory =
    activeCompany?.categories.find(
      (category) => category.id === activeCategoryId
    ) || activeCompany?.categories[0];

  // Pulihkan perusahaan dan kategori dari query URL.
  useEffect(() => {
    const target = getPortfolioSearchTarget(location.search);

    if (!target) return;

    const targetCompany = visiblePortfolio.find(
      (company) => company.id === target.companyId
    );

    if (!targetCompany) return;

    const targetCategory = targetCompany.categories.find(
      (category) => category.id === target.categoryId
    );

    if (!targetCategory) return;

    const targetSubcategory = targetCategory.subcategories.find(
      (subcategory) => subcategory.id === target.subcategoryId
    );

    if (!targetSubcategory) return;

    setActiveCompanyId(targetCompany.id);
    setActiveCategoryId(targetCategory.id);
  }, [location.search]);

  // Setelah tab yang sesuai aktif, scroll ke kartu asal.
  useEffect(() => {
    const target = getPortfolioSearchTarget(location.search);

    if (!target) return;

    if (activeCompanyId !== target.companyId) return;
    if (activeCategoryId !== target.categoryId) return;

    const targetElementId = [
      "portfolio-subcategory",
      target.companyId,
      target.categoryId,
      target.subcategoryId,
    ].join("-");

    const targetElement = document.getElementById(targetElementId);

    if (!targetElement) return;

    const animationFrame = window.requestAnimationFrame(() => {
      targetElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });

    return () => {
      window.cancelAnimationFrame(animationFrame);
    };
  }, [activeCompanyId, activeCategoryId, location.search]);

  function handleCompanyChange(company) {
    setActiveCompanyId(company.id);
    setActiveCategoryId(company.categories[0]?.id || "");
  }

  return (
    <main className="portfolio-page">
      <section className="portfolio-hero">
        <div className="portfolio-eyebrow">
          <span>SELECTED WORKS</span>
          <span>INDEPENDENT DESIGN PORTFOLIO</span>
        </div>

        <div className="portfolio-heading">
          <h1>
            Selected
            <br />
            <span>
              works<span className="heading-period">.</span>
            </span>
          </h1>

          <p>
            A collection of visual projects, creative collaborations,
            and personal explorations.
          </p>
        </div>
      </section>

      <section className="portfolio-browser">
        <nav
          className="company-navigation"
          aria-label="Portfolio companies"
        >
          {visiblePortfolio.map((company) => (
            <button
              type="button"
              key={company.id}
              className={`company-tab ${
                activeCompanyId === company.id ? "active" : ""
              }`}
              onClick={() => handleCompanyChange(company)}
              aria-pressed={activeCompanyId === company.id}
            >
              {company.name}
            </button>
          ))}
        </nav>

        {activeCompany && (
          <section className="active-collection">
            <div className="active-collection-heading">
              <h2>{activeCompany.name}</h2>
            </div>

            <nav
              className="category-navigation"
              aria-label="Portfolio categories"
            >
              {activeCompany.categories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  className={`category-tab ${
                    selectedCategory?.id === category.id ? "active" : ""
                  }`}
                  onClick={() => setActiveCategoryId(category.id)}
                  aria-pressed={selectedCategory?.id === category.id}
                >
                  {category.label}
                </button>
              ))}
            </nav>

            {selectedCategory && (
              <div className="subcategory-track">
                {selectedCategory.subcategories.map((subcategory) => {
                  const targetElementId = [
                    "portfolio-subcategory",
                    activeCompany.id,
                    selectedCategory.id,
                    subcategory.id,
                  ].join("-");

                  if (subcategory.hasContent) {
                    return (
                      <Link
                        to={`/portfolio/${activeCompany.slug}/${selectedCategory.id}/${subcategory.id}`}
                        className="subcategory-card"
                        key={subcategory.id}
                        id={targetElementId}
                      >
                        <h3>{subcategory.label}</h3>
                        <ArrowRightIcon />
                      </Link>
                    );
                  }

                  return (
                    <div
                      className="subcategory-card is-disabled"
                      key={subcategory.id}
                      id={targetElementId}
                      aria-disabled="true"
                    >
                      <h3>{subcategory.label}</h3>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </section>

      <section className="portfolio-end">
        <Link to="/contact">
          <span>HAVE A PROJECT IN MIND?</span>
          <ArrowRightIcon />
        </Link>
      </section>
    </main>
  );
}

export default Portfolio;
