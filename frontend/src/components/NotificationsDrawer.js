import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import { toast } from 'react-toastify';
import './NotificationsDrawer.css';

const NotificationsDrawer = ({ show, onClose, onNotificationUpdate, filter, showDismiss = true, onNotificationClick }) => {
  const [notifications, setNotifications] = useState([]);
  const [dismissedIds, setDismissedIds] = useState(() => {
    const saved = localStorage.getItem('dismissed_notifications');
    return saved ? JSON.parse(saved) : [];
  });

  const fetchNotifications = async () => {
    try {
      const response = await API.get('notifications/');
      let data = response.data;
      
      // Apply contextual filtering
      if (filter === 'food') {
        data = data.filter(n => n.notification_type?.startsWith('FOOD') || n.notification_type === 'WELCOME');
      } else if (filter === 'oil') {
        data = data.filter(n => n.notification_type?.startsWith('OIL') || n.notification_type === 'WELCOME');
      }

      // Filter out dismissed notifications (local only)
      data = data.filter(n => !dismissedIds.includes(n.id));

      // Limit to 5 notifications
      data = data.slice(0, 5);
      
      setNotifications(data);
    } catch (err) {
      toast.error('Failed to load notifications');
    }
  };

  useEffect(() => {
    if (show) {
      fetchNotifications();
    }
  }, [show, filter, dismissedIds]);

  const handleDismiss = (id) => {
    const newDismissed = [...dismissedIds, id];
    setDismissedIds(newDismissed);
    localStorage.setItem('dismissed_notifications', JSON.stringify(newDismissed));
  };

  const handleMarkAsRead = async (id) => {
    try {
      await API.post(`notifications/${id}/read/`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
      if (onNotificationUpdate) onNotificationUpdate();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      await API.delete(`notifications/${id}/`);
      setNotifications(notifications.filter(n => n.id !== id));
      if (onNotificationUpdate) onNotificationUpdate();
    } catch (err) {
      console.error(err);
    }
  };

  const getNotificationConfig = (type) => {
    switch (type) {
      case 'WELCOME': return { title: 'Welcome!', icon: '🎉', color: '#8b5cf6' };
      case 'FOOD_DONATED': return { title: 'New Food Donation', icon: '🍲', color: '#10b981' };
      case 'FOOD_ACCEPTED': return { title: 'Donation Accepted', icon: '✅', color: '#3b82f6' };
      case 'FOOD_DELIVERED': return { title: 'Donation Delivered', icon: '🚚', color: '#10b981' };
      case 'OIL_REQUESTED': return { title: 'New Oil Request', icon: '🛢️', color: '#f59e0b' };
      case 'OIL_OFFER': return { title: 'New Price Offer', icon: '💰', color: '#8b5cf6' };
      case 'OIL_CONFIRMED': return { title: 'Deal Confirmed', icon: '🤝', color: '#3b82f6' };
      case 'OIL_COMPLETED': return { title: 'Request Completed', icon: '✨', color: '#10b981' };
      default: return { title: 'System Notification', icon: '🔔', color: '#6b7280' };
    }
  };

  if (!show) return null;

  return (
    <div className="notification-drawer" onClick={onClose}>
      <div className="notification-drawer-content" onClick={e => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="header-icon-container">
              <span style={{ fontSize: '1.2rem' }}>🔔</span>
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Notifications</h3>
              <p style={{ margin: 0, fontSize: '0.75rem', opacity: 0.6 }}>Stay updated with your activities</p>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>✖️</button>
        </div>
        {notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔕</div>
            <p>No notifications yet.</p>
            <span style={{ fontSize: '0.8rem', opacity: 0.5 }}>Check back later for updates</span>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map(n => {
              const config = getNotificationConfig(n.notification_type);
              return (
                <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => onNotificationClick && onNotificationClick(n)}>
                  <div className="notif-content-wrapper">
                    <div className="notif-icon-side" style={{ backgroundColor: `${config.color}20`, color: config.color }}>
                      {config.icon}
                    </div>
                    <div className="notif-main-side">
                      <div className="notif-header-row">
                        <h4 className="notif-title">{n.title || config.title}</h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className="notif-time-small">
                            {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {showDismiss && (
                            <button className="dismiss-btn" onClick={() => handleDismiss(n.id)} title="Dismiss">
                              ✖
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="notif-message">{n.message}</p>
                      <div className="notif-footer-row">
                        <span className="notif-date-label">
                          {new Date(n.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                        </span>
                        {!n.is_read && (
                          <button className="text-mark-read" onClick={() => handleMarkAsRead(n.id)}>
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                    {!n.is_read && <div className="unread-pulse"></div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsDrawer;
