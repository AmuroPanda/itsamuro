import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import PageHero from "../components/PageHero";

import portfolio from "../data/portfolio";
import generatedMedia from "../data/generatedMedia";
import mediaManagerData from "../data/mediaManager.json";
import {
  getYouTubeId,
  getYouTubeThumbnail,
  handleThumbnailFallback,
} from "../utils/youtube";

import "../styles/portfolio.css";

function resolveUrl(src) {
  if (!src) return "";

  if (/^(https?:|data:|blob:)/i.test(src)) {
    return src;
  }

  const baseUrl = import.meta.env.BASE_URL || "/";
  const cleanBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

  return `${cleanBase}${src.replace(/^\/+/, "")}`;
}

function hasMedia(assetSet) {
  return Boolean(
    assetSet &&
      (assetSet.cover ||
        (assetSet.gallery && assetSet.gallery.length > 0))
  );
}

function getMatchingEntries(assetPath) {
  if (!assetPath) return [];

  return Object.entries(generatedMedia)
    .filter(
      ([folderPath]) =>
        folderPath === assetPath ||
        folderPath.startsWith(`${assetPath}/`)
    )
    .sort(([a], [b]) =>
      a.localeCompare(b, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
}

function hasSubcategoryContent(subcategory) {
  if (subcategory.projects?.length > 0) {
    return true;
  }

  return getMatchingEntries(subcategory.assetPath).some(([, assetSet]) =>
    hasMedia(assetSet)
  );
}

// Thumbnail dari video YouTube pertama (untuk kategori video).
function getVideoCover(subcategory) {
  const saved = subcategory.assetPath
    ? mediaManagerData[subcategory.assetPath]?.youtubeProjects
    : null;

  const projects = saved?.length ? saved : subcategory.projects || [];

  for (const project of projects) {
    for (const media of project.media || []) {
      const id = getYouTubeId(media.src);

      if (id) return getYouTubeThumbnail(id);
    }
  }

  return null;
}

// Gambar thumbnail untuk kartu: cover pertama, gambar pertama di galeri,
// atau thumbnail video pertama.
function getSubcategoryCover(subcategory) {
  const entries = getMatchingEntries(subcategory.assetPath);

  for (const [, assetSet] of entries) {
    if (assetSet.cover) return assetSet.cover;

    const image = (assetSet.gallery || []).find(
      (media) => media.type === "image" || media.type === "gif"
    );

    if (image) return image.src;
  }

  return getVideoCover(subcategory);
}

const visiblePortfolio = portfolio.map((company) => ({
  ...company,
  categories: company.categories.map((category) => ({
    ...category,
    subcategories: category.subcategories.map((subcategory) => ({
      ...subcategory,
      hasContent: hasSubcategoryContent(subcategory),
      cover: getSubcategoryCover(subcategory),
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
      <PageHero
        lines={["Selected", "Work"]}
        subtitle="Visual projects, creative collaborations, and personal explorations."
        variant="green"
        flowerX={86}
        flowerY={30}
      />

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
              <div className="work-track">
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
                        className="work-card"
                        key={subcategory.id}
                        id={targetElementId}
                      >
                        {subcategory.cover && (
                          <img
                            className="work-card-image"
                            src={resolveUrl(subcategory.cover)}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            onLoad={handleThumbnailFallback}
                            onError={handleThumbnailFallback}
                          />
                        )}

                        <span
                          className="work-card-shade"
                          aria-hidden="true"
                        />

                        <h3>{subcategory.label}</h3>
                        <ArrowRightIcon />
                      </Link>
                    );
                  }

                  return (
                    <div
                      className="work-card is-disabled"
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