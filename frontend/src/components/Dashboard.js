import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import API from '../api';
import { toast } from 'react-toastify';
import NotificationsDrawer from './NotificationsDrawer';
import logo from '../assets/logo.png';


// --- Modern Components for Modals ---
const ModernInput = ({ label, name, type = 'text', placeholder, value, onChange, required = true, ...rest }) => (
  <div className="form-group-modern">
    {label && <label className="label-modern">{label}</label>}
    <input
      type={type}
      name={name}
      className="input-modern"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      required={required}
      {...rest}
    />
  </div>
);

const StatCard = ({ label, value, icon }) => (
  <div className="stat-card-modern animate-slide-up">
    <span className="stat-label">{label}</span>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span className="stat-value">{value}</span>
      <span style={{ fontSize: '2rem', opacity: 0.2 }}>{icon}</span>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  const isFoodDashboard = location.pathname.includes('/food');
  const isOilDashboard = location.pathname.includes('/oil');
  const isGeneralDashboard = !isFoodDashboard && !isOilDashboard;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFoodForm, setShowFoodForm] = useState(false);
  const [showOilForm, setShowOilForm] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [timesheetData, setTimesheetData] = useState({ timesheet: [], summary: {} });
  
  // Form States
  const [foodFormData, setFoodFormData] = useState({
    item_name: '', food_type: '', preparation_time: '', expiry_time: '', pickup_address: '', contact_number: '', latitude: null, longitude: null
  });
  const [oilFormData, setOilFormData] = useState({
    oil_type: '', quantity: '', condition: '', pickup_address: '', pickup_time: '', expected_price: '', latitude: null, longitude: null
  });

  const [reviewData, setReviewData] = useState({ rating: 5, comments: '' });
  const [foodSuccessData, setFoodSuccessData] = useState(null);
  const [editingDonationId, setEditingDonationId] = useState(null);
  const [editingOilRequestId, setEditingOilRequestId] = useState(null);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const [activeAddressField, setActiveAddressField] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ show: false, type: '', data: null, onConfirm: null });
  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileFormData, setProfileFormData] = useState({});

  useEffect(() => {
    const query = activeAddressField === 'oil_pickup' ? oilFormData.pickup_address?.trim() :
                 activeAddressField === 'food_pickup' ? foodFormData.pickup_address?.trim() : '';

    if (!query || query.length < 3) {
      setAddressSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
          headers: {
            'Accept': 'application/json'
          }
        });
        if (!response.ok) return;
        const results = await response.json();
        setAddressSuggestions(results.map(item => ({
          id: item.place_id,
          label: item.display_name,
          subtitle: item.type,
          lat: item.lat,
          lon: item.lon
        })));
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Address autocomplete error:', error);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [oilFormData.pickup_address, foodFormData.pickup_address, activeAddressField]);

  const handleGetCurrentLocation = (type) => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    toast.info("Fetching live location...");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          const address = data.display_name;

          if (type === 'food') {
            setFoodFormData(prev => ({ ...prev, pickup_address: address, latitude, longitude }));
          } else {
            setOilFormData(prev => ({ ...prev, pickup_address: address, latitude, longitude }));
          }
          toast.success("Location fetched successfully!");
        } catch (err) {
          toast.error("Failed to fetch address from coordinates.");
        }
      },
      (error) => {
        toast.error("Failed to get your location. Please check permissions.");
      }
    );
  };

  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await API.get('dashboard/');
      setData(res.data);
      const notifRes = await API.get('notifications/');
      setNotifications(notifRes.data);
      const timeRes = await API.get('timesheet/');
      setTimesheetData(timeRes.data);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate('/auth?mode=login');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const userRole = data?.role?.toLowerCase() || 'hotel';
  const displayName = data?.display_name || 'User';
  const profile = data?.profile || {};

  const getNavItems = () => {
    const baseItems = [
      { id: 'overview', label: 'Overview', icon: '📊' },
      { id: 'timesheet', label: 'Timesheet', icon: '📅' }
    ];
    let roleItems = [];
    if (userRole === 'hotel' || userRole === 'donor') {
      roleItems = [
        ...baseItems,
        { id: 'food_alerts', label: 'Food Alerts', icon: '🍲' },
        { id: 'oil_requests', label: 'Oil Requests', icon: '🛢️' },
      ];
    } else if (userRole === 'oil_listing') {
      roleItems = [
        ...baseItems,
        { id: 'oil_requests', label: 'Oil Requests', icon: '🛢️' },
      ];
    } else if (userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank') {
      roleItems = [
        ...baseItems,
        { id: 'available_food', label: 'Available Food', icon: '🍱' },
        { id: 'my_pickups', label: 'My Pickups', icon: '🚚' },
      ];
    } else if (userRole === 'industry' || userRole === 'oil_industry') {
      roleItems = [
        ...baseItems,
        { id: 'incoming_oil', label: 'Oil Requests', icon: '🛢️' },
        { id: 'my_deals', label: 'My Deals', icon: '🤝' },
      ];
    } else {
      roleItems = baseItems;
    }
    
    return [
        ...roleItems,
        { id: 'notifications', label: 'Notifications', icon: '🔔' },
        { id: 'profile', label: 'Profile', icon: '👤' },
    ];
  };

  const navItems = getNavItems();

  useEffect(() => {
    const currentTab = location.pathname.replace(/^\/dashboard\/?/, '') || 'overview';
    const normalizedTab = currentTab === '' ? 'overview' : currentTab;
    const validTab = navItems?.find(item => item.id === normalizedTab) ? normalizedTab : 'overview';
    setActiveTab(validTab);
  }, [location.pathname, navItems]);

  if (loading) return <div className="auth-page"><div className="loader"></div></div>;

  const handleFoodSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingDonationId) {
        await API.put(`donations/${editingDonationId}/`, foodFormData);
        toast.success("Food Alert Updated!");
        setShowFoodForm(false);
        setEditingDonationId(null);
        setFoodFormData({ item_name: '', food_type: '', preparation_time: '', expiry_time: '', pickup_address: '', contact_number: '' });
      } else {
        await API.post('donations/', foodFormData);
        setFoodSuccessData({ ...foodFormData });
      }
      fetchDashboardData();
    } catch (err) {
      toast.error(editingDonationId ? "Failed to update alert." : "Failed to send food alert.");
    }
  };

  const handleEditFoodAlert = (donation) => {
    setFoodFormData({
      item_name: donation.item_name || '',
      food_type: donation.food_type || '',
      preparation_time: donation.preparation_time || '',
      expiry_time: donation.expiry_time || '',
      pickup_address: donation.pickup_address || '',
      contact_number: donation.contact_number || ''
    });
    setEditingDonationId(donation.id);
    setShowFoodForm(true);
  };

  const handleDeleteFoodAlert = async (id) => {
    const donation = data?.donations?.find(d => d.id === id);
    setConfirmModal({
      show: true,
      type: 'delete',
      data: donation,
      onConfirm: async () => {
        try {
          await API.delete(`donations/${id}/`);
          toast.success("Alert Deleted!");
          fetchDashboardData();
        } catch (err) {
          toast.error("Failed to delete alert.");
        }
        setConfirmModal({ show: false, type: '', data: null, onConfirm: null });
      }
    });
  };

  const handleOilSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingOilRequestId) {
        await API.put(`oil-requests/${editingOilRequestId}/`, oilFormData);
        toast.success("Oil Request Updated!");
        setShowOilForm(false);
        setEditingOilRequestId(null);
        setOilFormData({ oil_type: '', quantity: '', condition: '', pickup_address: '', pickup_time: '', expected_price: '' });
      } else {
        await API.post('oil-requests/', oilFormData);
        toast.success("Oil Request Sent Successfully!");
        setShowOilForm(false);
        setOilFormData({ oil_type: '', quantity: '', condition: '', pickup_address: '', pickup_time: '', expected_price: '' });
      }
      fetchDashboardData();
    } catch (err) {
      toast.error(editingOilRequestId ? "Failed to update request." : "Failed to send oil request.");
    }
  };

  const handleEditOilRequest = (request) => {
    setOilFormData({
      oil_type: request.oil_type || '',
      quantity: request.quantity || '',
      condition: request.condition || '',
      pickup_address: request.pickup_address || '',
      pickup_time: request.pickup_time || '',
      expected_price: request.expected_price || '',
      latitude: request.latitude || null,
      longitude: request.longitude || null
    });
    setEditingOilRequestId(request.id);
    setShowOilForm(true);
  };

  const handleDeleteOilRequest = async (id) => {
    const request = data?.oil_requests?.find(r => r.id === id);
    setConfirmModal({
      show: true,
      type: 'delete_oil',
      data: request,
      onConfirm: async () => {
        try {
          await API.delete(`oil-requests/${id}/`);
          toast.success("Oil Request Deleted!");
          fetchDashboardData();
        } catch (err) {
          toast.error("Failed to delete request.");
        }
        setConfirmModal({ show: false, type: '', data: null, onConfirm: null });
      }
    });
  };

  const handleDonationAction = async (id, action) => {
    try {
      await API.post(`donations/${id}/action/`, { action });
      toast.success(`Donation ${action}ed!`);
      fetchDashboardData();
    } catch (err) {
      toast.error("Action failed.");
    }
  };

  const handleAcceptOilRequest = async (requestId, expectedPrice) => {
    try {
      await API.post(`oil-requests/${requestId}/offer/`, { price_offer: expectedPrice || 0 });
      toast.success("Request Accepted! Hotel notified.");
      fetchDashboardData();
    } catch (err) {
      toast.error("Failed to accept request.");
    }
  };



  const handleConfirmDeal = async (requestId, offerId) => {
    try {
      await API.post(`oil-requests/${requestId}/action/`, { action: 'confirm', offer_id: offerId });
      toast.success("Deal Confirmed!");
      fetchDashboardData();
    } catch (err) {
      toast.error("Confirmation failed.");
    }
  };

  const handleReviewSubmit = async (donationId) => {
    try {
      await API.post(`donations/${donationId}/review/`, reviewData);
      toast.success("Review Submitted!");
      fetchDashboardData();
    } catch (err) {
      toast.error("Review failed.");
    }
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(rating);
  };

  const handleMarkAsRead = async (id) => {
    try {
      await API.post(`notifications/${id}/read/`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleProfileEdit = () => {
    setProfileFormData({
      hotel_name: profile.hotel_name || '',
      org_name: profile.org_name || '',
      industry_name: profile.industry_name || '',
      owner_name: profile.owner_name || '',
      contact_person: profile.contact_person || '',
      full_name: profile.full_name || '',
      phone_number: profile.phone_number || '',
      address: profile.address || '',
      role: userRole
    });
    setIsEditingProfile(true);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await API.put('profile/update/', profileFormData);
      toast.success("Profile updated successfully!");
      setIsEditingProfile(false);
      fetchDashboardData();
    } catch (err) {
      toast.error("Failed to update profile.");
    }
  };



  const getNotificationFilter = () => {
    if (userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank') return 'food';
    if (userRole === 'industry' || userRole === 'oil_industry' || userRole === 'oil_listing') return 'oil';
    
    // For Hotel/Donor: check sub-dashboard
    if (isFoodDashboard) return 'food';
    if (isOilDashboard) return 'oil';
    
    return null; // All in general overview
  };

  const notificationFilter = getNotificationFilter();

  const getFilteredNotifications = () => {
    const filter = notificationFilter;
    if (filter === 'food') {
      return notifications.filter(n => n.notification_type?.startsWith('FOOD') || n.notification_type === 'WELCOME');
    } else if (filter === 'oil') {
      return notifications.filter(n => n.notification_type?.startsWith('OIL') || n.notification_type === 'WELCOME');
    }
    return notifications;
  };

  const filteredNotificationsForUI = getFilteredNotifications();
  const unreadCount = filteredNotificationsForUI.filter(n => !n.is_read).length;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar-modern">
        <div className="sidebar-header" style={{ height: '80px', display: 'flex', alignItems: 'center', padding: '0 16px', borderBottom: '1px solid rgba(255,255,255,0.05)', marginBottom: '16px' }}>
          <img src={logo} alt="FoodBridge Logo" style={{ height: '36px', objectFit: 'contain', cursor: 'pointer' }} onClick={() => navigate('/')} />
        </div>

        <nav className="sidebar-nav">
            {navItems.map(item => (
              <React.Fragment key={item.id}>
                {item.id === 'profile' && (
                  <div style={{ padding: '8px 16px', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    Notifications: {unreadCount}
                  </div>
                )}
                <div
                  className={`nav-item-modern ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(item.id);
                    navigate(item.id === 'overview' ? '/dashboard' : `/dashboard/${item.id}`);
                  }}
                >
                  <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                  {item.label}
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span style={{ marginLeft: 'auto', background: '#ef4444', color: 'white', borderRadius: '50%', padding: '2px 8px', fontSize: '0.8rem' }}>{unreadCount}</span>
                  )}
                </div>
              </React.Fragment>
            ))}
        </nav>
        <div style={{ marginTop: 'auto', padding: '0 16px' }}>
          <button 
            className="btn btn-outline" 
            style={{ width: '100%', borderColor: 'rgba(255,255,255,0.1)' }} 
            onClick={() => setConfirmModal({
              show: true,
              type: 'logout',
              data: null,
              onConfirm: () => {
                localStorage.clear();
                toast.info("You've been signed out. See you soon!");
                navigate('/');
              }
            })}
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-content">
        <header className="content-header">
          <div>
            <h1 className="content-title">Hello, {displayName}</h1>
            <p style={{ color: 'var(--text-secondary)' }}>
              {userRole === 'hotel' ? 'Manage your food donations and oil recycling.' 
               : userRole === 'oil_listing' ? 'Track your oil listings and incoming offers.'
               : 'Your professional dashboard.'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button 
              className="notification-bell-modern" 
              onClick={() => setShowNotificationsDrawer(true)} 
              title="Notifications"
              style={{ 
                position: 'relative',
                fontSize: '1.6rem', 
                background: 'rgba(255,255,255,0.05)', 
                border: '1px solid rgba(255,255,255,0.1)', 
                color: 'var(--text-primary)', 
                cursor: 'pointer',
                padding: '8px',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.3s ease'
              }}
            >
              🔔
              {unreadCount > 0 && (
                <span style={{ 
                  position: 'absolute', 
                  top: '-5px', 
                  right: '-5px', 
                  background: '#ef4444', 
                  color: 'white', 
                  borderRadius: '50%', 
                  width: '20px', 
                  height: '20px', 
                  fontSize: '0.7rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                }}>
                  {unreadCount}
                </span>
              )}
            </button>
            {(userRole === 'hotel') && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-primary" onClick={() => setShowFoodForm(true)}>+ Food Alert</button>
                <button className="btn btn-primary" style={{ backgroundColor: '#f39c12' }} onClick={() => setShowOilForm(true)}>+ Oil Request</button>
              </div>
            )}
            {userRole === 'oil_listing' && (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button className="btn btn-primary" style={{ backgroundColor: '#f39c12' }} onClick={() => setShowOilForm(true)}>+ New Oil Request</button>
              </div>
            )}
          </div>
        </header>

        <NotificationsDrawer 
          show={showNotificationsDrawer} 
          onClose={() => setShowNotificationsDrawer(false)} 
          onNotificationUpdate={fetchDashboardData}
          filter={notificationFilter}
          showDismiss={!isGeneralDashboard}
          onNotificationClick={(n) => {
            setShowNotificationsDrawer(false);
            setActiveTab('notifications');
            navigate('/dashboard/notifications');
          }}
        />

        {activeTab === 'overview' && data && (
          <div className="stats-grid-modern">
            {userRole === 'hotel' ? (
              <>
                <StatCard label="Total Donated" value={data.stats?.total_donations || 0} icon="🎁" />
                <StatCard label="Delivered" value={data.stats?.delivered || 0} icon="✅" />
                <StatCard label="Active Oil Req" value={data.stats?.active_oil || 0} icon="🛢️" />
              </>
            ) : userRole === 'oil_listing' ? (
              <>
                <StatCard label="Total Oil Listings" value={data.stats?.total_oil_requests || 0} icon="🛢️" />
                <StatCard label="Pending" value={data.stats?.active_oil || 0} icon="⏳" />
                <StatCard label="Confirmed Deals" value={data.stats?.confirmed_deals || 0} icon="🤝" />
              </>
            ) : (userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank') ? (
              <>
                <StatCard label="Available Alerts" value={data.stats?.available_near || 0} icon="🍱" />
                <StatCard label="Total Collected" value={data.stats?.total_collected || 0} icon="🚚" />
              </>
            ) : (
              <>
                <StatCard label="Pending Requests" value={data.stats?.pending_requests || 0} icon="⏳" />
                <StatCard label="Confirmed Deals" value={data.stats?.confirmed_deals || 0} icon="🤝" />
              </>
            )}
          </div>
        )}

        {/* HOTEL: Food Alerts Tab */}
        {activeTab === 'food_alerts' && (userRole === 'hotel') && (
          <div className="data-table-modern animate-slide-up">
            <div className="table-row-modern table-header-modern table-header-advanced" style={{ gridTemplateColumns: '2fr 1.5fr 1.5fr 1.2fr 1fr 1fr' }}>
              <div>ITEM NAME <span className="sort-icon">↕</span></div>
              <div>EXPIRY TIME <span className="sort-icon">↕</span></div>
              <div>PICKUP ADDRESS <span className="sort-icon">↕</span></div>
              <div>STATUS <span className="sort-icon">↕</span></div>
              <div>PARTNER NGO</div>
              <div>ACTION</div>
            </div>
            {data?.donations?.map(d => (
              <div key={d.id} className="table-row-modern" style={{ gridTemplateColumns: '2fr 1.5fr 1.5fr 1.2fr 1fr 1fr' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.2rem' }}>🍲</span>
                  <span style={{ fontWeight: 600 }}>{d.item_name}</span>
                </div>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{d.expiry_time ? new Date(d.expiry_time).toLocaleString('en-IN', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  <span>📍</span>
                  {d.pickup_address || 'N/A'}
                </div>
                <div><span className={`status-badge-modern status-${d.status.toLowerCase()}`}>{d.status}</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: 'var(--primary)', opacity: 0.8 }}>🏢</span>
                  {d.accepted_by_name || 'Searching...'}
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {d.status === 'PENDING' && (
                    <>
                      <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem', height: '32px' }} onClick={() => handleEditFoodAlert(d)}>Edit</button>
                      <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', height: '32px' }} onClick={() => handleDeleteFoodAlert(d.id)}>Remove</button>
                    </>
                  )}
                  {d.status !== 'PENDING' && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* HOTEL: Oil Requests Tab + OIL_LISTING: My Listings Tab */}
        {activeTab === 'oil_requests' && (userRole === 'hotel' || userRole === 'oil_listing') && (
          <div className="data-table-modern animate-slide-up">
            <div className="table-row-modern table-header-modern table-header-advanced" style={{ gridTemplateColumns: '1.8fr 1fr 1fr 1.2fr 2fr 1.2fr 1fr 1fr' }}>
              <div>OIL TYPE <span className="sort-icon">↕</span></div>
              <div>QUANTITY <span className="sort-icon">↕</span></div>
              <div>COST/L <span className="sort-icon">↕</span></div>
              <div>TOTAL VALUE <span className="sort-icon">↕</span></div>
              <div>PICKUP ADDRESS <span className="sort-icon">↕</span></div>
              <div>PICKUP TIME <span className="sort-icon">↕</span></div>
              <div>STATUS <span className="sort-icon">↕</span></div>
              <div>ACTION</div>
            </div>
            {(data?.oil_requests?.length === 0) && (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>🛢️</div>
                No oil requests yet.
              </div>
            )}
            {data?.oil_requests?.map(r => {
              const isGreen = r.oil_type?.toLowerCase().includes('vegetable') || r.oil_type?.toLowerCase().includes('green');
              const isYellow = r.oil_type?.toLowerCase().includes('refined') || r.oil_type?.toLowerCase().includes('yellow');
              const oilColorClass = isGreen ? 'green' : (isYellow ? 'yellow' : 'black');
              const subDesc = isGreen ? 'Vegetable Oil' : (isYellow ? 'Refined Oil' : 'Used Cooking Oil');
              
              const totalValue = r.quantity && r.expected_price ? r.quantity * r.expected_price : 0;

              return (
                <div key={r.id} style={{ borderBottom: '1px solid var(--table-row-border)' }}>
                  <div className="table-row-modern" style={{ gridTemplateColumns: '1.8fr 1fr 1fr 1.2fr 2fr 1.2fr 1fr 1fr', borderBottom: 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div className={`oil-type-icon ${oilColorClass}`}>💧</div>
                      <div>
                        <div className="oil-type-name" style={{ textTransform: 'capitalize' }}>{r.oil_type || 'Black'}</div>
                        <div className="oil-sub-desc">{subDesc}</div>
                      </div>
                    </div>
                    <div>
                      <div className="quantity-val">{r.quantity ? `${r.quantity}L` : '—'}</div>
                      <div className="trend-up">+5L this week</div>
                    </div>
                    <div className="price-val">{r.expected_price ? `₹${r.expected_price}/L` : '—'}</div>
                    <div className="total-val">{totalValue ? `₹${totalValue.toLocaleString()}` : '—'}</div>
                    <div>
                      <div className="detail-line1">
                        <span style={{ color: '#8b5cf6' }}>📍</span> 
                        {r.pickup_address?.split(',')[0] || r.pickup_address || '—'}
                      </div>
                      {r.pickup_address?.includes(',') && (
                        <div className="detail-line2">{r.pickup_address.split(',').slice(1).join(',').trim()}</div>
                      )}
                    </div>
                    <div>
                      <div className="detail-line1">
                        <span style={{ color: 'var(--text-secondary)' }}>🕒</span> Today
                      </div>
                      <div className="detail-line2">{r.pickup_time || '12:00 PM'}</div>
                    </div>
                    <div>
                      <span className={`badge-advanced badge-${r.status.toLowerCase()}`}>
                        {r.status === 'PENDING' ? '🕒 Pending' : '✓ Collected'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {r.status === 'PENDING' && (
                        <>
                          <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.8rem', height: '32px' }} onClick={() => handleEditOilRequest(r)}>Edit</button>
                          <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', height: '32px' }} onClick={() => handleDeleteOilRequest(r.id)}>Remove</button>
                        </>
                      )}
                      {r.status !== 'PENDING' && <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>}
                    </div>
                  </div>
                  {r.offers?.length > 0 && r.status === 'OFFER_RECEIVED' && (
                    <div style={{ padding: '0 24px 20px 80px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {r.offers.map(offer => (
                        <div key={offer.id} style={{ fontSize: '0.85rem', padding: '12px 20px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--table-row-border)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🏭</span>
                            <span><strong style={{ color: 'var(--primary)' }}>{offer.industry_name}</strong> accepted <strong style={{ fontSize: '1rem' }}>₹{offer.price_offer}/L</strong></span>
                          </div>
                          <button className="btn btn-primary" style={{ padding: '6px 16px', fontSize: '0.8rem', height: '32px' }} onClick={() => handleConfirmDeal(r.id, offer.id)}>Confirm Deal</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* NGO: Available Food */}
        {activeTab === 'available_food' && (
          <div className="data-table-modern animate-slide-up">
            <div className="table-row-modern table-header-modern" style={{ gridTemplateColumns: '1.5fr 2fr 1fr 2fr 1fr' }}>
              <div>Hotel Name</div>
              <div>Food Item</div>
              <div>Expiry</div>
              <div>Location</div>
              <div>Action</div>
            </div>
            {data?.available_food?.map(f => (
              <div key={f.id} className="table-row-modern" style={{ gridTemplateColumns: '1.5fr 2fr 1fr 2fr 1fr' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.1rem' }}>🏨</span>
                  {f.display_name}
                </div>
                <div>{f.item_name} <span style={{ opacity: 0.6, fontSize: '0.85rem' }}>({f.food_type})</span></div>
                <div style={{ color: '#ef4444', fontWeight: 600 }}>
                  <span style={{ marginRight: '4px' }}>⌛</span>
                  {f.expiry_time}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {f.pickup_address}
                  {f.latitude && f.longitude && (
                    <a 
                      href={`https://www.google.com/maps/dir/?api=1&destination=${f.latitude},${f.longitude}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                      style={{ padding: '4px 8px', fontSize: '0.7rem', height: '26px', border: '1px solid var(--primary)', color: 'var(--primary)' }}
                    >
                      📍 Navigate
                    </a>
                  )}
                </div>
                <button className="btn btn-gradient" style={{ padding: '6px 16px', fontSize: '0.8rem', height: '32px' }} onClick={() => handleDonationAction(f.id, 'accept')}>Accept</button>
              </div>
            ))}
          </div>
        )}

        {/* NGO: My Pickups */}
        {activeTab === 'my_pickups' && (
          <div className="data-table-modern animate-slide-up">
            <div className="table-row-modern table-header-modern" style={{ gridTemplateColumns: '1.5fr 1.2fr 1.5fr' }}>
              <div>Hotel</div>
              <div>Status</div>
              <div>Review</div>
            </div>
            {data?.my_pickups?.map(p => (
              <div key={p.id} className="table-row-modern" style={{ gridTemplateColumns: '1.5fr 1.2fr 1.5fr' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.1rem' }}>🏨</span>
                  {p.display_name}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
                  <span className={`status-badge-modern status-${p.status.toLowerCase()}`}>{p.status}</span>
                  {p.status === 'ACCEPTED' && (
                    <button className="btn btn-primary" style={{ height: '30px', fontSize: '0.75rem', padding: '0 12px' }} onClick={() => handleDonationAction(p.id, 'deliver')}>
                      Mark Delivered
                    </button>
                  )}
                </div>
                <div>
                  {p.status === 'DELIVERED' && !p.review && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <select 
                        onChange={(e) => setReviewData({...reviewData, rating: parseInt(e.target.value)})} 
                        style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '4px 8px' }}
                      >
                        <option value="5">5 ⭐</option>
                        <option value="4">4 ⭐</option>
                        <option value="3">3 ⭐</option>
                        <option value="2">2 ⭐</option>
                        <option value="1">1 ⭐</option>
                      </select>
                      <button className="btn btn-outline" style={{ padding: '4px 12px', fontSize: '0.8rem', height: '32px' }} onClick={() => handleReviewSubmit(p.id)}>Submit</button>
                    </div>
                  )}
                  {p.review && renderStars(p.review.rating)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === 'notifications' && (() => {
          const filteredNotifications = filteredNotificationsForUI;
          const filteredUnreadCount = unreadCount;

          const getNotifConfig = (type) => {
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

          return (
            <div className="profile-card-modern animate-slide-up" style={{ maxWidth: '850px', margin: '0 auto', padding: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div>
                  <h2 style={{ margin: 0 }}>Notifications</h2>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.9rem', opacity: 0.6 }}>Your recent activity and alerts</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  {filteredUnreadCount > 0 && (
                    <span className="badge-advanced badge-pending">{filteredUnreadCount} Unread</span>
                  )}
                </div>
              </div>

              {filteredNotifications.length === 0 ? (
                <div style={{ padding: '80px 20px', textAlign: 'center', opacity: 0.5 }}>
                  <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🔕</div>
                  <h3 style={{ margin: 0 }}>No notifications yet</h3>
                  <p style={{ marginTop: '8px', fontSize: '0.9rem' }}>When you send alerts or receive updates, they'll appear here.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {filteredNotifications.map(n => {
                    const config = getNotifConfig(n.notification_type);
                    return (
                      <div
                        key={n.id}
                        style={{
                          padding: '20px',
                          background: n.is_read ? 'rgba(255,255,255,0.02)' : 'rgba(139, 92, 246, 0.05)',
                          border: '1px solid',
                          borderColor: n.is_read ? 'var(--glass-border)' : 'rgba(139, 92, 246, 0.2)',
                          borderRadius: '20px',
                          display: 'flex',
                          gap: '20px',
                          transition: 'all 0.3s ease',
                          position: 'relative'
                        }}
                      >
                        {/* Icon */}
                        <div style={{
                          width: '54px', height: '54px', minWidth: '54px',
                          borderRadius: '16px',
                          background: `${config.color}18`,
                          color: config.color,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '1.6rem'
                        }}>
                          {config.icon}
                        </div>

                        {/* Content */}
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                            <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                              {n.title || config.title}
                            </h4>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: '12px' }}>
                              {new Date(n.created_at).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                            {n.message}
                          </p>
                          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: config.color, letterSpacing: '0.06em' }}>
                              {n.notification_type?.replace(/_/g, ' ') || 'System'}
                            </span>
                            {!n.is_read && (
                              <button
                                className="btn btn-outline"
                                style={{ padding: '4px 12px', fontSize: '0.75rem', height: '28px' }}
                                onClick={() => handleMarkAsRead(n.id)}
                              >
                                Mark as Read
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Unread dot */}
                        {!n.is_read && (
                          <div style={{
                            position: 'absolute', top: '12px', right: '12px',
                            width: '8px', height: '8px', borderRadius: '50%',
                            background: 'var(--primary)', boxShadow: '0 0 10px var(--primary)'
                          }} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* TIMESHEET */}
        {activeTab === 'timesheet' && (
          <div className="animate-slide-up">
            <div className="stats-grid-modern" style={{ marginBottom: '24px' }}>
              {(isFoodDashboard || isGeneralDashboard) && (
                <StatCard label="Total Food Donated" value={`${timesheetData.summary?.total_food_year || 0} Kg`} icon="🍲" />
              )}
              {(isOilDashboard || isGeneralDashboard) && (
                <>
                  <StatCard label="Total Oil Collected" value={`${timesheetData.summary?.total_oil_year || 0} L`} icon="🛢️" />
                  <StatCard label="Total Revenue Generated" value={`₹${(timesheetData.summary?.total_revenue_year || 0).toLocaleString()}`} icon="💰" />
                </>
              )}
            </div>

            <div className="data-table-modern">
              <div className="table-row-modern table-header-modern" style={{ gridTemplateColumns: `1.5fr ${isFoodDashboard || isGeneralDashboard ? '1.5fr' : ''} ${isOilDashboard || isGeneralDashboard ? '1.5fr 1.5fr' : ''}` }}>
                <div>Date</div>
                {(isFoodDashboard || isGeneralDashboard) && <div>Food Donated (Kg)</div>}
                {(isOilDashboard || isGeneralDashboard) && (
                  <>
                    <div>Oil Collected (Liters)</div>
                    <div>Revenue (₹)</div>
                  </>
                )}
              </div>
              {(!timesheetData.timesheet || timesheetData.timesheet.length === 0) ? (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No timesheet data available.
                </div>
              ) : (
                timesheetData.timesheet.map((row, idx) => (
                  <div key={idx} className="table-row-modern" style={{ gridTemplateColumns: `1.5fr ${isFoodDashboard || isGeneralDashboard ? '1.5fr' : ''} ${isOilDashboard || isGeneralDashboard ? '1.5fr 1.5fr' : ''}` }}>
                    <div style={{ fontWeight: 600 }}>{new Date(row.date).toLocaleDateString('en-IN')}</div>
                    {(isFoodDashboard || isGeneralDashboard) && <div>{row.food_donated_kg > 0 ? row.food_donated_kg : '—'}</div>}
                    {(isOilDashboard || isGeneralDashboard) && (
                      <>
                        <div>{row.oil_collected_l > 0 ? row.oil_collected_l : '—'}</div>
                        <div style={{ color: 'var(--primary)', fontWeight: 600 }}>{row.revenue > 0 ? `₹${row.revenue.toLocaleString()}` : '—'}</div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <div className="profile-card-modern">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>Profile Details</h2>
              {!isEditingProfile && (
                <button className="btn btn-primary" onClick={handleProfileEdit}>Edit Profile</button>
              )}
            </div>
            
            {isEditingProfile ? (
              <form onSubmit={handleProfileUpdate} className="profile-summary-row">
                <div className="profile-summary-item" style={{ flex: '1 1 100%' }}>
                  <span>{userRole === 'hotel' || userRole === 'oil_listing' ? 'Hotel Name' : (userRole === 'oil_industry' || userRole === 'industry' ? 'Industry Name' : 'Organization Name')}</span>
                  <input 
                    className="input-modern" 
                    value={userRole === 'hotel' || userRole === 'oil_listing' ? profileFormData.hotel_name : (userRole === 'oil_industry' || userRole === 'industry' ? profileFormData.industry_name : profileFormData.org_name)} 
                    onChange={e => {
                      const val = e.target.value;
                      if (userRole === 'hotel' || userRole === 'oil_listing') setProfileFormData({...profileFormData, hotel_name: val});
                      else if (userRole === 'oil_industry' || userRole === 'industry') setProfileFormData({...profileFormData, industry_name: val});
                      else setProfileFormData({...profileFormData, org_name: val});
                    }}
                  />
                </div>
                <div className="profile-summary-item">
                  <span>{userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank' ? 'Contact Person' : (userRole === 'industry' || userRole === 'oil_industry' ? 'Staff Name' : 'Owner Name')}</span>
                  <input 
                    className="input-modern" 
                    value={userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank' ? profileFormData.contact_person : (userRole === 'industry' || userRole === 'oil_industry' ? profileFormData.full_name : profileFormData.owner_name)} 
                    onChange={e => {
                      const val = e.target.value;
                      if (userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank') setProfileFormData({...profileFormData, contact_person: val});
                      else if (userRole === 'industry' || userRole === 'oil_industry') setProfileFormData({...profileFormData, full_name: val});
                      else setProfileFormData({...profileFormData, owner_name: val});
                    }}
                  />
                </div>
                <div className="profile-summary-item">
                  <span>Phone</span>
                  <input className="input-modern" value={profileFormData.phone_number} onChange={e => setProfileFormData({...profileFormData, phone_number: e.target.value})} />
                </div>
                <div className="profile-summary-item" style={{ flex: '1 1 100%' }}>
                  <span>Address</span>
                  <textarea 
                    className="input-modern" 
                    style={{ minHeight: '80px', paddingTop: '12px' }}
                    value={profileFormData.address} 
                    onChange={e => setProfileFormData({...profileFormData, address: e.target.value})} 
                  />
                </div>
                <div style={{ display: 'flex', gap: '12px', width: '100%', marginTop: '10px' }}>
                  <button type="submit" className="btn btn-gradient">Update Profile</button>
                  <button type="button" className="btn btn-outline" onClick={() => setIsEditingProfile(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div className="profile-summary-row">
                <div className="profile-summary-item">
                  <span>{userRole === 'hotel' || userRole === 'oil_listing' ? 'Hotel Name' : (userRole === 'oil_industry' || userRole === 'industry' ? 'Industry Name' : 'Organization Name')}</span>
                  <strong>{profile.hotel_name || profile.org_name || profile.industry_name || '-'}</strong>
                </div>
                <div className="profile-summary-item">
                  <span>{userRole === 'ngo' || userRole === 'bank' || userRole === 'donation_bank' ? 'Contact Person' : (userRole === 'industry' || userRole === 'oil_industry' ? 'Staff Name' : 'Owner Name')}</span>
                  <strong>{profile.owner_name || profile.contact_person || profile.full_name || profile.username || data.username || displayName}</strong>
                </div>
                <div className="profile-summary-item">
                  <span>Phone</span>
                  <strong>{profile.phone_number || 'Not provided'}</strong>
                </div>
                <div className="profile-summary-item">
                  <span>Address</span>
                  <strong>{profile.address || 'Not provided'}</strong>
                </div>
              </div>
            )}
          </div>
        )}

        {/* OIL INDUSTRY: Incoming Requests */}
        {activeTab === 'incoming_oil' && (
          <div className="data-table-modern animate-slide-up">
            <div className="table-row-modern table-header-modern" style={{ gridTemplateColumns: '1.5fr 1fr 0.8fr 0.8fr 2fr 1fr 1.2fr 1.5fr' }}>
              <div>Hotel Name</div>
              <div>Oil Type</div>
              <div>Qty</div>
              <div>Price</div>
              <div>Pickup Address</div>
              <div>Time</div>
              <div>Status</div>
              <div>Action</div>
            </div>
            {(data?.available_oil?.length === 0) && (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No oil requests yet.
              </div>
            )}
            {data?.available_oil?.map(r => (
              <div key={r.id} className="table-row-modern" style={{ gridTemplateColumns: '1.5fr 1fr 0.8fr 0.8fr 2fr 1fr 1.2fr 1.5fr' }}>
                <div style={{ fontWeight: 600 }}>{r.display_name}</div>
                <div>{r.oil_type}</div>
                <div><span style={{ color: 'var(--secondary)', fontWeight: 600 }}>{r.quantity ? `${r.quantity}L` : '—'}</span></div>
                <div>₹{r.expected_price || '—'}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {r.pickup_address || '—'}
                  {r.latitude && r.longitude && (
                    <a 
                      href={`https://www.google.com/maps/dir/?api=1&destination=${r.latitude},${r.longitude}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.75rem', textDecoration: 'none' }}
                    >
                      📍 View on Maps
                    </a>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem' }}>{r.pickup_time || '—'}</div>
                <div><span className={`status-badge-modern status-${r.status.toLowerCase()}`}>{r.status}</span></div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {r.status === 'PENDING' && (
                    <>
                      <button className="btn btn-gradient" style={{ padding: '6px 14px', fontSize: '0.8rem', height: '32px' }} onClick={() => handleAcceptOilRequest(r.id, r.expected_price)}>Accept</button>
                      <button className="btn btn-outline" style={{ padding: '6px 14px', fontSize: '0.8rem', borderColor: 'rgba(239, 68, 68, 0.3)', color: '#ef4444', height: '32px' }} onClick={() => toast.info("Request dismissed")}>Reject</button>
                    </>
                  )}
                  {r.status !== 'PENDING' && <span style={{ color: 'var(--primary)', fontSize: '0.85rem', fontWeight: 700 }}>ACCEPTED</span>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* OIL INDUSTRY: My Deals */}
        {activeTab === 'my_deals' && (
          <div className="data-table-modern">
            <div className="table-row-modern table-header-modern" style={{ gridTemplateColumns: '1.5fr 1fr 1fr 1fr 2fr 1.5fr 1.5fr' }}>
              <div>Request From</div>
              <div>Oil Type</div>
              <div>Quantity</div>
              <div>Cost/L</div>
              <div>Pickup Address</div>
              <div>Status</div>
              <div>Offers</div>
            </div>
            {(data?.my_deals?.length === 0) && (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                You have no deals yet.
              </div>
            )}
            {data?.my_deals?.map(r => (
              <div key={r.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.05)' }}>
                <div className="table-row-modern" style={{ gridTemplateColumns: '1.5fr 1fr 1fr 1fr 2fr 1.5fr 1.5fr', borderBottom: 'none' }}>
                  <div style={{ fontWeight: 600 }}>{r.display_name || 'Unknown'}</div>

                  <div>{r.oil_type || '—'}</div>
                  <div>{r.quantity ? `${r.quantity}L` : '—'}</div>
                  <div>{r.expected_price ? `₹${r.expected_price}/L` : '—'}</div>
                  <div style={{ fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {r.pickup_address || '—'}
                    {r.latitude && r.longitude && (
                      <a 
                        href={`https://www.google.com/maps/dir/?api=1&destination=${r.latitude},${r.longitude}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.75rem', textDecoration: 'none' }}
                      >
                        📍 Navigation Route
                      </a>
                    )}
                  </div>
                  <div><span className={`status-badge-modern status-${r.status.toLowerCase()}`}>{r.status}</span></div>
                  <div>{r.offers?.length || 0} Offer(s)</div>
                </div>
                {r.offers?.length > 0 && (
                  <div style={{ padding: '0 32px 20px 32px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {r.offers.map(offer => (
                      <div key={offer.id} style={{ fontSize: '0.85rem', padding: '12px 16px', background: 'var(--glass-bg)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span><strong style={{ color: 'var(--primary)', fontWeight: 600 }}>{offer.industry_name || 'Industry'}</strong> offered <strong style={{ fontWeight: 600 }}>₹{offer.price_offer}/L</strong></span>
                        <span className="status-badge-modern status-pending" style={{ marginLeft: '10px' }}>{offer.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* MODALS / FORMS */}
        {showFoodForm && (
          <div className="modal-overlay">
            {foodSuccessData ? (
              <div className="modal-content animate-slide-up" style={{ maxWidth: '500px', textAlign: 'center', padding: '40px 30px' }}>
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '4px solid #10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', color: '#10b981', fontSize: '2.5rem' }}>
                    ✓
                  </div>
                </div>
                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '12px' }}>Food Alert Sent!</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '1rem' }}>Your food alert has been sent to all nearby donation banks.</p>
                
                <div style={{ background: 'var(--input-bg)', border: '1px solid var(--glass-border)', borderRadius: '12px', padding: '20px', display: 'flex', justifyContent: 'space-between', marginBottom: '16px', textAlign: 'left' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🍲</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Food Item</div>
                      <strong style={{ display: 'block', fontSize: '0.95rem' }}>{foodSuccessData.item_name}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ color: '#10b981', fontSize: '1.2rem' }}>🕒</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Expiry Time</div>
                      <strong style={{ display: 'block', fontSize: '0.95rem' }}>{foodSuccessData.expiry_time}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ color: '#10b981', fontSize: '1.2rem' }}>📍</div>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Pickup Address</div>
                      <strong style={{ display: 'block', fontSize: '0.95rem' }}>{foodSuccessData.pickup_address}</strong>
                    </div>
                  </div>
                </div>

                <button 
                  className="btn" 
                  style={{ width: '100%', background: '#10b981', color: 'white', padding: '16px', borderRadius: '12px', fontSize: '1.1rem', fontWeight: 700, display: 'flex', justifyContent: 'center', gap: '12px', border: 'none', cursor: 'pointer' }}
                  onClick={() => {
                    setShowFoodForm(false);
                    setFoodSuccessData(null);
                    setFoodFormData({ item_name: '', food_type: '', preparation_time: '', expiry_time: '', pickup_address: '', contact_number: '' });
                  }}
                >
                  <span style={{ border: '2px solid white', borderRadius: '50%', width: '20px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem' }}>✓</span>
                  Alert Saved & Sent
                </button>
              </div>
            ) : (
              <div className="modal-content animate-slide-up" style={{ maxWidth: '600px' }}>
                <h2 className="modal-title">{editingDonationId ? 'Edit Food Alert' : 'Send Food Alert'}</h2>
                <form onSubmit={handleFoodSubmit} className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', display: 'grid', gap: '20px' }}>
                  <ModernInput label="Food Item" placeholder="e.g. Rice & Curry" value={foodFormData.item_name} onChange={e => setFoodFormData({...foodFormData, item_name: e.target.value})} required={!editingDonationId} />
                  <ModernInput 
                    label="Expiry Time" 
                    type="datetime-local"
                    value={foodFormData.expiry_time} 
                    onChange={e => setFoodFormData({...foodFormData, expiry_time: e.target.value})} 
                    required={!editingDonationId} 
                  />
                  <div style={{ gridColumn: 'span 2', position: 'relative' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label className="label-modern">Pickup Address</label>
                      <button 
                        type="button" 
                        className="btn btn-outline" 
                        style={{ padding: '4px 12px', fontSize: '0.75rem', height: '28px', border: '1px solid var(--primary)', color: 'var(--primary)' }}
                        onClick={() => handleGetCurrentLocation('food')}
                      >
                        📍 Get Live Location
                      </button>
                    </div>
                    <input 
                      className="input-modern"
                      placeholder="Detailed Address" 
                      value={foodFormData.pickup_address} 
                      onChange={e => {
                        setFoodFormData({...foodFormData, pickup_address: e.target.value});
                        setActiveAddressField('food_pickup');
                      }} 
                      onFocus={() => setActiveAddressField('food_pickup')}
                      autoComplete="off"
                      required={!editingDonationId} 
                    />
                    {activeAddressField === 'food_pickup' && addressSuggestions.length > 0 && (
                      <div className="autocomplete-suggestions">
                        {addressSuggestions.map(suggestion => (
                          <div
                            key={suggestion.id}
                            className="autocomplete-suggestion"
                            onMouseDown={() => {
                              setFoodFormData(prev => ({ ...prev, pickup_address: suggestion.label, latitude: suggestion.lat, longitude: suggestion.lon }));
                              setAddressSuggestions([]);
                              setActiveAddressField(null);
                            }}
                          >
                            <strong>{suggestion.label}</strong>
                            <small>{suggestion.subtitle}</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button type="submit" className="btn btn-gradient" style={{ marginTop: '10px' }}>{editingDonationId ? 'Update Alert' : 'Send Alert'}</button>
                  <button type="button" className="btn btn-outline" style={{ marginTop: '10px' }} onClick={() => { setShowFoodForm(false); setEditingDonationId(null); setFoodFormData({ item_name: '', food_type: '', preparation_time: '', expiry_time: '', pickup_address: '', contact_number: '' }); }}>Cancel</button>
                </form>
              </div>
            )}
          </div>
        )}

        {showOilForm && (
          <div className="modal-overlay">
            <div className="modal-content animate-slide-up" style={{ maxWidth: '600px' }}>
              <h2 className="modal-title">{editingOilRequestId ? 'Edit Oil Request' : 'Send Oil Request'}</h2>
              <form onSubmit={handleOilSubmit} className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', display: 'grid', gap: '20px' }}>
                <ModernInput label="Oil Type" placeholder="e.g. Vegetable / Palm" value={oilFormData.oil_type} onChange={e => setOilFormData({...oilFormData, oil_type: e.target.value})} />
                <ModernInput label="Quantity (L)" type="number" placeholder="50" value={oilFormData.quantity} onChange={e => setOilFormData({...oilFormData, quantity: e.target.value})} />
                <ModernInput label="Condition" placeholder="e.g. Used / Fresh" value={oilFormData.condition} onChange={e => setOilFormData({...oilFormData, condition: e.target.value})} />
                <ModernInput label="Cost per Liter (₹)" placeholder="40" value={oilFormData.expected_price} onChange={e => setOilFormData({...oilFormData, expected_price: e.target.value})} />
                
                <div style={{ gridColumn: 'span 2' }}>
                  <ModernInput 
                    label="Preferred Pickup Time" 
                    type="datetime-local" 
                    onChange={e => {
                      const date = new Date(e.target.value);
                      const formatted = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getFullYear()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
                      setOilFormData({...oilFormData, pickup_time: formatted});
                    }} 
                  />
                </div>

                <div style={{ gridColumn: 'span 2', position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="label-modern">Pickup Address</label>
                    <button 
                      type="button" 
                      className="btn btn-outline" 
                      style={{ padding: '4px 12px', fontSize: '0.75rem', height: '28px', border: '1px solid var(--primary)', color: 'var(--primary)' }}
                      onClick={() => handleGetCurrentLocation('oil')}
                    >
                      📍 Get Live Location
                    </button>
                  </div>
                  <input 
                    className="input-modern"
                    placeholder="Search or enter address"
                    value={oilFormData.pickup_address}
                    onChange={e => {
                      setOilFormData({...oilFormData, pickup_address: e.target.value});
                      setActiveAddressField('oil_pickup');
                    }} 
                    onFocus={() => setActiveAddressField('oil_pickup')}
                    autoComplete="off"
                  />
                  {activeAddressField === 'oil_pickup' && addressSuggestions.length > 0 && (
                    <div className="autocomplete-suggestions">
                      {addressSuggestions.map(suggestion => (
                        <div
                          key={suggestion.id}
                          className="autocomplete-suggestion"
                          onMouseDown={() => {
                            setOilFormData(prev => ({ ...prev, pickup_address: suggestion.label, latitude: suggestion.lat, longitude: suggestion.lon }));
                            setAddressSuggestions([]);
                            setActiveAddressField(null);
                          }}
                        >
                          <strong>{suggestion.label}</strong>
                          <small>{suggestion.subtitle}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button type="submit" className="btn btn-gradient" style={{ marginTop: '10px' }}>{editingOilRequestId ? 'Update Request' : 'Submit Request'}</button>
                <button type="button" className="btn btn-outline" style={{ marginTop: '10px' }} onClick={() => { setShowOilForm(false); setEditingOilRequestId(null); setOilFormData({ oil_type: '', quantity: '', condition: '', pickup_address: '', pickup_time: '', expected_price: '' }); }}>Cancel</button>
              </form>
            </div>
          </div>
        )}

        {confirmModal.show && (
          <div className="modal-overlay">
            <div className="modal-content animate-slide-up" style={{ maxWidth: '480px', textAlign: 'center', padding: '40px 32px' }}>
              {confirmModal.type === 'delete' || confirmModal.type === 'delete_oil' ? (
                <>
                  <div className="confirm-icon-box red">
                    🗑️
                    <div className="confirm-icon-badge">!</div>
                  </div>
                  <h2 className="modal-title" style={{ marginBottom: '8px' }}>{confirmModal.type === 'delete_oil' ? 'Delete Oil Request?' : 'Delete Food Alert?'}</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>This {confirmModal.type === 'delete_oil' ? 'request' : 'alert'} will be permanently removed and cannot be recovered.</p>
                  
                  {confirmModal.data && (
                    <div className="confirm-summary-box">
                      <div className="summary-item">
                        <span className="summary-label">{confirmModal.type === 'delete_oil' ? 'Oil Type' : 'Food Item'}</span>
                        <span className="summary-value">{confirmModal.type === 'delete_oil' ? confirmModal.data.oil_type : confirmModal.data.item_name}</span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">{confirmModal.type === 'delete_oil' ? 'Quantity' : 'Expiry Time'}</span>
                        <span className="summary-value">{confirmModal.type === 'delete_oil' ? `${confirmModal.data.quantity}L` : confirmModal.data.expiry_time}</span>
                      </div>
                      <div className="summary-item">
                        <span className="summary-label">Pickup Address</span>
                        <span className="summary-value" style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{confirmModal.data.pickup_address}</span>
                      </div>
                    </div>
                  )}

                  <div className="confirm-actions">
                    <button className="btn-confirm cancel" onClick={() => setConfirmModal({ show: false, type: '', data: null, onConfirm: null })}>
                      ✕ Cancel
                    </button>
                    <button className="btn-confirm delete" onClick={confirmModal.onConfirm}>
                      🗑️ Yes, Delete
                    </button>
                  </div>
                </>
              ) : (confirmModal.type === 'logout') ? (
                <>
                  <div className="confirm-icon-box orange">
                    🚪
                  </div>
                  <h2 className="modal-title" style={{ marginBottom: '8px' }}>Logout Confirmation</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Are you sure you want to logout from your account?</p>
                  
                  <div className="logout-warning">
                    <span style={{ fontSize: '1.2rem' }}>👤</span>
                    <span>You will need to login again to access your account.</span>
                  </div>

                  <div className="confirm-actions">
                    <button className="btn-confirm cancel" onClick={() => setConfirmModal({ show: false, type: '', data: null, onConfirm: null })}>
                      ✕ Cancel
                    </button>
                    <button className="btn-confirm logout" onClick={confirmModal.onConfirm}>
                      🚪 Yes, Logout
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}

        <style jsx>{`
          .modal-overlay {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: var(--overlay-bg);
            display: flex; justify-content: center; align-items: center;
            z-index: 1000;
          }
          .modal-content {
            background: var(--surface-bg);
            padding: 30px;
            border-radius: 15px;
            width: 500px;
            border: 1px solid var(--glass-border);
          }
          .profile-card-modern {
            background: var(--glass-bg);
            border: 1px solid var(--glass-border);
            border-radius: 18px;
            padding: 24px;
            max-width: 900px;
            width: 100%;
          }
          .profile-summary-row {
            display: flex;
            flex-wrap: wrap;
            gap: 16px;
            margin-top: 16px;
          }
          .profile-summary-item {
            flex: 1 1 220px;
            min-width: 220px;
            background: var(--input-bg);
            border: 1px solid var(--glass-border);
            border-radius: 14px;
            padding: 18px 20px;
            display: flex;
            flex-direction: column;
            gap: 8px;
          }
          .profile-summary-item span {
            color: var(--text-secondary);
            font-size: 0.85rem;
          }
          .profile-summary-item strong {
            font-size: 1.05rem;
            line-height: 1.4;
            color: var(--text-primary);
          }
          .profile-grid-modern {
            display: grid;
            grid-template-columns: 180px 1fr;
            gap: 16px 24px;
            margin-top: 24px;
          }
          .profile-grid-modern div {
            padding: 10px 0;
          }
          @media (max-width: 720px) {
            .profile-summary-row {
              flex-direction: column;
            }
            .profile-summary-item {
              min-width: auto;
              width: 100%;
            }
          }
          .status-pending { background: #f39c12; }
          .status-accepted { background: #3498db; }
          .status-delivered { background: #27ae60; }
          .status-offer_received { background: #9b59b6; }
          
          .autocomplete-suggestions {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: var(--surface-bg);
            border: 1px solid var(--glass-border);
            border-radius: 12px;
            margin-top: 8px;
            max-height: 200px;
            overflow-y: auto;
            z-index: 2000;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            backdrop-filter: blur(10px);
          }
          .autocomplete-suggestion {
            padding: 12px 16px;
            cursor: pointer;
            border-bottom: 1px solid rgba(255,255,255,0.05);
            transition: all 0.2s ease;
          }
          .autocomplete-suggestion:hover {
            background: rgba(37, 99, 235, 0.1);
          }
          .autocomplete-suggestion strong {
            display: block;
            font-size: 0.9rem;
            color: var(--text-primary);
          }
          .autocomplete-suggestion small {
            display: block;
            font-size: 0.75rem;
            color: var(--text-secondary);
            margin-top: 2px;
          }
        `}</style>
      </main>
    </div>
  );
};

export default Dashboard;
