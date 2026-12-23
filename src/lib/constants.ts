export const REQUIREMENT_CATEGORIES = [
  "Project Overview and Objective",
  "Scope and Deliverables",
  "Features and Functionality",
  "Non-Functional Requirements",
  "Target Users",
  "Design and User Experience",
  "Timeline and Deadlines",
  "Ownership and Responsibilities",
  "Content and Assets",
  "Budget and Resources",
  "Technical Constraints",
  "Dependencies",
  "Acceptance Criteria and Approvals",
] as const;

export type RequirementCategory = (typeof REQUIREMENT_CATEGORIES)[number];

export const QUESTION_PRIORITY_ORDER: readonly RequirementCategory[] = [
  "Scope and Deliverables",
  "Timeline and Deadlines",
  "Ownership and Responsibilities",
  "Content and Assets",
  "Acceptance Criteria and Approvals",
  "Features and Functionality",
  "Project Overview and Objective",
  "Dependencies",
  "Non-Functional Requirements",
  "Design and User Experience",
  "Target Users",
  "Technical Constraints",
  "Budget and Resources",
];

export const MIN_REQUEST_LENGTH = 10;
export const MAX_REQUEST_LENGTH = 12000;

export const DEMO_EXAMPLE_REQUEST =
  "Hi, we need a modern website for our small business. It should have a homepage, about page and contact page. The website should look professional and be completed as soon as possible. We will provide the company logo, but we haven't decided who will write the website content. We also need a way for customers to contact us.";

export const DEMO_EXAMPLE_LABEL = "Small Business Website";

export interface SampleScenario {
  id: string;
  label: string;
  shortTag: string;
  description: string;
  request: string;
}

export const SAMPLE_SCENARIOS: readonly SampleScenario[] = [
  {
    id: "small-business",
    label: "Small Business Website",
    shortTag: "Sample · Website",
    description: "Classic mixed request with vague design words and undecided copy ownership.",
    request: DEMO_EXAMPLE_REQUEST,
  },
  {
    id: "mobile-app",
    label: "Mobile Application Development",
    shortTag: "Sample · Mobile App",
    description: "iOS/Android app request with user accounts, push notifications, and missing backend decisions.",
    request:
      "We want a user-friendly mobile app for both iOS and Android so gym members can book classes and track workouts. It needs login, class booking calendar, and push notifications. Please build it quickly and keep it scalable for future growth. We will provide our brand logo and colour palette, and our operations manager will approve the beta build. We have not finalized the payment gateway or whether it needs offline mode.",
  },
  {
    id: "ecommerce",
    label: "E-commerce Website",
    shortTag: "Sample · E-commerce",
    description: "Online store request with clear features, fixed timeline, and a subtle contradiction to catch.",
    request:
      "Build a modern e-commerce website to sell handmade ceramics online. It needs product pages, shopping cart functionality, checkout with payment integration, and order history. Please launch within two months with a budget of $8,000. I will provide the product images and descriptions. Keep it a completely static website with no backend or database, and make sure customers can create accounts to view past orders.",
  },
];

export const NOT_SPECIFIED_LABEL =
  "Not specified in the original client request.";

// Backwards-compatible alias
export const TBC_LABEL = NOT_SPECIFIED_LABEL;
