import React, { useState, useMemo } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  FileText,
  ClipboardCheck,
  Bell,
  CreditCard,
  Video,
  Plus,
  Trash2,
  CheckCheck,
  Megaphone
} from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import SendAnnouncementModal from "../../components/modals/SendAnnouncementModal";

export function Notifications() {
  const { notifications, setNotifications, showToast } = useOutletContext();
  const [filter, setFilter] = useState("all");
  const [showSendModal, setShowSendModal] = useState(false);

  const getNotificationMeta = (item) => {
    const title = (item.title || "").toLowerCase();
    const cat = item.category || "";
    if (cat === "live" || title.includes("live") || title.includes("class")) {
      return {
        category: "live",
        badge: "Live Class",
        icon: Video,
        link: item.link || "/live",
        linkText: "Join / View Class →"
      };
    }
    if (cat === "notes" || title.includes("pdf") || title.includes("note")) {
      return {
        category: "notes",
        badge: "PDF Notes",
        icon: FileText,
        link: item.link || "/notes",
        linkText: "Open PDF Notes →"
      };
    }
    if (cat === "quiz" || title.includes("quiz") || title.includes("test")) {
      return {
        category: "quiz",
        badge: "Quiz & Test",
        icon: ClipboardCheck,
        link: item.link || "/quizzes",
        linkText: "Take / View Quiz →"
      };
    }
    if (cat === "payment" || title.includes("payment") || title.includes("subscription")) {
      return {
        category: "payment",
        badge: "Subscription",
        icon: CreditCard,
        link: item.link || "/subscription",
        linkText: "View Subscription →"
      };
    }
    return {
      category: "general",
      badge: "Announcement",
      icon: Megaphone,
      link: item.link || "/dashboard",
      linkText: "View Details →"
    };
  };

  const markRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, unread: false } : n);
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("Notification marked as read.");
  };

  const toggleRead = (id) => {
    const updated = notifications.map(n => n.id === id ? { ...n, unread: !n.unread } : n);
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
  };

  const deleteNotif = (id) => {
    const updated = notifications.filter(n => n.id !== id);
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("Notification removed.", "info");
  };

  const markAllRead = () => {
    const updated = notifications.map(n => ({ ...n, unread: false }));
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast("All notifications marked as read.");
  };

  const clearAllNotifs = () => {
    setNotifications([]);
    try { localStorage.setItem("ga_notifications", JSON.stringify([])); } catch {}
    showToast("All notifications cleared.", "info");
  };

  const handleSendNotification = (newNotif) => {
    const updated = [newNotif, ...notifications];
    setNotifications(updated);
    try { localStorage.setItem("ga_notifications", JSON.stringify(updated)); } catch {}
    showToast(`Broadcast sent: "${newNotif.title}"`, "success");
    setShowSendModal(false);
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter(n => {
      const meta = getNotificationMeta(n);
      if (filter === "unread") return n.unread;
      if (filter === "live") return meta.category === "live";
      if (filter === "notes") return meta.category === "notes";
      if (filter === "quiz") return meta.category === "quiz";
      if (filter === "payment") return meta.category === "payment";
      if (filter === "general") return meta.category === "general";
      return true;
    });
  }, [notifications, filter]);

  const unreadCount = notifications.filter(n => n.unread).length;

  const filterTabs = [
    { id: "all", label: `All (${notifications.length})` },
    { id: "unread", label: `Unread (${unreadCount})` },
    { id: "live", label: "Live Classes", icon: Video },
    { id: "notes", label: "Notes & PDFs", icon: FileText },
    { id: "quiz", label: "Quizzes", icon: ClipboardCheck },
    { id: "payment", label: "Subscriptions", icon: CreditCard },
    { id: "general", label: "Announcements", icon: Megaphone }
  ];

  return (
    <div>
      <PageTitle
        title="Notifications & Announcements"
        subtitle="Live class updates, new notes, quiz results, and platform announcements."
        action={
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
            <button className="btn primary" onClick={() => setShowSendModal(true)}>
              <Plus size={16}/> <span>Broadcast Announcement</span>
            </button>
            {unreadCount > 0 && (
              <button className="btn secondary" onClick={markAllRead}>
                <CheckCheck size={16}/> <span>Mark all read ({unreadCount})</span>
              </button>
            )}
            {notifications.length > 0 && (
              <button className="btn secondary" onClick={clearAllNotifs} title="Clear all notifications">
                Clear all
              </button>
            )}
          </div>
        }
      />

      {/* Filter Tabs */}
      <div className="notif-tab-row">
        {filterTabs.map(t => {
          const TabIcon = t.icon;
          return (
            <button
              key={t.id}
              className={`chip ${filter === t.id ? "active" : ""}`}
              onClick={() => setFilter(t.id)}
            >
              {TabIcon && <TabIcon size={14}/>}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {filteredNotifications.length === 0 ? (
        <div className="panel notif-empty">
          <Bell size={42} color="var(--purple)" style={{ margin: "0 auto 12px", opacity: 0.7 }}/>
          <h3>No Notifications Here</h3>
          <p>
            {filter === "unread" ? "You have caught up on all alerts!" : "No notifications match this category filter."}
          </p>
        </div>
      ) : (
        <div className="notif-list">
          {filteredNotifications.map((x, i) => {
            const meta = getNotificationMeta(x);
            const Icon = meta.icon;
            const itemId = x.id || i;
            return (
              <div
                className={`notif-card ${x.unread ? "unread" : ""}`}
                key={itemId}
                onClick={() => {
                  if (x.unread) markRead(itemId);
                }}
              >
                <div className={`notif-cat-icon ${meta.category}`}>
                  <Icon size={20}/>
                </div>

                <div className="notif-content">
                  <div className="notif-meta-row">
                    <span className={`notif-category-pill ${meta.category}`}>
                      {meta.badge}
                    </span>
                    <span className="notif-time">{x.time}</span>
                    {x.unread && (
                      <span className="notif-unread-dot" title="Unread"/>
                    )}
                  </div>
                  <p className="notif-title">{x.title}</p>
                </div>

                <div className="notif-right-actions" onClick={e => e.stopPropagation()}>
                  <Link
                    to={meta.link}
                    onClick={() => { if (x.unread) markRead(itemId); }}
                    className="btn small primary"
                  >
                    {meta.linkText}
                  </Link>
                  <button
                    className="bubble-action-btn"
                    onClick={() => toggleRead(itemId)}
                    title={x.unread ? "Mark as read" : "Mark as unread"}
                  >
                    {x.unread ? "Mark read" : "Mark unread"}
                  </button>
                  <button
                    className="icon-btn notif-delete-btn"
                    onClick={() => deleteNotif(itemId)}
                    title="Delete notification"
                  >
                    <Trash2 size={15}/>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showSendModal && (
        <SendAnnouncementModal
          onClose={() => setShowSendModal(false)}
          onSend={handleSendNotification}
        />
      )}
    </div>
  );
}
export default Notifications;
