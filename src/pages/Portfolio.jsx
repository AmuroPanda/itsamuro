
import { useState } from "react";
import { Link } from "react-router-dom";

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

function Portfolio() {
  const [activeCompanyId, setActiveCompanyId] = useState(
    visiblePortfolio[0]?.id || ""
  );

  const activeCompany = visiblePortfolio.find(
    (company) => company.id === activeCompanyId
  );

  const [activeCategoryId, setActiveCategoryId] = useState(
    visiblePortfolio[0]?.categories[0]?.id || ""
  );

  const selectedCategory =
    activeCompany?.categories.find(
      (category) => category.id === activeCategoryId
    ) || activeCompany?.categories[0];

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
                  if (subcategory.hasContent) {
                    return (
                      <Link
                        to={`/portfolio/${activeCompany.slug}/${selectedCategory.id}/${subcategory.id}`}
                        className="subcategory-card"
                        key={subcategory.id}
                      >
                        <h3>{subcategory.label}</h3>
                        <span aria-hidden="true">↗</span>
                      </Link>
                    );
                  }

                  return (
                    <div
                      className="subcategory-card is-disabled"
                      key={subcategory.id}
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
          HAVE A PROJECT IN MIND? <span>↗</span>
        </Link>
      </section>
    </main>
  );
}

export default Portfolio;
