import React from "react";
import { PlayCircle, FileText, ClipboardCheck, BarChart3 } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import Stat from "../../components/common/Stat";

export function Progress() {
  const metrics = [["Mathematics", 72], ["Physics", 44], ["Economics", 20], ["English", 88]];
  return (
    <div>
      <PageTitle title="Student Progress" subtitle="Track lectures, PDFs, quizzes and subject-wise progress."/>
      <div className="stats-grid">
        <Stat label="Lectures Watched" value="38" icon={PlayCircle}/>
        <Stat label="PDFs Viewed" value="24" icon={FileText}/>
        <Stat label="Quizzes Attempted" value="17" icon={ClipboardCheck}/>
        <Stat label="Average Score" value="88%" icon={BarChart3}/>
      </div>
      <div className="panel">
        <div className="panel-head"><h3>Course Progress</h3></div>
        {metrics.map(([x,v]) => (
          <div className="progress-row" key={x}>
            <div><b>{x}</b><span>{v}%</span></div>
            <div className="progress large"><i style={{width:`${v}%`}}/></div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default Progress;
