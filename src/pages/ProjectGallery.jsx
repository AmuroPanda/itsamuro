
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import generatedMedia from "../data/generatedMedia";
import portfolio from "../data/portfolio";
import mediaManagerData from "../data/mediaManager.json";
import MediaRenderer from "../components/MediaRenderer";
import JustifiedCollage from "../components/JustifiedCollage";

import "../styles/gallery.css";
import "../styles/collage.css";

function ArrowLeftIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: "block", flex: "0 0 auto" }}
    >
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3H3v5" />
      <path d="M3 3l7 7" />
      <path d="M16 3h5v5" />
      <path d="m21 3-7 7" />
      <path d="M3 16v5h5" />
      <path d="m3 21 7-7" />
      <path d="M21 16v5h-5" />
      <path d="m21 21-7-7" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function getPortfolioReturnUrl(company, category, subcategory) {
  const params = new URLSearchParams({
    company: company.id,
    category: category.id,
    subcategory: subcategory.id,
  });

  return `/portfolio?${params.toString()}`;
}

function getProjectMode(assetPath = "") {
  const parts = assetPath
    .split("/")
    .map((part) => part.toLowerCase());

  const isAxiooSalesCampaign =
    parts.includes("axioo indonesia") &&
    parts.includes("sales campaign");

  const isKompasEvents =
    parts.includes("kompas.id") &&
    parts.includes("events");

  const isStopNgoSalesCampaign =
    parts.includes("stop n go") &&
    parts.includes("sales campaign");

  const isPersonalArtwork =
    parts.includes("personal artwork");

  if (
    isAxiooSalesCampaign ||
    isKompasEvents ||
    isStopNgoSalesCampaign ||
    isPersonalArtwork
  ) {
    return "collage";
  }

  if (parts.includes("key visual")) {
    return "collage";
  }

  if (parts.includes("product showcase")) {
    return "product-scroll";
  }

  if (parts.includes("single feed")) return "single-feed";
  if (parts.includes("carousel")) return "carousel";

  if (
    parts.some((part) =>
      [
        "thumbnail",
        "thumbnails",
        "video thumbnail",
        "video thumbnails",
      ].includes(part)
    )
  ) {
    return "thumbnails";
  }

  return "default";
}

function getProjectMedia(assetSet) {
  if (!assetSet) return [];
  return assetSet.gallery || [];
}

function hasMedia(assetSet) {
  return Boolean(
    assetSet &&
      (assetSet.cover || getProjectMedia(assetSet).length > 0)
  );
}

function createProjects(assetPath, subcategory) {
  if (!assetPath) return [];

  const matchingEntries = Object.entries(generatedMedia)
    .filter(
      ([folderPath, assetSet]) =>
        (folderPath === assetPath ||
          folderPath.startsWith(`${assetPath}/`)) &&
        hasMedia(assetSet)
    )
    .sort(([a], [b]) =>
      a.localeCompare(b, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );

  return matchingEntries.map(([folderPath, assetSet]) => ({
    id: folderPath,
    title:
      folderPath === assetPath
        ? subcategory.label
        : assetSet.title || folderPath.split("/").pop(),
    description: "",
    mode: getProjectMode(folderPath),
    cover: assetSet.cover,
    media: getProjectMedia(assetSet),
  }));
}

function normalizeProjectMedia(project) {
  const isShortsGroup = project.mode === "shorts-grid";

  return {
    ...project,
    media: (project.media || []).map((media) => {
      const isShortsUrl = /youtube\.com\/shorts\//i.test(
        media.src || ""
      );

      if (
        media.type === "youtube" ||
        media.type === "youtube-shorts"
      ) {
        return {
          ...media,
          type:
            isShortsGroup || isShortsUrl
              ? "youtube-shorts"
              : "youtube",
        };
      }

      return media;
    }),
  };
}

function createMediaItems(project, includeCover = true) {
  const items = [];

  if (includeCover && project.cover) {
    items.push({
      type: "image",
      src: project.cover,
      alt: `${project.title} cover`,
    });
  }

  (project.media || []).forEach((media) => {
    if (!items.some((item) => item.src === media.src)) {
      items.push(media);
    }
  });

  return items;
}

function getCampaignThumbnail(project) {
  if (project.cover) {
    return {
      type: "image",
      src: project.cover,
      alt: `${project.title} thumbnail`,
    };
  }

  return project.media[0] || null;
}

function ProjectGallery() {
  const { companySlug, categoryId, subcategoryId } = useParams();

  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const modalTrackRef = useRef(null);

  const company = portfolio.find(
    (item) => item.slug === companySlug
  );

  const category = company?.categories.find(
    (item) => item.id === categoryId
  );

  const subcategory = category?.subcategories.find(
    (item) => item.id === subcategoryId
  );

  const portfolioReturnUrl =
    company && category && subcategory
      ? getPortfolioReturnUrl(company, category, subcategory)
      : "/portfolio";

  const automaticProjects = subcategory
    ? createProjects(subcategory.assetPath, subcategory)
    : [];

  const savedYoutubeProjects = subcategory?.assetPath
    ? mediaManagerData[subcategory.assetPath]?.youtubeProjects
    : null;

  const originalManualProjects = subcategory
    ? subcategory.projects || []
    : [];

  const manualProjectsSource = savedYoutubeProjects
    ? [
        ...originalManualProjects.filter(
          (project) =>
            project.mode !== "youtube-gallery" &&
            project.mode !== "shorts-grid"
        ),
        ...savedYoutubeProjects,
      ]
    : originalManualProjects;

  const manualProjects = manualProjectsSource.map((project) =>
    normalizeProjectMedia({
      ...project,
      media: project.media || [],
      mode: project.mode || "default",
    })
  );

  const projects = [
    ...automaticProjects,
    ...manualProjects,
  ];

  const isCarouselCategory = subcategory
    ? getProjectMode(subcategory.assetPath) === "carousel"
    : false;

  const modalMedia = selectedCampaign
    ? createMediaItems(selectedCampaign)
    : [];

  useEffect(() => {
    if (!selectedCampaign) return;

    setActiveSlide(0);

    if (modalTrackRef.current) {
      modalTrackRef.current.scrollTo({
        left: 0,
        behavior: "instant",
      });
    }
  }, [selectedCampaign]);

  useEffect(() => {
    if (!selectedCampaign) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedCampaign]);

  useEffect(() => {
    if (!selectedCampaign) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedCampaign(null);
        return;
      }

      if (!modalTrackRef.current) return;

      if (event.key === "ArrowRight") {
        modalTrackRef.current.scrollBy({
          left: modalTrackRef.current.clientWidth,
          behavior: "smooth",
        });
      }

      if (event.key === "ArrowLeft") {
        modalTrackRef.current.scrollBy({
          left: -modalTrackRef.current.clientWidth,
          behavior: "smooth",
        });
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedCampaign]);

  useEffect(() => {
    if (!selectedImage) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setSelectedImage(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedImage]);

  function handleModalScroll() {
    const track = modalTrackRef.current;

    if (!track) return;

    const slideWidth = track.clientWidth;

    if (!slideWidth) return;

    const currentIndex = Math.round(
      track.scrollLeft / slideWidth
    );

    setActiveSlide(
      Math.min(
        Math.max(currentIndex, 0),
        modalMedia.length - 1
      )
    );
  }

  function goToPreviousSlide() {
    const track = modalTrackRef.current;

    if (!track || activeSlide <= 0) return;

    track.scrollBy({
      left: -track.clientWidth,
      behavior: "smooth",
    });
  }

  function goToNextSlide() {
    const track = modalTrackRef.current;

    if (!track || activeSlide >= modalMedia.length - 1) {
      return;
    }

    track.scrollBy({
      left: track.clientWidth,
      behavior: "smooth",
    });
  }

  function closeCampaignModal() {
    setSelectedCampaign(null);
  }

  function closeImageLightbox() {
    setSelectedImage(null);
  }

  if (!company || !category || !subcategory) {
    return (
      <main className="gallery-page">
        <div className="gallery-not-found">
          <span>404 / PROJECT NOT FOUND</span>
          <h1>Page not found.</h1>
          <Link to="/portfolio">
            <ArrowLeftIcon />
            <span>BACK TO PORTFOLIO</span>
          </Link>
        </div>
      </main>
    );
  }

  if (projects.length === 0) {
    return <Navigate to="/portfolio" replace />;
  }

  const totalMedia = projects.reduce(
    (total, project) =>
      total + createMediaItems(project).length,
    0
  );

  return (
    <main className="gallery-page">
      <div className="gallery-back">
        <Link
          to={portfolioReturnUrl}
          aria-label={`Back to ${company.name}, ${category.label}, ${subcategory.label}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            minHeight: "44px",
            padding: "10px 14px",
            margin: "-10px -14px",
            fontSize: "11px",
            lineHeight: 1,
            letterSpacing: "0.08em",
            boxSizing: "border-box",
          }}
        >
          <ArrowLeftIcon />
          <span>BACK TO WORK</span>
        </Link>
      </div>

      <div className="gallery-breadcrumb">
        <Link to="/portfolio">PORTFOLIO</Link>
        <span>/</span>
        <span>{company.name.toUpperCase()}</span>
        <span>/</span>
        <span>{category.label.toUpperCase()}</span>
        <span>/</span>
        <Link
          to={portfolioReturnUrl}
          aria-label={`Return to ${subcategory.label} in ${category.label}`}
          style={{
            fontWeight: 600,
            textDecoration: "underline",
            textUnderlineOffset: "4px",
          }}
        >
          {subcategory.label.toUpperCase()}
        </Link>
      </div>

      <section className="gallery-hero">
        <span className="gallery-index">
          {company.name} / {category.label}
        </span>

        <h1>{subcategory.label}</h1>

        {subcategory.description && (
          <p>{subcategory.description}</p>
        )}

        <div className="gallery-meta">
          <span>
            {isCarouselCategory
              ? `${projects.length} CAMPAIGNS`
              : `${projects.length} PROJECTS`}
          </span>

          <span>{totalMedia} MEDIA ITEMS</span>
        </div>
      </section>

      <section
        className={`project-grid ${
          isCarouselCategory ? "project-grid-campaigns" : ""
        }`}
      >
        {projects.map((project) => {
          const isCollage = project.mode === "collage";
          const isImageGrid = project.mode === "image-grid";
          const isProductScroll =
            project.mode === "product-scroll";
          const isThumbnailScroll =
            project.mode === "thumbnails";
          const isSingleFeed = project.mode === "single-feed";
          const isCarousel = project.mode === "carousel";
          const isYoutubeGallery =
            project.mode === "youtube-gallery";
          const isShortsGrid = project.mode === "shorts-grid";

          return (
            <article
              className={`project-card project-card-${project.mode}`}
              key={project.id}
            >
              {!(
                isCarousel ||
                isYoutubeGallery ||
                isShortsGrid
              ) && (
                <div className="project-card-heading">
                  <h2>{project.title}</h2>

                  {project.description && (
                    <p>{project.description}</p>
                  )}
                </div>
              )}

              {isYoutubeGallery && (
                <>
                  <div className="project-card-heading">
                    <h2>{project.title}</h2>
                    <span>{project.media.length} VIDEOS</span>
                  </div>

                  <div className="youtube-video-grid">
                    {project.media.map((media, index) => (
                      <article
                        className="youtube-video-card"
                        key={`${project.id}-video-${index}`}
                      >
                        <MediaRenderer media={media} />
                        <h3>
                          {media.title || `Video ${index + 1}`}
                        </h3>
                      </article>
                    ))}
                  </div>
                </>
              )}

              {isShortsGrid && (
                <>
                  <div className="project-card-heading">
                    <h2>{project.title}</h2>
                    <span>{project.media.length} VIDEOS</span>
                  </div>

                  <div className="shorts-video-grid">
                    {project.media.map((media, index) => (
                      <article
                        className="shorts-video-card"
                        key={`${project.id}-short-${index}`}
                      >
                        <MediaRenderer
                          media={{
                            ...media,
                            type:
                              media.type === "youtube" ||
                              media.type === "youtube-shorts"
                                ? "youtube-shorts"
                                : media.type,
                          }}
                        />

                        <h3>
                          {media.title || `Video ${index + 1}`}
                        </h3>
                      </article>
                    ))}
                  </div>
                </>
              )}

              {isCollage && (
                <JustifiedCollage
                  items={createMediaItems(project)}
                  onImageClick={setSelectedImage}
                />
              )}

              {isImageGrid && (
                <div className="image-grid">
                  {createMediaItems(project).map((media, index) => (
                    <button
                      type="button"
                      className="image-grid-item"
                      key={`${project.id}-image-${index}`}
                      onClick={() => setSelectedImage(media)}
                      aria-label={`View ${
                        media.alt || `image ${index + 1}`
                      } in full size`}
                    >
                      <MediaRenderer media={media} />

                      <span
                        className="image-grid-zoom"
                        aria-hidden="true"
                      >
                        <ExpandIcon />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {isProductScroll && (
                <div
                  className="product-showcase-scroll"
                  aria-label={`${project.title} product images`}
                >
                  {createMediaItems(project).map((media, index) => (
                    <div
                      className="product-showcase-item"
                      key={`${project.id}-product-image-${index}`}
                    >
                      <MediaRenderer media={media} />
                    </div>
                  ))}
                </div>
              )}

              {isThumbnailScroll && (
                <div className="thumbnail-scroll">
                  {createMediaItems(project).map((media, index) => (
                    <div
                      className="thumbnail-scroll-item"
                      key={`${project.id}-thumbnail-${index}`}
                    >
                      <MediaRenderer media={media} />
                    </div>
                  ))}
                </div>
              )}

              {isSingleFeed && (
                <div className="single-feed-grid">
                  {createMediaItems(project).map((media, index) => (
                    <div
                      className="single-feed-item"
                      key={`${project.id}-feed-${index}`}
                    >
                      <MediaRenderer media={media} />
                    </div>
                  ))}
                </div>
              )}

              {isCarousel && (
                <div className="campaign-grid">
                  <button
                    type="button"
                    className="campaign-card"
                    onClick={() => setSelectedCampaign(project)}
                    aria-label={`Open ${project.title}`}
                  >
                    <div className="campaign-card-image">
                      {getCampaignThumbnail(project) ? (
                        <MediaRenderer
                          media={getCampaignThumbnail(project)}
                        />
                      ) : (
                        <span>NO PREVIEW AVAILABLE</span>
                      )}

                      <div className="campaign-card-overlay">
                        <span>VIEW CAMPAIGN</span>
                        <span aria-hidden="true">
                          <ExpandIcon />
                        </span>
                      </div>
                    </div>

                    <div className="campaign-card-info">
                      <h2>{project.title}</h2>
                      <span>
                        {createMediaItems(project).length} SLIDES
                      </span>
                    </div>
                  </button>
                </div>
              )}

              {!isCollage &&
                !isImageGrid &&
                !isProductScroll &&
                !isThumbnailScroll &&
                !isSingleFeed &&
                !isCarousel &&
                !isYoutubeGallery &&
                !isShortsGrid && (
                  <div className="project-media-list">
                    {createMediaItems(project).map((media, index) => (
                      <MediaRenderer
                        key={`${project.id}-media-${index}`}
                        media={media}
                      />
                    ))}
                  </div>
                )}
            </article>
          );
        })}
      </section>

      {selectedImage && (
        <div
          className="image-lightbox"
          role="presentation"
          onClick={closeImageLightbox}
        >
          <div
            className="image-lightbox-content"
            role="dialog"
            aria-modal="true"
            aria-label={
              selectedImage.alt || "Full-size portfolio image"
            }
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="image-lightbox-close"
              onClick={closeImageLightbox}
              aria-label="Close image"
            >
              <CloseIcon />
            </button>

            <div className="image-lightbox-media">
              <MediaRenderer media={selectedImage} />
            </div>

            {selectedImage.alt && (
              <span className="image-lightbox-caption">
                {selectedImage.alt}
              </span>
            )}
          </div>
        </div>
      )}

      {selectedCampaign && modalMedia.length > 0 && (
        <div
          className="campaign-modal"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeCampaignModal();
            }
          }}
        >
          <div
            className="campaign-modal-content"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedCampaign.title} gallery`}
          >
            <header className="campaign-modal-header">
              <div>
                <span>CAMPAIGN DETAIL</span>
                <h2>{selectedCampaign.title}</h2>
              </div>

              <button
                type="button"
                className="campaign-modal-close"
                onClick={closeCampaignModal}
                aria-label="Close campaign"
              >
                <CloseIcon />
              </button>
            </header>

            <div
              className="campaign-modal-track"
              ref={modalTrackRef}
              onScroll={handleModalScroll}
            >
              {modalMedia.map((media, index) => (
                <div
                  className="campaign-modal-slide"
                  key={`${selectedCampaign.id}-modal-${index}`}
                >
                  <MediaRenderer media={media} />
                </div>
              ))}
            </div>

            <footer className="campaign-modal-footer">
              <span className="campaign-modal-counter">
                {String(activeSlide + 1).padStart(2, "0")}
                {" / "}
                {String(modalMedia.length).padStart(2, "0")}
              </span>

              <div className="campaign-modal-controls">
                <button
                  type="button"
                  onClick={goToPreviousSlide}
                  disabled={activeSlide === 0}
                  aria-label="Previous slide"
                >
                  <ChevronLeftIcon />
                </button>

                <button
                  type="button"
                  onClick={goToNextSlide}
                  disabled={
                    activeSlide >= modalMedia.length - 1
                  }
                  aria-label="Next slide"
                >
                  <ChevronRightIcon />
                </button>
              </div>

              <span className="campaign-modal-hint">
                SWIPE OR USE ARROW KEYS
              </span>
            </footer>
          </div>
        </div>
      )}
    </main>
  );
}

export default ProjectGallery;
