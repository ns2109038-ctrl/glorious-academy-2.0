export const getTeacherName = (t) => {
  if (!t) return "Faculty Instructor";
  if (typeof t === "object") return t.name || "Faculty Instructor";
  return String(t);
};

export const normalizeCourse = (c, index = 0) => {
  const colors = ["violet", "blue", "orange", "green", "pink", "cyan"];
  const teacher = getTeacherName(c.teacher);
  const lectureCount = c.chapters?.reduce((acc, ch) => acc + (ch.lectures?.length || 0), 0);
  const lessons = c.lessons || (lectureCount > 0 ? lectureCount : 24);
  let customPrices = {};
  try {
    customPrices = JSON.parse(localStorage.getItem("ga_course_prices") || "{}");
  } catch {}
  const resolvedPrice = customPrices[c.id] !== undefined ? Number(customPrices[c.id]) : Number(c.price ?? 0);
  return {
    ...c,
    teacher,
    color: c.color || colors[index % colors.length],
    lessons,
    price: Number.isFinite(resolvedPrice) ? Math.max(0, resolvedPrice) : 0,
    progress: c.progress ?? 60,
    rating: c.rating || "4.8",
    board: c.board || "CBSE"
  };
};

export function getVideoEmbed(url) {
  if (!url || typeof url !== "string") return { type: "none" };
  const trimmed = url.trim();

  // Blob URL or Data URL (from local file upload or live class auto-recording)
  if (trimmed.startsWith("blob:") || trimmed.startsWith("data:video/") || trimmed.startsWith("data:audio/")) {
    return { type: "direct", url: trimmed };
  }

  // YouTube (watch, youtu.be, embed, shorts)
  const ytMatch = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return {
      type: "youtube",
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`
    };
  }

  // Google Drive (https://drive.google.com/file/d/FILE_ID/view...)
  const gdriveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gdriveMatch && gdriveMatch[1]) {
    return {
      type: "gdrive",
      embedUrl: `https://drive.google.com/file/d/${gdriveMatch[1]}/preview`
    };
  }

  // Vimeo (https://vimeo.com/VIDEO_ID)
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)/);
  if (vimeoMatch && vimeoMatch[3]) {
    return {
      type: "vimeo",
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[3]}?autoplay=1`
    };
  }

  // Direct video file (.mp4, .webm, .ogg, .mov)
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)) {
    return {
      type: "direct",
      url: trimmed
    };
  }

  // General web URL
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      type: "iframe",
      embedUrl: trimmed
    };
  }

  return { type: "none" };
}

export function getCourseChapters(course) {
  try {
    const saved = JSON.parse(localStorage.getItem(`ga_lectures_${course.id}`)) || null;
    if (saved && Array.isArray(saved) && saved.length > 0) return saved;
  } catch {}

  const title = (course.title || "").toLowerCase();
  const subject = (course.subject || "").toLowerCase();

  if (title.includes("english") || subject.includes("english") || title.includes("spoken")) {
    return [
      { id: 101, title: "Lesson 1: Essential Daily Greetings, Self-Introduction & Pronunciation", duration: "32 min", status: "Available", videoUrl: "https://www.youtube.com/watch?v=juKd26qkNAw" },
      { id: 102, title: "Lesson 2: Sentence Framing Hacks & Thinking in English", duration: "40 min", status: "Available", videoUrl: "https://www.youtube.com/watch?v=7uKj4GzWqC8" },
      { id: 103, title: "Lesson 3: 50 Common English Mistakes & Vocabulary Secrets", duration: "38 min", status: "Available", videoUrl: "" },
      { id: 104, title: "Lesson 4: Fluent Conversation Practice & Overcoming Hesitation", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 105, title: "Lesson 5: Professional Speaking, Job Interviews & Workplace English", duration: "50 min", status: "Available", videoUrl: "" }
    ];
  } else if (title.includes("physics") || subject.includes("physics")) {
    return [
      { id: 201, title: "Chapter 1: Electric Charges & Fields - Conceptual Foundations", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 202, title: "Chapter 2: Electrostatic Potential & Capacitance Formulas", duration: "50 min", status: "Available", videoUrl: "" },
      { id: 203, title: "Chapter 3: Current Electricity, Kirchhoff's Laws & Numericals", duration: "55 min", status: "Available", videoUrl: "" },
      { id: 204, title: "Chapter 4: Moving Charges & Magnetism - PYQ Discussion", duration: "40 min", status: "Available", videoUrl: "" }
    ];
  } else if (title.includes("math") || subject.includes("math")) {
    return [
      { id: 301, title: "Chapter 1: Relations & Functions - Types & Key Theorems", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 302, title: "Chapter 2: Matrices & Determinants - Step-by-Step Shortcuts", duration: "48 min", status: "Available", videoUrl: "" },
      { id: 303, title: "Chapter 3: Continuity & Differentiability Problem Solving", duration: "52 min", status: "Available", videoUrl: "" },
      { id: 304, title: "Chapter 4: Integrals & Area Under Curves Masterclass", duration: "60 min", status: "Available", videoUrl: "" }
    ];
  } else if (title.includes("economic") || subject.includes("economic")) {
    return [
      { id: 401, title: "Chapter 1: National Income Accounting & Important Formulas", duration: "40 min", status: "Available", videoUrl: "" },
      { id: 402, title: "Chapter 2: Money, Banking & RBI Monetary Policy", duration: "45 min", status: "Available", videoUrl: "" },
      { id: 403, title: "Chapter 3: Government Budget & Fiscal Policy Analysis", duration: "42 min", status: "Available", videoUrl: "" },
      { id: 404, title: "Chapter 4: Foreign Exchange Rate & Balance of Payments", duration: "50 min", status: "Available", videoUrl: "" }
    ];
  }

  return [
    { id: 501, title: `Lesson 1: Introduction to ${course.title} & Core Concepts`, duration: "35 min", status: "Available", videoUrl: "" },
    { id: 502, title: `Lesson 2: Detailed Principles & Step-by-Step Problem Solving`, duration: "45 min", status: "Available", videoUrl: "" },
    { id: 303, title: `Lesson 3: Advanced Applications & Examination Questions`, duration: "50 min", status: "Available", videoUrl: "" },
    { id: 504, title: `Lesson 4: Final Summary, Q&A and Revision Notes`, duration: "40 min", status: "Available", videoUrl: "" }
  ];
}
