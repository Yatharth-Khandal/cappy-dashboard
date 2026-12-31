export interface SeedQuestion {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  type: string;
  difficulty: string;
  sourceType: string;
  sourceRef: string;
  questionText: string;
  optionsJson?: string | null;
  answerText: string;
  markingScheme?: string | null;
}

const generated = 'Generated CBSE-pattern practice (not official PYQ)';
const sample = 'CBSE Class X Sample Question Paper 2024-25, subject pattern reference; adapted prompt';

export const seedQuestions: SeedQuestion[] = [
  {
    id: 'cbse-pyq-2023-math-quadratic-roots', classLevel: 10, subject: 'Math', chapter: 'Quadratic Equations', type: 'MCQ', difficulty: 'Medium', sourceType: 'PYQ',
    sourceRef: 'Paraphrased from CBSE Class X Mathematics Standard Examination 2023, Q.P. Code 30/2/1, Q1',
    questionText: 'Which quadratic equation has roots whose sum is 4?',
    optionsJson: JSON.stringify(['A. 2x² − 4x + 8 = 0', 'B. −x² + 4x + 4 = 0', 'C. √2x² − (4/√2)x + 1 = 0', 'D. 4x² − 4x + 4 = 0']),
    answerText: 'B. −x² + 4x + 4 = 0', markingScheme: 'For ax² + bx + c = 0, the sum of roots is −b/a. For option B, −4/(−1) = 4.'
  },
  {
    id: 'cbse-exemplar-math-ap-assertion', classLevel: 10, subject: 'Math', chapter: 'Arithmetic Progressions', type: 'Assertion-Reason', difficulty: 'Medium', sourceType: 'EXEMPLAR',
    sourceRef: 'Aligned to NCERT Exemplar Problems, Class 10 Mathematics, Arithmetic Progressions; paraphrased practice item',
    questionText: 'Assertion (A): The common difference of the sequence 5, 9, 13, 17, … is 4. Reason (R): In an arithmetic progression, the common difference is the difference between any term and its preceding term.',
    optionsJson: JSON.stringify(['A. Both A and R are true, and R correctly explains A.', 'B. Both A and R are true, but R does not explain A.', 'C. A is true, but R is false.', 'D. A is false, but R is true.']),
    answerText: 'A. Both A and R are true, and R correctly explains A.', markingScheme: 'Each consecutive pair differs by 4, so the assertion is true; the reason gives the definition and explains it.'
  },
  {
    id: 'cbse-generated-math-roots-numerical', classLevel: 10, subject: 'Math', chapter: 'Quadratic Equations', type: 'Numerical', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'For 2x² − 9x + 4 = 0, find the sum and product of the roots.', answerText: 'Sum = 9/2; product = 2.', markingScheme: 'For ax² + bx + c = 0, sum = −b/a = 9/2 and product = c/a = 4/2 = 2.'
  },
  {
    id: 'cbse-ncert-math-similar-triangles', classLevel: 10, subject: 'Math', chapter: 'Triangles', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'NCERT',
    sourceRef: 'NCERT Mathematics Textbook, Class 10, Chapter 6: Triangles; original wording',
    questionText: 'In ΔABC, DE ∥ BC with D on AB and E on AC. If AD = 3 cm, DB = 2 cm, and AE = 4.5 cm, find EC.',
    answerText: 'EC = 3 cm.', markingScheme: 'By the Basic Proportionality Theorem, AD/DB = AE/EC. Thus 3/2 = 4.5/EC, giving EC = 3 cm.'
  },
  {
    id: 'cbse-generated-math-circle-tangent', classLevel: 10, subject: 'Math', chapter: 'Circles', type: 'Long-Answer', difficulty: 'Hard', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'From an external point P, tangents PA and PB touch a circle with centre O at A and B. Prove that OP bisects ∠APB.',
    answerText: 'OP bisects ∠APB.', markingScheme: 'OA = OB (radii), PA = PB (tangents from the same external point), and OP is common. Therefore ΔOAP ≅ ΔOBP by SSS, so ∠APO = ∠OPB.'
  },
  {
    id: 'cbse-generated-math-ap-case', classLevel: 10, subject: 'Math', chapter: 'Arithmetic Progressions', type: 'Case-Based', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'A school auditorium has 18 seats in the first row. Each following row has 2 more seats than the row before it. (a) How many seats are in row 10? (b) How many seats are in the first 10 rows?',
    answerText: '(a) 36 seats. (b) 270 seats.', markingScheme: 'Here a = 18 and d = 2. a₁₀ = 18 + 9(2) = 36. S₁₀ = 10/2 × (18 + 36) = 270.'
  },
  {
    id: 'cbse-exemplar-math-statistics', classLevel: 10, subject: 'Math', chapter: 'Statistics', type: 'MCQ', difficulty: 'Hard', sourceType: 'EXEMPLAR',
    sourceRef: 'Aligned to NCERT Exemplar Problems, Class 10 Mathematics, Statistics; paraphrased practice item',
    questionText: 'For the grouped data below, which interval is the modal class? 0–10: 3, 10–20: 8, 20–30: 14, 30–40: 9.',
    optionsJson: JSON.stringify(['A. 0–10', 'B. 10–20', 'C. 20–30', 'D. 30–40']), answerText: 'C. 20–30', markingScheme: 'The modal class is the interval with the highest frequency. The largest frequency is 14.'
  },
  {
    id: 'cbse-generated-math-class9-linear', classLevel: 9, subject: 'Math', chapter: 'Linear Equations in Two Variables', type: 'Numerical', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Give one ordered-pair solution of 2x + y = 7.', answerText: '(2, 3) is one solution.', markingScheme: 'Substitute x = 2 and y = 3: 2(2) + 3 = 7.'
  },
  {
    id: 'cbse-sample-science-acids', classLevel: 10, subject: 'Science', chapter: 'Acids, Bases and Salts', type: 'MCQ', difficulty: 'Easy', sourceType: 'SAMPLE', sourceRef: sample,
    questionText: 'A solution turns blue litmus red. Which conclusion is best supported?',
    optionsJson: JSON.stringify(['A. The solution is acidic.', 'B. The solution is basic.', 'C. The solution is neutral.', 'D. The solution must be a salt.']), answerText: 'A. The solution is acidic.', markingScheme: 'Acids turn blue litmus red.'
  },
  {
    id: 'cbse-ncert-science-metals-assertion', classLevel: 10, subject: 'Science', chapter: 'Metals and Non-metals', type: 'Assertion-Reason', difficulty: 'Medium', sourceType: 'NCERT',
    sourceRef: 'NCERT Science Textbook, Class 10, Chapter 3: Metals and Non-metals; original wording',
    questionText: 'Assertion (A): Sodium is stored under kerosene. Reason (R): Sodium reacts vigorously with oxygen and moisture in air.',
    optionsJson: JSON.stringify(['A. Both A and R are true, and R correctly explains A.', 'B. Both A and R are true, but R does not explain A.', 'C. A is true, but R is false.', 'D. A is false, but R is true.']), answerText: 'A. Both A and R are true, and R correctly explains A.', markingScheme: 'Kerosene limits sodium’s contact with air and water, preventing its vigorous reaction.'
  },
  {
    id: 'cbse-generated-science-electricity-case', classLevel: 10, subject: 'Science', chapter: 'Electricity', type: 'Case-Based', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'A student connects a 6 Ω resistor to a 12 V battery. (a) Find the current. (b) Find the electrical power used by the resistor.',
    answerText: '(a) 2 A. (b) 24 W.', markingScheme: 'Ohm’s law gives I = V/R = 12/6 = 2 A. Power P = VI = 12 × 2 = 24 W.'
  },
  {
    id: 'cbse-generated-science-heredity', classLevel: 10, subject: 'Science', chapter: 'Heredity', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'How can variations within a population improve the chance that some organisms survive an environmental change?',
    answerText: 'Some variations may help individuals cope better with the new conditions, so those individuals are more likely to survive and reproduce.', markingScheme: 'Award credit for linking inherited variation to differential survival and reproduction over generations.'
  },
  {
    id: 'cbse-generated-science-lens-numerical', classLevel: 10, subject: 'Science', chapter: 'Light: Reflection and Refraction', type: 'Numerical', difficulty: 'Hard', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'An object is 30 cm in front of a convex lens of focal length 15 cm. Using the Cartesian sign convention, find the image distance.',
    answerText: 'v = +30 cm.', markingScheme: 'Using 1/f = 1/v − 1/u, with f = +15 cm and u = −30 cm: 1/15 = 1/v + 1/30, so v = +30 cm.'
  },
  {
    id: 'cbse-ncert-science-ecosystem', classLevel: 10, subject: 'Science', chapter: 'Our Environment', type: 'Long-Answer', difficulty: 'Hard', sourceType: 'NCERT',
    sourceRef: 'NCERT Science Textbook, Class 10, Chapter 15: Our Environment; original wording',
    questionText: 'Explain how energy moves through a food chain and why a food chain usually has only a few trophic levels.',
    answerText: 'Energy passes from producers to consumers, with only a small fraction transferred to the next trophic level.', markingScheme: 'Mention solar energy capture by producers, transfer through feeding, substantial energy loss as heat/metabolism at each step, and the resulting limit on trophic levels.'
  },
  {
    id: 'cbse-exemplar-science-motion', classLevel: 9, subject: 'Science', chapter: 'Motion', type: 'Numerical', difficulty: 'Easy', sourceType: 'EXEMPLAR',
    sourceRef: 'Aligned to NCERT Exemplar Problems, Class 9 Science, Motion; original wording',
    questionText: 'A cyclist travels 150 m in 30 s at constant speed. Calculate the speed in m/s.', answerText: '5 m/s.', markingScheme: 'Speed = distance/time = 150/30 = 5 m/s.'
  },
  {
    id: 'cbse-generated-science-biology', classLevel: 9, subject: 'Science', chapter: 'The Fundamental Unit of Life', type: 'MCQ', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Which cell structure controls the movement of substances into and out of the cell?',
    optionsJson: JSON.stringify(['A. Cell membrane', 'B. Nucleus', 'C. Mitochondrion', 'D. Ribosome']), answerText: 'A. Cell membrane', markingScheme: 'The selectively permeable cell membrane regulates exchange with the surroundings.'
  },
  {
    id: 'cbse-generated-english-inference', classLevel: 10, subject: 'English', chapter: 'Reading Comprehension', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Read the original passage: “When the town library began opening an hour earlier, a quiet queue formed each morning. Students used the calm time to read before school.” What can you infer about the new opening time?',
    answerText: 'It met a need for a calm, convenient study or reading period before school.', markingScheme: 'Accept an inference supported by the passage, such as improved access or a quieter time to read; require a link to the evidence.'
  },
  {
    id: 'cbse-sample-english-grammar', classLevel: 10, subject: 'English', chapter: 'Grammar: Tenses', type: 'MCQ', difficulty: 'Easy', sourceType: 'SAMPLE', sourceRef: 'CBSE Class X English Language and Literature Sample Question Paper 2024-25, grammar format reference; original sentence',
    questionText: 'Choose the correct verb form: “By the time the bell rang, the students ___ their notebooks.”',
    optionsJson: JSON.stringify(['A. open', 'B. had opened', 'C. will open', 'D. are opening']), answerText: 'B. had opened', markingScheme: 'Past perfect describes an action completed before another past event.'
  },
  {
    id: 'cbse-generated-english-letter', classLevel: 10, subject: 'English', chapter: 'Writing: Formal Letter', type: 'Long-Answer', difficulty: 'Medium', sourceType: 'GENERATED',
    sourceRef: generated,
    questionText: 'Write a formal letter to your school principal requesting a weekly book-exchange corner. Give two practical reasons and suggest how students could manage it.',
    answerText: 'A correctly structured formal request with clear reasons and a workable student-managed plan.', markingScheme: 'Assess format, appropriate tone, two relevant reasons, a practical plan, and clarity. Do not require one exact wording.'
  },
  {
    id: 'cbse-generated-english-assertion', classLevel: 9, subject: 'English', chapter: 'Grammar: Subject-Verb Agreement', type: 'Assertion-Reason', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Assertion (A): “Each of the players has a locker” uses correct subject-verb agreement. Reason (R): “Each” is treated as singular in this sentence.',
    optionsJson: JSON.stringify(['A. Both A and R are true, and R correctly explains A.', 'B. Both A and R are true, but R does not explain A.', 'C. A is true, but R is false.', 'D. A is false, but R is true.']), answerText: 'A. Both A and R are true, and R correctly explains A.', markingScheme: '“Each” is singular and takes “has”; both statements are true and the reason explains the verb form.'
  },
  {
    id: 'cbse-generated-english-case', classLevel: 10, subject: 'English', chapter: 'Reading Comprehension', type: 'Case-Based', difficulty: 'Hard', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Original passage: “The community garden replaced a neglected lot. Residents divided the beds, shared tools, and posted a watering rota. Within a season, the space became a meeting place.” (a) Name two ways residents organised the work. (b) Explain one wider effect of the project.',
    answerText: '(a) They divided beds, shared tools, and/or made a rota. (b) It created a shared community space and encouraged cooperation.', markingScheme: 'Award one mark for two supported organisational details and one mark for a reasonable wider effect grounded in the passage.'
  },
  {
    id: 'cbse-exemplar-english-inference', classLevel: 9, subject: 'English', chapter: 'Reading Comprehension', type: 'Short-Answer', difficulty: 'Easy', sourceType: 'EXEMPLAR',
    sourceRef: 'CBSE Class 9 English reading-comprehension competency format; original passage and question',
    questionText: 'Original passage: “Mira checked the weather report, packed a raincoat, and left her umbrella by the door.” What does Mira most likely expect?',
    answerText: 'She expects that it may rain.', markingScheme: 'Accept that Mira expects rain or uncertain wet weather, supported by the raincoat and forecast.'
  },
  {
    id: 'cbse-generated-english-vocab', classLevel: 10, subject: 'English', chapter: 'Vocabulary in Context', type: 'MCQ', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'In “The instructions were concise, so the team could begin quickly,” what does “concise” mean?',
    optionsJson: JSON.stringify(['A. Brief and clear', 'B. Difficult to hear', 'C. Repeated many times', 'D. Unrelated to the task']), answerText: 'A. Brief and clear', markingScheme: '“Concise” means expressing something clearly in few words.'
  },
  {
    id: 'cbse-ncert-sst-nationalism', classLevel: 10, subject: 'Social Science', chapter: 'Nationalism in India', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'NCERT',
    sourceRef: 'NCERT India and the Contemporary World-II, Class 10, Chapter 2: Nationalism in India; original wording',
    questionText: 'State two ways people from different social groups participated in the Civil Disobedience Movement.',
    answerText: 'Examples include peasants, business groups, workers, and women joining in different ways and with different expectations.', markingScheme: 'Award for two accurate groups and a brief description of participation or differing motivations.'
  },
  {
    id: 'cbse-generated-sst-democracy-assertion', classLevel: 10, subject: 'Social Science', chapter: 'Power Sharing', type: 'Assertion-Reason', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Assertion (A): Power sharing can reduce conflict among social groups. Reason (R): Sharing power gives different groups a stake in decision-making.',
    optionsJson: JSON.stringify(['A. Both A and R are true, and R correctly explains A.', 'B. Both A and R are true, but R does not explain A.', 'C. A is true, but R is false.', 'D. A is false, but R is true.']), answerText: 'A. Both A and R are true, and R correctly explains A.', markingScheme: 'Both statements are true; inclusion in decision-making can reduce the feeling of exclusion and support stability.'
  },
  {
    id: 'cbse-generated-sst-economics-case', classLevel: 10, subject: 'Social Science', chapter: 'Development', type: 'Case-Based', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'District A has higher average income than District B, but lower school attendance and a shorter life expectancy. (a) Why is income alone insufficient to compare development? (b) Name two other indicators to consider.',
    answerText: '(a) Development includes quality of life and opportunities, not only income. (b) Education and health indicators such as attendance and life expectancy.', markingScheme: 'Award for recognising multiple dimensions and naming two valid social or health indicators.'
  },
  {
    id: 'cbse-sample-sst-resources', classLevel: 10, subject: 'Social Science', chapter: 'Resources and Development', type: 'MCQ', difficulty: 'Easy', sourceType: 'SAMPLE', sourceRef: 'CBSE Class X Social Science Sample Question Paper 2024-25, format reference; original prompt',
    questionText: 'Which action best supports sustainable use of groundwater?',
    optionsJson: JSON.stringify(['A. Increasing recharge through rainwater harvesting', 'B. Paving every open surface', 'C. Pumping water without monitoring', 'D. Removing local water records']), answerText: 'A. Increasing recharge through rainwater harvesting', markingScheme: 'Rainwater harvesting can improve recharge and help manage groundwater use.'
  },
  {
    id: 'cbse-generated-sst-maps', classLevel: 10, subject: 'Social Science', chapter: 'Agriculture', type: 'Long-Answer', difficulty: 'Hard', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Explain three physical or institutional factors that influence the choice of crops in a region.',
    answerText: 'Relevant factors include climate and rainfall, soil, relief and irrigation, access to inputs, prices, and government support.', markingScheme: 'Award one mark each for three explained factors; accept appropriate physical and institutional examples.'
  },
  {
    id: 'cbse-exemplar-sst-demographics', classLevel: 9, subject: 'Social Science', chapter: 'Population', type: 'Numerical', difficulty: 'Easy', sourceType: 'EXEMPLAR',
    sourceRef: 'Aligned to NCERT Contemporary India-I, Class 9, Chapter 6: Population; original data and question',
    questionText: 'A town’s population rises from 40,000 to 44,000 in one year. What is the percentage increase?', answerText: '10%.', markingScheme: 'Increase = 4,000. Percentage increase = 4,000/40,000 × 100 = 10%.'
  },
  {
    id: 'cbse-generated-sst-constitution', classLevel: 9, subject: 'Social Science', chapter: 'Constitutional Design', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Give two reasons why a democratic constitution sets limits on government power.', answerText: 'It protects citizens’ rights and prevents arbitrary concentration or use of authority.', markingScheme: 'Award for two distinct ideas, such as rights protection, accountability, rule of law, or preventing concentration of power.'
  },
  {
    id: 'cbse-ncert-hindi-kabir', classLevel: 10, subject: 'Hindi', chapter: 'कबीर की साखियाँ', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'NCERT',
    sourceRef: 'NCERT क्षितिज भाग 2, कक्षा 10, कबीर की साखियाँ; मूल प्रश्न',
    questionText: 'कबीर की साखियों में मधुर वाणी के महत्व को अपने शब्दों में समझाइए।', answerText: 'मधुर और विनम्र वाणी से दूसरों को शांति मिलती है और बोलने वाले का मन भी शांत रहता है।', markingScheme: 'वाणी की विनम्रता, दूसरों को सुख पहुँचाने और स्वयं के मन को शीतल रखने के भाव पर अंक दें।'
  },
  {
    id: 'cbse-generated-hindi-grammar', classLevel: 10, subject: 'Hindi', chapter: 'व्याकरण: समास', type: 'MCQ', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: '“राजपुत्र” शब्द में कौन-सा समास है?', optionsJson: JSON.stringify(['A. द्वंद्व समास', 'B. तत्पुरुष समास', 'C. बहुव्रीहि समास', 'D. अव्ययीभाव समास']), answerText: 'B. तत्पुरुष समास', markingScheme: 'विग्रह “राजा का पुत्र” है; संबंध कारक का लोप होने से तत्पुरुष समास है।'
  },
  {
    id: 'cbse-sample-hindi-writing', classLevel: 10, subject: 'Hindi', chapter: 'लेखन: औपचारिक पत्र', type: 'Long-Answer', difficulty: 'Medium', sourceType: 'SAMPLE',
    sourceRef: 'CBSE कक्षा 10 हिंदी sample paper 2024-25, लेखन-कार्य प्रारूप संदर्भ; मौलिक विषय',
    questionText: 'अपने नगर में पुस्तकालय का समय बढ़ाने का अनुरोध करते हुए नगर-पालिका अधिकारी को औपचारिक पत्र लिखिए। दो कारण और एक व्यावहारिक सुझाव दीजिए।',
    answerText: 'उचित प्रारूप, स्पष्ट अनुरोध, दो कारण और एक लागू किया जा सकने वाला सुझाव।', markingScheme: 'प्रारूप, विषय-वस्तु, औपचारिक भाषा और स्पष्टता का मूल्यांकन करें; एक ही शब्दावली अनिवार्य न करें।'
  },
  {
    id: 'cbse-generated-hindi-assertion', classLevel: 9, subject: 'Hindi', chapter: 'व्याकरण: मुहावरे', type: 'Assertion-Reason', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'कथन (A): “नाक कटना” मुहावरे का अर्थ अपमान होना है। कारण (R): मुहावरे का अर्थ उसके शब्दों के सीधे अर्थ से अलग हो सकता है।',
    optionsJson: JSON.stringify(['A. A और R दोनों सही हैं तथा R, A की सही व्याख्या करता है।', 'B. A और R दोनों सही हैं, पर R, A की व्याख्या नहीं करता।', 'C. A सही है, पर R गलत है।', 'D. A गलत है, पर R सही है।']),
    answerText: 'A. A और R दोनों सही हैं तथा R, A की सही व्याख्या करता है।', markingScheme: 'दोनों कथन सही हैं; मुहावरे का रूढ़ अर्थ शाब्दिक अर्थ से अलग होता है।'
  },
  {
    id: 'cbse-generated-hindi-case', classLevel: 10, subject: 'Hindi', chapter: 'अपठित बोध', type: 'Case-Based', difficulty: 'Hard', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'मौलिक गद्यांश: “विद्यालय ने हर शुक्रवार पौधों की देखभाल के लिए दस मिनट तय किए। अलग-अलग कक्षाओं ने पानी देने की जिम्मेदारी बाँटी और सूखी पत्तियों से खाद बनाई।” (क) विद्यार्थियों ने पौधों की देखभाल कैसे बाँटी? (ख) सूखी पत्तियों का उपयोग क्यों किया गया?',
    answerText: '(क) कक्षाओं ने पानी देने की जिम्मेदारी बाँटी। (ख) सूखी पत्तियों से खाद बनाने के लिए।', markingScheme: 'दोनों उत्तर गद्यांश पर आधारित हों: कार्य-विभाजन और पत्तियों से खाद।'
  },
  {
    id: 'cbse-generated-hindi-numerical', classLevel: 10, subject: 'Hindi', chapter: 'व्याकरण: वाक्य-भेद', type: 'Short-Answer', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'वाक्य “कृपया खिड़की खोल दीजिए।” का अर्थ के आधार पर वाक्य-भेद लिखिए।', answerText: 'विनयार्थक वाक्य।', markingScheme: 'अनुरोध व्यक्त होने के कारण यह विनयार्थक वाक्य है।'
  },
  {
    id: 'cbse-exemplar-hindi-literature', classLevel: 9, subject: 'Hindi', chapter: 'दुःख का अधिकार', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'EXEMPLAR',
    sourceRef: 'NCERT स्पर्श भाग 1, कक्षा 9, दुःख का अधिकार; अध्याय-आधारित मूल प्रश्न',
    questionText: '“दुःख का अधिकार” पाठ के शीर्षक से क्या संकेत मिलता है? अपने उत्तर को पाठ के किसी प्रसंग से जोड़िए।',
    answerText: 'शीर्षक संकेत करता है कि आर्थिक या सामाजिक स्थिति के बावजूद हर व्यक्ति को दुःख व्यक्त करने और शोक मनाने का अधिकार है।', markingScheme: 'शीर्षक का भाव और पाठ के प्रसंग से समर्थित व्याख्या अपेक्षित है; विद्यार्थी के अपने शब्द स्वीकार करें।'
  },
  {
    id: 'cbse-generated-hindi-poetry', classLevel: 10, subject: 'Hindi', chapter: 'काव्य-बोध', type: 'MCQ', difficulty: 'Easy', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'कविता में “दीप” का प्रयोग अँधेरे में आशा और मार्गदर्शन के प्रतीक के रूप में हो, तो यह किस प्रकार का अर्थ है?',
    optionsJson: JSON.stringify(['A. शाब्दिक अर्थ', 'B. प्रतीकात्मक अर्थ', 'C. तकनीकी अर्थ', 'D. विरोधाभासी अर्थ']), answerText: 'B. प्रतीकात्मक अर्थ', markingScheme: 'दीप आशा या मार्गदर्शन का प्रतीक है, इसलिए यह प्रतीकात्मक अर्थ है।'
  },
  {
    id: 'cbse-generated-science-class11', classLevel: 11, subject: 'Science', chapter: 'Motion in a Straight Line', type: 'Numerical', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'A runner increases velocity from 4 m/s to 16 m/s in 6 s at constant acceleration. Find the acceleration.', answerText: '2 m/s².', markingScheme: 'a = (v − u)/t = (16 − 4)/6 = 2 m/s².'
  },
  {
    id: 'cbse-generated-math-class12', classLevel: 12, subject: 'Math', chapter: 'Relations and Functions', type: 'Short-Answer', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'For f(x) = 2x + 3, find f⁻¹(x).', answerText: 'f⁻¹(x) = (x − 3)/2.', markingScheme: 'Set y = 2x + 3, interchange x and y, then solve: x = 2y + 3, so y = (x − 3)/2.'
  },
  {
    id: 'cbse-generated-english-class11', classLevel: 11, subject: 'English', chapter: 'Writing: Speech', type: 'Long-Answer', difficulty: 'Hard', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Prepare a short speech for your school assembly on how students can evaluate online information before sharing it. Include three practical checks.',
    answerText: 'A structured speech that recommends checking the author/source, date and context, and corroboration with reliable sources.', markingScheme: 'Assess speech format, clear audience-appropriate language, three relevant verification checks, and a coherent closing.'
  },
  {
    id: 'cbse-generated-sst-class12', classLevel: 12, subject: 'Social Science', chapter: 'Human Development', type: 'MCQ', difficulty: 'Medium', sourceType: 'GENERATED', sourceRef: generated,
    questionText: 'Which combination is commonly used to describe human development beyond income alone?',
    optionsJson: JSON.stringify(['A. Health, education and standard of living', 'B. Rainfall, latitude and longitude', 'C. Exports, imports and currency only', 'D. Population size alone']), answerText: 'A. Health, education and standard of living', markingScheme: 'Human development considers health, education, and a decent standard of living.'
  },
];
