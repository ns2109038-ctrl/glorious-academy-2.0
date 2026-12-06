import { LayoutDashboard, BookOpen, PlayCircle, FileText, ClipboardCheck, Radio, Bell, UserCircle, CreditCard, BarChart3, Sparkles } from "lucide-react";

export const navGroups = [
  { title: "Learning", items: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["courses", "Courses", BookOpen],
    ["recorded", "Recorded Classes", PlayCircle],
    ["pdfs", "PDF & Notes", FileText],
    ["quizzes", "Quizzes", ClipboardCheck],
    ["live", "Live Classes", Radio],
    ["ai", "Gemini AI Chat", Sparkles]
  ]},
  { title: "Account", items: [
    ["notifications", "Notifications", Bell],
    ["profile", "Student Profile", UserCircle],
    ["subscription", "Subscription", CreditCard],
    ["progress", "Progress", BarChart3]
  ]}
];
