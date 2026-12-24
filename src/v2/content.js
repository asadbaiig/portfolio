// All copy and facts for the site live here. Sources: the résumé PDF and portfolio-data.js.
const base = import.meta.env.BASE_URL;
export const media = file => `${base}media/${file}`;
export const resumeUrl = `${base}Asad_Baig_AI_Engineer.pdf`;
export const email = 'asadbaig215@gmail.com';
export const github = 'https://github.com/asadbaiig';
export const linkedin = 'https://www.linkedin.com/in/asad-baig1744/';

export const about = [
  'I got into AI by exploring it: building small things just to see what they could do.',
  'Now I turn messy real-world data, like weather stations and satellite images, into something people can use.',
  'Away from the screen I’m hiking, travelling and taking photos. The pictures of me on this site come from those trips.',
  'Next, I’m looking for AI engineering roles where I can keep exploring.',
];
export const facts = ['Islamabad, Pakistan', 'BS Software Engineering, Air University ’26', 'Open to AI engineering roles'];

export const projects = {
  smartrent: {
    title: 'SmartRent',
    text: 'My final year project: a rental platform where the lease is a smart contract. A random forest suggests the rent. On 12,679 listings it had never seen, it scored R² 0.79, with half the average error of guessing the typical rent for that city and property type.',
    tech: 'TypeScript, React, Node.js, Solidity, MongoDB, Firebase, scikit-learn',
    url: `${github}/SmartRent-Project`,
  },
  handsfree: {
    title: 'Handsfree',
    text: 'Control Spotify with hand gestures in front of an ordinary webcam. Point to change track, or raise one or two fingers to set the volume.',
    tech: 'Python, OpenCV, MediaPipe, FastAPI, React, WebSockets',
    url: `${github}/Air_Music_OpenCV`,
  },
  lut: {
    title: '3D LUT generator',
    text: 'Tell it what a few colours should become, and it works out all the others with inverse distance weighting. Press a dot under the photo to change a colour, recolour this whole page, or save the look as a .cube file for a video editor.',
    tech: 'Python, OpenCV, NumPy',
    credit: 'Photo of Shangrila Resort, Skardu, by Muzammil Ahsan',
    url: `${github}/IDW-Based-3D-LUT-Generator-Visualization-and-Image-Application`,
  },
  weather: {
    title: 'Islamabad weather interpolation',
    text: 'Fills in missing station readings with Kriging and IDW. Checked against two months of real readings, its temperatures were off by 1.4 °C on average.',
    tech: 'Python, Pandas, Matplotlib, Jupyter',
    url: `${github}/Spatial-weather-interpolation-with-Kriging-IDW-for-Islamabad-weather`,
  },
  chatbot: {
    title: 'RAG chatbot',
    text: 'Ask it about a PDF and it answers from the text, and shows the pages it used. LlamaIndex finds the closest passages in Pinecone, and LLaMA 3.1 on Groq writes the answer from them.',
    tech: 'Python, FastAPI, LlamaIndex, Pinecone, HuggingFace, Groq',
    url: `${github}/NLP-Chatbot`,
  },
  sales: {
    title: 'Sales forecasting',
    text: 'Forecasts 2026 demand for 37 country and product series from nine years of monthly sales. For each series it tries Prophet, SARIMA and Holt-Winters, and keeps whichever predicts held-out months best.',
    tech: 'Python, Prophet, statsmodels, pmdarima, Pandas, Power BI',
    url: `${github}/Sales_Forecasting`,
  },
  locksmith: {
    title: 'Caliber Locksmith',
    text: 'A booking site for a locksmith service, with user accounts and a REST API.',
    tech: 'React, Node.js, Express.js, MongoDB',
    url: `${github}/Caliber-Locksmith-Full-Stack-Web-Application`,
  },
  shop: {
    title: 'E-commerce app',
    text: 'A shopping app for iOS and Android with live product and order updates.',
    tech: 'React Native, Expo, Firebase',
    url: `${github}/Ecommerce-App`,
  },
  pressd: {
    title: 'press’d',
    text: 'A live store, nailspressd.com, that I designed and built for a Pakistani brand of hand-painted press-on nails. Customers check out without an account, and the owner runs orders from an admin panel.',
    tech: 'Next.js, TypeScript, Tailwind, Supabase, Resend, Cloudflare Workers',
    url: 'https://nailspressd.com/',
  },
};

export const moreProjects = ['weather', 'pressd', 'locksmith', 'shop'];

export const jobs = [
  {
    id: 'pakdatacom',
    role: 'Management Trainee Officer',
    company: 'PakDatacom, Islamabad',
    dates: 'Sep 2026 to now',
    points: ['Modernising the legacy company website.', 'Scoping a role-based employee document portal alongside the existing Odoo portal.'],
  },
  {
    id: 'weatherwalay',
    role: 'AI and machine learning intern',
    company: 'WeatherWalayPK, Islamabad',
    dates: 'Jul 2025 to Jun 2026',
    points: [
      'Built an async FastAPI and PostgreSQL backend for 2.2M+ forecast records.',
      'Turned scattered station readings into map grids with IDW and Kriging.',
      'Combined three satellite datasets with ground readings and corrected their bias.',
      'Cached grids as compressed GeoTIFFs with in-memory NumPy caches, reprocessed hourly as new forecasts arrive.',
      'Wrote REST APIs for forecasts, district filters, model comparison and accuracy metrics.',
      'Built the 3D globe, district forecasts and AI-written alerts for the Weather X portal.',
    ],
  },
  {
    id: 'rex',
    role: 'Frontend developer intern',
    company: 'Rex Technologies, Lahore',
    dates: 'Jun to Aug 2024',
    points: ['Built responsive React components and connected them to REST APIs in production web apps.'],
  },
];

// Each skill points at the work that used it, so every claim can be checked.
export const skills = [
  { group: 'Languages', items: { Python: ['weatherwalay', 'chatbot', 'sales', 'weather', 'lut', 'handsfree'], TypeScript: ['smartrent', 'pressd'], JavaScript: ['locksmith'], Solidity: ['smartrent'] }, also: 'Java, C#, C/C++, SQL' },
  { group: 'Web and mobile', items: { React: ['smartrent', 'handsfree', 'locksmith', 'rex'], 'React Native': ['shop'], FastAPI: ['weatherwalay', 'handsfree', 'chatbot'], 'Node.js': ['smartrent', 'locksmith'], 'Express.js': ['locksmith'], 'Next.js': ['pressd'] }, also: '.NET, Three.js, Tailwind CSS' },
  { group: 'AI and data', items: { NumPy: ['weatherwalay', 'lut', 'sales'], Pandas: ['weather', 'sales'], OpenCV: ['handsfree', 'lut'], 'scikit-learn': ['smartrent'], LlamaIndex: ['chatbot'] }, also: 'PyTorch, TensorFlow, HuggingFace, RAG, Docker, Git' },
  { group: 'Databases', items: { PostgreSQL: ['weatherwalay'], MongoDB: ['smartrent', 'locksmith'], Firebase: ['smartrent', 'shop'], Supabase: ['pressd'], Pinecone: ['chatbot'] }, also: 'MySQL' },
];

const verify = id => `https://coursera.org/verify/${id}`;
export const certificates = [
  { title: 'AI Fundamentals', issuer: 'Google', image: 'cert-ai-fundamentals.webp', url: verify('AHO9R3F5OVIZ') },
  { title: 'AI for Brainstorming and Planning', issuer: 'Google', image: 'cert-brainstorming.webp', url: verify('OB7GPF1N9BWP') },
  { title: 'Data Analysis and Visualization with Power BI', issuer: 'Microsoft', image: 'cert-power-bi.webp', url: verify('OGEKL189R5L6') },
  { title: 'Generative AI: Introduction and Applications', issuer: 'IBM', image: 'cert-genai-intro.webp', url: verify('M2I0447YIER4') },
  { title: 'Generative AI: Prompt Engineering Basics', issuer: 'IBM', image: 'cert-prompt-engineering.webp', url: verify('47SKQ0720PK0') },
];
