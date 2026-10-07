// Glorious AI Frontend Academic Doubt Solver & Gemini Client Engine

export async function askGloriousAI(message, subject = "General", customApiKey = "") {
  const query = (message || "").trim();
  if (!query) return "Please ask a question or doubt!";

  const apiKey = customApiKey || localStorage.getItem("ga_gemini_api_key");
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
                    text: `You are Glorious AI, an expert academic tutor for CBSE, State Boards, and JEE/NEET.
Student Doubt: "${query}" (Subject: ${subject}).
Answer with:
1. 🎯 Direct Concept & Definition
2. 📐 Key Formulas / Equations
3. 🔍 Step-by-Step Breakdown with Example
4. 💡 Exam Scoring Tip / Shortcut.`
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
      }
    } catch (e) {
      console.warn("Direct Gemini call fallback:", e);
    }
  }

  return getAcademicKnowledgeAnswer(query, subject);
}

export function getAcademicKnowledgeAnswer(query, subject = "General") {
  const q = query.toLowerCase();

  // --- PHYSICS ---
  if (q.includes("newton") && (q.includes("law") || q.includes("second") || q.includes("first") || q.includes("third") || q.includes("motion"))) {
    return `### ⚡ Newton's Laws of Motion

1. **First Law (Law of Inertia)**:
   - *Statement*: An object remains at rest or in uniform straight-line motion unless acted upon by a net external unbalanced force.
   - *Example*: Passengers lean forward when a moving bus applies sudden brakes.

2. **Second Law (Fundamental Law of Dynamics)**:
   - *Statement*: The rate of change of momentum is directly proportional to applied force and takes place in the direction of the force.
   - *Formula*:
     $$\\mathbf{F} = \\frac{d\\mathbf{p}}{dt} = m\\mathbf{a}$$
     Where:
     - $F$ = Force in Newtons (N)
     - $m$ = Mass in kg
     - $a$ = Acceleration ($m/s^2$)

3. **Third Law (Action-Reaction Principle)**:
   - *Statement*: To every action, there is an equal and opposite reaction.
   - *Key Note*: Action and reaction act on **two different objects**, so they never cancel each other out!
   - *Formula*: $\\mathbf{F}_{AB} = -\\mathbf{F}_{BA}$

💡 **Exam Tip**: In numerical questions, draw the Free Body Diagram (FBD) first and resolve forces along X and Y axes ($\\Sigma F_x = ma_x$, $\\Sigma F_y = ma_y$).`;
  }

  if (q.includes("ohm") || (q.includes("resistance") && q.includes("voltage"))) {
    return `### ⚡ Ohm's Law & Circuit Analysis

**Core Statement**:
At constant temperature and physical conditions, the electric current ($I$) flowing through a conductor is directly proportional to the potential difference ($V$) applied across its terminals.

**Formula**:
$$V = I \\times R \\implies R = \\frac{V}{I}$$
Where:
- $V$ = Potential Difference (Volts, V)
- $I$ = Current (Amperes, A)
- $R$ = Resistance (Ohms, $\\Omega$)

**Factors Governing Resistance**:
$$R = \\rho \\frac{l}{A}$$
- Length ($l$): Directly proportional ($R \\propto l$)
- Area of Cross-section ($A$): Inversely proportional ($R \\propto 1/A$)
- Resistivity ($\\rho$): Material constant dependent on temperature.

**Resistor Combinations**:
- **Series**: $R_{\\text{eq}} = R_1 + R_2 + R_3$ (Current is identical throughout)
- **Parallel**: $\\frac{1}{R_{\\text{eq}}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3}$ (Voltage across each resistor is identical)

💡 **Exam Tip**: Semiconductors, thermistors, and vacuum tubes do not obey Ohm's Law (Non-Ohmic conductors with curved V-I characteristics).`;
  }

  if (q.includes("gravit") || q.includes("kepler")) {
    return `### 🪐 Gravitation & Kepler's Laws

**Newton's Universal Law of Gravitation**:
$$F = G \\frac{m_1 m_2}{r^2}$$
- Universal Gravitational Constant: $G = 6.674 \\times 10^{-11} \\text{ N}\\cdot\\text{m}^2/\\text{kg}^2$

**Acceleration due to Gravity ($g$)**:
$$g = \\frac{GM}{R^2} \\approx 9.8 \\text{ m/s}^2 \\text{ (on Earth's surface)}$$

**Kepler's Three Laws of Planetary Motion**:
1. **First Law (Orbits)**: Planets revolve in elliptical orbits with the Sun at one focus.
2. **Second Law (Areas)**: Radius vector sweeps equal areas in equal time ($dA/dt = L/2m = \\text{constant}$).
3. **Third Law (Periods)**: $T^2 \\propto r^3$ (Square of orbital period is proportional to cube of semi-major axis).`;
  }

  if (q.includes("thermodynamic") || q.includes("carnot") || q.includes("heat")) {
    return `### ♨️ Laws of Thermodynamics & Heat Engines

1. **Zeroth Law**: Thermal equilibrium defines temperature.
2. **First Law (Energy Conservation)**:
   $$\\Delta Q = \\Delta U + \\Delta W = \\Delta U + P\\Delta V$$
   - $\\Delta Q$: Heat supplied
   - $\\Delta U$: Change in internal energy ($n C_v \\Delta T$)
   - $\\Delta W$: Work done ($P \\Delta V$)
3. **Second Law**:
   - Clausius statement: Heat cannot spontaneously flow from cold to hot reservoir without external work.
   - Kelvin-Planck statement: 100% heat conversion into continuous work is impossible.
4. **Carnot Engine Efficiency**:
   $$\\eta = 1 - \\frac{T_{\\text{cold}}}{T_{\\text{hot}}} \\quad (\\text{Temperatures in Kelvin!})$$`;
  }

  if (q.includes("kinematic") || q.includes("motion") || q.includes("equation of motion") || q.includes("velocity")) {
    return `### 🏎️ Equations of Motion (Uniform Acceleration)

1. First Equation: $$v = u + at$$
2. Second Equation: $$s = ut + \\frac{1}{2}at^2$$
3. Third Equation: $$v^2 = u^2 + 2as$$
4. Displacement in $n^{\\text{th}}$ second: $$s_n = u + \\frac{a}{2}(2n - 1)$$

Where:
- $u$ = Initial velocity ($m/s$)
- $v$ = Final velocity ($m/s$)
- $a$ = Constant acceleration ($m/s^2$)
- $s$ = Displacement ($m$)
- $t$ = Time elapsed ($s$)

💡 **Sign Convention**: Keep downward acceleration $g = -9.8 \\text{ m/s}^2$ consistently for vertical projectile problems.`;
  }

  // --- CHEMISTRY ---
  if (q.includes("raoult") || q.includes("colligative") || q.includes("solution") || q.includes("vapour")) {
    return `### 🧪 Raoult's Law & Colligative Properties

**Raoult's Law Statement**:
For a solution of volatile liquids, the partial vapour pressure of each component is directly proportional to its mole fraction in the solution.

**Mathematical Formula**:
$$P_A = P_A^\\circ \\times x_A$$
$$P_{\\text{total}} = P_A + P_B = (P_A^\\circ \\cdot x_A) + (P_B^\\circ \\cdot x_B)$$

Where:
- $P_A$ = Partial vapour pressure of component A
- $P_A^\\circ$ = Vapour pressure of pure component A
- $x_A$ = Mole fraction of component A

**Colligative Properties (depend only on number of solute particles)**:
1. Relative Lowering of Vapour Pressure: $\\frac{P^\\circ - P}{P^\\circ} = x_{\\text{solute}} = i \\cdot \\frac{n_2}{n_1 + n_2}$
2. Elevation in Boiling Point: $\\Delta T_b = i \\cdot K_b \\cdot m$
3. Depression in Freezing Point: $\\Delta T_f = i \\cdot K_f \\cdot m$
4. Osmotic Pressure: $\\pi = i C R T$
*(Where $i$ is Van 't Hoff factor)*`;
  }

  if (q.includes("periodic") || q.includes("electronegativ") || q.includes("ionization")) {
    return `### 🧪 Periodic Trends & Properties

1. **Atomic Radius**:
   - **Period (Left to Right)**: **Decreases** due to increasing nuclear charge ($Z_{\\text{eff}}$).
   - **Group (Top to Bottom)**: **Increases** due to addition of extra shells.

2. **Ionization Enthalpy (IE)**:
   - Energy required to remove an electron from gaseous atom.
   - **Period**: Increases.
   - **Group**: Decreases.
   - *Exception*: Nitrogen ($2p^3$, half-filled stable) has higher IE than Oxygen ($2p^4$)!

3. **Electronegativity**:
   - Tendency to attract bonding electrons.
   - Pauling order: $\\mathbf{F (4.0) > O (3.5) > N (3.0) \\approx Cl (3.0) > Br (2.8) > C (2.5) > H (2.1)}$`;
  }

  if (q.includes("sn1") || q.includes("sn2") || q.includes("organic") || q.includes("markovnikov")) {
    return `### 🧪 Organic Reactions: $S_N1$ vs $S_N2$ & Markovnikov's Rule

#### $S_N1$ vs $S_N2$ Comparison:
| Parameter | $S_N1$ (Unimolecular) | $S_N2$ (Bimolecular) |
| :--- | :--- | :--- |
| **Kinetics** | Rate $= k[R-X]$ (1st Order) | Rate $= k[R-X][Nu^-]$ (2nd Order) |
| **Mechanism** | 2 Steps (via Carbocation) | 1 Step (Concerted backside attack) |
| **Order of Reactivity** | $3^\\circ > 2^\\circ > 1^\\circ$ | $1^\\circ > 2^\\circ > 3^\\circ$ |
| **Stereochemistry** | Partial Racemization | Complete Walden Inversion |
| **Solvent** | Polar Protic ($H_2O$, Ethanol) | Polar Aprotic (Acetone, DMF) |

#### Markovnikov's Rule:
During addition of hydrogen halide ($HX$) to an asymmetrical alkene, the halide ($X^-$) attaches to the double-bonded carbon with the **fewer hydrogen atoms**.
- $CH_3-CH=CH_2 + HBr \\rightarrow CH_3-CH(Br)-CH_3$ (2-Bromopropane is major product).`;
  }

  // --- MATHEMATICS ---
  if (q.includes("quadratic") || (q.includes("equation") && (q.includes("root") || q.includes("x^2") || q.includes("x2")))) {
    return `### 📐 Quadratic Equations: Roots & Discriminant

**Standard Equation**:
$$ax^2 + bx + c = 0 \\quad (a \\neq 0)$$

**Quadratic Formula (Sridharacharya)**:
$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

**Nature of Roots via Discriminant ($D = b^2 - 4ac$)**:
- $D > 0$: 2 Distinct Real Roots
- $D = 0$: 2 Equal Real Roots ($x = -b/2a$)
- $D < 0$: Complex Conjugate Roots

**Root Relations**:
- Sum of roots: $\\alpha + \\beta = -\\frac{b}{a}$
- Product of roots: $\\alpha \\cdot \\beta = \\frac{c}{a}$

**Worked Example ($2x^2 + 5x - 3 = 0$)**:
- $a = 2, b = 5, c = -3$
- $D = 5^2 - 4(2)(-3) = 25 + 24 = 49 = 7^2$
- $x = \\frac{-5 \\pm 7}{4} \\implies x_1 = \\frac{2}{4} = \\frac{1}{2}, \\quad x_2 = \\frac{-12}{4} = -3$.`;
  }

  if (q.includes("calculus") || q.includes("differentiat") || q.includes("derivative") || q.includes("integral") || q.includes("integrat")) {
    return `### 📐 Calculus: Essential Derivatives & Integrals

#### Fundamental Derivatives:
1. Power Rule: $\\frac{d}{dx}(x^n) = n x^{n-1}$
2. Product Rule: $\\frac{d}{dx}(uv) = u v' + v u'$
3. Quotient Rule: $\\frac{d}{dx}\\left(\\frac{u}{v}\\right) = \\frac{v u' - u v'}{v^2}$
4. Chain Rule: $\\frac{d}{dx}[f(g(x))] = f'(g(x)) \\cdot g'(x)$
5. Trigonometric:
   - $\\frac{d}{dx}(\\sin x) = \\cos x$
   - $\\frac{d}{dx}(\\cos x) = -\\sin x$
   - $\\frac{d}{dx}(\\tan x) = \\sec^2 x$

#### Fundamental Integrals:
1. $\\int x^n dx = \\frac{x^{n+1}}{n+1} + C \\quad (n \\neq -1)$
2. $\\int \\frac{1}{x} dx = \\ln|x| + C$
3. $\\int e^x dx = e^x + C$
4. $\\int \\sin x dx = -\\cos x + C$
5. $\\int \\cos x dx = \\sin x + C$
6. **Integration by Parts**: $\\int u v dx = u \\int v dx - \\int (u' \\int v dx) dx$ (ILATE Rule).`;
  }

  if (q.includes("trigonometr") || q.includes("sin") || q.includes("cos") || q.includes("tan")) {
    return `### 📐 Trigonometry Formulas & Values

#### Fundamental Identities:
- $\\sin^2 \\theta + \\cos^2 \\theta = 1$
- $\\sec^2 \\theta - \\tan^2 \\theta = 1$
- $\\csc^2 \\theta - \\cot^2 \\theta = 1$

#### Double Angle Formulas:
- $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta = \\frac{2\\tan\\theta}{1+\\tan^2\\theta}$
- $\\cos(2\\theta) = \\cos^2\\theta - \\sin^2\\theta = 2\\cos^2\\theta - 1 = 1 - 2\\sin^2\\theta$

#### Standard Angles Table:
| Angle | $0^\\circ$ | $30^\\circ$ | $45^\\circ$ | $60^\\circ$ | $90^\\circ$ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $\\sin$ | 0 | $1/2$ | $1/\\sqrt{2}$ | $\\sqrt{3}/2$ | 1 |
| $\\cos$ | 1 | $\\sqrt{3}/2$ | $1/\\sqrt{2}$ | $1/2$ | 0 |
| $\\tan$ | 0 | $1/\\sqrt{3}$ | 1 | $\\sqrt{3}$ | Undefined |`;
  }

  // --- BIOLOGY ---
  if (q.includes("photosynthesis") || q.includes("calvin") || q.includes("chlorophyll")) {
    return `### 🌿 Photosynthesis: Mechanism & Equation

**Overall Reaction**:
$$6CO_2 + 6H_2O \\xrightarrow[\\text{Chlorophyll}]{\\text{Light}} C_6H_{12}O_6 + 6O_2$$

**Two Stages**:
1. **Light Reactions (Thylakoids / Grana)**:
   - Photolysis of water: $2H_2O \\rightarrow 4H^+ + 4e^- + O_2\\uparrow$
   - Generates assimilatory powers: **ATP** and **NADPH**.
2. **Dark Reactions / Calvin Cycle (Stroma)**:
   - Carbon fixation catalyzed by enzyme **RuBisCO**.
   - Synthesizes glucose from $CO_2$ using ATP and NADPH.`;
  }

  if (q.includes("dna") || q.includes("rna") || q.includes("genetics") || q.includes("mendel")) {
    return `### 🧬 Genetics, DNA & Mendel's Laws

**DNA Double Helix**:
- Antiparallel strands ($5' \\rightarrow 3'$ and $3' \\rightarrow 5'$).
- Sugar-phosphate backbone with hydrogen-bonded base pairs:
  - $\\mathbf{A = T}$ (2 Hydrogen bonds)
  - $\\mathbf{G \\equiv C}$ (3 Hydrogen bonds)
  - In RNA, Uracil (U) replaces Thymine.

**Mendel's Laws**:
1. **Law of Dominance**: Dominant allele expresses in heterozygous ($Tt$).
2. **Law of Segregation**: Alleles separate into distinct gametes without blending.
3. **Law of Independent Assortment**: Different gene pairs segregate independently ($9:3:3:1$).`;
  }

  // --- TIMETABLE / STUDY ---
  if (q.includes("timetable") || q.includes("plan") || q.includes("study") || q.includes("revision") || q.includes("exam")) {
    return `### 📅 30-Day Master Revision & Exam Scoring Strategy

1. **Morning Block (2.5 Hours - High Focus)**:
   - Theory, Derivations, and NCERT Concept mapping.
2. **Afternoon Block (2.5 Hours - Problem Solving)**:
   - Numerical problems and Previous 5 Years' Questions (PYQs).
3. **Evening Block (1.5 Hours - Testing & Doubts)**:
   - Chapter quiz on Glorious Academy, error flashcard revision.

💡 **Rule**: Prioritize high-weightage chapters first and maintain a personal **Mistake Notebook** for immediate score improvement!`;
  }

  // --- DYNAMIC INTELLECTUAL FALLBACK ---
  return `### 🎯 Concept Breakdown: ${query}

**1. Core Definition & Key Principle**:
"${query}" is an essential concept in your syllabus. It governs the fundamental behavior, scientific laws, and practical problem-solving applications in this subject.

**2. Important Formulas & Equations**:
- Identify all given variables, standard units, and unknown targets.
- Verify dimensional consistency across all equations.
- Apply standard scientific laws that directly relate the knowns to the unknowns.

**3. Step-by-Step Solving Approach**:
1. **Identify the Core Law**: Pinpoint the governing theorem or formula.
2. **State Formula Explicitly**: Write the general equation clearly for step-marking credit.
3. **Substitute & Calculate**: Methodically insert values with appropriate units.
4. **Final Result**: Highlight your final answer with proper SI units.

**4. Pro Exam Tip for Scoring Full Marks**:
- Review relevant PDF notes and practice with the timed chapter quizzes available in Glorious Academy!`;
}
