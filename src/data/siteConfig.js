
const siteConfig = {
  name: "Itsamuro",
  title: "Itsamuro — Graphic Design Portfolio",
  description:
    "Selected graphic design works and visual explorations by Itsamuro.",

  role: "Graphic Designer",

  tagline: "Clarity first. Structure + spontaneity.",

  navigation: [
    {
      id: "home",
      label: "Home",
      href: "/",
    },
    {
      id: "portfolio",
      label: "Portfolio",
      href: "/portfolio",
    },
    {
      id: "about",
      label: "About",
      href: "/about",
    },
    {
      id: "contact",
      label: "Contact",
      href: "/contact",
    },
  ],

  theme: {
    colors: {
      background: "#F5F5F2",
      foreground: "#111111",
      muted: "#777777",
      neonGreen: "#00FF00",
      hotPink: "#FF00CC",
      electricBlue: "#001EFF",
    },
  },

  portfolioSettings: {
    featuredProjectsLimit: 6,
    showProjectYear: true,
    showProjectDescription: true,
  },
};

export default siteConfig;
