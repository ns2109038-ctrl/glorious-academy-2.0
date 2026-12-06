import React, { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { PlayCircle, Users, Video, Plus, IndianRupee, Upload } from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import Stat from "../../components/common/Stat";
import CreateClassModal from "../../components/modals/CreateClassModal";
import Management from "../admin/Management";
import ManagementDialog from "../../components/modals/ManagementDialog";

export function TeacherPanel() {
  const { liveList, setLiveList, showToast } = useOutletContext();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeItem, setActiveItem] = useState(null);

  const handleCreateClass = (newClass) => {
    const updated = [newClass, ...liveList];
    setLiveList(updated);
    try {
      localStorage.setItem("ga_live_classes", JSON.stringify(updated));
    } catch {}
    showToast(`Live Class "${newClass.title}" ${newClass.isLiveNow ? "is now broadcasting" : "scheduled successfully"}!`);
    setShowCreateModal(false);
  };

  return (
    <div>
      <PageTitle
        title="Teacher / Faculty Panel"
        subtitle="Create classes, upload content, manage students and track performance."
        action={<button className="btn primary" onClick={() => setShowCreateModal(true)}><Plus size={16}/> Create Class</button>}
      />
      <div className="stats-grid">
        <Stat label="My Students" value="1,284" icon={Users}/>
        <Stat label="Total Classes" value={String(liveList.length + 80)} icon={Video}/>
        <Stat label="Uploaded Videos" value="142" icon={PlayCircle}/>
        <Stat label="Course Revenue" value="₹2.8L" icon={IndianRupee}/>
      </div>
      <div className="admin-grid">
        <Management
          title="Course Management"
          items={["Create/edit course", "Subject/chapter management", "Upload PDFs", "Upload recorded videos"]}
          onSelect={item => setActiveItem(item)}
        />
        <Management
          title="Class Management"
          items={["Create/schedule live class", "Live video", "Class comments", "Recording after class"]}
          onSelect={item => item.includes("schedule") ? setShowCreateModal(true) : setActiveItem(item)}
        />
        <Management
          title="Assessment"
          items={["Create quiz/questions", "Set timer & marks", "View results", "Student performance"]}
          onSelect={item => setActiveItem(item)}
        />
      </div>

      {showCreateModal && (
        <CreateClassModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateClass}
        />
      )}

      {activeItem && (
        <ManagementDialog
          title={activeItem}
          onClose={() => setActiveItem(null)}
          showToast={showToast}
        />
      )}
    </div>
  );
}
export default TeacherPanel;
