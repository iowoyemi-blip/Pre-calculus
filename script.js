const FRAMEWORK_TEXT = `
1. Functions and Their Properties
- Function notation and evaluation
- Domain and range
- Function composition
- Inverse functions
- Transformations of functions (shifts, stretches, reflections)
- Even and odd functions
- Piecewise functions
- Increasing/decreasing intervals
- Maximum and minimum values
2. Polynomial and Rational Functions
- Linear functions and modeling
- Quadratic functions and parabolas
- Polynomial functions of higher degree
- End behavior and leading coefficient test
- Zeros and factors of polynomials
- Remainder and Factor Theorems
- Rational Root Theorem
- Rational functions and asymptotes
- Holes in graphs
- Polynomial division (long division and synthetic division)
3. Exponential and Logarithmic Functions
- Exponential functions and growth/decay
- The number e and natural exponentials
- Logarithmic functions
- Properties of logarithms
- Change of base formula
- Solving exponential equations
- Solving logarithmic equations
- Applications (compound interest, population growth, half-life)
4. Trigonometric Functions
- Angle measurement (degrees and radians)
- Unit circle and special angles
- Six trigonometric functions
- Graphs of sine, cosine, and tangent
- Amplitude, period, phase shift, and vertical shift
- Graphs of secant, cosecant, and cotangent
- Inverse trigonometric functions
- Applications of right triangle trigonometry
5. Analytic Trigonometry
- Fundamental trigonometric identities
- Pythagorean identities
- Sum and difference formulas
- Double-angle formulas
- Half-angle formulas
- Product-to-sum and sum-to-product formulas
- Solving trigonometric equations
- Verifying trigonometric identities
6. Applications of Trigonometry
- Law of Sines
- Law of Cosines
- Area of triangles using trigonometry
- Solving oblique triangles
- Vectors and vector operations
- Dot product
- Polar coordinates
- Converting between rectangular and polar coordinates
- Graphs of polar equations
7. Conic Sections
- Circles (standard and general form)
- Parabolas (vertex form and standard form)
- Ellipses (center, vertices, foci)
- Hyperbolas (center, vertices, foci, asymptotes)
- Identifying conic sections from equations
- Applications of conic sections
8. Sequences and Series
- Sequences and sequence notation
- Arithmetic sequences
- Geometric sequences
- Arithmetic series
- Geometric series
- Infinite geometric series and convergence
- Summation notation
- Mathematical induction (optional)
- Binomial Theorem
9. Additional Topics
- Complex numbers and operations
- Polar form of complex numbers
- DeMoivre's Theorem
- Parametric equations
- Partial fraction decomposition
- Mathematical modeling
`;

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseFramework(raw) {
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const units = [];
  let currentUnit = null;

  for (const line of lines) {
    const unitMatch = line.match(/^(\d+)\.\s+(.+)$/);
    if (unitMatch) {
      const unitTitle = unitMatch[2].trim();
      currentUnit = {
        id: `unit-${unitMatch[1]}-${slugify(unitTitle)}`,
        number: Number(unitMatch[1]),
        title: unitTitle,
        sections: [
          {
            id: `section-${unitMatch[1]}-core`,
            title: 'Core Topics',
            topics: []
          }
        ]
      };
      units.push(currentUnit);
      continue;
    }

    if (!currentUnit) {
      continue;
    }

    const topicText = line.replace(/^-\s*/, '').trim();
    if (!topicText) {
      continue;
    }

    currentUnit.sections[0].topics.push({
      id: slugify(topicText),
      title: topicText,
      unitId: currentUnit.id,
      unitTitle: currentUnit.title,
      sectionId: currentUnit.sections[0].id,
      sectionTitle: currentUnit.sections[0].title
    });
  }

  return units;
}

const curriculum = parseFramework(FRAMEWORK_TEXT);
const allTopics = curriculum.flatMap((unit) =>
  unit.sections.flatMap((section) => section.topics)
);

const dom = {
  topicTree: document.getElementById('topic-tree'),
  topicSearch: document.getElementById('topic-search'),
  activeUnit: document.getElementById('active-unit'),
  activeTopic: document.getElementById('active-topic'),
  questionCard: document.getElementById('question-card'),
  submitBtn: document.getElementById('submit-btn'),
  nextBtn: document.getElementById('next-btn'),
  feedback: document.getElementById('feedback'),
  selectedTopicScore: document.getElementById('selected-topic-score'),
  overallScore: document.getElementById('overall-score'),
  coverageScore: document.getElementById('coverage-score'),
  coverageWarning: document.getElementById('coverage-warning')
};

const state = {
  activeTopicId: null,
  currentQuestion: null,
  selectedChoiceIndex: null,
  submitted: false,
  overall: { correct: 0, total: 0 },
  topicProgress: new Map(),
  attemptedTopicIds: new Set()
};

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randNonZero(min, max) {
  let value = 0;
  while (value === 0) {
    value = randInt(min, max);
  }
  return value;
}

function choice(items) {
  return items[randInt(0, items.length - 1)];
}

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function latexFraction(numerator, denominator) {
  if (denominator === 0) {
    return 'undefined';
  }
  const sign = denominator < 0 ? -1 : 1;
  let n = numerator * sign;
  let d = Math.abs(denominator);
  const factor = gcd(n, d);
  n /= factor;
  d /= factor;
  if (d === 1) {
    return `${n}`;
  }
  return `\\frac{${n}}{${d}}`;
}

function toFixed(value, digits = 2) {
  return Number(value.toFixed(digits));
}

function uniqueChoices(values) {
  return [...new Set(values.map((value) => String(value)))];
}

function makeQuestion(stem, correct, distractors, explanation) {
  const options = uniqueChoices([correct, ...distractors]);
  while (options.length < 4) {
    options.push(`Alternative ${options.length + 1}`);
  }
  const trimmed = options.slice(0, 4);
  const shuffled = shuffle(trimmed);
  return {
    stem,
    choices: shuffled,
    correctIndex: shuffled.indexOf(String(correct)),
    explanation
  };
}

function fromPool(pool) {
  const card = choice(pool);
  return makeQuestion(card.stem, card.correct, card.distractors, card.explanation);
}

const generatorById = {};

function register(topicTitle, generator) {
  generatorById[slugify(topicTitle)] = generator;
}

register('Function notation and evaluation', () => {
  const a = randNonZero(-5, 5);
  const b = randInt(-6, 6);
  const x = randInt(-4, 4);
  const answer = a * x + b;
  return makeQuestion(
    `If \\(f(x) = ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}\\), find \\(f(${x})\\).`,
    `\\(${answer}\\)`,
    [`\\(${a + b}\\)`, `\\(${a * x - b}\\)`, `\\(${x + b}\\)`],
    `Substitute \\(x=${x}\\) into the function: \\(f(${x})=${a}(${x}) ${b >= 0 ? '+' : '-'} ${Math.abs(b)}=${answer}\\).`
  );
});

register('Domain and range', () => {
  const c = randInt(-5, 5);
  return makeQuestion(
    `What is the domain of \\(f(x)=\\sqrt{x ${c >= 0 ? '-' : '+'} ${Math.abs(c)}}\\)?`,
    `\\(x \\ge ${c}\\)`,
    [`\\(x \\le ${c}\\)`, '\\(( -\\infty, \\infty )\\)', `\\(x>${c}\\)`],
    'For a square root, the radicand must be nonnegative. Solve the inequality inside the root to get the domain.'
  );
});

register('Function composition', () => {
  const a = randNonZero(-4, 4);
  const b = randInt(-5, 5);
  const c = randInt(-4, 4);
  const x = randInt(-3, 3);
  const gx = x * x + c;
  const answer = a * gx + b;
  return makeQuestion(
    `Let \\(f(x)=${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}\\) and \\(g(x)=x^2 ${c >= 0 ? '+' : '-'} ${Math.abs(c)}\\). Find \\((f\\circ g)(${x})\\).`,
    `\\(${answer}\\)`,
    [`\\(${gx + b}\\)`, `\\(${a * x + b}\\)`, `\\(${a * x * x + b}\\)`],
    `Composition means evaluate \\(g(${x})\\) first, then plug that into \\(f\\).`
  );
});

register('Inverse functions', () => {
  const a = choice([2, 3, 4, -2, -3]);
  const b = randInt(-8, 8);
  const y = randInt(-6, 6);
  const answer = latexFraction(y - b, a);
  return makeQuestion(
    `If \\(f(x)=${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}\\), compute \\(f^{-1}(${y})\\).`,
    `\\(${answer}\\)`,
    [`\\(${latexFraction(y + b, a)}\\)`, `\\(${a * y + b}\\)`, `\\(${latexFraction(y - b, a * a)}\\)`],
    'Set \(y=ax+b\), solve for \(x\), then substitute the given input into the inverse formula.'
  );
});

register('Transformations of functions (shifts, stretches, reflections)', () => {
  const h = randInt(-5, 5);
  const k = randInt(-5, 5);
  return makeQuestion(
    `For \\(y=(x ${h >= 0 ? '-' : '+'} ${Math.abs(h)})^2 ${k >= 0 ? '+' : '-'} ${Math.abs(k)}\\), what is the vertex?`,
    `\\((${h}, ${k})\\)`,
    [`\\((${k}, ${h})\\)`, `\\((${-h}, ${k})\\)`, `\\((${h}, ${-k})\\)`],
    'Vertex form is \(y=(x-h)^2+k\), so the vertex is \((h,k)\).'
  );
});

register('Even and odd functions', () => {
  const power = choice([2, 4, 6, 3, 5]);
  const type = power % 2 === 0 ? 'even' : 'odd';
  const expr = `f(x)=x^{${power}}`;
  return makeQuestion(
    `Classify the function \\(${expr}\\).`,
    type,
    [type === 'even' ? 'odd' : 'even', 'neither', 'nonlinear only'],
    'For powers of \(x\), even exponents produce even functions and odd exponents produce odd functions.'
  );
});

register('Piecewise functions', () => {
  const split = randInt(-1, 3);
  const x = choice([split - 1, split, split + 2]);
  const leftVal = x * x + 1;
  const rightVal = 2 * x - 3;
  const answer = x < split ? leftVal : rightVal;
  return makeQuestion(
    `Given \\(f(x)=\\begin{cases}x^2+1,&x<${split}\\\\2x-3,&x\\ge${split}\\end{cases}\\), find \\(f(${x})\\).`,
    `\\(${answer}\\)`,
    [`\\(${leftVal}\\)`, `\\(${rightVal}\\)`, `\\(${x + split}\\)`],
    'Choose the branch whose condition contains the input, then evaluate only that expression.'
  );
});

register('Increasing/decreasing intervals', () => {
  const h = randInt(-5, 5);
  return makeQuestion(
    `For \\(f(x)=(x-${h})^2\\), on which interval is \\(f\\) increasing?`,
    `\\((${h}, \\infty)\\)`,
    [`\\(( -\\infty, ${h})\\)`, '\\(( -\\infty, \\infty )\\)', `\\([${h}, \\infty)\\)`],
    'An upward-opening parabola decreases left of its vertex and increases right of its vertex.'
  );
});

register('Maximum and minimum values', () => {
  const h = randInt(-4, 4);
  const k = randInt(1, 9);
  return makeQuestion(
    `Find the maximum value of \\(f(x)=-(x-${h})^2+${k}\\).`,
    `\\(${k}\\)`,
    [`\\(${-k}\\)`, `\\(${h}\\)`, '\\(0\\)'],
    'A parabola with negative leading coefficient opens downward, so its vertex gives the maximum value.'
  );
});

register('Linear functions and modeling', () => {
  const x1 = randInt(-4, 2);
  const x2 = x1 + randInt(2, 5);
  const y1 = randInt(-5, 5);
  const slope = randNonZero(-4, 4);
  const y2 = y1 + slope * (x2 - x1);
  return makeQuestion(
    `A line passes through \\((${x1},${y1})\\) and \\((${x2},${y2})\\). What is its slope?`,
    `\\(${slope}\\)`,
    [`\\(${latexFraction(y2 - y1, x1 - x2)}\\)`, `\\(${x2 - x1}\\)`, `\\(${y2 - y1}\\)`],
    'Use \(m=(y_2-y_1)/(x_2-x_1)\).'
  );
});

register('Quadratic functions and parabolas', () => {
  const a = choice([1, 2, -1, -2]);
  const b = randInt(-6, 6);
  const c = randInt(-8, 8);
  const x = randInt(-3, 3);
  const y = a * x * x + b * x + c;
  return makeQuestion(
    `If \\(f(x)=${a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}\\), find \\(f(${x})\\).`,
    `\\(${y}\\)`,
    [`\\(${a * x * x + c}\\)`, `\\(${b * x + c}\\)`, `\\(${a * x + b + c}\\)`],
    'Substitute the input into each term of the quadratic expression and simplify.'
  );
});

register('Polynomial functions of higher degree', () => {
  const degree = choice([3, 4, 5, 6]);
  return makeQuestion(
    `The polynomial \\(p(x)=2x^{${degree}}-3x+1\\) has what degree?`,
    `\\(${degree}\\)`,
    ['\\(2\\)', '\\(1\\)', `\\(${degree - 1}\\)`],
    'The degree of a polynomial is the highest exponent of \(x\) with nonzero coefficient.'
  );
});

register('End behavior and leading coefficient test', () => {
  const degree = choice([3, 4, 5, 6]);
  const lead = choice([-3, -1, 2, 4]);
  const bothUp = degree % 2 === 0 && lead > 0;
  const bothDown = degree % 2 === 0 && lead < 0;
  const leftDownRightUp = degree % 2 === 1 && lead > 0;
  const answer = bothUp
    ? 'left up, right up'
    : bothDown
      ? 'left down, right down'
      : leftDownRightUp
        ? 'left down, right up'
        : 'left up, right down';

  return makeQuestion(
    `Use leading-term behavior for \\(f(x)=${lead}x^{${degree}}+\\cdots\\).`,
    answer,
    ['left up, right up', 'left down, right down', 'left down, right up'].filter(
      (item) => item !== answer
    ),
    'End behavior is determined by parity of degree and sign of leading coefficient.'
  );
});

register('Zeros and factors of polynomials', () => {
  const root = choice([-4, -3, -2, 1, 2, 3]);
  return makeQuestion(
    `If \\(x=${root}\\) is a zero of \\(p(x)\\), which factor must divide \\(p(x)\\)?`,
    `\\((x ${root < 0 ? '+' : '-'} ${Math.abs(root)})\\)`,
    [
      `\\((x ${root < 0 ? '-' : '+'} ${Math.abs(root)})\\)`,
      `\\((x-${root * 2})\\)`,
      '\\((x)\\)'
    ],
    'A zero \(r\) corresponds to factor \((x-r)\).'
  );
});

register('Remainder and Factor Theorems', () => {
  const a = randInt(-4, 4);
  const b = randInt(-6, 6);
  const c = randInt(-6, 6);
  const xVal = randInt(-3, 3);
  const remainder = a * xVal * xVal + b * xVal + c;
  return makeQuestion(
    `For \\(p(x)=${a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}\\), what is the remainder when dividing by \\(x-${xVal}\\)?`,
    `\\(${remainder}\\)`,
    [`\\(${a + b + c}\\)`, `\\(${a * xVal + c}\\)`, `\\(${xVal}\\)`],
    'By the Remainder Theorem, the remainder is \(p(xVal)\).'
  );
});

register('Rational Root Theorem', () => {
  const p = choice([1, 2, 3, 4, 5, 6]);
  const q = choice([1, 2, 3]);
  const candidate = `${p}/${q}`;
  return makeQuestion(
    `For a polynomial with constant term ${p} and leading coefficient ${q}, which could be a rational zero by the Rational Root Theorem?`,
    `\\(\\pm ${candidate}\\)`,
    [`\\(\\pm ${q}/${p}\\)`, `\\(\\pm ${p + q}\\)`, '\\(\\pm \\sqrt{2}\\)'],
    'Possible rational roots are \(\\pm p/q\), where \(p\) divides the constant term and \(q\) divides the leading coefficient.'
  );
});

register('Rational functions and asymptotes', () => {
  const a = randInt(-5, 5);
  const b = choice([-4, -3, -2, 1, 2, 3, 4]);
  return makeQuestion(
    `For \\(f(x)=\\dfrac{x ${a >= 0 ? '+' : '-'} ${Math.abs(a)}}{x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}}\\), find the vertical asymptote.`,
    `\\(x=${-b}\\)`,
    [`\\(x=${b}\\)`, `\\(y=${-b}\\)`, '\\(x=0\\)'],
    'Vertical asymptotes occur where the denominator is zero (after cancellation).'
  );
});

register('Holes in graphs', () => {
  const r = choice([-4, -3, -2, 1, 2, 3]);
  return makeQuestion(
    `A rational function simplifies after canceling \\((x ${r >= 0 ? '-' : '+'} ${Math.abs(r)})\\). Where is the hole?`,
    `\\(x=${r}\\)`,
    [`\\(x=${-r}\\)`, '\\(x=0\\)', `\\(x=${r + 1}\\)`],
    'A canceled factor creates a removable discontinuity (hole) at the zero of that factor.'
  );
});

register('Polynomial division (long division and synthetic division)', () => {
  const a = randInt(-4, 4);
  const b = randInt(-6, 6);
  const c = randInt(-4, 4);
  const r = randInt(-3, 3);
  const remainder = a * r * r + b * r + c;
  return makeQuestion(
    `Using synthetic division, what is the remainder when dividing \\(p(x)=${a}x^2 ${b >= 0 ? '+' : '-'} ${Math.abs(b)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c)}\\) by \\(x-${r}\\)?`,
    `\\(${remainder}\\)`,
    [`\\(${a + b + c}\\)`, `\\(${a * r + b}\\)`, `\\(${r}\\)`],
    'Synthetic division remainder matches \(p(r)\).'
  );
});

register('Exponential functions and growth/decay', () => {
  const a = randInt(2, 6);
  const b = choice([1.1, 1.2, 0.8, 0.9]);
  const t = randInt(2, 4);
  const result = toFixed(a * b ** t, 2);
  return makeQuestion(
    `Evaluate \\(y=${a}(${b})^{${t}}\\).`,
    `\\(${result}\\)`,
    [`\\(${toFixed(a * b * t, 2)}\\)`, `\\(${toFixed(a + b ** t, 2)}\\)`, `\\(${toFixed((a * b) ** t, 2)}\\)`],
    'For exponential models, raise the growth/decay factor to the time exponent first, then multiply by the initial value.'
  );
});

register('The number e and natural exponentials', () => {
  const k = choice([1, 2, -1, 0.5]);
  const t = randInt(1, 3);
  const answer = toFixed(Math.exp(k * t), 3);
  return makeQuestion(
    `Approximate \\(e^{${k * t}}\\).`,
    `\\(${answer}\\)`,
    [`\\(${toFixed(k * t, 3)}\\)`, `\\(${toFixed(Math.exp(k), 3)}\\)`, `\\(${toFixed(Math.exp(t), 3)}\\)`],
    'Use natural exponential evaluation with \(e\approx2.718\).'
  );
});

register('Logarithmic functions', () => {
  const base = choice([2, 3, 5]);
  const exponent = randInt(2, 5);
  const value = base ** exponent;
  return makeQuestion(
    `Compute \\(\\log_{${base}}(${value})\\).`,
    `\\(${exponent}\\)`,
    [`\\(${value}\\)`, `\\(${base}\\)`, `\\(${exponent - 1}\\)`],
    'A logarithm asks for the exponent needed on the base to get the argument.'
  );
});

register('Properties of logarithms', () => {
  const a = choice(['M', 'x', 'p']);
  const b = choice(['N', 'y', 'q']);
  return makeQuestion(
    `Use log properties to simplify \\(\\log(${a})+\\log(${b})\\).`,
    `\\(\\log(${a}${b})\\)`,
    [`\\(\\log(${a}+${b})\\)`, `\\(\\log(${a}/${b})\\)`, `\\(2\\log(${a}${b})\\)`],
    'The product rule states \(\log A+\log B=\log(AB)\).'
  );
});

register('Change of base formula', () => {
  const base = choice([2, 3, 5, 7]);
  const x = choice([8, 9, 25, 49]);
  return makeQuestion(
    `Which is equivalent to \\(\\log_{${base}}(${x})\\) by change of base?`,
    `\\(\\dfrac{\\ln(${x})}{\\ln(${base})}\\)`,
    [
      `\\(\\dfrac{\\ln(${base})}{\\ln(${x})}\\)`,
      `\\(\\ln(${x})-\\ln(${base})\\)`,
      `\\(\\dfrac{\\log(${x})}{${base}}\\)`
    ],
    'Change of base: \(\log_b(x)=\ln(x)/\ln(b)\).'
  );
});

register('Solving exponential equations', () => {
  const base = choice([2, 3, 5]);
  const x = randInt(2, 5);
  const target = base ** x;
  return makeQuestion(
    `Solve \\( ${base}^{x} = ${target} \\).`,
    `\\(x=${x}\\)`,
    [`\\(x=${target}\\)`, `\\(x=${x - 1}\\)`, `\\(x=${base}\\)`],
    'Rewrite both sides with the same base and match exponents.'
  );
});

register('Solving logarithmic equations', () => {
  const base = choice([2, 3, 5]);
  const result = randInt(1, 4);
  const x = base ** result;
  return makeQuestion(
    `Solve \\(\\log_{${base}}(x)=${result}\\).`,
    `\\(x=${x}\\)`,
    [`\\(x=${result}\\)`, `\\(x=${base * result}\\)`, `\\(x=${x - 1}\\)`],
    'Convert to exponential form: \(x=b^{result}\).'
  );
});

register('Applications (compound interest, population growth, half-life)', () => {
  const p = randInt(500, 2000);
  const r = choice([0.03, 0.04, 0.05]);
  const t = randInt(2, 4);
  const amount = toFixed(p * (1 + r) ** t, 2);
  return makeQuestion(
    `An amount \\($${p}\\) grows at \\(${(r * 100).toFixed(0)}\\%\\) annually for \\(${t}\\) years. Approximate value?`,
    `\\($${amount}\\)`,
    [`\\($${toFixed(p + p * r * t, 2)}\\)`, `\\($${toFixed(p * (1 + r * t), 2)}\\)`, `\\($${toFixed(p * (1 - r) ** t, 2)}\\)`],
    'Use compound growth model \(A=P(1+r)^t\).'
  );
});

register('Angle measurement (degrees and radians)', () => {
  const deg = choice([30, 45, 60, 90, 120, 150]);
  const radians = {
    30: '\\frac{\\pi}{6}',
    45: '\\frac{\\pi}{4}',
    60: '\\frac{\\pi}{3}',
    90: '\\frac{\\pi}{2}',
    120: '\\frac{2\\pi}{3}',
    150: '\\frac{5\\pi}{6}'
  }[deg];
  return makeQuestion(
    `Convert \\(${deg}^\\circ\\) to radians.`,
    `\\(${radians}\\)`,
    ['\\(\\pi\\)', `\\(\\frac{${deg}\\pi}{180}\\)` === `\\(${radians}\\)` ? '\\(2\\pi\\)' : `\\(\\frac{${deg}\\pi}{360}\\)`, '\\(\\frac{\\pi}{8}\\)'],
    'Multiply degrees by \(\\pi/180\).'
  );
});

register('Unit circle and special angles', () => {
  return fromPool([
    {
      stem: 'What is \\(\\sin\\left(\\frac{\\pi}{6}\\right)\\)?',
      correct: '\\(\\frac{1}{2}\\)',
      distractors: ['\\(\\frac{\\sqrt{3}}{2}\\)', '\\(1\\)', '\\(0\\)'],
      explanation: 'At \\(\\pi/6\\), the unit-circle y-coordinate is \\(1/2\\).'
    },
    {
      stem: 'What is \\(\\cos\\left(\\frac{\\pi}{3}\\right)\\)?',
      correct: '\\(\\frac{1}{2}\\)',
      distractors: ['\\(\\frac{\\sqrt{3}}{2}\\)', '\\(0\\)', '\\(-\\frac{1}{2}\\)'],
      explanation: 'At \\(\\pi/3\\), the x-coordinate is \\(1/2\\).'
    }
  ]);
});

register('Six trigonometric functions', () => {
  const a = randInt(3, 8);
  const b = randInt(4, 9);
  const c = Math.sqrt(a * a + b * b);
  const answer = latexFraction(a, b);
  return makeQuestion(
    `In a right triangle, opposite side is ${a}, adjacent side is ${b}. Find \\(\\tan\\theta\\).`,
    `\\(${answer}\\)`,
    [`\\(${latexFraction(b, a)}\\)`, `\\(${latexFraction(a, c)}\\)`, `\\(${latexFraction(c, b)}\\)`],
    'Tangent equals opposite divided by adjacent.'
  );
});

register('Graphs of sine, cosine, and tangent', () => {
  const b = choice([1, 2, 3]);
  const period = toFixed((2 * Math.PI) / b, 3);
  return makeQuestion(
    `What is the period of \\(y=\\sin(${b}x)\\)?`,
    `\\(${period}\\)`,
    [`\\(${toFixed(Math.PI / b, 3)}\\)`, `\\(${toFixed(2 * Math.PI * b, 3)}\\)`, `\\(${toFixed(Math.PI * b, 3)}\\)`],
    'For \(\sin(bx)\), period is \(2\\pi/|b|\).'
  );
});

register('Amplitude, period, phase shift, and vertical shift', () => {
  const a = choice([2, 3, 4]);
  const b = choice([1, 2]);
  const h = randInt(-3, 3);
  const k = randInt(-4, 4);
  return makeQuestion(
    `For \\(y=${a}\\sin(${b}(x ${h >= 0 ? '-' : '+'} ${Math.abs(h)})) ${k >= 0 ? '+' : '-'} ${Math.abs(k)}\\), what is the amplitude?`,
    `\\(${Math.abs(a)}\\)`,
    [`\\(${toFixed((2 * Math.PI) / b, 3)}\\)`, `\\(${h}\\)`, `\\(${k}\\)`],
    'Amplitude is \(|a|\), the vertical stretch factor in front of sine or cosine.'
  );
});

register('Graphs of secant, cosecant, and cotangent', () => {
  return fromPool([
    {
      stem: 'Which reciprocal relationship is correct?',
      correct: '\\(\\sec x = \\frac{1}{\\cos x}\\)',
      distractors: ['\\(\\sec x = \\frac{1}{\\sin x}\\)', '\\(\\csc x = \\frac{1}{\\tan x}\\)', '\\(\\cot x = \\frac{1}{\\sin x}\\)'],
      explanation: 'Secant is the reciprocal of cosine.'
    },
    {
      stem: 'What is the period of \\(y=\\cot x\\)?',
      correct: '\\(\\pi\\)',
      distractors: ['\\(2\\pi\\)', '\\(\\frac{\\pi}{2}\\)', '\\(4\\pi\\)'],
      explanation: 'Cotangent repeats every \(\\pi\).'
    }
  ]);
});

register('Inverse trigonometric functions', () => {
  return fromPool([
    {
      stem: 'Evaluate \\(\\sin^{-1}\\left(\\frac{1}{2}\\right)\\) on principal values.',
      correct: '\\(\\frac{\\pi}{6}\\)',
      distractors: ['\\(\\frac{5\\pi}{6}\\)', '\\(\\frac{\\pi}{3}\\)', '\\(\\pi\\)'],
      explanation: 'Principal range of arcsin is \([-\\pi/2,\\pi/2]\), so the value is \\(\\pi/6\\).'
    },
    {
      stem: 'Evaluate \\(\\cos^{-1}(0)\\).',
      correct: '\\(\\frac{\\pi}{2}\\)',
      distractors: ['\\(0\\)', '\\(\\pi\\)', '\\(\\frac{\\pi}{3}\\)'],
      explanation: 'In the principal range \([0,\\pi]\), cosine is 0 at \\(\\pi/2\\).'
    }
  ]);
});

register('Applications of right triangle trigonometry', () => {
  const adjacent = randInt(4, 10);
  const angle = choice([30, 45, 60]);
  const tan = { 30: 0.577, 45: 1, 60: 1.732 }[angle];
  const opposite = toFixed(adjacent * tan, 2);
  return makeQuestion(
    `A right-triangle angle is ${angle}^\\circ and adjacent side is ${adjacent}. Approximate opposite side.`,
    `\\(${opposite}\\)`,
    [`\\(${toFixed(adjacent / tan, 2)}\\)`, `\\(${toFixed(adjacent * Math.cos((angle * Math.PI) / 180), 2)}\\)`, `\\(${adjacent}\\)`],
    'Use tangent: \(\\tan\\theta = opposite/adjacent\).'
  );
});

register('Fundamental trigonometric identities', () => {
  return makeQuestion(
    'Which identity is always true?',
    '\\(\\tan x = \\frac{\\sin x}{\\cos x}\\)',
    ['\\(\\tan x = \\frac{\\cos x}{\\sin x}\\)', '\\(\\sin x + \\cos x = 1\\)', '\\(\\sec x = \\cos x\\)'],
    'The quotient identity is \(\\tan x = \\sin x / \\cos x\).'
  );
});

register('Pythagorean identities', () => {
  return makeQuestion(
    'Select the Pythagorean identity.',
    '\\(1+\\tan^2x=\\sec^2x\\)',
    ['\\(1-\\tan^2x=\\sec^2x\\)', '\\(\\sin^2x-\\cos^2x=1\\)', '\\(1+\\sin x=\\cos x\\)'],
    'One standard Pythagorean identity is \(1+\\tan^2x=\\sec^2x\).'
  );
});

register('Sum and difference formulas', () => {
  return makeQuestion(
    'Which is the correct formula for \\(\\sin(a+b)\\)?',
    '\\(\\sin a\\cos b + \\cos a\\sin b\\)',
    ['\\(\\sin a\\cos b - \\cos a\\sin b\\)', '\\(\\sin a\\sin b + \\cos a\\cos b\\)', '\\(\\cos a\\cos b - \\sin a\\sin b\\)'],
    'The sine sum formula is \(\\sin(a+b)=\\sin a\\cos b+\\cos a\\sin b\).'
  );
});

register('Double-angle formulas', () => {
  return makeQuestion(
    'Which expression equals \\(\\cos(2x)\\)?',
    '\\(\\cos^2x-\\sin^2x\\)',
    ['\\(2\\sin x\\cos x\\)', '\\(1-\\sin^2x\\)', '\\(\\sin^2x+\\cos^2x\\)'],
    'A double-angle identity is \(\\cos(2x)=\\cos^2x-\\sin^2x\).'
  );
});

register('Half-angle formulas', () => {
  return makeQuestion(
    'A valid half-angle identity is:',
    '\\(\\sin\\left(\\frac{x}{2}\\right)=\\pm\\sqrt{\\frac{1-\\cos x}{2}}\\)',
    ['\\(\\sin\\left(\\frac{x}{2}\\right)=\\frac{1-\\cos x}{2}\\)', '\\(\\cos\\left(\\frac{x}{2}\\right)=\\pm\\sqrt{1-\\cos x}\\)', '\\(\\tan\\left(\\frac{x}{2}\\right)=\\sin x+\\cos x\\)'],
    'Half-angle formulas involve square roots and sign depends on quadrant.'
  );
});

register('Product-to-sum and sum-to-product formulas', () => {
  return makeQuestion(
    'Which product-to-sum identity is correct?',
    '\\(\\sin a\\sin b=\\frac{1}{2}[\\cos(a-b)-\\cos(a+b)]\\)',
    ['\\(\\sin a\\sin b=\\cos(a+b)\\)', '\\(\\cos a\\cos b=\\sin(a+b)\\)', '\\(\\sin a\\cos b=\\cos(a-b)\\)'],
    'Product-to-sum formulas rewrite trig products as sums or differences.'
  );
});

register('Solving trigonometric equations', () => {
  return makeQuestion(
    'Solve \\(\\sin x=\\frac{1}{2}\\) on \\([0,2\\pi)\\).',
    '\\(x=\\frac{\\pi}{6},\\frac{5\\pi}{6}\\)',
    ['\\(x=\\frac{\\pi}{6}\\)', '\\(x=\\frac{\\pi}{2},\\frac{3\\pi}{2}\\)', '\\(x=\\frac{7\\pi}{6},\\frac{11\\pi}{6}\\)'],
    'Sine is 1/2 in Quadrants I and II on one cycle.'
  );
});

register('Verifying trigonometric identities', () => {
  return makeQuestion(
    'Best first step to verify \\(\\frac{1-\\cos^2x}{\\sin x}=\\sin x\\) is to:',
    'use \\(1-\\cos^2x=\\sin^2x\\)',
    ['plug in one angle only', 'cancel terms across subtraction immediately', 'square both sides first'],
    'Convert one side using Pythagorean identities, then simplify algebraically.'
  );
});

register('Law of Sines', () => {
  const A = choice([30, 40, 45, 60]);
  const B = choice([50, 60, 70, 80]);
  const a = randInt(6, 14);
  const b = toFixed((a * Math.sin((B * Math.PI) / 180)) / Math.sin((A * Math.PI) / 180), 2);
  return makeQuestion(
    `In triangle \\(ABC\\), \\(A=${A}^\\circ\\), \\(B=${B}^\\circ\\), and side \\(a=${a}\\). Approximate side \\(b\\).`,
    `\\(${b}\\)`,
    [`\\(${toFixed((a * Math.sin((A * Math.PI) / 180)) / Math.sin((B * Math.PI) / 180), 2)}\\)`, `\\(${toFixed(a + B - A, 2)}\\)`, `\\(${toFixed((a * B) / A, 2)}\\)`],
    'Use \(a/\\sin A=b/\\sin B\).'
  );
});

register('Law of Cosines', () => {
  const a = randInt(4, 10);
  const b = randInt(4, 10);
  const C = choice([30, 45, 60, 120]);
  const c = toFixed(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos((C * Math.PI) / 180)), 2);
  return makeQuestion(
    `Given \\(a=${a}\\), \\(b=${b}\\), and included angle \\(C=${C}^\\circ\\), find side \\(c\\).`,
    `\\(${c}\\)`,
    [`\\(${toFixed(Math.sqrt(a * a + b * b), 2)}\\)`, `\\(${toFixed(a + b, 2)}\\)`, `\\(${toFixed(Math.sqrt(a * a + b * b + 2 * a * b), 2)}\\)`],
    'Law of Cosines: \(c^2=a^2+b^2-2ab\\cos C\).'
  );
});

register('Area of triangles using trigonometry', () => {
  const a = randInt(5, 11);
  const b = randInt(4, 9);
  const C = choice([30, 45, 60]);
  const area = toFixed(0.5 * a * b * Math.sin((C * Math.PI) / 180), 2);
  return makeQuestion(
    `Find area using \\(a=${a}\\), \\(b=${b}\\), and included angle \\(C=${C}^\\circ\\).`,
    `\\(${area}\\)`,
    [`\\(${toFixed(a * b * Math.sin((C * Math.PI) / 180), 2)}\\)`, `\\(${toFixed(0.5 * a * b, 2)}\\)`, `\\(${toFixed(a + b + C, 2)}\\)`],
    'Use triangle area formula \(K=\\tfrac12ab\\sin C\).'
  );
});

register('Solving oblique triangles', () => {
  return makeQuestion(
    'If two sides and the included angle are known (SAS), which method is typically used first?',
    'Law of Cosines',
    ['Law of Sines', 'Pythagorean theorem only', 'Right-triangle SOH-CAH-TOA'],
    'SAS data directly fits the Law of Cosines to find the third side.'
  );
});

register('Vectors and vector operations', () => {
  const a1 = randInt(-5, 5);
  const a2 = randInt(-5, 5);
  const b1 = randInt(-5, 5);
  const b2 = randInt(-5, 5);
  return makeQuestion(
    `Add vectors \\(<${a1},${a2}> + <${b1},${b2}>\\).`,
    `\\(<${a1 + b1},${a2 + b2}>\\)`,
    [`\\(<${a1 - b1},${a2 - b2}>\\)`, `\\(<${a1 + b2},${a2 + b1}>\\)`, `\\(<${a1 * b1},${a2 * b2}>\\)`],
    'Vector addition is component-wise.'
  );
});

register('Dot product', () => {
  const a1 = randInt(-4, 4);
  const a2 = randInt(-4, 4);
  const b1 = randInt(-4, 4);
  const b2 = randInt(-4, 4);
  const dp = a1 * b1 + a2 * b2;
  return makeQuestion(
    `Find \\(<${a1},${a2}>\\cdot<${b1},${b2}>\\).`,
    `\\(${dp}\\)`,
    [`\\(${a1 * b1 - a2 * b2}\\)`, `\\(${a1 + a2 + b1 + b2}\\)`, `\\(${a1 * b2 + a2 * b1}\\)`],
    'Dot product is sum of pairwise products.'
  );
});

register('Polar coordinates', () => {
  const r = randInt(2, 8);
  const theta = choice(['\\frac{\\pi}{6}', '\\frac{\\pi}{4}', '\\frac{\\pi}{3}']);
  return makeQuestion(
    `In polar form, what does \\((r,\\theta)=(${r},${theta})\\) represent?`,
    `distance ${r} from origin at angle ${theta}`,
    ['x-coordinate only', 'slope and y-intercept', `circle of radius ${r} only`],
    'Polar coordinates use distance from origin and direction angle.'
  );
});

register('Converting between rectangular and polar coordinates', () => {
  const x = choice([1, 2, 3]);
  const y = x;
  const r = toFixed(Math.sqrt(x * x + y * y), 3);
  return makeQuestion(
    `Convert rectangular point \\(${x},${y}\\) to polar magnitude \\(r\\).`,
    `\\(${r}\\)`,
    [`\\(${x + y}\\)`, `\\(${x * y}\\)`, `\\(${toFixed(Math.abs(x - y), 3)}\\)`],
    'Use \(r=\\sqrt{x^2+y^2}\).'
  );
});

register('Graphs of polar equations', () => {
  return makeQuestion(
    'The graph of \\(r=2\\cos\\theta\\) is a:',
    'circle',
    ['line', 'parabola', 'hyperbola'],
    'Equations of form \(r=a\\cos\\theta\) or \(r=a\\sin\\theta\) produce circles.'
  );
});

register('Circles (standard and general form)', () => {
  const h = randInt(-4, 4);
  const k = randInt(-4, 4);
  const r = randInt(2, 6);
  return makeQuestion(
    `For circle \\((x-${h})^2+(y-${k})^2=${r * r}\\), what is the radius?`,
    `\\(${r}\\)`,
    [`\\(${r * r}\\)`, `\\(${h}\\)`, `\\(${k}\\)`],
    'In standard form, \(r^2\) is on the right-hand side.'
  );
});

register('Parabolas (vertex form and standard form)', () => {
  const h = randInt(-4, 4);
  const k = randInt(-4, 4);
  return makeQuestion(
    `Identify vertex of \\(y=(x-${h})^2+${k}\\).`,
    `\\((${h},${k})\\)`,
    [`\\((${k},${h})\\)`, `\\((${-h},${k})\\)`, `\\((${h},${-k})\\)`],
    'Vertex form shows the vertex directly as \((h,k)\).'
  );
});

register('Ellipses (center, vertices, foci)', () => {
  return makeQuestion(
    'In standard ellipse form \\(\\frac{(x-h)^2}{a^2}+\\frac{(y-k)^2}{b^2}=1\\) with \\(a>b\\), major axis is:',
    'horizontal',
    ['vertical', 'diagonal', 'undefined'],
    'When the larger denominator is under \((x-h)^2\), major axis is horizontal.'
  );
});

register('Hyperbolas (center, vertices, foci, asymptotes)', () => {
  return makeQuestion(
    'For \\(\\frac{(x-h)^2}{a^2}-\\frac{(y-k)^2}{b^2}=1\\), asymptote slopes are:',
    '\\(\\pm \\frac{b}{a}\\)',
    ['\\(\\pm \\frac{a}{b}\\)', '\\(\\pm ab\\)', '\\(0\\)'],
    'Horizontal hyperbola asymptotes are \(y-k=\\pm (b/a)(x-h)\).'
  );
});

register('Identifying conic sections from equations', () => {
  return fromPool([
    {
      stem: 'Equation \\(x^2+y^2-4x+6y=12\\) represents which conic?',
      correct: 'circle',
      distractors: ['parabola', 'ellipse', 'hyperbola'],
      explanation: 'Equal positive coefficients on \(x^2\) and \(y^2\) indicate a circle.'
    },
    {
      stem: 'Equation \\(x^2-4y=0\\) represents which conic?',
      correct: 'parabola',
      distractors: ['circle', 'ellipse', 'hyperbola'],
      explanation: 'Only one variable is squared, so it is a parabola.'
    }
  ]);
});

register('Applications of conic sections', () => {
  return makeQuestion(
    'A satellite dish cross-section is most often modeled by a:',
    'parabola',
    ['circle', 'hyperbola', 'line'],
    'Parabolic reflectors focus incoming parallel rays at one focal point.'
  );
});

register('Sequences and sequence notation', () => {
  const n = randInt(4, 8);
  const value = 3 * n + 2;
  return makeQuestion(
    `Given \\(a_n=3n+2\\), find \\(a_${n}\\).`,
    `\\(${value}\\)`,
    [`\\(${3 * n}\\)`, `\\(${n + 2}\\)`, `\\(${3 + 2 * n}\\)`],
    'Substitute the index value into the explicit sequence rule.'
  );
});

register('Arithmetic sequences', () => {
  const a1 = randInt(-5, 10);
  const d = randNonZero(-4, 6);
  const n = randInt(4, 8);
  const value = a1 + (n - 1) * d;
  return makeQuestion(
    `For arithmetic sequence with \\(a_1=${a1}\\), \\(d=${d}\\), find \\(a_${n}\\).`,
    `\\(${value}\\)`,
    [`\\(${a1 + n * d}\\)`, `\\(${a1 + d}\\)`, `\\(${a1 + (n - 2) * d}\\)`],
    'Use \(a_n=a_1+(n-1)d\).'
  );
});

register('Geometric sequences', () => {
  const a1 = randInt(1, 6);
  const r = choice([2, 3, -2]);
  const n = randInt(3, 6);
  const value = a1 * r ** (n - 1);
  return makeQuestion(
    `For geometric sequence with \\(a_1=${a1}\\), \\(r=${r}\\), find \\(a_${n}\\).`,
    `\\(${value}\\)`,
    [`\\(${a1 * r * (n - 1)}\\)`, `\\(${a1 * r ** n}\\)`, `\\(${a1 + (n - 1) * r}\\)`],
    'Use \(a_n=a_1r^{n-1}\).'
  );
});

register('Arithmetic series', () => {
  const n = randInt(6, 10);
  const a1 = randInt(1, 8);
  const d = randInt(1, 5);
  const an = a1 + (n - 1) * d;
  const sum = (n * (a1 + an)) / 2;
  return makeQuestion(
    `Find \\(S_${n}\\) for arithmetic sequence with \\(a_1=${a1}\\), \\(d=${d}\\).`,
    `\\(${sum}\\)`,
    [`\\(${n * (a1 + d)}\\)`, `\\(${(a1 + an) / 2}\\)`, `\\(${a1 + an}\\)`],
    'Arithmetic series sum is \(S_n=n(a_1+a_n)/2\).'
  );
});

register('Geometric series', () => {
  const a1 = randInt(1, 4);
  const r = choice([2, 3]);
  const n = randInt(4, 6);
  const sum = (a1 * (1 - r ** n)) / (1 - r);
  return makeQuestion(
    `Find \\(S_${n}\\) for geometric sequence with \\(a_1=${a1}\\), \\(r=${r}\\).`,
    `\\(${sum}\\)`,
    [`\\(${a1 * n * r}\\)`, `\\(${a1 * r ** n}\\)`, `\\(${a1 + r + n}\\)`],
    'Finite geometric sum: \(S_n=a_1(1-r^n)/(1-r)\) for \(r\\neq1\).'
  );
});

register('Infinite geometric series and convergence', () => {
  const a1 = randInt(1, 8);
  const r = choice([0.2, 0.25, -0.5]);
  const sum = toFixed(a1 / (1 - r), 3);
  return makeQuestion(
    `For infinite geometric series with first term ${a1} and ratio ${r}, what is the sum?`,
    `\\(${sum}\\)`,
    [`\\(${toFixed(a1 * (1 - r), 3)}\\)`, `\\(${toFixed(a1 / r, 3)}\\)`, '\\(diverges\\)'],
    'If \(|r|<1\), the infinite sum is \(a_1/(1-r)\).'
  );
});

register('Summation notation', () => {
  const n = randInt(4, 8);
  const sum = (n * (n + 1)) / 2;
  return makeQuestion(
    `Evaluate \\(\\sum_{k=1}^{${n}} k\\).`,
    `\\(${sum}\\)`,
    [`\\(${n * n}\\)`, `\\(${n + 1}\\)`, `\\(${(n + 1) / 2}\\)`],
    'Use the formula \(1+2+...+n=n(n+1)/2\).'
  );
});

register('Mathematical induction (optional)', () => {
  return makeQuestion(
    'In an induction proof, after the base case, the next step is to:',
    'assume true for \(n=k\) and prove for \(n=k+1\)',
    ['assume true for all real numbers', 'prove only for \(n=2\)', 'differentiate both sides'],
    'Induction step links truth at \(k\) to truth at \(k+1\).'
  );
});

register('Binomial Theorem', () => {
  return makeQuestion(
    'The coefficient of \\(x^2\\) in \\((x+1)^4\\) is:',
    '\\(6\\)',
    ['\\(4\\)', '\\(8\\)', '\\(12\\)'],
    'From binomial coefficients \(1,4,6,4,1\), the \(x^2\) coefficient is 6.'
  );
});

register('Complex numbers and operations', () => {
  const a = randInt(-5, 5);
  const b = randInt(-5, 5);
  const c = randInt(-5, 5);
  const d = randInt(-5, 5);
  return makeQuestion(
    `Add complex numbers \\(${a}${b >= 0 ? '+' : ''}${b}i\\) and \\(${c}${d >= 0 ? '+' : ''}${d}i\\).`,
    `\\(${a + c}${b + d >= 0 ? '+' : ''}${b + d}i\\)`,
    [
      `\\(${a + c}${b - d >= 0 ? '+' : ''}${b - d}i\\)`,
      `\\(${a - c}${b + d >= 0 ? '+' : ''}${b + d}i\\)`,
      `\\(${a * c}${b * d >= 0 ? '+' : ''}${b * d}i\\)`
    ],
    'Add real parts together and imaginary parts together.'
  );
});

register('Polar form of complex numbers', () => {
  const x = randInt(3, 6);
  const y = randInt(3, 6);
  const r = toFixed(Math.sqrt(x * x + y * y), 3);
  return makeQuestion(
    `For complex number \\(z=${x}+${y}i\\), what is modulus \\(|z|\\)?`,
    `\\(${r}\\)`,
    [`\\(${x + y}\\)`, `\\(${x * y}\\)`, `\\(${Math.abs(x - y)}\\)`],
    'Modulus is distance from origin: \(|z|=\\sqrt{x^2+y^2}\).'
  );
});

register("DeMoivre's Theorem", () => {
  return makeQuestion(
    "By DeMoivre's Theorem, \\((\\cos\\theta+i\\sin\\theta)^n\\) equals:",
    '\\(\\cos(n\\theta)+i\\sin(n\\theta)\\)',
    ['\\(\\cos(\\theta^n)+i\\sin(\\theta^n)\\)', '\\(n\\cos\\theta+i\\sin\\theta\\)', '\\(\\cos(n+\\theta)+i\\sin(n+\\theta)\\)'],
    "DeMoivre multiplies the argument by \(n\) when raising to the \(n\)-th power."
  );
});

register('Parametric equations', () => {
  return makeQuestion(
    'Given \\(x=2t+1\\) and \\(y=t-3\\), eliminate \\(t\\).',
    '\\(y=\\frac{x-7}{2}\\)',
    ['\\(y=2x-7\\)', '\\(y=\\frac{x+7}{2}\\)', '\\(y=x-3\\)'],
    'Solve \(t=(x-1)/2\), then substitute into \(y=t-3\).'
  );
});

register('Partial fraction decomposition', () => {
  return makeQuestion(
    'A valid setup for \\(\\frac{5x+1}{(x-1)(x+2)}\\) is:',
    '\\(\\frac{A}{x-1}+\\frac{B}{x+2}\\)',
    ['\\(\\frac{A}{x-1}+\\frac{B}{(x+2)^2}\\)', '\\(\\frac{Ax+B}{x-1}+\\frac{C}{x+2}\\)', '\\(\\frac{A}{x^2+1}\\)'],
    'Distinct linear factors use constants over each factor.'
  );
});

register('Mathematical modeling', () => {
  return fromPool([
    {
      stem: 'A population increases by a constant percent each year. Best model type?',
      correct: 'exponential',
      distractors: ['linear', 'quadratic', 'logarithmic decrease'],
      explanation: 'Constant percentage growth indicates an exponential model.'
    },
    {
      stem: 'A cost rises by exactly $40 each month. Best model type?',
      correct: 'linear',
      distractors: ['exponential', 'periodic trig', 'inverse variation'],
      explanation: 'Constant additive change indicates a linear model.'
    }
  ]);
});

function getActiveTopic() {
  return allTopics.find((topic) => topic.id === state.activeTopicId) || null;
}

function updateScoreboard() {
  const activeProgress = state.topicProgress.get(state.activeTopicId) || { correct: 0, total: 0 };
  const topicPct = activeProgress.total
    ? Math.round((activeProgress.correct / activeProgress.total) * 100)
    : 0;
  const overallPct = state.overall.total
    ? Math.round((state.overall.correct / state.overall.total) * 100)
    : 0;

  dom.selectedTopicScore.textContent = `${activeProgress.correct} / ${activeProgress.total} (${topicPct}%)`;
  dom.overallScore.textContent = `${state.overall.correct} / ${state.overall.total} (${overallPct}%)`;
  dom.coverageScore.textContent = `${state.attemptedTopicIds.size} / ${allTopics.length} topics`;
}

function typesetMath(elements) {
  if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
    window.MathJax.typesetPromise(elements).catch(() => {});
  }
}

function renderQuestion() {
  const q = state.currentQuestion;
  if (!q) {
    dom.questionCard.innerHTML = '<p class="question-placeholder">Select a topic to start practicing.</p>';
    return;
  }

  const options = q.choices
    .map(
      (choiceText, index) =>
        `<button class="option-btn" role="radio" aria-checked="${state.selectedChoiceIndex === index}" data-index="${index}">${choiceText}</button>`
    )
    .join('');

  dom.questionCard.innerHTML = `
    <p class="question-stem">${q.stem}</p>
    <div class="options" role="radiogroup" aria-label="Answer choices">
      ${options}
    </div>
  `;

  dom.questionCard.querySelectorAll('.option-btn').forEach((button) => {
    button.addEventListener('click', () => {
      if (state.submitted) {
        return;
      }
      state.selectedChoiceIndex = Number(button.dataset.index);
      renderQuestion();
    });
  });

  typesetMath([dom.questionCard]);
}

function renderFeedback(isCorrect, correctText, explanation) {
  dom.feedback.className = `feedback ${isCorrect ? 'good' : 'bad'}`;
  dom.feedback.innerHTML = `
    <p><strong>${isCorrect ? 'Correct' : 'Not quite'}</strong></p>
    <p><strong>Correct answer:</strong> ${correctText}</p>
    <p><strong>Method:</strong> ${explanation}</p>
  `;

  const optionButtons = dom.questionCard.querySelectorAll('.option-btn');
  optionButtons.forEach((btn, index) => {
    btn.disabled = true;
    if (index === state.currentQuestion.correctIndex) {
      btn.classList.add('correct');
    }
    if (index === state.selectedChoiceIndex && index !== state.currentQuestion.correctIndex) {
      btn.classList.add('incorrect');
    }
  });

  typesetMath([dom.feedback, dom.questionCard]);
}

function setActiveTopic(topicId) {
  state.activeTopicId = topicId;
  state.selectedChoiceIndex = null;
  state.submitted = false;
  dom.submitBtn.disabled = false;
  dom.nextBtn.disabled = true;
  dom.feedback.className = 'feedback';
  dom.feedback.innerHTML = '';

  const topic = getActiveTopic();
  if (!topic) {
    return;
  }

  dom.activeUnit.textContent = topic.unitTitle;
  dom.activeTopic.textContent = topic.title;

  const generator = generatorById[topic.id];
  state.currentQuestion = generator ? generator() : makeQuestion('Generator missing.', 'N/A', ['N/A', 'N/A', 'N/A'], 'No generator available.');

  renderTopicTree(dom.topicSearch.value);
  renderQuestion();
  updateScoreboard();
}

function submitAnswer() {
  if (state.submitted || !state.currentQuestion) {
    return;
  }

  if (state.selectedChoiceIndex === null) {
    dom.feedback.className = 'feedback bad';
    dom.feedback.innerHTML = '<p><strong>Select an answer before submitting.</strong></p>';
    return;
  }

  const isCorrect = state.selectedChoiceIndex === state.currentQuestion.correctIndex;
  state.submitted = true;

  state.overall.total += 1;
  if (isCorrect) {
    state.overall.correct += 1;
  }

  const topicScore = state.topicProgress.get(state.activeTopicId) || { correct: 0, total: 0 };
  topicScore.total += 1;
  if (isCorrect) {
    topicScore.correct += 1;
  }
  state.topicProgress.set(state.activeTopicId, topicScore);
  state.attemptedTopicIds.add(state.activeTopicId);

  dom.submitBtn.disabled = true;
  dom.nextBtn.disabled = false;

  renderFeedback(
    isCorrect,
    state.currentQuestion.choices[state.currentQuestion.correctIndex],
    state.currentQuestion.explanation
  );
  updateScoreboard();
}

function nextQuestion() {
  if (!state.activeTopicId) {
    return;
  }
  setActiveTopic(state.activeTopicId);
}

function renderTopicTree(filter = '') {
  const normalizedFilter = filter.trim().toLowerCase();
  dom.topicTree.innerHTML = '';

  for (const unit of curriculum) {
    const details = document.createElement('details');
    details.className = 'unit-wrap';

    const summary = document.createElement('summary');
    summary.textContent = `${unit.number}. ${unit.title}`;
    details.appendChild(summary);

    let visibleTopicCount = 0;

    for (const section of unit.sections) {
      const sectionTitle = document.createElement('p');
      sectionTitle.className = 'section-title';
      sectionTitle.textContent = section.title;
      details.appendChild(sectionTitle);

      const topicList = document.createElement('div');
      topicList.className = 'topic-list';

      for (const topic of section.topics) {
        const matches =
          !normalizedFilter ||
          topic.title.toLowerCase().includes(normalizedFilter) ||
          unit.title.toLowerCase().includes(normalizedFilter);

        if (!matches) {
          continue;
        }

        visibleTopicCount += 1;

        const topicBtn = document.createElement('button');
        topicBtn.type = 'button';
        topicBtn.className = `topic-btn ${state.activeTopicId === topic.id ? 'active' : ''}`;
        topicBtn.textContent = topic.title;
        topicBtn.dataset.topicId = topic.id;
        topicBtn.addEventListener('click', () => setActiveTopic(topic.id));

        topicList.appendChild(topicBtn);
      }

      if (topicList.children.length) {
        details.appendChild(topicList);
      }
    }

    if (!visibleTopicCount) {
      continue;
    }

    details.open = Boolean(normalizedFilter) || unit.sections.some((section) =>
      section.topics.some((topic) => topic.id === state.activeTopicId)
    );

    dom.topicTree.appendChild(details);
  }

  if (!dom.topicTree.children.length) {
    dom.topicTree.innerHTML = '<p>No topics match your search.</p>';
  }
}

function validateCoverage() {
  const missingGenerators = allTopics
    .map((topic) => topic.id)
    .filter((topicId) => typeof generatorById[topicId] !== 'function');

  const unknownGenerators = Object.keys(generatorById).filter(
    (topicId) => !allTopics.some((topic) => topic.id === topicId)
  );

  const renderedTopicCount = dom.topicTree.querySelectorAll('.topic-btn').length;
  const allRendered = renderedTopicCount === allTopics.length;

  if (!missingGenerators.length && !unknownGenerators.length && allRendered) {
    dom.coverageWarning.hidden = true;
    return;
  }

  const notes = [];
  if (missingGenerators.length) {
    notes.push(`Missing generators: ${missingGenerators.length}`);
  }
  if (unknownGenerators.length) {
    notes.push(`Unmapped generators: ${unknownGenerators.length}`);
  }
  if (!allRendered) {
    notes.push(`Navigator topics rendered: ${renderedTopicCount}/${allTopics.length}`);
  }

  dom.coverageWarning.hidden = false;
  dom.coverageWarning.textContent = `Coverage guardrail warning: ${notes.join(' | ')}`;
}

function bindEvents() {
  dom.topicSearch.addEventListener('input', () => {
    renderTopicTree(dom.topicSearch.value);
  });

  dom.submitBtn.addEventListener('click', submitAnswer);
  dom.nextBtn.addEventListener('click', nextQuestion);

  document.addEventListener('keydown', (event) => {
    if (event.target && ['INPUT', 'TEXTAREA'].includes(event.target.tagName)) {
      return;
    }

    if (event.key === 'Enter' && !dom.submitBtn.disabled) {
      event.preventDefault();
      submitAnswer();
      return;
    }

    if ((event.key === 'n' || event.key === 'N') && !dom.nextBtn.disabled) {
      event.preventDefault();
      nextQuestion();
    }
  });
}

function init() {
  renderTopicTree();
  bindEvents();
  updateScoreboard();
  validateCoverage();
}

init();
