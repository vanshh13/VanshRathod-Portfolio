import type { Profile } from "@/lib/profile-types";
import { resumeUrl } from "@/lib/portfolio-links";

export interface AboutSection {
  sectionKey: string;
  title: string;
  body: string;
  displayOrder: number;
}

export interface PublicProjectMedia {
  id: string;
  title: string | null;
  description: string | null;
  mediaType: "IMAGE" | "VIDEO";
  publicUrl: string | null;
  mimeType: string | null;
  thumbnailUrl: string | null;
  thumbnailAltText: string | null;
  caption: string | null;
  displayOrder: number;
  isVisible: boolean;
}

export interface PublicProject {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  category: string | null;
  status: "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "ARCHIVED";
  startedOn: string | null;
  completedOn: string | null;
  isFeatured: boolean;
  displayOrder: number;
  coverUrl: string | null;
  coverAltText: string | null;
  details: {
    problem: string | null;
    solution: string | null;
    implementation: string | null;
    outcomes: string | null;
    documentationMarkdown: string | null;
  } | null;
  images: PublicProjectMedia[];
  features: Array<{
    title: string;
    description: string | null;
    iconUrl: string | null;
    displayOrder: number;
  }>;
  sections: Array<{
    sectionKey: string;
    title: string;
    description: string | null;
    contentMarkdown: string | null;
    displayOrder: number;
    media: PublicProjectMedia[];
  }>;
  skills: Array<{
    name: string;
    slug: string;
    proficiencyLevel: string | null;
    description: string | null;
    category: string | null;
    iconUrl: string | null;
  }>;
  links: Array<{
    linkType: string;
    label: string;
    url: string;
    displayOrder: number;
  }>;
}

export interface PortfolioProject {
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string | null;
  skills: string[];
  imageUrls: string[];
  links: Array<{
    label: string;
    url: string;
    type: string;
  }>;
}

export const legacyProfile: Profile = {
  fullName: "Vansh Rathod",
  displayName: "Vansh Rathod",
  professionalTitle: "Software Developer",
  introduction:
    "A Computer Engineering graduate and aspiring Software Developer with a passion for building practical and user-friendly applications. I enjoy learning new technologies, solving problems, and turning ideas into real-world projects.",
  professionalSummary: null,
  contactEmail: "vanshrathod1055@gmail.com",
  location: null,
  profileImageUrl: null,
  resumeUrl,
  titles: [
    { title: "Software Developer", displayOrder: 0 },
    { title: "Tech Enthusiast", displayOrder: 1 },
    { title: "Problem Solver", displayOrder: 2 },
  ],
  socialLinks: [
    {
      platform: "github",
      label: "GitHub",
      url: "https://github.com/vanshh13",
      displayOrder: 0,
    },
    {
      platform: "linkedin",
      label: "LinkedIn",
      url: "https://linkedin.com/in/vansh-rathod-8746b2259",
      displayOrder: 1,
    },
    {
      platform: "instagram",
      label: "Instagram",
      url: "https://www.instagram.com/vanshh.13?igsh=dDB2Y3ViZ2JoZnpn",
      displayOrder: 2,
    },
    {
      platform: "youtube",
      label: "YouTube",
      url: "https://www.youtube.com/@vanshrathod13",
      displayOrder: 3,
    },
  ],
};

export const legacyAboutSections: AboutSection[] = [
  {
    sectionKey: "background",
    title: "A little about me",
    body:
      "I'm Vansh Rathod, a Computer Engineering graduate and Software Developer with hands-on experience building web applications and full-stack solutions. During my internship, I contributed to the development of a real-world ERP application, gaining practical experience in software development, API integration, database management, and collaborative development workflows.",
    displayOrder: 0,
  },
  {
    sectionKey: "approach",
    title: "How I work",
    body:
      "I enjoy turning ideas into functional software by working across both frontend and backend development. Through professional, academic, and personal projects, I have developed a strong understanding of modern web technologies and software engineering practices, with a focus on writing clean, maintainable, and efficient code.",
    displayOrder: 1,
  },
  {
    sectionKey: "interests",
    title: "What keeps me curious",
    body:
      "I'm passionate about problem-solving, continuous learning, and exploring emerging technologies, particularly in software development and Artificial Intelligence.",
    displayOrder: 2,
  },
];

export const legacyProjects: PortfolioProject[] = [
  {
    slug: "vfabrica",
    title: "VFabrica",
    summary:
      "A platform for verified fabric suppliers to connect with wholesale buyers and get AI-assisted sourcing recommendations.",
    description:
      "VFabrica connects verified fabric suppliers with wholesale buyers on a single platform. Buyers can browse catalogs, compare specifications, manage carts and orders, and get AI-assisted sourcing recommendations. Suppliers manage listings, inventory, warehouses, and order fulfillment.",
    category: "Web platform",
    skills: [
      "React",
      "Node.js",
      "Express.js",
      "PostgreSQL",
      "WebSocket",
      "LLM API",
      "Tailwind CSS",
    ],
    imageUrls: [
      "/images/projects/VFabrica/landing.webp",
      "/images/projects/VFabrica/product-catalog.webp",
      "/images/projects/VFabrica/product-Feature-catalog.webp",
      "/images/projects/VFabrica/buyers-myorders.webp",
      "/images/projects/VFabrica/admin-dashboard.webp",
      "/images/projects/VFabrica/supplier-dashboard.webp",
    ],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/VFabrica", type: "REPOSITORY" },
      { label: "Live demo", url: "https://vfabrica.vercel.app/", type: "LIVE_DEMO" },
    ],
  },
  {
    slug: "green-cart",
    title: "GreenCart",
    summary:
      "An online platform for selling organic products with real-time order tracking and secure payments.",
    description:
      "GreenCart is an e-commerce application for organic produce. It includes user authentication, shopping cart management, order tracking, payment integration, and an admin panel for product, order, and user management.",
    category: "E-commerce",
    skills: ["React", "Node.js", "Express.js", "MongoDB", "JWT"],
    imageUrls: [
      "/images/projects/GreenCart/webp/GreenCart.webp",
      "/images/projects/GreenCart/webp/ProductsList.webp",
      "/images/projects/GreenCart/webp/ShoppingCart_step1.webp",
      "/images/projects/GreenCart/webp/AdminDashboard.webp",
      "/images/projects/GreenCart/webp/OrderManagement.webp",
    ],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/GreenCart", type: "REPOSITORY" },
      { label: "Live demo", url: "https://green-cart-pi-sooty.vercel.app/", type: "LIVE_DEMO" },
    ],
  },
  {
    slug: "cronos-ai",
    title: "Cronos AI",
    summary:
      "An AI-powered SaaS platform for planning, task execution, and team insights.",
    description:
      "Cronos AI brings project planning, task execution, and AI-driven insights into a shared workspace for modern teams.",
    category: "SaaS",
    skills: [
      "React",
      "TypeScript",
      "Socket.IO",
      "Node.js",
      "PostgreSQL",
      "Groq API",
      "Redis",
    ],
    imageUrls: [
      "/images/projects/CronosAI/webp/landing-page.webp",
      "/images/projects/CronosAI/webp/Dashboard.webp",
      "/images/projects/CronosAI/webp/ai-assistant.webp",
      "/images/projects/CronosAI/webp/project-managment.webp",
      "/images/projects/CronosAI/webp/task-assignment.webp",
      "/images/projects/CronosAI/webp/works-space-creation.webp",
      "/images/projects/CronosAI/webp/analytics-dashboard.webp",
      "/images/projects/CronosAI/webp/invite-member.webp",
    ],
    links: [
      { label: "Frontend code", url: "https://github.com/sahilundhad09/Cronos-AI-frontend", type: "REPOSITORY" },
      { label: "Backend code", url: "https://github.com/sahilundhad09/AI-PROJECT-MANAGER-BACKEND", type: "REPOSITORY" },
      { label: "Live demo", url: "https://v0-cronos-ai-frontend.vercel.app/", type: "LIVE_DEMO" },
    ],
  },
  {
    slug: "agentic-ai-hiring-assistant",
    title: "Agentic AI Hiring Assistant",
    summary:
      "An intelligent platform for candidate screening and hiring workflow management.",
    description:
      "This application uses an agentic AI system to analyze job applications and provide matching scores. A Python backend orchestrates AI scripts, Node.js handles API services, and a React frontend supports job and application management.",
    category: "AI application",
    skills: ["Python", "Node.js", "React", "Vite", "Tailwind CSS", "MongoDB"],
    imageUrls: [
      "/images/projects/Agentic-AI-Hiring-Assistant/webp/Agentic-AI-Hiring-Assistant.webp",
      "/images/projects/Agentic-AI-Hiring-Assistant/webp/cadiadate_DB.webp",
      "/images/projects/Agentic-AI-Hiring-Assistant/webp/Hr_DB.webp",
      "/images/projects/Agentic-AI-Hiring-Assistant/webp/All_job_application.webp",
      "/images/projects/Agentic-AI-Hiring-Assistant/webp/browse_job.webp",
    ],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/Agentic-AI-Hiring-Assistant", type: "REPOSITORY" },
    ],
  },
  {
    slug: "doctor-appointment-system",
    title: "Doctor Appointment System",
    summary:
      "A web application for patients to book and manage appointments with doctors.",
    description:
      "The system supports patient appointment scheduling and history, doctor availability management, appointment confirmation, and patient details.",
    category: "Web application",
    skills: ["React", "Express.js", "MongoDB", "Socket.IO"],
    imageUrls: [
      "/images/projects/Doctor_Appointment_System/webp/AdminDB.webp",
      "/images/projects/Doctor_Appointment_System/webp/PatientDB.webp",
      "/images/projects/Doctor_Appointment_System/webp/DoctorDB.webp",
      "/images/projects/Doctor_Appointment_System/webp/ReceptionistDB.webp",
      "/images/projects/Doctor_Appointment_System/webp/HosptilList.webp",
    ],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/Doctor_Appointment_System", type: "REPOSITORY" },
    ],
  },
  {
    slug: "cakes-pies-delight",
    title: "Cakes-Pies-Delight",
    summary:
      "An ASP.NET Core shop for browsing and ordering cakes and pies.",
    description:
      "This e-commerce application demonstrates a full shopping experience with authentication, a product catalog, cart management, checkout, and admin product and order management.",
    category: "E-commerce",
    skills: ["ASP.NET Core", "C#", "Entity Framework Core", "SQL Server", "Razor Pages"],
    imageUrls: [
      "/images/projects/Cakes-Pies-Delight/webp/Cakes-pie-delights.webp",
      "/images/projects/Cakes-Pies-Delight/webp/product-page.webp",
      "/images/projects/Cakes-Pies-Delight/webp/shopping-cart.webp",
    ],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/Cakes-Pies-Delight", type: "REPOSITORY" },
    ],
  },
  {
    slug: "online-bookshop",
    title: "Online BookShop",
    summary:
      "An online bookstore with browsing, recommendations, cart, and order processing.",
    description:
      "The Django-powered bookstore supports book discovery, profiles, recommendations, a shopping cart, order processing, and administration.",
    category: "E-commerce",
    skills: ["Python", "Django", "MySQL", "HTML", "CSS", "JavaScript"],
    imageUrls: [
      "/images/projects/Online_BookShop/webp/Online_BookShop.webp",
      "/images/projects/Online_BookShop/webp/Book_Catalog.webp",
      "/images/projects/Online_BookShop/webp/Shopping_Cart.webp",
      "/images/projects/Online_BookShop/webp/Profile.webp",
      "/images/projects/Online_BookShop/webp/Admin_DB.webp",
      "/images/projects/Online_BookShop/webp/Manage_Book.webp",
    ],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/Online-BookShop/tree/devlop-branch", type: "REPOSITORY" },
    ],
  },
  {
    slug: "doctor-appointment-system-rest-api",
    title: "Doctor Appointment System REST API",
    summary:
      "A Java Spring Boot REST API for appointment data, authentication, and business logic.",
    description:
      "The backend service supports user authentication, doctor and patient profiles, appointment scheduling, and MySQL persistence.",
    category: "Backend API",
    skills: ["Java", "Spring Boot", "MySQL", "REST API", "JWT", "Maven"],
    imageUrls: ["/images/projects/webp/Doctor_Appointment_System_RestAPI.webp"],
    links: [
      { label: "Source code", url: "https://github.com/vanshh13/AppointmentSystem", type: "REPOSITORY" },
    ],
  },
];

export function toPortfolioProject(project: PublicProject): PortfolioProject {
  const imageUrls = [
    project.coverUrl,
    ...project.images
      .slice()
      .filter((image) => image.mediaType === "IMAGE")
      .sort((left, right) => left.displayOrder - right.displayOrder)
      .map((image) => image.publicUrl),
  ].filter((url): url is string => Boolean(url));

  const details = [
    project.details?.problem,
    project.details?.solution,
    project.details?.implementation,
    project.details?.outcomes,
  ].filter((value): value is string => Boolean(value));

  return {
    slug: project.slug,
    title: project.title,
    summary: project.summary ?? project.category ?? "Project",
    description: details.join("\n\n") || project.summary || "Project details coming soon.",
    category: project.category,
    skills: project.skills.map((skill) => skill.name),
    imageUrls,
    links: project.links
      .slice()
      .sort((left, right) => left.displayOrder - right.displayOrder)
      .map(({ linkType, label, url }) => ({ type: linkType, label, url })),
  };
}
