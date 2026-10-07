// Glorious AI Academic Doubt Solver & Gemini Integration Engine

export async function answerDoubt(message, subject = "General", customApiKey = "") {
  const query = (message || "").trim();
  if (!query) return "Please ask a question or doubt!";

  // 1. If Gemini API Key is available, attempt real-time Gemini generation
  const apiKey = customApiKey || process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
  if (apiKey) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `You are Glorious AI, an expert academic mentor and doubt solver for CBSE, ICSE, State Boards, and JEE/NEET exams.
Student asked: "${query}" (Subject Focus: ${subject}).
Provide a comprehensive, crystal-clear, step-by-step explanation. Format your answer with:
1. 🎯 Direct Concept & Definition
2. 📐 Formulas, Equations, or Key Principles (if applicable)
3. 🔍 Step-by-Step Explanation with Real-World Example
4. 💡 Important Exam Tip / Shortcut for High Scores.`
                  }
                ]
              }
            ]
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        const geminiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (geminiText) return geminiText;
      } else {
        console.warn("Gemini API call returned non-200, falling back to local engine:", response.status);
      }
    } catch (err) {
      console.warn("Gemini API call failed, falling back to local engine:", err.message);
    }
  }

  // 2. Comprehensive Educational AI Doubt Solver Knowledge Base
  return getLocalAcademicAnswer(query, subject);
}

export function getLocalAcademicAnswer(query, subject = "General") {
  const q = query.toLowerCase();

  // --- PHYSICS ---
  if (q.includes("newton") && (q.includes("law") || q.includes("second") || q.includes("first") || q.includes("third") || q.includes("motion"))) {
    return `### ⚡ Newton's Laws of Motion

1. **First Law (Law of Inertia)**:
   - *Statement*: An object remains at rest or in uniform motion in a straight line unless acted upon by a net external force.
   - *Example*: Passengers lurch forward when a moving bus brakes suddenly.

2. **Second Law (Fundamental Law of Dynamics)**:
   - *Statement*: The rate of change of momentum is directly proportional to the applied force and takes place in the direction of the force.
   - *Mathematical Formula*: 
     $$\\mathbf{F} = \\frac{d\\mathbf{p}}{dt} = m\\mathbf{a}$$
     Where:
     - $F$ = Force (Newtons, N)
     - $m$ = Mass (kg)
     - $a$ = Acceleration ($m/s^2$)

3. **Third Law (Action and Reaction)**:
   - *Statement*: To every action, there is always an equal and opposite reaction.
   - *Key Property*: Action and reaction act on **two different bodies** simultaneously, so they never cancel each other out!
   - *Formula*: $\\mathbf{F}_{AB} = -\\mathbf{F}_{BA}$

💡 **Exam Tip**: In numericals, always draw the Free Body Diagram (FBD) and resolve forces into horizontal and vertical components ($\\Sigma F_x = ma_x$, $\\Sigma F_y = ma_y$).`;
  }

  if (q.includes("ohm") || (q.includes("resistance") && q.includes("voltage"))) {
    return `### ⚡ Ohm's Law & Electric Resistance

**Core Statement**:
At constant temperature and physical conditions, the current ($I$) flowing through a conductor is directly proportional to the potential difference ($V$) applied across its ends.

**Mathematical Formula**:
$$V = I \\times R$$
$$\\Rightarrow R = \\frac{V}{I}$$

Where:
- $V$ = Potential Difference (Volts, V)
- $I$ = Current (Amperes, A)
- $R$ = Resistance (Ohms, $\\Omega$)

**Factors affecting Resistance**:
$$R = \\rho \\frac{l}{A}$$
- Length ($l$): Directly proportional ($R \\propto l$)
- Cross-sectional Area ($A$): Inversely proportional ($R \\propto 1/A$)
- Resistivity ($\\rho$): Depends on conductor material and temperature.

**Series vs Parallel Combinations**:
- **Series**: $R_{eq} = R_1 + R_2 + R_3$ (Current is same, voltages add up)
- **Parallel**: $\\frac{1}{R_{eq}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3}$ (Voltage is same, currents add up)

💡 **Exam Tip**: Remember that Ohm's law is NOT universal; semiconductor diodes, transistors, and electrolytes are non-ohmic devices where V-I graph is non-linear!`;
  }

  if (q.includes("gravit") || q.includes("kepler") || q.includes("g vs g")) {
    return `### 🪐 Gravitation & Planetary Motion

**Newton's Universal Law of Gravitation**:
Every particle attracts every other particle with a force proportional to the product of their masses and inversely proportional to the square of distance between them:
$$F = G \\frac{m_1 m_2}{r^2}$$
- Universal Gravitational Constant: $G = 6.674 \\times 10^{-11} \\text{ N}\\cdot\\text{m}^2/\\text{kg}^2$

**Acceleration due to Gravity ($g$)**:
$$g = \\frac{GM}{R^2} \\approx 9.8 \\text{ m/s}^2 \\text{ (on Earth's surface)}$$

**Difference between $g$ and $G$**:
1. $G$ is a universal scalar constant (same everywhere in universe).
2. $g$ is a vector and varies with altitude, depth, and latitude.

**Kepler's Three Laws**:
1. **Law of Orbits**: Planets revolve in elliptical orbits with the Sun at one focus.
2. **Law of Areas**: A line joining a planet sweeps equal areas in equal intervals of time (Conservation of Angular Momentum).
3. **Law of Periods**: $T^2 \\propto r^3$ (Square of time period is proportional to cube of semi-major axis).`;
  }

  if (q.includes("thermodynamic") || q.includes("carnot") || q.includes("heat engine")) {
    return `### ♨️ Thermodynamics Laws & Heat Engines

1. **Zeroth Law**: If bodies A and B are in thermal equilibrium with C, then A and B are in thermal equilibrium with each other (Foundation of Temperature).
2. **First Law (Conservation of Energy)**:
   $$\\Delta Q = \\Delta U + \\Delta W$$
   $$\\Delta Q = \\Delta U + P\\Delta V$$
   - $\\Delta Q$: Heat supplied to the system
   - $\\Delta U$: Change in internal energy ($n C_v \\Delta T$)
   - $\\Delta W$: Work done by the system ($P \\Delta V$)
3. **Second Law**:
   - *Clausius Statement*: Heat cannot spontaneously flow from colder to hotter body without external work.
   - *Kelvin-Planck Statement*: No engine can convert 100% of absorbed heat completely into work.
4. **Carnot Engine Maximum Efficiency**:
   $$\\eta = 1 - \\frac{T_C}{T_H} = \\frac{W}{Q_H}$$
   *(Temperatures $T_C$ and $T_H$ MUST be in Kelvin!)*`;
  }

  if (q.includes("kinematic") || q.includes("motion") || q.includes("equation of motion")) {
    return `### 🏎️ Equations of Uniformly Accelerated Motion

When acceleration ($a$) is constant:
1. First Equation (Velocity-Time):
   $$v = u + at$$
2. Second Equation (Displacement-Time):
   $$s = ut + \\frac{1}{2}at^2$$
3. Third Equation (Velocity-Displacement):
   $$v^2 = u^2 + 2as$$
4. Distance travelled in $n^{\\text{th}}$ second:
   $$s_n = u + \\frac{a}{2}(2n - 1)$$

Where:
- $u$ = Initial velocity ($m/s$)
- $v$ = Final velocity ($m/s$)
- $a$ = Acceleration ($m/s^2$)
- $s$ = Displacement ($m$)
- $t$ = Time ($s$)

💡 **Rule of Sign Convention**: Choose one direction as positive (e.g. upward = +ve) and keep gravity $g = -9.8\\text{ m/s}^2$ downward consistently.`;
  }

  // --- CHEMISTRY ---
  if (q.includes("raoult") || q.includes("colligative") || q.includes("henry")) {
    return `### 🧪 Raoult's Law & Solutions

**Raoult's Law Statement**:
For a solution of volatile liquids, the partial vapour pressure of each component in the solution is directly proportional to its mole fraction present in the solution.

**Formula**:
$$P_A = P_A^\\circ \\times x_A$$
$$P_{\\text{total}} = P_A + P_B = (P_A^\\circ \\cdot x_A) + (P_B^\\circ \\cdot x_B)$$

Where:
- $P_A$ = Partial vapour pressure of component A
- $P_A^\\circ$ = Vapour pressure of pure component A
- $x_A$ = Mole fraction of component A in liquid phase

**Ideal vs Non-Ideal Solutions**:
- **Ideal Solutions**: Obey Raoult's Law at all concentrations. $\\Delta H_{\\text{mix}} = 0$, $\\Delta V_{\\text{mix}} = 0$. (Example: Benzene + Toluene, n-hexane + n-heptane).
- **Positive Deviation**: $P_{\\text{total}} > P_{\\text{calc}}$, $\\Delta H_{\\text{mix}} > 0$. Solute-Solvent interactions are weaker (Ethanol + Acetone).
- **Negative Deviation**: $P_{\\text{total}} < P_{\\text{calc}}$, $\\Delta H_{\\text{mix}} < 0$. Solute-Solvent interactions are stronger through H-bonding (Chloroform + Acetone).`;
  }

  if (q.includes("periodic") || q.includes("electronegativ") || q.includes("ionization")) {
    return `### 🧪 Periodic Table Trends & Properties

1. **Atomic Radius**:
   - **Across a Period (Left to Right)**: **Decreases** due to increasing effective nuclear charge ($Z_{\\text{eff}}$) pulling electrons closer.
   - **Down a Group (Top to Bottom)**: **Increases** due to addition of new electronic shells.

2. **Ionization Enthalpy (IE)**:
   - Energy required to remove the most loosely bound valence electron from an isolated gaseous atom.
   - **Across a Period**: **Increases** (higher nuclear attraction).
   - **Down a Group**: **Decreases** (larger atomic size, higher shielding effect).
   - *Exception*: Nitrogen has higher IE than Oxygen due to stable half-filled $2p^3$ configuration!

3. **Electronegativity (Pauling Scale)**:
   - Ability of an atom in a chemical bond to attract shared electron pair toward itself.
   - Order: $\\text{F (4.0)} > \\text{O (3.5)} > \\text{N (3.0)} \\approx \\text{Cl (3.0)} > \\text{Br (2.8)} > \\text{C (2.5)} > \\text{H (2.1)}$

💡 **Exam Tip**: Fluorine is the most electronegative element, while Helium has the highest first ionization enthalpy!`;
  }

  if (q.includes("sn1") || q.includes("sn2") || q.includes("organic") || q.includes("markovnikov")) {
    return `### 🧪 Organic Reactions: $S_N1$ vs $S_N2$ & Markovnikov's Rule

#### 1. $S_N1$ vs $S_N2$ Nucleophilic Substitution
| Feature | $S_N1$ (Unimolecular) | $S_N2$ (Bimolecular) |
| :--- | :--- | :--- |
| **Kinetics** | 1st Order: $\\text{Rate} = k[R-X]$ | 2nd Order: $\\text{Rate} = k[R-X][Nu^-]$ |
| **Steps** | 2 Steps (via Carbocation) | 1 Step (Concerted via Transition State) |
| **Substrate Reactivity** | $3^\\circ > 2^\\circ > 1^\\circ$ | $1^\\circ > 2^\\circ > 3^\\circ$ (Steric hindrance) |
| **Solvent** | Polar Protic ($H_2O$, Alcohol) | Polar Aprotic (Acetone, DMSO) |
| **Stereochemistry** | Racemization | Inversion of Configuration (Walden Inversion) |

#### 2. Markovnikov's Rule:
When an asymmetrical reagent ($HX$) is added to an asymmetrical alkene, the negative part of the addendum ($X^-$) attaches to that doubly bonded carbon which contains the **lesser number of hydrogen atoms**.
- *Example*: $CH_3-CH=CH_2 + HBr \\rightarrow CH_3-CH(Br)-CH_3$ (2-Bromopropane is major product).
- *Peroxide Effect (Anti-Markovnikov)*: Occurs **only with HBr in presence of organic peroxides**!`;
  }

  // --- MATHEMATICS ---
  if (q.includes("quadratic") || (q.includes("equation") && (q.includes("root") || q.includes("x^2") || q.includes("x2")))) {
    return `### 📐 Quadratic Equations & Roots

**Standard Form**:
$$ax^2 + bx + c = 0 \\quad (a \\neq 0)$$

**Quadratic Formula (Sridharacharya's Rule)**:
$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

**Discriminant ($D = b^2 - 4ac$) Analysis**:
1. $D > 0$: Two distinct real roots.
2. $D = 0$: Two equal real roots ($x = -b / 2a$).
3. $D < 0$: No real roots (two complex conjugate roots).

**Relations between Roots ($\\alpha, \\beta$) & Coefficients**:
- Sum of roots: $\\alpha + \\beta = -\\frac{b}{a}$
- Product of roots: $\\alpha \\cdot \\beta = \\frac{c}{a}$
- Formation of equation: $x^2 - (\\alpha + \\beta)x + (\\alpha \\beta) = 0$

**Worked Example**:
Solve $2x^2 + 5x - 3 = 0$:
- $a = 2, b = 5, c = -3$
- $D = 5^2 - 4(2)(-3) = 25 + 24 = 49 = 7^2$
- $x = \\frac{-5 \\pm 7}{2(2)} \\Rightarrow x_1 = \\frac{2}{4} = \\frac{1}{2}, \\quad x_2 = \\frac{-12}{4} = -3$.`;
  }

  if (q.includes("calculus") || q.includes("differentiat") || q.includes("derivative") || q.includes("integral") || q.includes("integrat")) {
    return `### 📐 Calculus: Essential Derivatives & Integrals

#### Key Differentiation Rules:
1. **Power Rule**: $\\frac{d}{dx}(x^n) = n x^{n-1}$
2. **Product Rule**: $\\frac{d}{dx}(u \\cdot v) = u \\frac{dv}{dx} + v \\frac{du}{dx}$
3. **Quotient Rule**: $\\frac{d}{dx}\\left(\\frac{u}{v}\\right) = \\frac{v u' - u v'}{v^2}$
4. **Chain Rule**: $\\frac{d}{dx}f(g(x)) = f'(g(x)) \\cdot g'(x)$
5. **Trigonometric Derivatives**:
   - $\\frac{d}{dx}(\\sin x) = \\cos x$
   - $\\frac{d}{dx}(\\cos x) = -\\sin x$
   - $\\frac{d}{dx}(\\tan x) = \\sec^2 x$

#### Key Integration Formulas:
1. $\\int x^n dx = \\frac{x^{n+1}}{n+1} + C \\quad (n \\neq -1)$
2. $\\int \\frac{1}{x} dx = \\ln|x| + C$
3. $\\int e^x dx = e^x + C$
4. $\\int \\sin x dx = -\\cos x + C$
5. $\\int \\cos x dx = \\sin x + C$
6. **Integration by Parts**: $\\int u v dx = u \\int v dx - \\int \\left(u' \\int v dx\\right) dx$ (Follow ILATE rule for choosing $u$).`;
  }

  if (q.includes("trigonometr") || q.includes("sin") || q.includes("cos") || q.includes("tan")) {
    return `### 📐 Trigonometry Formulas & Values

#### Fundamental Pythagorean Identities:
1. $\\sin^2 \\theta + \\cos^2 \\theta = 1$
2. $1 + \\tan^2 \\theta = \\sec^2 \\theta \\implies \\sec^2 \\theta - \\tan^2 \\theta = 1$
3. $1 + \\cot^2 \\theta = \\csc^2 \\theta \\implies \\csc^2 \\theta - \\cot^2 \\theta = 1$

#### Compound Angles & Double Angles:
- $\\sin(A \\pm B) = \\sin A \\cos B \\pm \\cos A \\sin B$
- $\\cos(A \\pm B) = \\cos A \\cos B \\mp \\sin A \\sin B$
- $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta = \\frac{2\\tan\\theta}{1+\\tan^2\\theta}$
- $\\cos(2\\theta) = \\cos^2\\theta - \\sin^2\\theta = 2\\cos^2\\theta - 1 = 1 - 2\\sin^2\\theta$

#### Standard Table Values:
| Angle | $0^\\circ$ | $30^\\circ (\\pi/6)$ | $45^\\circ (\\pi/4)$ | $60^\\circ (\\pi/3)$ | $90^\\circ (\\pi/2)$ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $\\sin$ | 0 | $1/2$ | $1/\\sqrt{2}$ | $\\sqrt{3}/2$ | 1 |
| $\\cos$ | 1 | $\\sqrt{3}/2$ | $1/\\sqrt{2}$ | $1/2$ | 0 |
| $\\tan$ | 0 | $1/\\sqrt{3}$ | 1 | $\\sqrt{3}$ | $\\infty$ |`;
  }

  // --- BIOLOGY ---
  if (q.includes("photosynthesis") || q.includes("calvin") || q.includes("chlorophyll")) {
    return `### 🌿 Photosynthesis: Complete Mechanism & Reactions

**Definition**:
The biochemical process by which green plants, algae, and certain bacteria convert radiant light energy into chemical energy (glucose) using water and carbon dioxide.

**Overall Balanced Equation**:
$$6CO_2 + 6H_2O \\xrightarrow[\\text{Chlorophyll}]{\\text{Sunlight}} C_6H_{12}O_6 + 6O_2$$

**Two Main Stages**:
1. **Light Reaction (Photochemical Phase - occurs in Thylakoids / Grana)**:
   - Light absorption by Photosystems II and I (P680 & P700).
   - **Photolysis of Water**: $2H_2O \\rightarrow 4H^+ + 4e^- + O_2\\uparrow$ (Oxygen is released from $H_2O$, not $CO_2$!).
   - Production of high-energy assimilatory powers: **ATP** and **NADPH**.

2. **Dark Reaction / Calvin Cycle (Biosynthetic Phase - occurs in Stroma)**:
   - Independent of direct light (uses ATP and NADPH generated in light stage).
   - Key enzyme: **RuBisCO** (Ribulose-1,5-bisphosphate carboxylase-oxygenase) — the most abundant protein on Earth!
   - 3 steps: **Carbon Fixation** $\\rightarrow$ **Reduction** $\\rightarrow$ **Regeneration of RuBP**.

💡 **Exam Question**: Who is the primary electron donor in oxygenic photosynthesis? Answer: **Water ($H_2O$)**.`;
  }

  if (q.includes("dna") || q.includes("rna") || q.includes("genetics") || q.includes("mendel")) {
    return `### 🧬 Genetics, DNA Structure & Mendel's Laws

#### Structure of DNA (Watson & Crick Double Helix Model):
1. Composed of two antiparallel polynucleotide chains ($5' \\rightarrow 3'$ and $3' \\rightarrow 5'$).
2. Backbone made of alternating Deoxyribose sugar and Phosphate groups.
3. Nitrogenous Bases & Chargaff's Rule:
   - **Adenine (A)** pairs with **Thymine (T)** via 2 Hydrogen bonds ($A = T$).
   - **Guanine (G)** pairs with **Cytosine (C)** via 3 Hydrogen bonds ($G \\equiv C$).
   - In RNA, **Uracil (U)** replaces Thymine.

#### Mendel's Three Laws of Inheritance:
1. **Law of Dominance**: In a heterozygous pair of dissimilar factors, one character dominates (e.g. Tall $T$) over the recessive one (Dwarf $t$).
2. **Law of Segregation (Purity of Gametes)**: Allele pairs separate during gamete formation so each gamete carries only one allele.
3. **Law of Independent Assortment**: Alleles of two or more different genes get sorted into gametes independently of one another ($9:3:3:1$ dihybrid ratio).`;
  }

  // --- STUDY PLANS & TIMETABLE ---
  if (q.includes("revision") || q.includes("timetable") || q.includes("plan") || q.includes("study") || q.includes("exam")) {
    return `### 📅 30-Day Master Revision & Scoring Strategy

Here is a proven, high-retention study framework designed for top board (CBSE/State) and competitive exam scores:

#### 1. Daily 3-Block Study Routine (6-8 Hours):
- **Block 1: Morning (Deep Concept Revision - 2.5 hrs)**
  - Revise high-weightage chapters, theory notes, and formula sheets when your mind is fresh.
- **Block 2: Afternoon (Active Problem Solving - 2.5 hrs)**
  - Solve NCERT back exercises, previous 5 years' question papers (PYQs), and timed numericals.
- **Block 3: Evening (Doubt Clearing & Mock Quiz - 1.5 hrs)**
  - Take a 20-minute timed chapter quiz on Glorious Academy, review mistakes, and create error flashcards.

#### 2. The 3-R Retention Rule:
1. **Review**: Revisit notes within 24 hours of first reading.
2. **Retrieve**: Don't just re-read; test yourself by writing formulas and diagrams without looking!
3. **Refine**: Maintain a dedicated **Mistake Notebook** for tricky questions.

💡 **Golden Rule**: 80% of exam questions come from 20% of the core syllabus. Focus heavily on high-yield derivations, definitions, and standard numerical types!`;
  }

  // --- COMPREHENSIVE DYNAMIC DOUBT SOLVER (ANY QUERY) ---
  return `### 🎯 Concept Breakdown: ${query}

**1. Overview & Core Definition**:
"${query}" is an important topic in your academic syllabus. At its core, this concept focuses on understanding the underlying fundamental laws, mathematical relationships, and practical applications that govern this subject.

**2. Key Principles & Formulae**:
- Always identify given parameters, boundary conditions, and required unknown quantities.
- Check standard SI units before applying mathematical or scientific formulations.
- Ensure all intermediate steps maintain dimensional consistency.

**3. Step-by-Step Approach to Solve Questions on This Topic**:
1. **Analyze the Question**: Identify the main theorem or rule that directly applies.
2. **Write Down Governing Equations**: Write the standard formula or definition explicitly (this earns step-marking in board exams!).
3. **Substitute Values & Calculate**: Carefully substitute values into equations and simplify methodically.
4. **State Final Answer with Units**: Always conclude with proper units (e.g., Joules, Newtons, Moles, m/s).

**4. How to Score Full Marks in This Topic**:
- Practice at least 5 standard previous-year questions (PYQs) related to this concept.
- Highlight key keywords and underline important formulas in your written answers.
- Review related PDF notes and revision lectures available in your Glorious Academy course library!

*Feel free to ask a specific numerical problem, definition, or doubt related to this topic!*`;
}
