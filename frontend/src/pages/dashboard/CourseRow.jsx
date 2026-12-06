import React from "react";
import { BookOpen } from "lucide-react";
import { getTeacherName } from "../../utils/courseHelpers";

export function CourseRow({c}) {
  const teacher = getTeacherName(c.teacher);
  const color = c.color || "blue";
  const lessons = c.lessons || 12;
  const progress = c.progress ?? 0;
  return (
    <div className="course-row">
      <div className={`course-thumb ${color}`}><BookOpen/></div>
      <div className="flex-1">
        <b>{c.title}</b>
        <small>{teacher} · {lessons} lessons</small>
        <div className="progress"><i style={{width:`${progress}%`}}/></div>
      </div>
      <strong>{progress}%</strong>
    </div>
  );
}
export default CourseRow;
