const git = "https://github.com/ashishprajapati2006",
  cert = git + "/Certificates/blob/main/";
export const pages = [
  "Home",
  "About",
  "Skills",
  "Projects",
  "Experience",
  "Education",
  "Achievements",
  "Certifications",
  "Resume",
  "Playground",
  "Contact",
];
export const href = (name: string) =>
  name === "Home" ? "/" : "/" + name.toLowerCase();
export const fileNames = [
  "Ashish_Prajapati_Data_Analyst_Resume.pdf",
  "Ashish_Prajapati_AI_ML_Resume.pdf",
];
export const opportunities = [
  "Full-Time Opportunity",
  "Data Analyst Role",
  "AI/ML Engineer Role",
  "Freelance Project",
  "Collaboration",
  "General Inquiry",
];
export const filters = [
  "Data Analytics",
  "Power BI",
  "SQL",
  "Python",
  "Machine Learning",
  "Artificial Intelligence",
  "NLP",
  "Computer Vision",
  "Web Development",
];
export type Project = {
  slug: string;
  title: string;
  image: string;
  group: string;
  tags: string;
  summary: string;
  question: string;
  steps: string;
  result: string;
  next: string;
  repo: string;
  demo: string;
  chart: string;
  featured: boolean;
};
function project(
  slug: string,
  title: string,
  pic: string,
  group: string,
  tags: string,
  summary: string,
  question: string,
  steps: string,
  result: string,
  next: string,
  repo = "",
  demo = "",
  chart = "",
  featured = false,
): Project {
  return {
    slug,
    title,
    image: "/projects/" + pic + ".webp",
    group,
    tags,
    summary,
    question,
    steps,
    result,
    next,
    repo: repo ? git + "/" + repo : "",
    demo,
    chart,
    featured,
  };
}
const projects = [
  project(
    "ride-booking-analysis",
    "Ola ride bookings",
    "ola",
    "Data Analytics",
    "SQL, Power BI, DAX",
    "I studied more than 93,000 bookings to find out where rides fall through.",
    "How many rides reach completion, and how often do drivers and customers cancel?",
    "Bookings|The dashboard covers 1–28 July 2024. Its overview shows 93.15K bookings and 32M in booking value.\nSQL analysis|I separated completed trips, driver cancellations, customer cancellations and unmatched rides. I also queried payment methods and vehicle performance.\nPower BI|I built five pages covering the overview, vehicles, revenue, cancellations and ratings.",
    "The analysis put cancellations at 28.08%. The overview also shows that 9.82% of bookings had no driver match. That group needs its own investigation.",
    "Compare cancellations by time of day and vehicle type before testing changes to dispatch.",
    "Ola-Project",
    "",
    "Completed|62.13|%\nDriver cancelled|17.88|%\nRider cancelled|10.17|%\nNo driver|9.82|%",
    true,
  ),
  project(
    "ecopilot-ai",
    "EcoPilot AI",
    "ecopilot",
    "Artificial Intelligence",
    "Python, FastAPI, MongoDB, Gemini 2.5 Flash, Next.js, TypeScript, Web Development",
    "A carbon tracker that reads utility bills and uses room photos to suggest ways to save energy.",
    "How can someone track their footprint without manually entering each utility bill?",
    "Input|A user can upload a bill, provide a room image or ask a question in chat.\nGemini 2.5 Flash|I connected the model to read bills, interpret images and respond to questions.\nApplication|The FastAPI backend and MongoDB support the tracker. I deployed the frontend on Vercel and the backend on Render.",
    "The app brings bill analysis, emissions tracking and tailored suggestions together.",
    "Test bill extraction across more utility providers and flag uncertain fields for review.",
    "Carbon-Footprint",
    "https://carbon-footprint-dun.vercel.app/",
    "",
    true,
  ),
  project(
    "customer-behavior",
    "Customer shopping behavior",
    "customer",
    "Data Analytics",
    "Python, Pandas, NumPy, PostgreSQL, SQL, Power BI",
    "I grouped 3,900 shoppers by purchase history to study retention and spending.",
    "How much of the customer base is new, returning or loyal?",
    "Preparation|I used Python, Pandas and NumPy to clean and explore 3,900 customer records.\nPostgreSQL|I used joins, common table expressions and aggregations to compare customer segments and revenue.\nPower BI|Filters separate subscription status, gender, category and shipping method. The average purchase was $59.76.",
    "I identified 3,116 loyal, 701 returning and 83 new customers. The dashboard also shows a separate split by subscription status, with 27% subscribed.",
    "Compare repeat purchases between subscribers and non-subscribers within each segment.",
    "Customer-Behavior-Analysis",
    "",
    "Loyal|3116| customers\nReturning|701| customers\nNew|83| customers",
    true,
  ),
  project(
    "language-translator",
    "Multi-language translator",
    "translator",
    "NLP",
    "Python, mBART, LSTM, Transformers, Hugging Face, Flask, Streamlit, Machine Learning, Web Development",
    "A translation app with a fine-tuned mBART model and a custom sequence-to-sequence fallback.",
    "How can a translation model adapt to specialist vocabulary?",
    "Transfer learning|I started with pretrained mBART weights for domain-specific translation.\nModel paths|The transformer handles translation with a custom LSTM Seq2Seq model available as a fallback.\nDeployment|I integrated Hugging Face models into Flask and Streamlit interfaces.",
    "Both web interfaces support translation using the model pipeline.",
    "Compare the two model paths on a held-out glossary and review errors with bilingual readers.",
    "Multi-Language-Translator",
    "https://multi-language-translator.streamlit.app/",
    "",
    true,
  ),
  project(
    "blinkit-sales",
    "Blinkit grocery sales",
    "blinkit",
    "Data Analytics",
    "Excel, Power Query, DAX, Power BI",
    "I compared sales across 8,523 items by outlet format, location and product type.",
    "Which outlet formats and locations account for the most sales?",
    "Data preparation|I cleaned and transformed grocery sales data in Power Query.\nMeasures|I created DAX measures for total sales, average sales, item counts and ratings.\nDashboard|The Power BI report lets readers filter by outlet size, location and item type.",
    "Total sales reached $1.20M, with average sales of $141 and an average rating of 3.9. Supermarket Type 1 led formats at $787.55K. Tier 3 led locations at $472.13K.",
    "Compare sales per outlet before using the totals to plan expansion.",
    "Blinkit-Grocery-Sales-Analysis",
    "",
    "Grocery store|151.94|K USD\nSupermarket 1|787.55|K USD\nSupermarket 2|131.48|K USD\nSupermarket 3|130.71|K USD",
  ),
  project(
    "face-mask-recognition",
    "Face mask recognition",
    "mask",
    "Computer Vision",
    "Python, TensorFlow, Keras, CNN, OpenCV, Streamlit, Flask, Machine Learning, Web Development",
    "A CNN-based detector for individual portraits, group images and webcam input.",
    "Can the same classifier work with still photos and live frames?",
    "Input|The system accepts a single image, a group photo or webcam frames.\nInference|I combined OpenCV with a convolutional neural network built with TensorFlow and Keras.\nDelivery|I exposed the detector through a Flask API and a Streamlit app.",
    "The detector supports both uploaded photos and live inference.",
    "Measure the effect of lighting and face angle on false positives.",
    "Face-Mask-recognition",
    "https://face-mask-recognition.streamlit.app/",
  ),
  project(
    "disease-prediction",
    "Multiple disease prediction",
    "disease",
    "Machine Learning",
    "Python, Pandas, NumPy, SVM, Streamlit, Web Development",
    "A healthcare machine learning prototype developed during my internship at PharmSight.",
    "How can a trained classifier be made accessible through a web interface?",
    "Exploration|I explored healthcare datasets with Pandas and NumPy and engineered features.\nBenchmarking|My internship work included SVM, Random Forest and KMeans. The deployed prototype used a support vector machine.\nInterface|I built a Streamlit application for interactive inference.",
    "I deployed a working research prototype. It is not a clinical diagnostic tool.",
    "Evaluate calibration and subgroup performance before considering any real-world use.",
  ),
  project(
    "movie-sentiment",
    "Movie sentiment analysis",
    "sentiment",
    "NLP",
    "Text classification",
    "A project exploring the sentiment expressed in movie reviews.",
    "How can a system distinguish praise from criticism in a review?",
    "",
    "",
    "Test examples with sarcasm and mixed opinions.",
  ),
  project(
    "forest-fire-weather",
    "Forest fire weather index",
    "fire",
    "Machine Learning",
    "Prediction",
    "A project exploring the prediction of the Fire Weather Index from weather conditions.",
    "How can weather observations help estimate the Fire Weather Index?",
    "",
    "",
    "Compare predictions against observations across seasons.",
  ),
  project(
    "student-performance",
    "Student performance prediction",
    "student",
    "Machine Learning",
    "Prediction",
    "A project exploring the prediction of academic performance.",
    "How can academic patterns inform estimates of student performance?",
    "",
    "",
    "Check how missing records change predictions and assess errors across groups.",
  ),
];
export const initial = {
  profile: {
    name: "Ashish Prajapati",
    email: "ashish2772006@gmail.com",
    linkedin: "https://linkedin.com/in/ashishprajapati27",
    github: git,
    portfolio: "https://portfolio2-uc45.vercel.app/",
    photo: "/images/ashish.webp",
    availability: "Open to work",
    intro:
      "I build interactive dashboards and machine learning apps that make complex data easier to understand.",
    bio: "I’m a final-year Information Technology student at Rajasthan Technical University, Kota. My work starts with a question, whether it’s why rides get cancelled or how to read a utility bill automatically. I use SQL and Python to investigate, then build dashboards and web apps that people can use.",
    education: "B.Tech in Information Technology",
    university: "Rajasthan Technical University, Kota",
    years: "2023 – 2027",
    grade: "7.67 / 10",
    dataResume: "/resumes/" + fileNames[0],
    aiResume: "/resumes/" + fileNames[1],
  },
  projects,
  skills: [
    {
      title: "Data analytics",
      items:
        "Excel, Power BI, DAX, Power Query, Pandas, NumPy, Matplotlib, Seaborn, EDA, Data cleaning, Statistical analysis, ETL, Data modeling, KPI development, Pivot tables, VLOOKUP",
    },
    {
      title: "AI & ML",
      items:
        "Scikit-learn, TensorFlow, Keras, NLP, CNN, RNN, LSTM, Transformers, Feature engineering, SVM, Random Forest, KMeans, OpenCV, mBART, Gemini 2.5 Flash, LLMs, LangChain",
    },
    {
      title: "Languages & databases",
      items:
        "Python, SQL, C++, DSA in C++, MySQL, PostgreSQL, MongoDB, Joins, CTEs, Window functions, Subqueries",
    },
    {
      title: "Development",
      items:
        "Git, GitHub, Docker, Streamlit, FastAPI, Flask, Hugging Face, Jupyter Notebook, Google Colab, VS Code, Linux, Windows",
    },
  ],
  experience: [
    {
      title: "Machine Learning Intern",
      organization: "PharmSight Research and Analytics",
      location: "Remote",
      period: "16 Jun – 31 Jul 2025",
      detail:
        "I explored healthcare datasets and engineered features in Python using Pandas and NumPy. I benchmarked SVM, KMeans and Random Forest, then built and deployed a Streamlit prototype using SVM for multiple disease prediction.",
      url: cert + "Ashish%20Pharmsight%20certi.pdf",
    },
    {
      title: "Cybersecurity Research Intern",
      organization: "MNIT Jaipur",
      location: "Jaipur, India",
      period: "16 Jun – 31 Jul 2025",
      detail:
        "I studied reverse engineering and reproduced known software vulnerabilities in a controlled lab with Kali Linux and Metasploit. I documented observations and defense techniques for the research team.",
      url: cert + "MNIT_ashish_certificate.pdf",
    },
  ],
  achievements: [
    {
      title: "6× finalist",
      detail: "National hackathons including TechJam 2.0 and Electrathon 8.0",
      url: git + "/Certificates",
    },
    {
      title: "Top 5",
      detail: "Arjuna 2.0 · NIT Agartala",
      url: cert + "Arjuna%202.0%20certificate.png",
    },
    {
      title: "Top 35",
      detail: "National CyberShield Hackathon · Madhya Pradesh Police",
      url: cert + "National%20Cybershield%20Hackathon%20Certi.jpg",
    },
  ],
  certifications: [
    {
      title: "Arjuna 2.0 · Grand finalist",
      issuer:
        "Civil Innovation and Technology Cell, NIT Agartala · Team The Trackers",
      type: "Hackathon",
      date: "",
      credential: "",
      url: cert + "Arjuna%202.0%20certificate.png",
      asset: "/certificates/arjuna.png",
    },
    {
      title: "National CyberShield Hackathon · Top 35 teams",
      issuer: "Madhya Pradesh Police · CIIS 2025",
      type: "Hackathon",
      date: "2025",
      credential: "",
      url: cert + "National%20Cybershield%20Hackathon%20Certi.jpg",
      asset: "/certificates/cybershield.jpg",
    },
    {
      title: "Rajasthan DigiFest × TiE Global Hackathon · Participant",
      issuer:
        "Department of IT & Communication, Rajasthan · TiE Global Summit, Jaipur",
      type: "Hackathon",
      date: "13–14 Dec 2025",
      credential: "",
      url: "",
      asset: "/certificates/digifest.jpg",
    },
    {
      title: "AI/ML for Geodata Analysis · Participation",
      issuer: "Indian Institute of Remote Sensing, ISRO",
      type: "Course",
      date: "15 Sep 2024",
      credential: "Enrolment 2024234230230",
      url: "https://isrolms.iirs.gov.in/mod/customcert/verify_certificate.php?contextid=1049408",
      asset: "/certificates/isro.png",
    },
    {
      title:
        "Complete Data Science, Machine Learning, Deep Learning & NLP Bootcamp",
      issuer: "Udemy",
      type: "Course",
      date: "",
      credential: "UC-1374b0ee-8714-4f80-88ce-5c37b0af3f9a",
      url: "https://www.udemy.com/certificate/UC-1374b0ee-8714-4f80-88ce-5c37b0af3f9a/",
      asset: "",
    },
    {
      title: "Industrial Training in AI/ML",
      issuer: "PharmSight Research and Analytics",
      type: "Training",
      date: "8 Aug 2025",
      credential: "",
      url: cert + "Ashish%20Pharmsight%20certi.pdf",
      asset: "/certificates/pharmsight.pdf",
    },
    {
      title: "Industrial Training in Cybersecurity",
      issuer: "MNIT Jaipur",
      type: "Training",
      date: "10 Sep 2025",
      credential: "",
      url: cert + "MNIT_ashish_certificate.pdf",
      asset: "/certificates/mnit.pdf",
    },
  ],
  sections: pages.slice(1).map((title) => ({ title, visible: true })),
};
export type Site = typeof initial;
export function list(s: string) {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}
export function pathList(site: Site) {
  return [
    "/",
    ...site.sections.filter((s) => s.visible).map((s) => href(s.title)),
    ...(site.sections.some((s) => s.visible && s.title === "Projects")
      ? site.projects.map((p) => "/projects/" + p.slug)
      : []),
  ];
}
