// server.ts
import http from "http";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import express from "express";
import dotenv from "dotenv";
import { WebSocket, WebSocketServer } from "ws";
import { createServer as createViteServer } from "vite";

// src/games/data/gkQuestions.ts
var GK_QUESTIONS = [
  // --- EASY ---
  {
    id: "gk-e-1",
    category: "Indian History",
    difficulty: "easy",
    prompt: "Who was the first Prime Minister of independent India?",
    options: ["Sardar Vallabhbhai Patel", "Jawaharlal Nehru", "Dr. Rajendra Prasad", "Lal Bahadur Shastri"],
    correctIndex: 1,
    explanation: "Jawaharlal Nehru served as the first Prime Minister of India from 1947 to 1964."
  },
  {
    id: "gk-e-2",
    category: "Indian Geography",
    difficulty: "easy",
    prompt: "Which is the longest river that flows entirely within India?",
    options: ["Yamuna", "Godavari", "Ganga", "Narmada"],
    correctIndex: 1,
    explanation: "The Godavari (~1,465 km) is the longest river flowing wholly within India; the Ganga passes into Bangladesh."
  },
  {
    id: "gk-e-3",
    category: "Indian Constitution and Polity",
    difficulty: "easy",
    prompt: "On which date did the Constitution of India come into effect?",
    options: ["15 August 1947", "26 November 1949", "26 January 1950", "2 October 1950"],
    correctIndex: 2,
    explanation: "Adopted on 26 November 1949, the Constitution came into force on 26 January 1950 (Republic Day)."
  },
  {
    id: "gk-e-4",
    category: "Indian Culture",
    difficulty: "easy",
    prompt: "Which classical dance form originated in Tamil Nadu?",
    options: ["Kathak", "Bharatanatyam", "Odissi", "Kuchipudi"],
    correctIndex: 1,
    explanation: "Bharatanatyam is one of the oldest classical dance traditions originating in Tamil Nadu."
  },
  {
    id: "gk-e-5",
    category: "General Science",
    difficulty: "easy",
    prompt: "Which planet in our solar system is known as the Red Planet?",
    options: ["Venus", "Mars", "Jupiter", "Mercury"],
    correctIndex: 1,
    explanation: "Iron oxide (rust) on the surface gives Mars its reddish appearance."
  },
  {
    id: "gk-e-6",
    category: "Sports",
    difficulty: "easy",
    prompt: "Which Indian athlete won the first individual Olympic gold medal for India in track and field?",
    options: ["P. T. Usha", "Milkha Singh", "Neeraj Chopra", "Abhinav Bindra"],
    correctIndex: 2,
    explanation: "Neeraj Chopra won gold in men\u2019s javelin throw at Tokyo 2020 (held in 2021). Abhinav Bindra won India\u2019s first individual gold overall in shooting (2008)."
  },
  {
    id: "gk-e-7",
    category: "Indian Economy",
    difficulty: "easy",
    prompt: "Which institution is the central bank of India?",
    options: ["State Bank of India", "Reserve Bank of India", "SEBI", "NABARD"],
    correctIndex: 1,
    explanation: "The Reserve Bank of India (RBI), established in 1935, is India\u2019s central bank."
  },
  {
    id: "gk-e-8",
    category: "Indian Geography",
    difficulty: "easy",
    prompt: "Which Indian state has the longest coastline?",
    options: ["Maharashtra", "Tamil Nadu", "Andhra Pradesh", "Gujarat"],
    correctIndex: 3,
    explanation: "Gujarat has the longest coastline among Indian states, followed by Andhra Pradesh."
  },
  {
    id: "gk-e-9",
    category: "Current Affairs",
    difficulty: "easy",
    prompt: "In August 2023, which ISRO lunar mission made India the first country to land near the Moon\u2019s south pole?",
    options: ["Chandrayaan-1", "Chandrayaan-2", "Chandrayaan-3", "Mangalyaan"],
    correctIndex: 2,
    explanation: "Chandrayaan-3\u2019s Vikram lander touched down near the lunar south pole on 23 August 2023.",
    date: "2023-08-23",
    source: "ISRO official mission release"
  },
  {
    id: "gk-e-10",
    category: "Indian Culture",
    difficulty: "easy",
    prompt: "Where is the Sun Temple built by King Narasimhadeva I located?",
    options: ["Khajuraho", "Konark", "Modhera", "Hampi"],
    correctIndex: 1,
    explanation: "The 13th-century Sun Temple is located in Konark, Odisha, and is a UNESCO World Heritage Site."
  },
  // --- MEDIUM ---
  {
    id: "gk-m-1",
    category: "Indian History",
    difficulty: "medium",
    prompt: "The Quit India Movement was launched by Mahatma Gandhi in which year?",
    options: ["1930", "1935", "1942", "1945"],
    correctIndex: 2,
    explanation: "The Quit India Movement began on 8 August 1942 at the Bombay session of the All-India Congress Committee."
  },
  {
    id: "gk-m-2",
    category: "Indian Geography",
    difficulty: "medium",
    prompt: "Which mountain pass connects Srinagar to Leh in Jammu & Kashmir and Ladakh?",
    options: ["Nathu La", "Zoji La", "Rohtang Pass", "Khyber Pass"],
    correctIndex: 1,
    explanation: "Zoji La is a high mountain pass in the western Himalayas connecting Srinagar and Leh."
  },
  {
    id: "gk-m-3",
    category: "Indian Constitution and Polity",
    difficulty: "medium",
    prompt: "Which Article of the Indian Constitution abolishes untouchability?",
    options: ["Article 14", "Article 17", "Article 19", "Article 21"],
    correctIndex: 1,
    explanation: "Article 17 explicitly abolishes untouchability and forbids its practice in any form."
  },
  {
    id: "gk-m-4",
    category: "Indian Culture",
    difficulty: "medium",
    prompt: "Which Indian city is known as the birthplace of the classical instrument sitar\u2019s famous Maihar gharana?",
    options: ["Varanasi", "Jaipur", "Maihar (Madhya Pradesh)", "Lucknow"],
    correctIndex: 2,
    explanation: "Ustad Allauddin Khan founded the Maihar gharana in Maihar, Madhya Pradesh, training Ravi Shankar and Ali Akbar Khan."
  },
  {
    id: "gk-m-5",
    category: "General Science",
    difficulty: "medium",
    prompt: "Which gas is most abundant in Earth\u2019s atmosphere?",
    options: ["Oxygen", "Carbon dioxide", "Nitrogen", "Argon"],
    correctIndex: 2,
    explanation: "Nitrogen makes up about 78% of Earth\u2019s dry atmosphere, followed by oxygen at ~21%."
  },
  {
    id: "gk-m-6",
    category: "Sports",
    difficulty: "medium",
    prompt: "How many gold medals did the Indian men\u2019s hockey team win at the Olympic Games between 1928 and 1980?",
    options: ["6", "7", "8", "9"],
    correctIndex: 2,
    explanation: "India won 8 Olympic gold medals in men\u2019s field hockey (1928, 1932, 1936, 1948, 1952, 1956, 1964, and 1980)."
  },
  {
    id: "gk-m-7",
    category: "Indian Economy",
    difficulty: "medium",
    prompt: "Goods and Services Tax (GST) was implemented across India on which date?",
    options: ["1 April 2016", "1 July 2017", "1 January 2018", "8 November 2016"],
    correctIndex: 1,
    explanation: "India rolled out the nationwide GST regime on 1 July 2017 through the 101st Constitutional Amendment."
  },
  {
    id: "gk-m-8",
    category: "Current Affairs",
    difficulty: "medium",
    prompt: "In September 2023, which city hosted the 18th G20 Leaders\u2019 Summit?",
    options: ["Mumbai", "Bengaluru", "New Delhi", "Hyderabad"],
    correctIndex: 2,
    explanation: "India hosted the 18th G20 Summit at Bharat Mandapam in New Delhi on 9\u201310 September 2023.",
    date: "2023-09-10",
    source: "Ministry of External Affairs, India"
  },
  {
    id: "gk-m-9",
    category: "General Science",
    difficulty: "medium",
    prompt: "What is the SI unit of electrical resistance?",
    options: ["Watt", "Ohm", "Joule", "Ampere"],
    correctIndex: 1,
    explanation: "Electrical resistance is measured in ohms (\u03A9), named after German physicist Georg Simon Ohm."
  },
  {
    id: "gk-m-10",
    category: "Current Affairs",
    difficulty: "medium",
    prompt: "Which mission launched by ISRO in September 2023 is India\u2019s first space-based solar observatory?",
    options: ["Gaganyaan", "Aditya-L1", "XPoSat", "AstroSat"],
    correctIndex: 1,
    explanation: "Aditya-L1 launched on 2 September 2023 and entered halo orbit around the Sun\u2013Earth L1 point in January 2024.",
    date: "2024-01-06",
    source: "ISRO official mission archive"
  },
  // --- HARD ---
  {
    id: "gk-h-1",
    category: "Indian History",
    difficulty: "hard",
    prompt: "Who presided over the historic 1929 Lahore Session of the Indian National Congress where Purna Swaraj was declared?",
    options: ["Mahatma Gandhi", "Subhas Chandra Bose", "Jawaharlal Nehru", "C. R. Das"],
    correctIndex: 2,
    explanation: "Jawaharlal Nehru chaired the December 1929 Lahore Session, which adopted the resolution for Purna Swaraj (complete independence)."
  },
  {
    id: "gk-h-2",
    category: "Indian Constitution and Polity",
    difficulty: "hard",
    prompt: "Which Constitutional Amendment lowered the voting age in India from 21 years to 18 years?",
    options: ["42nd Amendment", "44th Amendment", "61st Amendment", "73rd Amendment"],
    correctIndex: 2,
    explanation: "The 61st Constitutional Amendment Act of 1988 (effective 1989) amended Article 326 to lower the voting age to 18."
  },
  {
    id: "gk-h-3",
    category: "Indian Geography",
    difficulty: "hard",
    prompt: "Loktak Lake, famous for the world\u2019s only floating national park (Keibul Lamjao), lies in which state?",
    options: ["Meghalaya", "Manipur", "Assam", "Tripura"],
    correctIndex: 1,
    explanation: "Loktak Lake is the largest freshwater lake in Northeast India, located in Manipur."
  },
  {
    id: "gk-h-4",
    category: "Indian Economy",
    difficulty: "hard",
    prompt: "Which committee\u2019s recommendations led to the establishment of the Fiscal Responsibility and Budget Management (FRBM) framework discussions and later NABARD (1982)?",
    options: ["Rangarajan Committee", "Sivaraman Committee", "Narasimham Committee", "Kelkar Committee"],
    correctIndex: 1,
    explanation: "NABARD was established in July 1982 on the recommendations of the B. Sivaraman Committee (CRAFICARD)."
  },
  {
    id: "gk-h-5",
    category: "General Science",
    difficulty: "hard",
    prompt: "Which vitamin is chemically known as cyanocobalamin?",
    options: ["Vitamin B1", "Vitamin B6", "Vitamin B12", "Vitamin B9"],
    correctIndex: 2,
    explanation: "Vitamin B12 (cyanocobalamin) is essential for red blood cell formation and neurological function."
  },
  {
    id: "gk-h-6",
    category: "Indian Constitution and Polity",
    difficulty: "hard",
    prompt: "Which Schedule of the Indian Constitution deals with the anti-defection law?",
    options: ["Eighth Schedule", "Ninth Schedule", "Tenth Schedule", "Eleventh Schedule"],
    correctIndex: 2,
    explanation: "Added by the 52nd Amendment Act of 1985, the Tenth Schedule outlines disqualification on grounds of defection."
  },
  {
    id: "gk-h-7",
    category: "Sports",
    difficulty: "hard",
    prompt: "In which year did India win the ICC Men\u2019s T20 World Cup for the second time?",
    options: ["2021", "2022", "2024", "2023"],
    correctIndex: 2,
    explanation: "India defeated South Africa in Bridgetown, Barbados on 29 June 2024 to lift their second T20 World Cup title.",
    date: "2024-06-29",
    source: "ICC official match record"
  },
  {
    id: "gk-h-8",
    category: "Indian Culture",
    difficulty: "hard",
    prompt: "The ancient rock-cut Kailasa temple (Cave 16) at Ellora was built under the patronage of which dynasty?",
    options: ["Cholas", "Pallavas", "Rashtrakutas", "Satavahanas"],
    correctIndex: 2,
    explanation: "King Krishna I of the Rashtrakuta dynasty commissioned the monolithic Kailasa temple in the 8th century CE."
  },
  {
    id: "gk-h-9",
    category: "Current Affairs",
    difficulty: "hard",
    prompt: "Who became India\u2019s youngest-ever World Chess Champion in December 2024?",
    options: ["R Praggnanandhaa", "D Gukesh", "Arjun Erigaisi", "Vidit Gujrathi"],
    correctIndex: 1,
    explanation: "Dommaraju Gukesh defeated Ding Liren in Singapore in December 2024 at age 18 to become the youngest undisputed World Chess Champion.",
    date: "2024-12-12",
    source: "FIDE World Chess Championship 2024 record"
  },
  {
    id: "gk-h-10",
    category: "Indian Economy",
    difficulty: "hard",
    prompt: "In the Indian banking system, what does CRR stand for?",
    options: ["Credit Risk Ratio", "Cash Reserve Ratio", "Capital Return Rate", "Central Repo Reserve"],
    correctIndex: 1,
    explanation: "Cash Reserve Ratio is the percentage of net demand and time liabilities (NDTL) commercial banks must hold as cash with the RBI."
  }
];

// src/games/data/englishQuestions.ts
var ENGLISH_QUESTIONS = [
  // --- EASY ---
  {
    id: "eng-e-1",
    category: "Grammar",
    difficulty: "easy",
    prompt: 'Choose the correct form of the verb: "She ____ to the library every Saturday."',
    options: ["go", "goes", "going", "gone"],
    correctIndex: 1,
    explanation: 'Third-person singular subjects ("she") take the -es/-s verb form in simple present tense: "goes".'
  },
  {
    id: "eng-e-2",
    category: "Synonyms",
    difficulty: "easy",
    prompt: 'Which word is closest in meaning to "rapid"?',
    options: ["Slow", "Quick", "Silent", "Heavy"],
    correctIndex: 1,
    explanation: '"Rapid" means happening at high speed; its synonym is "quick".'
  },
  {
    id: "eng-e-3",
    category: "Antonyms",
    difficulty: "easy",
    prompt: 'Which word is the opposite of "generous"?',
    options: ["Kind", "Selfish", "Bright", "Polite"],
    correctIndex: 1,
    explanation: '"Generous" describes willingness to give; its antonym is "selfish".'
  },
  {
    id: "eng-e-4",
    category: "Correct Spelling",
    difficulty: "easy",
    prompt: "Select the correctly spelled word:",
    options: ["Recieve", "Receive", "Receeve", "Recive"],
    correctIndex: 1,
    explanation: 'Following the "i before e except after c" rule, the correct spelling is "receive".'
  },
  {
    id: "eng-e-5",
    category: "Fill in the Blanks",
    difficulty: "easy",
    prompt: 'Complete the sentence: "The cat jumped ____ the table."',
    options: ["onto", "between", "among", "during"],
    correctIndex: 0,
    explanation: '"Onto" shows movement toward a surface.'
  },
  {
    id: "eng-e-6",
    category: "Vocabulary",
    difficulty: "easy",
    prompt: 'What does the word "fragile" mean?',
    options: ["Very strong", "Easily broken", "Extremely loud", "Very sweet"],
    correctIndex: 1,
    explanation: '"Fragile" describes something delicate or easily damaged.'
  },
  {
    id: "eng-e-7",
    category: "Sentence Correction",
    difficulty: "easy",
    prompt: "Which sentence is grammatically correct?",
    options: [
      "He don\u2019t like rainy days.",
      "He doesn\u2019t likes rainy days.",
      "He doesn\u2019t like rainy days.",
      "He not like rainy days."
    ],
    correctIndex: 2,
    explanation: 'With "he", use "doesn\u2019t" followed by the base verb "like".'
  },
  // --- MEDIUM ---
  {
    id: "eng-m-1",
    category: "Grammar",
    difficulty: "medium",
    prompt: 'Choose the correct option: "Neither the teacher nor the students ____ aware of the change."',
    options: ["was", "were", "is", "has been"],
    correctIndex: 1,
    explanation: 'In "neither...nor" constructions, the verb agrees with the nearest subject ("students" \u2192 "were").'
  },
  {
    id: "eng-m-2",
    category: "Synonyms",
    difficulty: "medium",
    prompt: 'Which word is a synonym of "meticulous"?',
    options: ["Careless", "Thorough", "Hasty", "Distant"],
    correctIndex: 1,
    explanation: '"Meticulous" means showing great attention to detail, similar to "thorough".'
  },
  {
    id: "eng-m-3",
    category: "Antonyms",
    difficulty: "medium",
    prompt: 'Which word is the opposite of "abundant"?',
    options: ["Plentiful", "Scarce", "Massive", "Steady"],
    correctIndex: 1,
    explanation: '"Abundant" means existing in large quantities; "scarce" means insufficient or rare.'
  },
  {
    id: "eng-m-4",
    category: "Correct Spelling",
    difficulty: "medium",
    prompt: "Select the correctly spelled word:",
    options: ["Accomodate", "Acommodate", "Accommodate", "Accomodatte"],
    correctIndex: 2,
    explanation: '"Accommodate" has two c\u2019s and two m\u2019s.'
  },
  {
    id: "eng-m-5",
    category: "Fill in the Blanks",
    difficulty: "medium",
    prompt: 'Complete the sentence: "By the time we arrived, the concert ____ already started."',
    options: ["has", "have", "had", "will"],
    correctIndex: 2,
    explanation: 'Past perfect ("had started") indicates an action completed before another past action ("arrived").'
  },
  {
    id: "eng-m-6",
    category: "Vocabulary",
    difficulty: "medium",
    prompt: 'What does "pragmatic" mean?',
    options: ["Idealistic and dreamy", "Practical and realistic", "Easily angered", "Overly decorative"],
    correctIndex: 1,
    explanation: '"Pragmatic" means dealing with things sensibly and realistically.'
  },
  {
    id: "eng-m-7",
    category: "Sentence Correction",
    difficulty: "medium",
    prompt: "Which sentence is grammatically correct?",
    options: [
      "Each of the players have a locker.",
      "Each of the players has a locker.",
      "Each of the player have a locker.",
      "Each players has a locker."
    ],
    correctIndex: 1,
    explanation: 'The indefinite pronoun "each" is singular and requires the singular verb "has".'
  },
  // --- HARD ---
  {
    id: "eng-h-1",
    category: "Grammar",
    difficulty: "hard",
    prompt: 'Choose the correct mood: "I wish she ____ more time to review the proposal."',
    options: ["has", "have", "had", "will have"],
    correctIndex: 2,
    explanation: 'Wishes about present unreal situations use the past subjunctive form ("had").'
  },
  {
    id: "eng-h-2",
    category: "Synonyms",
    difficulty: "hard",
    prompt: 'Which word is closest in meaning to "ephemeral"?',
    options: ["Eternal", "Fleeting", "Rigid", "Obvious"],
    correctIndex: 1,
    explanation: '"Ephemeral" means lasting for a very short time, synonymous with "fleeting".'
  },
  {
    id: "eng-h-3",
    category: "Antonyms",
    difficulty: "hard",
    prompt: 'Which word is the opposite of "loquacious"?',
    options: ["Talkative", "Taciturn", "Eloquent", "Candid"],
    correctIndex: 1,
    explanation: '"Loquacious" means very talkative; "taciturn" means reserved or saying little.'
  },
  {
    id: "eng-h-4",
    category: "Correct Spelling",
    difficulty: "hard",
    prompt: "Select the correctly spelled word:",
    options: ["Conscientious", "Concientious", "Conscientous", "Consientious"],
    correctIndex: 0,
    explanation: '"Conscientious" derives from "conscience" + "-tious".'
  },
  {
    id: "eng-h-5",
    category: "Fill in the Blanks",
    difficulty: "hard",
    prompt: 'Complete the sentence: "Her argument was so ____ that even her critics applauded."',
    options: ["cogent", "mundane", "frivolous", "opaque"],
    correctIndex: 0,
    explanation: '"Cogent" means clear, logical, and convincing.'
  },
  {
    id: "eng-h-6",
    category: "Vocabulary",
    difficulty: "hard",
    prompt: 'What does "ubiquitous" mean?',
    options: ["Rarely seen", "Present everywhere", "Deeply hidden", "Short-lived"],
    correctIndex: 1,
    explanation: '"Ubiquitous" means seeming to appear or be found everywhere.'
  },
  {
    id: "eng-h-7",
    category: "Sentence Correction",
    difficulty: "hard",
    prompt: "Identify the correctly punctuated and structured sentence:",
    options: [
      "Scarcely had he arrived when the storm began.",
      "Scarcely he had arrived than the storm began.",
      "Scarcely had he arrived than the storm began.",
      "Scarcely he arrived when the storm began."
    ],
    correctIndex: 0,
    explanation: '"Scarcely" at the start triggers subject\u2013auxiliary inversion ("had he arrived") and pairs with "when".'
  }
];

// src/games/data/mathGenerator.ts
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function buildOptions(answer, spread) {
  const set = /* @__PURE__ */ new Set([answer]);
  while (set.size < 4) {
    const delta = randInt(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate !== answer) {
      set.add(candidate);
    }
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}
function generateMathQuestion(difficulty, index) {
  const opIndex = index % 6;
  if (difficulty === "easy") {
    if (opIndex === 0) {
      const a3 = randInt(6, 28);
      const b3 = randInt(4, 24);
      const answer3 = a3 + b3;
      return {
        id: `math-e-${index}-${a3}-${b3}`,
        expression: `${a3} + ${b3} = ?`,
        operation: "Addition",
        difficulty,
        options: buildOptions(answer3, 6),
        answer: answer3,
        explanation: `${a3} + ${b3} = ${answer3}.`
      };
    }
    if (opIndex === 1) {
      const a3 = randInt(18, 45);
      const b3 = randInt(4, a3 - 2);
      const answer3 = a3 - b3;
      return {
        id: `math-e-${index}-${a3}-${b3}`,
        expression: `${a3} \u2212 ${b3} = ?`,
        operation: "Subtraction",
        difficulty,
        options: buildOptions(answer3, 6),
        answer: answer3,
        explanation: `${a3} \u2212 ${b3} = ${answer3}.`
      };
    }
    if (opIndex === 2) {
      const a3 = randInt(3, 12);
      const b3 = randInt(2, 9);
      const answer3 = a3 * b3;
      return {
        id: `math-e-${index}-${a3}-${b3}`,
        expression: `${a3} \xD7 ${b3} = ?`,
        operation: "Multiplication",
        difficulty,
        options: buildOptions(answer3, 8),
        answer: answer3,
        explanation: `${a3} \xD7 ${b3} = ${answer3}.`
      };
    }
    if (opIndex === 3) {
      const divisor = randInt(2, 9);
      const quotient = randInt(3, 12);
      const dividend = divisor * quotient;
      return {
        id: `math-e-${index}-${dividend}-${divisor}`,
        expression: `${dividend} \xF7 ${divisor} = ?`,
        operation: "Division",
        difficulty,
        options: buildOptions(quotient, 5),
        answer: quotient,
        explanation: `${divisor} \xD7 ${quotient} = ${dividend}, so ${dividend} \xF7 ${divisor} = ${quotient}.`
      };
    }
    if (opIndex === 4) {
      const a3 = randInt(5, 19);
      const missing = randInt(4, 15);
      const sum = a3 + missing;
      return {
        id: `math-e-${index}-m-${a3}-${sum}`,
        expression: `${a3} + ? = ${sum}`,
        operation: "Missing Number",
        difficulty,
        options: buildOptions(missing, 5),
        answer: missing,
        explanation: `${sum} \u2212 ${a3} = ${missing}.`
      };
    }
    const a2 = randInt(3, 9);
    const b2 = randInt(2, 6);
    const c = randInt(2, 10);
    const answer2 = a2 + b2 * c;
    return {
      id: `math-e-${index}-mx-${a2}-${b2}-${c}`,
      expression: `${a2} + ${b2} \xD7 ${c} = ?`,
      operation: "Mixed",
      difficulty,
      options: buildOptions(answer2, 8),
      answer: answer2,
      explanation: `Multiply first: ${b2} \xD7 ${c} = ${b2 * c}, then add ${a2} = ${answer2}.`
    };
  }
  if (difficulty === "medium") {
    if (opIndex === 0) {
      const a3 = randInt(45, 180);
      const b3 = randInt(35, 145);
      const answer3 = a3 + b3;
      return {
        id: `math-m-${index}-${a3}-${b3}`,
        expression: `${a3} + ${b3} = ?`,
        operation: "Addition",
        difficulty,
        options: buildOptions(answer3, 14),
        answer: answer3,
        explanation: `${a3} + ${b3} = ${answer3}.`
      };
    }
    if (opIndex === 1) {
      const a3 = randInt(120, 290);
      const b3 = randInt(45, 115);
      const answer3 = a3 - b3;
      return {
        id: `math-m-${index}-${a3}-${b3}`,
        expression: `${a3} \u2212 ${b3} = ?`,
        operation: "Subtraction",
        difficulty,
        options: buildOptions(answer3, 14),
        answer: answer3,
        explanation: `${a3} \u2212 ${b3} = ${answer3}.`
      };
    }
    if (opIndex === 2) {
      const a3 = randInt(11, 24);
      const b3 = randInt(6, 14);
      const answer3 = a3 * b3;
      return {
        id: `math-m-${index}-${a3}-${b3}`,
        expression: `${a3} \xD7 ${b3} = ?`,
        operation: "Multiplication",
        difficulty,
        options: buildOptions(answer3, 18),
        answer: answer3,
        explanation: `${a3} \xD7 ${b3} = ${answer3}.`
      };
    }
    if (opIndex === 3) {
      const divisor = randInt(6, 16);
      const quotient = randInt(8, 22);
      const dividend = divisor * quotient;
      return {
        id: `math-m-${index}-${dividend}-${divisor}`,
        expression: `${dividend} \xF7 ${divisor} = ?`,
        operation: "Division",
        difficulty,
        options: buildOptions(quotient, 6),
        answer: quotient,
        explanation: `${dividend} \xF7 ${divisor} = ${quotient}.`
      };
    }
    if (opIndex === 4) {
      const factor = randInt(6, 14);
      const missing = randInt(5, 15);
      const product = factor * missing;
      return {
        id: `math-m-${index}-m-${factor}-${product}`,
        expression: `${factor} \xD7 ? = ${product}`,
        operation: "Missing Number",
        difficulty,
        options: buildOptions(missing, 5),
        answer: missing,
        explanation: `${product} \xF7 ${factor} = ${missing}.`
      };
    }
    const a2 = randInt(4, 12);
    const b2 = randInt(3, 10);
    const c = randInt(3, 9);
    const answer2 = (a2 + b2) * c;
    return {
      id: `math-m-${index}-mx-${a2}-${b2}-${c}`,
      expression: `(${a2} + ${b2}) \xD7 ${c} = ?`,
      operation: "Mixed",
      difficulty,
      options: buildOptions(answer2, 16),
      answer: answer2,
      explanation: `Parentheses first: ${a2 + b2} \xD7 ${c} = ${answer2}.`
    };
  }
  if (opIndex === 0) {
    const a2 = randInt(240, 680);
    const b2 = randInt(190, 520);
    const c = randInt(40, 140);
    const answer2 = a2 + b2 - c;
    return {
      id: `math-h-${index}-${a2}-${b2}-${c}`,
      expression: `${a2} + ${b2} \u2212 ${c} = ?`,
      operation: "Addition",
      difficulty,
      options: buildOptions(answer2, 24),
      answer: answer2,
      explanation: `${a2} + ${b2} = ${a2 + b2}; ${a2 + b2} \u2212 ${c} = ${answer2}.`
    };
  }
  if (opIndex === 1) {
    const a2 = randInt(420, 950);
    const b2 = randInt(125, 390);
    const answer2 = a2 - b2;
    return {
      id: `math-h-${index}-${a2}-${b2}`,
      expression: `${a2} \u2212 ${b2} = ?`,
      operation: "Subtraction",
      difficulty,
      options: buildOptions(answer2, 25),
      answer: answer2,
      explanation: `${a2} \u2212 ${b2} = ${answer2}.`
    };
  }
  if (opIndex === 2) {
    const a2 = randInt(16, 32);
    const b2 = randInt(12, 24);
    const answer2 = a2 * b2;
    return {
      id: `math-h-${index}-${a2}-${b2}`,
      expression: `${a2} \xD7 ${b2} = ?`,
      operation: "Multiplication",
      difficulty,
      options: buildOptions(answer2, 28),
      answer: answer2,
      explanation: `${a2} \xD7 ${b2} = ${answer2}.`
    };
  }
  if (opIndex === 3) {
    const divisor = randInt(12, 25);
    const quotient = randInt(14, 34);
    const dividend = divisor * quotient;
    return {
      id: `math-h-${index}-${dividend}-${divisor}`,
      expression: `${dividend} \xF7 ${divisor} = ?`,
      operation: "Division",
      difficulty,
      options: buildOptions(quotient, 7),
      answer: quotient,
      explanation: `${dividend} \xF7 ${divisor} = ${quotient}.`
    };
  }
  if (opIndex === 4) {
    const missing = randInt(7, 18);
    const b2 = randInt(4, 9);
    const c = randInt(12, 48);
    const total = missing * b2 + c;
    return {
      id: `math-h-${index}-m-${b2}-${c}-${total}`,
      expression: `? \xD7 ${b2} + ${c} = ${total}`,
      operation: "Missing Number",
      difficulty,
      options: buildOptions(missing, 5),
      answer: missing,
      explanation: `Subtract ${c}: ${total - c}. Divide by ${b2}: ${missing}.`
    };
  }
  const a = randInt(8, 18);
  const b = randInt(4, 11);
  const d = randInt(2, 6);
  const e = d * randInt(4, 12);
  const answer = a * b - e / d;
  return {
    id: `math-h-${index}-mx-${a}-${b}-${e}-${d}`,
    expression: `${a} \xD7 ${b} \u2212 ${e} \xF7 ${d} = ?`,
    operation: "Mixed",
    difficulty,
    options: buildOptions(answer, 16),
    answer,
    explanation: `${a} \xD7 ${b} = ${a * b}, ${e} \xF7 ${d} = ${e / d}, so ${a * b} \u2212 ${e / d} = ${answer}.`
  };
}
function generateMathRound(difficulty, count = 8) {
  return Array.from({ length: count }, (_, idx) => generateMathQuestion(difficulty, idx));
}

// src/games/data/wordQuestData.ts
function scrambleWord(word) {
  const letters = word.split("");
  let candidate = word;
  for (let attempt = 0; attempt < 10 && candidate === word; attempt++) {
    const copy = [...letters];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    candidate = copy.join("");
  }
  if (candidate === word && letters.length > 1) {
    return letters.reverse().join("");
  }
  return candidate;
}
var SCRAMBLE_SEED = [
  // Easy
  { id: "ws-e-1", word: "APPLE", hint: "A crisp red or green orchard fruit", category: "Everyday", difficulty: "easy" },
  { id: "ws-e-2", word: "BRAIN", hint: "Organ responsible for thought and memory", category: "Science", difficulty: "easy" },
  { id: "ws-e-3", word: "CHESS", hint: "Classic 64-square strategy board game", category: "Games", difficulty: "easy" },
  { id: "ws-e-4", word: "ORBIT", hint: "Curved path of a planet around a star", category: "Space", difficulty: "easy" },
  { id: "ws-e-5", word: "LOGIC", hint: "Reasoning based on clear principles", category: "Thinking", difficulty: "easy" },
  { id: "ws-e-6", word: "LIGHT", hint: "Electromagnetic radiation visible to the eye", category: "Science", difficulty: "easy" },
  // Medium
  { id: "ws-m-1", word: "PUZZLE", hint: "A problem designed to test ingenuity", category: "Games", difficulty: "medium" },
  { id: "ws-m-2", word: "GALAXY", hint: "A vast system of billions of stars", category: "Space", difficulty: "medium" },
  { id: "ws-m-3", word: "CIPHER", hint: "A coded method of transforming text", category: "Security", difficulty: "medium" },
  { id: "ws-m-4", word: "MEMORY", hint: "Ability to store and recall information", category: "Cognition", difficulty: "medium" },
  { id: "ws-m-5", word: "VERTEX", hint: "Corner point where polygon edges meet", category: "Math", difficulty: "medium" },
  { id: "ws-m-6", word: "MATRIX", hint: "Rectangular grid of numbers or symbols", category: "Math", difficulty: "medium" },
  // Hard
  { id: "ws-h-1", word: "QUANTUM", hint: "Smallest discrete unit of a physical quantity", category: "Physics", difficulty: "hard" },
  { id: "ws-h-2", word: "SYNERGY", hint: "Combined effect greater than individual parts", category: "Strategy", difficulty: "hard" },
  { id: "ws-h-3", word: "NEURONS", hint: "Nerve cells that transmit brain signals", category: "Biology", difficulty: "hard" },
  { id: "ws-h-4", word: "PARADOX", hint: "A statement that seems self-contradictory", category: "Logic", difficulty: "hard" },
  { id: "ws-h-5", word: "ECLIPSE", hint: "One celestial body obscuring another", category: "Space", difficulty: "hard" },
  { id: "ws-h-6", word: "ALGORITHM", hint: "Step-by-step procedure for solving a task", category: "Computing", difficulty: "hard" }
];
function selectScrambleRound(difficulty, count = 5) {
  const pool = SCRAMBLE_SEED.filter((item) => item.difficulty === difficulty);
  return [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length)).map((item) => ({
    ...item,
    scrambled: scrambleWord(item.word)
  }));
}

// src/games/data/memoryData.ts
var MEMORY_SYMBOLS = [
  { pairId: "prism", symbol: "\u25C6", label: "Prism", color: "#9B5CF6" },
  { pairId: "orbit", symbol: "\u25CE", label: "Orbit", color: "#27E6EC" },
  { pairId: "hex", symbol: "\u2B21", label: "Hexagon", color: "#18A387" },
  { pairId: "star", symbol: "\u2726", label: "Nova", color: "#5AA5CD" },
  { pairId: "pulse", symbol: "\u25C8", label: "Pulse", color: "#A78BFA" },
  { pairId: "delta", symbol: "\u25B3", label: "Delta", color: "#2DD4BF" },
  { pairId: "ring", symbol: "\u25CB", label: "Halo", color: "#60A5FA" },
  { pairId: "cross", symbol: "\u271A", label: "Vector", color: "#34D399" },
  { pairId: "diamond", symbol: "\u25C7", label: "Shard", color: "#C084FC" },
  { pairId: "spark", symbol: "\u2727", label: "Spark", color: "#22D3EE" },
  { pairId: "core", symbol: "\u2B22", label: "Core", color: "#818CF8" },
  { pairId: "gate", symbol: "\u229E", label: "Matrix", color: "#38BDF8" }
];
function getPairCount(difficulty) {
  if (difficulty === "easy") return 4;
  if (difficulty === "medium") return 8;
  return 12;
}
function buildMemoryDeck(difficulty) {
  const pairs = getPairCount(difficulty);
  const selected = MEMORY_SYMBOLS.slice(0, pairs);
  const deck = [];
  selected.forEach((item) => {
    deck.push({ ...item, instanceId: `${item.pairId}-a` });
    deck.push({ ...item, instanceId: `${item.pairId}-b` });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// src/games/data/logicMysteries.ts
var LOGIC_MYSTERIES = [
  // --- EASY ---
  {
    id: "ld-e-1",
    title: "The Missing Keycard",
    category: "Ownership",
    difficulty: "easy",
    scenario: "Three students \u2014 Aarav, Meera, and Kabir \u2014 each own exactly one colored keycard: Cyan, Violet, or Jade.",
    clues: [
      "Aarav does not own the Cyan keycard.",
      "Meera owns the Violet keycard.",
      "Each keycard belongs to a different student."
    ],
    question: "Who owns the Cyan keycard?",
    options: ["Aarav", "Meera", "Kabir", "Cannot be determined"],
    correctIndex: 2,
    hint: "Meera already has Violet, and Aarav does not have Cyan.",
    explanation: "Meera holds Violet. Between Aarav and Kabir, Aarav cannot hold Cyan, so Aarav must hold Jade. Therefore Kabir owns the Cyan keycard."
  },
  {
    id: "ld-e-2",
    title: "The Truthful Guard",
    category: "Truth & Lie",
    difficulty: "easy",
    scenario: 'Two guards stand by the vault: Guard A and Guard B. One always tells the truth, and the other always lies. Guard A says: "Both of us always tell the truth."',
    clues: [
      "Exactly one guard tells the truth and exactly one lies.",
      'Guard A stated: "Both of us always tell the truth."'
    ],
    question: "Which conclusion must be true?",
    options: [
      "Guard A is truthful and Guard B lies.",
      "Guard B is truthful and Guard A lies.",
      "Both guards tell the truth.",
      "Both guards lie."
    ],
    correctIndex: 1,
    hint: "A truth-teller could never make a false statement about the pair.",
    explanation: 'Because one guard lies, the claim "both tell the truth" is false. Therefore Guard A is the liar, and Guard B must be the truth-teller.'
  },
  // --- MEDIUM ---
  {
    id: "ld-m-1",
    title: "The Campus Guild Roles",
    category: "Profession",
    difficulty: "medium",
    scenario: "Four friends \u2014 Riya, Dev, Sanya, and Om \u2014 hold four unique roles: Designer, Coder, Analyst, and Tester.",
    clues: [
      "Dev is the Designer.",
      "Riya is neither the Analyst nor the Tester.",
      "Om works exclusively on data charts as the Analyst.",
      "Each friend holds exactly one role."
    ],
    question: "Who is the Tester?",
    options: ["Riya", "Dev", "Sanya", "Om"],
    correctIndex: 2,
    hint: "Assign Dev and Om first, then see which single role remains for Riya.",
    explanation: "Dev is Designer and Om is Analyst. Riya cannot be Designer, Analyst, or Tester, so Riya must be the Coder. That leaves Tester for Sanya."
  },
  {
    id: "ld-m-2",
    title: "Study Room Seating",
    category: "Location",
    difficulty: "medium",
    scenario: "Four rooms in a row (Room 1 to Room 4 from left to right) host Math, Physics, History, and Art clubs.",
    clues: [
      "Physics is in Room 1.",
      "Math is immediately to the left of History.",
      "Art is not adjacent to Physics."
    ],
    question: "Which club is in Room 4?",
    options: ["Math", "Physics", "History", "Art"],
    correctIndex: 3,
    hint: "Art cannot be in Room 2 because it is next to Room 1 (Physics).",
    explanation: "Physics occupies Room 1. Art cannot be in Room 2, so Room 2 and Room 3 must hold the consecutive Math\u2013History pair (Math in 2, History in 3). Therefore Art is in Room 4."
  },
  // --- HARD ---
  {
    id: "ld-h-1",
    title: "The Server Vault Theft",
    category: "Deduction",
    difficulty: "hard",
    scenario: "Exactly ONE of three suspects \u2014 Nina, Arjun, or Tariq \u2014 accessed the vault at midnight. Each gives one statement, and EXACTLY ONE statement is true.",
    clues: [
      'Nina says: "Tariq did it."',
      'Arjun says: "I did not do it."',
      'Tariq says: "I did not do it."'
    ],
    question: "Who accessed the vault?",
    options: ["Nina", "Arjun", "Tariq", "Nobody"],
    correctIndex: 1,
    hint: "Test each suspect as the culprit and count how many of the three statements are TRUE.",
    explanation: "If Nina did it: Arjun TRUE, Tariq TRUE (2 true \u2014 invalid). If Tariq did it: Nina TRUE, Arjun TRUE (2 true \u2014 invalid). If Arjun did it: Nina FALSE, Arjun FALSE, Tariq TRUE (exactly 1 true!). Therefore Arjun accessed the vault."
  },
  {
    id: "ld-h-2",
    title: "Three Sealed Boxes",
    category: "Truth & Lie",
    difficulty: "hard",
    scenario: "Three boxes are labeled GOLD, SILVER, and EMPTY. Every single label is guaranteed to be FALSE. One contains gold coins, one contains silver coins, and one is empty.",
    clues: [
      "All three labels are strictly wrong.",
      "You open the box labeled GOLD and verify that it is EMPTY."
    ],
    question: "Which box contains the GOLD coins?",
    options: ["Box labeled GOLD", "Box labeled SILVER", "Box labeled EMPTY", "Cannot be determined"],
    correctIndex: 1,
    hint: "GOLD is confirmed empty, and the box labeled SILVER cannot contain silver.",
    explanation: "The GOLD-labeled box holds EMPTY. That leaves the boxes labeled SILVER and EMPTY to hold gold and silver coins. Since the box labeled SILVER cannot hold silver, it must contain the GOLD coins (and EMPTY holds silver)."
  }
];

// server/gameEngine.ts
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function buildServerMatch(gameId, difficulty) {
  if (gameId === "gk") {
    const pool = shuffle(GK_QUESTIONS.filter((q) => q.difficulty === difficulty)).slice(0, 6);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === "easy" ? 20 : difficulty === "medium" ? 18 : 15,
      questions: pool.map((q, index) => ({
        index,
        id: q.id,
        prompt: q.prompt,
        sublabel: q.date ? `${q.category} \xB7 ${q.date}` : q.category,
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        type: "mcq"
      }))
    };
  }
  if (gameId === "math") {
    const round = generateMathRound(difficulty, 6);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === "easy" ? 18 : difficulty === "medium" ? 16 : 20,
      questions: round.map((q, index) => ({
        index,
        id: q.id,
        prompt: q.expression,
        sublabel: q.operation,
        options: q.options.map(String),
        correctAnswer: String(q.answer),
        explanation: q.explanation,
        type: "mcq"
      }))
    };
  }
  if (gameId === "english") {
    const pool = shuffle(ENGLISH_QUESTIONS.filter((q) => q.difficulty === difficulty)).slice(0, 6);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === "easy" ? 20 : difficulty === "medium" ? 18 : 16,
      questions: pool.map((q, index) => ({
        index,
        id: q.id,
        prompt: q.prompt,
        sublabel: q.category,
        options: q.options,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        type: "mcq"
      }))
    };
  }
  if (gameId === "word") {
    const round = selectScrambleRound(difficulty, 5);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === "easy" ? 25 : difficulty === "medium" ? 25 : 30,
      questions: round.map((item, index) => ({
        index,
        id: item.id,
        prompt: `Unscramble this ${item.word.length}-letter word`,
        sublabel: item.category,
        options: [],
        correctAnswer: item.word.toUpperCase(),
        hint: item.hint,
        scrambled: item.scrambled,
        type: "text"
      }))
    };
  }
  if (gameId === "logic") {
    const pool = LOGIC_MYSTERIES.filter((m) => m.difficulty === difficulty);
    return {
      gameId,
      difficulty,
      timePerQuestionSec: difficulty === "easy" ? 45 : difficulty === "medium" ? 50 : 60,
      questions: pool.map((m, index) => ({
        index,
        id: m.id,
        prompt: m.question,
        sublabel: `${m.category} \xB7 ${m.title}`,
        scenario: m.scenario,
        clues: m.clues,
        hint: m.hint,
        options: m.options,
        correctAnswer: m.options[m.correctIndex],
        explanation: m.explanation,
        type: "mcq"
      }))
    };
  }
  const deck = buildMemoryDeck(difficulty);
  return {
    gameId: "memory",
    difficulty,
    timePerQuestionSec: difficulty === "easy" ? 60 : difficulty === "medium" ? 90 : 120,
    questions: [],
    memoryDeck: deck
  };
}
function sanitizeQuestionForClient(question) {
  const { correctAnswer: _hidden, explanation: _hiddenExp, ...safe } = question;
  return safe;
}

// server.ts
dotenv.config();
var PORT = Number(process.env.PORT || 3e3);
var isProduction = process.env.NODE_ENV === "production";
function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function createLiveKitToken(params) {
  const now = Math.floor(Date.now() / 1e3);
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    iss: params.apiKey,
    sub: params.identity,
    name: params.name,
    iat: now,
    nbf: now - 5,
    exp: now + 60 * 60 * 2,
    // 2 hours
    jti: crypto.randomUUID(),
    video: {
      room: params.roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true
    }
  };
  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto.createHmac("sha256", params.apiSecret).update(signingInput).digest();
  return `${signingInput}.${base64UrlEncode(signature)}`;
}
var clientsBySocket = /* @__PURE__ */ new Map();
var onlineUsers = /* @__PURE__ */ new Map();
var rooms = /* @__PURE__ */ new Map();
var VALID_GAMES = /* @__PURE__ */ new Set(["gk", "math", "english", "word", "memory", "logic"]);
var VALID_DIFFICULTIES = /* @__PURE__ */ new Set(["easy", "medium", "hard"]);
function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let attempt = 0; attempt < 10; attempt++) {
    code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `NP${Date.now().toString(36).slice(-4).toUpperCase()}`;
}
function serializeRoom(room) {
  return {
    roomId: room.roomId,
    roomCode: room.roomCode,
    name: room.name,
    hostId: room.hostId,
    gameId: room.gameId,
    difficulty: room.difficulty,
    privacy: room.privacy,
    maxPlayers: room.maxPlayers,
    status: room.status,
    playerCount: room.players.size,
    players: Array.from(room.players.values()).map((p) => ({
      uid: p.uid,
      username: p.username,
      displayName: p.displayName,
      avatarId: p.avatarId,
      ready: p.ready,
      score: p.score,
      correctCount: p.correctCount,
      memoryMoves: p.memoryMoves,
      memoryPairsFound: p.memoryPairsFound,
      memoryFinished: p.memoryFinished
    })),
    createdAt: room.createdAt
  };
}
function sendJson(ws, payload) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}
function broadcastAll(payload) {
  const serialized = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}
function broadcastRoom(roomCode, payload) {
  const serialized = JSON.stringify(payload);
  for (const client of clientsBySocket.values()) {
    if (client.roomCode === roomCode && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(serialized);
    }
  }
}
function broadcastPublicRooms() {
  const publicRooms = Array.from(rooms.values()).filter((r) => r.privacy === "public" && r.status !== "finished").map(serializeRoom);
  broadcastAll({ type: "rooms:list", rooms: publicRooms });
}
function broadcastPresence() {
  broadcastAll({
    type: "presence:update",
    onlineUsers: Array.from(onlineUsers.values())
  });
}
function clearRoomTimers(room) {
  if (room.questionTimer) {
    clearTimeout(room.questionTimer);
    room.questionTimer = null;
  }
  if (room.countdownTimer) {
    clearTimeout(room.countdownTimer);
    room.countdownTimer = null;
  }
}
function finishMatch(room) {
  clearRoomTimers(room);
  room.status = "finished";
  const leaderboard = Array.from(room.players.values()).sort((a, b) => b.score - a.score || b.correctCount - a.correctCount).map((p, rank) => ({
    rank: rank + 1,
    uid: p.uid,
    username: p.username,
    displayName: p.displayName,
    avatarId: p.avatarId,
    score: p.score,
    correctCount: p.correctCount,
    memoryMoves: p.memoryMoves,
    memoryPairsFound: p.memoryPairsFound
  }));
  const topScore = leaderboard[0]?.score ?? 0;
  const topPlayers = leaderboard.filter((entry) => entry.score === topScore);
  const isDraw = leaderboard.length > 1 && topPlayers.length > 1;
  const winnerId = isDraw ? null : leaderboard[0]?.uid ?? null;
  const durationSec = Math.max(1, Math.round((Date.now() - room.matchStartedAt) / 1e3));
  for (const player of room.players.values()) {
    const presence = onlineUsers.get(player.uid);
    if (presence) presence.status = "online";
  }
  broadcastPresence();
  const matchId = `mp_${room.roomCode}_${room.matchStartedAt.toString(36)}`;
  broadcastRoom(room.roomCode, {
    type: "match:complete",
    matchId,
    roomCode: room.roomCode,
    gameId: room.gameId,
    difficulty: room.difficulty,
    durationSec,
    totalQuestions: room.matchPayload?.questions.length ?? 0,
    winnerId,
    isDraw,
    leaderboard,
    review: room.matchPayload?.questions.map((q) => ({
      prompt: q.prompt,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation
    })) ?? []
  });
  broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
  broadcastPublicRooms();
}
function emitNextQuestion(room) {
  if (!room.matchPayload) return;
  const { questions, timePerQuestionSec } = room.matchPayload;
  if (room.currentQuestionIndex >= questions.length) {
    finishMatch(room);
    return;
  }
  const question = questions[room.currentQuestionIndex];
  room.questionStartedAt = Date.now();
  broadcastRoom(room.roomCode, {
    type: "match:question",
    roomCode: room.roomCode,
    questionIndex: room.currentQuestionIndex,
    totalQuestions: questions.length,
    timeLimitSec: timePerQuestionSec,
    startedAt: room.questionStartedAt,
    question: sanitizeQuestionForClient(question),
    room: serializeRoom(room)
  });
  room.questionTimer = setTimeout(() => {
    room.currentQuestionIndex += 1;
    emitNextQuestion(room);
  }, (timePerQuestionSec + 1) * 1e3);
}
function startMatch(room) {
  clearRoomTimers(room);
  room.status = "countdown";
  room.matchPayload = buildServerMatch(room.gameId, room.difficulty);
  room.currentQuestionIndex = 0;
  for (const player of room.players.values()) {
    player.score = 0;
    player.correctCount = 0;
    player.memoryMoves = 0;
    player.memoryPairsFound = 0;
    player.memoryFinished = false;
    player.answeredIndices.clear();
    const presence = onlineUsers.get(player.uid);
    if (presence) presence.status = "in-game";
  }
  broadcastPresence();
  let remaining = 3;
  broadcastRoom(room.roomCode, {
    type: "match:countdown",
    roomCode: room.roomCode,
    seconds: remaining,
    room: serializeRoom(room)
  });
  room.countdownTimer = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      broadcastRoom(room.roomCode, {
        type: "match:countdown",
        roomCode: room.roomCode,
        seconds: remaining,
        room: serializeRoom(room)
      });
    } else {
      if (room.countdownTimer) {
        clearInterval(room.countdownTimer);
        room.countdownTimer = null;
      }
      broadcastRoom(room.roomCode, {
        type: "match:countdown",
        roomCode: room.roomCode,
        seconds: 0,
        room: serializeRoom(room)
      });
      room.questionTimer = setTimeout(() => {
        room.status = "playing";
        room.matchStartedAt = Date.now();
        if (room.gameId === "memory" && room.matchPayload?.memoryDeck) {
          const limitSec = room.matchPayload.timePerQuestionSec;
          broadcastRoom(room.roomCode, {
            type: "match:memory_start",
            roomCode: room.roomCode,
            deck: room.matchPayload.memoryDeck,
            timeLimitSec: limitSec,
            room: serializeRoom(room)
          });
          room.questionTimer = setTimeout(() => {
            finishMatch(room);
          }, limitSec * 1e3);
        } else {
          emitNextQuestion(room);
        }
        broadcastPublicRooms();
      }, 550);
    }
  }, 1e3);
}
function removeClientFromRoom(client) {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  const previousCode = client.roomCode;
  client.roomCode = null;
  if (!room) return;
  room.players.delete(client.uid);
  const presence = onlineUsers.get(client.uid);
  if (presence) presence.status = "online";
  if (room.players.size === 0) {
    clearRoomTimers(room);
    rooms.delete(previousCode);
  } else {
    if (room.hostId === client.uid) {
      const nextHost = room.players.values().next().value;
      if (nextHost) room.hostId = nextHost.uid;
    }
    broadcastRoom(previousCode, { type: "room:updated", room: serializeRoom(room) });
  }
  broadcastPublicRooms();
  broadcastPresence();
}
async function startServer() {
  const app = express();
  app.use(express.json());
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, onlineUsers: onlineUsers.size });
  });
  app.get("/api/rooms", (_req, res) => {
    const list = Array.from(rooms.values()).filter((r) => r.privacy === "public" && r.status !== "finished").map(serializeRoom);
    res.json({ rooms: list });
  });
  function normalizeEnvValue(raw) {
    const trimmed = (raw ?? "").trim();
    if (trimmed.startsWith('"') && trimmed.endsWith('"') || trimmed.startsWith("'") && trimmed.endsWith("'")) {
      return trimmed.slice(1, -1).trim();
    }
    return trimmed;
  }
  function normalizeLiveKitUrl(raw) {
    const clean = normalizeEnvValue(raw).replace(/\/+$/, "");
    if (clean.startsWith("https://")) return `wss://${clean.slice(8)}`;
    if (clean.startsWith("http://")) return `ws://${clean.slice(7)}`;
    return clean;
  }
  function readLiveKitConfig() {
    const rawUrl = process.env.LIVEKIT_URL ?? "";
    const rawKey = process.env.LIVEKIT_API_KEY ?? "";
    const rawSecret = process.env.LIVEKIT_API_SECRET ?? "";
    const url = normalizeLiveKitUrl(rawUrl);
    const apiKey = normalizeEnvValue(rawKey);
    const apiSecret = normalizeEnvValue(rawSecret);
    return {
      url,
      apiKey,
      apiSecret,
      configured: Boolean(url && apiKey && apiSecret),
      urlStartsWithWs: url.startsWith("wss://") || url.startsWith("ws://"),
      urlHadQuotesOrSlash: rawUrl !== url,
      keyHadWhitespaceOrQuotes: rawKey !== apiKey,
      secretHadWhitespaceOrQuotes: rawSecret !== apiSecret,
      keyLooksLikeLiveKit: apiKey.startsWith("API")
    };
  }
  app.get("/api/voice/status", (_req, res) => {
    const lk = readLiveKitConfig();
    res.json({
      configured: lk.configured,
      serverUrl: lk.configured ? lk.url : null,
      missingKeys: lk.configured ? [] : [
        !lk.url ? "LIVEKIT_URL" : null,
        !lk.apiKey ? "LIVEKIT_API_KEY" : null,
        !lk.apiSecret ? "LIVEKIT_API_SECRET" : null
      ].filter(Boolean)
    });
  });
  let cachedJwks = null;
  const serverProjectId = process.env.FIREBASE_PROJECT_ID?.trim() || "";
  const clientProjectId = process.env.VITE_FIREBASE_PROJECT_ID?.trim() || "";
  const resolvedProjectId = serverProjectId || clientProjectId;
  if (serverProjectId && clientProjectId && serverProjectId !== clientProjectId) {
    console.warn(
      `[NEUROPLAY] Firebase project mismatch: FIREBASE_PROJECT_ID (${serverProjectId}) !== VITE_FIREBASE_PROJECT_ID (${clientProjectId}).`
    );
  }
  if (!resolvedProjectId) {
    console.warn(
      "[NEUROPLAY] FIREBASE_PROJECT_ID is not set. Authenticated backend routes will reject tokens until configured."
    );
  }
  app.get("/api/config/status", (_req, res) => {
    const requiredClientVars = [
      "VITE_FIREBASE_API_KEY",
      "VITE_FIREBASE_AUTH_DOMAIN",
      "VITE_FIREBASE_PROJECT_ID",
      "VITE_FIREBASE_STORAGE_BUCKET",
      "VITE_FIREBASE_MESSAGING_SENDER_ID",
      "VITE_FIREBASE_APP_ID"
    ];
    const missingClientVars = requiredClientVars.filter((key) => !process.env[key]?.trim());
    res.json({
      firebaseProjectIdSet: Boolean(serverProjectId),
      firebaseProjectId: resolvedProjectId || null,
      viteFirebaseProjectId: clientProjectId || null,
      projectIdsMatch: Boolean(serverProjectId && clientProjectId) && serverProjectId === clientProjectId,
      missingClientVars,
      missingServerVars: serverProjectId ? [] : ["FIREBASE_PROJECT_ID"],
      hasDatabaseUrl: Boolean(process.env.VITE_FIREBASE_DATABASE_URL?.trim())
    });
  });
  async function verifyFirebaseIdTokenNode(authHeader) {
    if (!resolvedProjectId || !authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token = authHeader.slice(7).trim();
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    try {
      const [rawH, rawP, rawS] = parts;
      const header = JSON.parse(Buffer.from(rawH, "base64url").toString("utf-8"));
      const payload = JSON.parse(Buffer.from(rawP, "base64url").toString("utf-8"));
      const nowSec = Math.floor(Date.now() / 1e3);
      if (header.alg !== "RS256" || !header.kid) return null;
      if (!payload.sub || payload.aud !== resolvedProjectId) return null;
      if (payload.iss !== `https://securetoken.google.com/${resolvedProjectId}`) return null;
      if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
      if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) return null;
      if (!cachedJwks || cachedJwks.expiresAt <= Date.now()) {
        const jwkRes = await fetch(
          "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
        );
        if (!jwkRes.ok) return null;
        const jwkData = await jwkRes.json();
        cachedJwks = {
          keys: Array.isArray(jwkData.keys) ? jwkData.keys : [],
          expiresAt: Date.now() + 60 * 60 * 1e3
        };
      }
      const jwk = cachedJwks.keys.find((k) => k.kid === header.kid);
      if (!jwk) return null;
      const publicKey = crypto.createPublicKey({ key: jwk, format: "jwk" });
      const verifier = crypto.createVerify("RSA-SHA256");
      verifier.update(`${rawH}.${rawP}`);
      verifier.end();
      const valid = verifier.verify(publicKey, Buffer.from(rawS, "base64url"));
      return valid ? payload.sub : null;
    } catch {
      return null;
    }
  }
  const voiceRateBuckets = /* @__PURE__ */ new Map();
  function isVoiceRateLimited(key) {
    const now = Date.now();
    const entry = voiceRateBuckets.get(key);
    if (!entry || entry.resetAt <= now) {
      voiceRateBuckets.set(key, { count: 1, resetAt: now + 6e4 });
      return false;
    }
    entry.count += 1;
    return entry.count > 20;
  }
  app.post("/api/voice/token", async (req, res) => {
    const { url, apiKey, apiSecret, configured, urlStartsWithWs } = readLiveKitConfig();
    if (!configured) {
      res.status(503).json({
        error: "LiveKit credentials are not configured on the server. Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET."
      });
      return;
    }
    if (!urlStartsWithWs) {
      res.status(500).json({
        error: "LIVEKIT_URL must be a valid WebSocket URL starting with wss://."
      });
      return;
    }
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (isVoiceRateLimited(clientIp)) {
      res.status(429).json({ error: "Too many voice token requests. Please wait a minute." });
      return;
    }
    const verifiedUid = await verifyFirebaseIdTokenNode(req.headers.authorization);
    if (!verifiedUid) {
      res.status(401).json({ error: "Authentication required to join voice chat." });
      return;
    }
    const { roomName, name } = req.body ?? {};
    if (typeof roomName !== "string" || !/^(group|room)-[a-zA-Z0-9_\-]{3,70}$/.test(roomName)) {
      res.status(400).json({ error: "Invalid voice channel identifier." });
      return;
    }
    if (roomName.startsWith("room-")) {
      const code = roomName.slice(5).toUpperCase();
      const active = rooms.get(code);
      if (active && !active.players.has(verifiedUid)) {
        res.status(403).json({ error: "Join this multiplayer room before entering its voice chat." });
        return;
      }
    }
    const token = createLiveKitToken({
      apiKey,
      apiSecret,
      roomName,
      identity: verifiedUid,
      name: typeof name === "string" && name.trim() ? name.trim().slice(0, 60) : verifiedUid.slice(0, 12)
    });
    res.json({ token, serverUrl: url, roomName });
  });
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 32 * 1024 });
  wss.on("connection", (ws) => {
    ws.on("message", async (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const type = String(msg.type || "");
      if (type === "auth:identify") {
        const rawIdToken = typeof msg.idToken === "string" ? msg.idToken.trim() : "";
        const verifiedUid = await verifyFirebaseIdTokenNode(
          rawIdToken ? `Bearer ${rawIdToken}` : void 0
        );
        if (!verifiedUid) {
          sendJson(ws, {
            type: "error",
            message: "Sign-in verification failed for multiplayer connection."
          });
          ws.close(4001, "Unauthorized");
          return;
        }
        const username = String(msg.username || "player").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 24) || "player";
        const displayName = String(msg.displayName || username).trim().slice(0, 80);
        const avatarId = String(msg.avatarId || "violet-prism").replace(/[^a-zA-Z0-9_\-]/g, "").slice(0, 40) || "violet-prism";
        const client2 = {
          ws,
          uid: verifiedUid,
          username,
          displayName,
          avatarId,
          roomCode: null
        };
        clientsBySocket.set(ws, client2);
        onlineUsers.set(verifiedUid, { uid: verifiedUid, username, displayName, avatarId, status: "online" });
        broadcastPresence();
        sendJson(ws, {
          type: "rooms:list",
          rooms: Array.from(rooms.values()).filter((r) => r.privacy === "public" && r.status !== "finished").map(serializeRoom)
        });
        return;
      }
      const client = clientsBySocket.get(ws);
      if (!client) {
        sendJson(ws, { type: "error", message: "Please identify before performing room actions." });
        return;
      }
      if (type === "room:create") {
        removeClientFromRoom(client);
        const name = String(msg.name || `${client.displayName}'s Room`).trim().slice(0, 50);
        const gameId = VALID_GAMES.has(msg.gameId) ? msg.gameId : "gk";
        const difficulty = VALID_DIFFICULTIES.has(msg.difficulty) ? msg.difficulty : "easy";
        const privacy = msg.privacy === "private" ? "private" : "public";
        const maxPlayers = Math.min(8, Math.max(2, Number(msg.maxPlayers) || 4));
        const roomCode = generateRoomCode();
        const room = {
          roomId: crypto.randomUUID(),
          roomCode,
          name,
          hostId: client.uid,
          gameId,
          difficulty,
          privacy,
          maxPlayers,
          status: "lobby",
          players: /* @__PURE__ */ new Map(),
          matchPayload: null,
          currentQuestionIndex: 0,
          questionStartedAt: 0,
          questionTimer: null,
          countdownTimer: null,
          matchStartedAt: 0,
          createdAt: Date.now()
        };
        room.players.set(client.uid, {
          uid: client.uid,
          username: client.username,
          displayName: client.displayName,
          avatarId: client.avatarId,
          ready: true,
          score: 0,
          correctCount: 0,
          memoryMoves: 0,
          memoryPairsFound: 0,
          memoryFinished: false,
          answeredIndices: /* @__PURE__ */ new Set()
        });
        rooms.set(roomCode, room);
        client.roomCode = roomCode;
        sendJson(ws, { type: "room:joined", room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }
      if (type === "room:join") {
        const roomCode = String(msg.roomCode || "").trim().toUpperCase();
        const room = rooms.get(roomCode);
        if (!room) {
          sendJson(ws, { type: "error", message: `Room "${roomCode}" was not found.` });
          return;
        }
        if (room.status !== "lobby" && !room.players.has(client.uid)) {
          sendJson(ws, { type: "error", message: "This match is already in progress." });
          return;
        }
        if (!room.players.has(client.uid) && room.players.size >= room.maxPlayers) {
          sendJson(ws, { type: "error", message: "This room is already full." });
          return;
        }
        if (client.roomCode && client.roomCode !== roomCode) {
          removeClientFromRoom(client);
        }
        client.roomCode = roomCode;
        if (!room.players.has(client.uid)) {
          room.players.set(client.uid, {
            uid: client.uid,
            username: client.username,
            displayName: client.displayName,
            avatarId: client.avatarId,
            ready: false,
            score: 0,
            correctCount: 0,
            memoryMoves: 0,
            memoryPairsFound: 0,
            memoryFinished: false,
            answeredIndices: /* @__PURE__ */ new Set()
          });
        }
        sendJson(ws, { type: "room:joined", room: serializeRoom(room) });
        broadcastRoom(roomCode, { type: "room:updated", room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }
      if (type === "room:leave") {
        removeClientFromRoom(client);
        sendJson(ws, { type: "room:left" });
        return;
      }
      if (type === "room:ready") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== "lobby") return;
        const player = room.players.get(client.uid);
        if (!player) return;
        player.ready = Boolean(msg.ready);
        broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
        return;
      }
      if (type === "room:update_config") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== "lobby" || room.hostId !== client.uid) return;
        if (VALID_GAMES.has(msg.gameId)) room.gameId = msg.gameId;
        if (VALID_DIFFICULTIES.has(msg.difficulty)) room.difficulty = msg.difficulty;
        broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }
      if (type === "room:kick") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        const targetUid = String(msg.targetUid || "");
        if (!room || room.hostId !== client.uid || !targetUid || targetUid === client.uid) return;
        room.players.delete(targetUid);
        for (const other of clientsBySocket.values()) {
          if (other.uid === targetUid && other.roomCode === room.roomCode) {
            other.roomCode = null;
            sendJson(other.ws, { type: "room:kicked", roomCode: room.roomCode });
          }
        }
        broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }
      if (type === "room:start") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.hostId !== client.uid || room.status !== "lobby") return;
        startMatch(room);
        return;
      }
      if (type === "room:reset") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.hostId !== client.uid) return;
        clearRoomTimers(room);
        room.status = "lobby";
        room.matchPayload = null;
        for (const p of room.players.values()) {
          p.ready = p.uid === room.hostId;
          p.score = 0;
          p.correctCount = 0;
          p.memoryMoves = 0;
          p.memoryPairsFound = 0;
          p.memoryFinished = false;
          p.answeredIndices.clear();
        }
        broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
        broadcastPublicRooms();
        return;
      }
      if (type === "match:answer") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== "playing" || !room.matchPayload) return;
        const player = room.players.get(client.uid);
        if (!player) return;
        const qIndex = Number(msg.questionIndex);
        if (qIndex !== room.currentQuestionIndex || player.answeredIndices.has(qIndex)) return;
        const question = room.matchPayload.questions[qIndex];
        if (!question) return;
        player.answeredIndices.add(qIndex);
        const submitted = String(msg.answer || "").trim();
        const isCorrect = question.type === "text" ? submitted.toUpperCase() === question.correctAnswer.toUpperCase() : submitted === question.correctAnswer;
        const elapsedSec = Math.max(0, (Date.now() - room.questionStartedAt) / 1e3);
        const limitSec = room.matchPayload.timePerQuestionSec;
        let pointsEarned = 0;
        if (isCorrect) {
          const speedRatio = Math.max(0, 1 - elapsedSec / limitSec);
          pointsEarned = Math.round(100 + speedRatio * 50);
          player.score += pointsEarned;
          player.correctCount += 1;
        }
        sendJson(ws, {
          type: "match:answer_result",
          questionIndex: qIndex,
          isCorrect,
          pointsEarned,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation
        });
        broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
        const everyoneAnswered = Array.from(room.players.values()).every(
          (p) => p.answeredIndices.has(qIndex)
        );
        if (everyoneAnswered) {
          clearRoomTimers(room);
          room.questionTimer = setTimeout(() => {
            room.currentQuestionIndex += 1;
            emitNextQuestion(room);
          }, 900);
        }
        return;
      }
      if (type === "match:memory_progress") {
        const room = client.roomCode ? rooms.get(client.roomCode) : null;
        if (!room || room.status !== "playing" || room.gameId !== "memory" || !room.matchPayload?.memoryDeck) return;
        const player = room.players.get(client.uid);
        if (!player || player.memoryFinished) return;
        const totalPairs = room.matchPayload.memoryDeck.length / 2;
        const rawPairs = Number(msg.pairsFound);
        const rawMoves = Number(msg.moves);
        if (!Number.isFinite(rawPairs) || !Number.isFinite(rawMoves)) return;
        const pairsFound = Math.min(totalPairs, Math.max(0, Math.floor(rawPairs)));
        const moves = Math.min(500, Math.max(pairsFound, Math.floor(rawMoves)));
        player.memoryPairsFound = pairsFound;
        player.memoryMoves = moves;
        player.correctCount = pairsFound;
        const efficiencyBonus = Math.max(0, (totalPairs * 3 - moves) * 12);
        player.score = pairsFound * 100 + efficiencyBonus;
        if (pairsFound >= totalPairs) {
          player.memoryFinished = true;
          const elapsedSec = Math.max(1, (Date.now() - room.matchStartedAt) / 1e3);
          const timeBonus = Math.max(0, Math.round((room.matchPayload.timePerQuestionSec - elapsedSec) * 3));
          player.score += timeBonus;
        }
        broadcastRoom(room.roomCode, { type: "room:updated", room: serializeRoom(room) });
        const allDone = Array.from(room.players.values()).every((p) => p.memoryFinished);
        if (allDone) {
          finishMatch(room);
        }
      }
    });
    ws.on("close", () => {
      const client = clientsBySocket.get(ws);
      if (client) {
        removeClientFromRoom(client);
        clientsBySocket.delete(ws);
        const stillConnected = Array.from(clientsBySocket.values()).some(
          (c) => c.uid === client.uid
        );
        if (!stillConnected) {
          onlineUsers.delete(client.uid);
          broadcastPresence();
        }
      }
    });
  });
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`NEUROPLAY server listening on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start NEUROPLAY server:", err);
  process.exit(1);
});
