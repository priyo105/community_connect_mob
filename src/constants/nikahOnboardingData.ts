import { MaritalStatus } from '../app/api/marrigaeService';

export const MAX_PHOTOS = 6;
export const MAX_INTERESTS = 10;
export const AGE_MIN_BOUND = 18;
export const AGE_MAX_BOUND = 65;

export const DISTRICTS = [
  'Sylhet', 'Dhaka', 'Chittagong', 'Comilla', 'Moulvibazar', 'Habiganj',
  'Sunamganj', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh',
  'Brahmanbaria', 'Narayanganj', 'Gazipur', 'Feni',
];

export const HEIGHT_FEET_OPTIONS = [3, 4, 5, 6, 7, 8];
export const HEIGHT_INCH_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export const MARITAL_OPTIONS: { label: string; value: MaritalStatus }[] = [
  { label: 'Never Married', value: 'never_married' },
  { label: 'Divorced', value: 'divorced' },
  { label: 'Widowed', value: 'widowed' },
];

export const EDU_CARDS = [
  { label: "Master's Degree", level: 5, glyph: '🎓' },
  { label: "Bachelor's", level: 4, glyph: '📘' },
  { label: 'Doctor/MBBS', level: 6, glyph: '🩺' },
  { label: 'Engineering', level: 4, glyph: '⚙️' },
  { label: 'PhD / Scholar', level: 7, glyph: '📚' },
];

export const PRAYER_CARDS: {
  key: 'always' | 'usually' | 'sometimes';
  title: string;
  glyph: string;
}[] = [
  { key: 'always', title: 'Prays 5 times daily', glyph: '🕌' },
  { key: 'usually', title: 'Prays regularly', glyph: '🤲' },
  { key: 'sometimes', title: 'Prays occasionally', glyph: '🌙' },
];

export const PROFESSION_PRESETS = [
  'Software Engineer', 'Doctor / Surgeon', 'Accountant / Finance',
  'Teacher / Lecturer', 'Business Owner', 'Pharmacist', 'Architect',
];

export const RELIGIOUS_COMMITMENT_OPTIONS = [
  'Practicing Muslim · Halal income',
  'Moderate / Practicing · Modest lifestyle',
  'Strong Deen focus · Nikah-first',
  'Deen & Dunya balanced',
  'Open to discussion',
];

export const INTEREST_CATEGORIES: { title: string; items: string[] }[] = [
  {
    title: 'Travel & Outdoors',
    items: [
      'Travel', 'Road Trips', 'Solo Travel', 'Backpacking', 'Camping', 'Hiking',
      'Mountains', 'Beaches', 'Nature Walks', 'City Breaks', 'Exploring Heritage',
      'Umrah / Hajj Travels',
    ],
  },
  {
    title: 'TV, Film & Entertainment',
    items: [
      'TV Shows', 'Movies', 'Documentaries', 'Anime', 'K-Dramas', 'Turkish Dramas',
      'Bangla Natok', 'Bollywood', 'Hollywood', 'Stand-up Comedy', 'Podcasts',
      'YouTube', 'True Crime', 'Sci-Fi & Fantasy', 'History Series',
    ],
  },
  {
    title: 'Food & Drink',
    items: [
      'Cooking', 'Baking', 'Foodie', 'Deshi Food', 'Street Food', 'Coffee',
      'Chai / Tea', 'Desserts', 'Trying New Cafes', 'Fine Dining', 'BBQ & Grilling',
      'Healthy Eating',
    ],
  },
  {
    title: 'Sports & Fitness',
    items: [
      'Gym / Fitness', 'Football', 'Cricket', 'Badminton', 'Running', 'Cycling',
      'Swimming', 'Walking', 'Table Tennis', 'Basketball', 'Martial Arts',
      'Yoga / Stretching',
    ],
  },
  {
    title: 'Books, Faith & Learning',
    items: [
      'Reading', 'Islamic Studies', 'Quran Reflection', 'Seerah & History',
      'Self-Improvement', 'Psychology', 'Poetry', 'Bengali Literature', 'Languages',
      'Journaling', 'Philosophy', 'Current Affairs',
    ],
  },
  {
    title: 'Creative & Arts',
    items: [
      'Photography', 'Videography', 'Drawing / Sketching', 'Painting', 'Calligraphy',
      'Graphic Design', 'Fashion & Style', 'Interior Design', 'DIY & Crafts',
      'Writing', 'Blogging', 'Museums & Galleries',
    ],
  },
  {
    title: 'Tech & Gaming',
    items: [
      'Tech & Gadgets', 'Coding', 'AI & Startups', 'Video Games', 'Board Games',
      'Chess', 'Puzzles', 'Car Enthusiast', 'Investing & Finance',
    ],
  },
  {
    title: 'Lifestyle & Community',
    items: [
      'Family Time', 'Volunteering', 'Charity Work', 'Community Events', 'Gardening',
      'Plants', 'Pets / Cats', 'Minimalism', 'Home Decor', 'Hosting Guests',
      'Shopping', 'Skincare',
    ],
  },
];

export const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];