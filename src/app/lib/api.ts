const getApiBase = () => {
    const base = import.meta.env.BASE_URL || '/';
    return base.endsWith('/') ? base + 'api' : base + '/api';
};

const API_BASE = getApiBase();

// Admin: Users
export const fetchUsers = async () => {
    const res = await fetch(`${API_BASE}/admin.php?action=users`);
    return res.json();
};

// Admin: Complaints
export const fetchComplaints = async () => {
    const res = await fetch(`${API_BASE}/complaints.php`);
    return res.json();
};

export const updateComplaintStatus = async (id: number, status: string, adminComments: string) => {
    const res = await fetch(`${API_BASE}/complaints.php?action=update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, adminComments })
    });
    return res.json();
};

// User: Submit a complaint
export const submitComplaint = async (payload: {
    userId?: string;
    subject: string;
    subjectFr?: string;
    description: string;
    descriptionFr?: string;
    meterNumber?: string;
    customerNumber?: string;
    userName?: string;
    userNameFr?: string;
}) => {
    const res = await fetch(`${API_BASE}/complaints.php?action=submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return res.json();
};

// User: Get own complaints
export const fetchUserComplaints = async (userId: string | number) => {
    const res = await fetch(`${API_BASE}/complaints.php?userId=${userId}`);
    return res.json();
};


// Tariffs
export const fetchTariffs = async () => {
    const res = await fetch(`${API_BASE}/admin.php?action=tariffs`);
    return res.json();
};

export const saveTariff = async (serviceType: string, tiers: any[], fixedFee: number, taxRate: number) => {
    const res = await fetch(`${API_BASE}/admin.php?action=tariffs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceType, tiers, fixedFee, taxRate })
    });
    return res.json();
};

// Consumptions
export const fetchConsumptions = async (meterNumber: string) => {
    const res = await fetch(`${API_BASE}/consumptions.php?meterNumber=${meterNumber}`);
    return res.json();
};

export const importConsumptions = async (records: any[]) => {
    const res = await fetch(`${API_BASE}/consumptions.php?action=import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records })
    });
    return res.json();
};

// Tips
export const fetchTips = async (serviceType: string, userId?: string) => {
    const url = `${API_BASE}/tips.php?serviceType=${serviceType}` + (userId ? `&userId=${userId}` : '');
    const res = await fetch(url);
    return res.json();
};

export const toggleTipCompletion = async (userId: string, tipId: number, done: boolean) => {
    const res = await fetch(`${API_BASE}/tips.php?action=toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, tipId, done })
    });
    return res.json();
};

export const fetchCompletedTips = async (userId: string) => {
    const res = await fetch(`${API_BASE}/tips.php?action=completed&userId=${userId}`);
    return res.json();
};

export const fetchAdminLogs = async () => {
    const res = await fetch(`${API_BASE}/admin.php?action=get_logs`);
    return res.json();
};

// Notifications
export const fetchNotifications = async (userId?: string) => {
    const res = await fetch(`${API_BASE}/notifications.php` + (userId ? `?userId=${userId}` : ''));
    return res.json();
};

export const markNotificationAsRead = async (id: number) => {
    const res = await fetch(`${API_BASE}/notifications.php?action=read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
    });
    return res.json();
};

export const sendNotification = async (payload: {
    user_id?: number | null;
    title_ar: string;
    title_fr: string;
    message_ar: string;
    message_fr: string;
    type: string;
}) => {
    const res = await fetch(`${API_BASE}/notifications.php?action=send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return res.json();
};
export const saveRejectedInfo = async (payload: {
    id: string;
    nin: string;
    meters: any[];
}) => {
    const res = await fetch(`${API_BASE}/auth.php?action=save_rejected_info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    return res.json();
};
