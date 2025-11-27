// 用户数据
let users = [
    {
        id: 1,
        username: "admin",
        password: "admin123",
        role: "admin",
        status: "active",
        lastLogin: "2023-10-05 10:30",
        name: "系統管理員"
    },
    {
        id: 2,
        username: "reviewer1",
        password: "review123",
        role: "reviewer",
        status: "active",
        lastLogin: "2023-10-05 09:15",
        name: "審核員一號"
    },
    {
        id: 3,
        username: "viewer1",
        password: "view123",
        role: "viewer",
        status: "active",
        lastLogin: "2023-10-04 16:45",
        name: "查看員一號"
    }
];

// 示例數據
let messages = [
    {
        id: 1,
        content: "九龍某商場火勢已完全控制，無人傷亡",
        source: "消防處官方公告",
        status: "verified",
        credibility: "high",
        category: "火勢控制",
        submitTime: "2023-10-05 14:30",
        verifyTime: "2023-10-05 15:45",
        notes: "經與現場消防人員確認，信息屬實",
        forwardCount: 24,
        reviewedBy: 1
    },
    {
        id: 2,
        content: "火災是由於電線短路引起",
        source: "社交媒體傳言",
        status: "pending",
        credibility: "low",
        category: "起火原因",
        submitTime: "2023-10-05 14:45",
        verifyTime: "",
        notes: "",
        forwardCount: 156,
        reviewedBy: null
    },
    {
        id: 3,
        content: "災區需要大量瓶裝水捐助",
        source: "慈善機構通知",
        status: "verified",
        credibility: "high",
        category: "物資需求",
        submitTime: "2023-10-05 15:00",
        verifyTime: "2023-10-05 16:20",
        notes: "已與紅十字會確認需求",
        forwardCount: 89,
        reviewedBy: 2
    },
    {
        id: 4,
        content: "有被困人員在頂樓等待救援",
        source: "目擊者提供",
        status: "false",
        credibility: "medium",
        category: "救援信息",
        submitTime: "2023-10-05 15:15",
        verifyTime: "2023-10-05 16:05",
        notes: "經消防人員全面搜索，頂樓無人被困",
        forwardCount: 203,
        reviewedBy: 1
    }
];

// 當前用戶和狀態
let currentUser = null;
let currentReviewId = null;
let currentEditUserId = null;

// 初始化函數
document.addEventListener('DOMContentLoaded', function() {
    checkLoginStatus();
    initializeEventListeners();
});

// 檢查登錄狀態
function checkLoginStatus() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showAppView();
    } else {
        showLoginView();
    }
}

// 初始化事件監聽器
function initializeEventListeners() {
    // 登錄表單
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        login();
    });
    
    // 登出
    document.getElementById('logoutLink').addEventListener('click', function(e) {
        e.preventDefault();
        logout();
    });
    
    // 視圖切換
    document.getElementById('publicViewBtn').addEventListener('click', function() {
        switchView('public');
    });
    
    document.getElementById('adminViewBtn').addEventListener('click', function() {
        if (currentUser.role !== 'viewer') {
            switchView('admin');
        } else {
            alert('您沒有權限訪問管理後台');
        }
    });
    
    // 管理後台標籤切換
    document.querySelectorAll('.list-group-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const tab = this.getAttribute('data-tab');
            
            // 檢查權限
            if (tab === 'userManagement' && currentUser.role !== 'admin') {
                alert('只有管理員可以訪問用戶管理');
                return;
            }
            
            switchAdminTab(tab);
        });
    });
    
    // 搜索功能
    document.getElementById('searchButton').addEventListener('click', filterPublicMessages);
    document.getElementById('searchInput').addEventListener('keyup', filterPublicMessages);
    document.getElementById('statusFilter').addEventListener('change', filterPublicMessages);
    document.getElementById('adminSearch').addEventListener('keyup', filterAdminMessages);
    
    // 審核功能
    document.getElementById('saveReview').addEventListener('click', saveReview);
    
    // 用戶管理
    document.getElementById('addUserBtn').addEventListener('click', openUserModal);
    document.getElementById('saveUser').addEventListener('click', saveUser);
    document.getElementById('userManagementLink').addEventListener('click', function(e) {
        e.preventDefault();
        if (currentUser.role === 'admin') {
            switchView('admin');
            switchAdminTab('userManagement');
        } else {
            alert('只有管理員可以訪問用戶管理');
        }
    });
}

// 登入功能
function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    const user = users.find(u => u.username === username && u.password === password && u.status === 'active');
    
    if (user) {
        // 更新最後登入時間
        user.lastLogin = new Date().toLocaleString('zh-Hant');
        
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        showAppView();
    } else {
        alert('用戶名或密碼錯誤，或賬戶已被停用');
    }
}

// 登出功能
function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showLoginView();
}

// 顯示登錄頁面
function showLoginView() {
    document.getElementById('loginView').style.display = 'block';
    document.getElementById('appView').style.display = 'none';
    
    // 清空表單
    document.getElementById('loginForm').reset();
}

// 顯示主應用頁面
function showAppView() {
    document.getElementById('loginView').style.display = 'none';
    document.getElementById('appView').style.display = 'block';
    
    // 更新用戶界面
    document.getElementById('currentUserName').textContent = currentUser.name;
    document.getElementById('userAvatar').textContent = currentUser.name.charAt(0);
    
    // 根據角色設置權限
    setupPermissions();
    
    // 初始化內容
    renderPublicMessages();
    updateDashboard();
    initializeCharts();
    
    // 默認顯示公眾視圖
    switchView('public');
}

// 設置權限
function setupPermissions() {
    const adminViewBtn = document.getElementById('adminViewBtn');
    const userManagementTab = document.getElementById('userManagementTab');
    
    if (currentUser.role === 'viewer') {
        adminViewBtn.disabled = true;
        adminViewBtn.title = '查看者無權訪問管理後台';
        userManagementTab.style.display = 'none';
    } else if (currentUser.role === 'reviewer') {
        userManagementTab.style.display = 'none';
    }
    // admin 角色有所有權限，不需要特殊處理
}

// 切換視圖
function switchView(viewType) {
    const publicViewBtn = document.getElementById('publicViewBtn');
    const adminViewBtn = document.getElementById('adminViewBtn');
    const publicView = document.getElementById('publicView');
    const adminView = document.getElementById('adminView');
    
    if (viewType === 'public') {
        publicViewBtn.classList.add('active');
        adminViewBtn.classList.remove('active');
        publicView.style.display = 'block';
        adminView.style.display = 'none';
    } else if (viewType === 'admin') {
        if (currentUser.role === 'viewer') {
            alert('您沒有權限訪問管理後台');
            return;
        }
        
        publicViewBtn.classList.remove('active');
        adminViewBtn.classList.add('active');
        publicView.style.display = 'none';
        adminView.style.display = 'block';
        
        // 默認顯示儀表板
        switchAdminTab('dashboard');
    }
}

// 切換管理後台標籤
function switchAdminTab(tabName) {
    // 隱藏所有標籤內容
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.style.display = 'none';
    });
    
    // 移除所有活動狀態
    document.querySelectorAll('.list-group-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // 顯示選中的標籤內容
    document.getElementById(tabName).style.display = 'block';
    
    // 設置活動狀態
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // 如果需要，加載特定標籤的數據
    if (tabName === 'pendingReview') {
        renderPendingMessages();
    } else if (tabName === 'allMessages') {
        renderAdminMessages();
    } else if (tabName === 'userManagement') {
        renderUserManagement();
    } else if (tabName === 'analytics') {
        updateAnalyticsCharts();
    }
}

// 渲染用戶管理頁面
function renderUserManagement() {
    const container = document.getElementById('userTableBody');
    
    container.innerHTML = users.map(user => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <div class="user-avatar me-2">${user.name.charAt(0)}</div>
                    <div>
                        <div>${user.name}</div>
                        <small class="text-muted">@${user.username}</small>
                    </div>
                </div>
            </td>
            <td>
                <span class="badge ${getRoleBadgeClass(user.role)}">
                    ${getRoleText(user.role)}
                </span>
            </td>
            <td>${user.lastLogin}</td>
            <td>
                <span class="badge ${user.status === 'active' ? 'bg-success' : 'bg-secondary'}">
                    ${user.status === 'active' ? '啟用' : '停用'}
                </span>
            </td>
            <td>
                ${currentUser.id !== user.id ? `
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editUser(${user.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteUser(${user.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : '<span class="text-muted">當前用戶</span>'}
            </td>
        </tr>
    `).join('');
}

// 打開用戶模態框
function openUserModal() {
    currentEditUserId = null;
    document.getElementById('userModalTitle').textContent = '添加用戶';
    document.getElementById('userForm').reset();
    document.getElementById('editPassword').required = true;
    
    const modal = new bootstrap.Modal(document.getElementById('userModal'));
    modal.show();
}

// 編輯用戶
function editUser(userId) {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    currentEditUserId = userId;
    document.getElementById('userModalTitle').textContent = '編輯用戶';
    document.getElementById('editUserId').value = user.id;
    document.getElementById('editUsername').value = user.username;
    document.getElementById('editRole').value = user.role;
    document.getElementById('editStatus').value = user.status;
    document.getElementById('editPassword').required = false;
    
    const modal = new bootstrap.Modal(document.getElementById('userModal'));
    modal.show();
}

// 保存用戶
function saveUser() {
    const username = document.getElementById('editUsername').value;
    const password = document.getElementById('editPassword').value;
    const role = document.getElementById('editRole').value;
    const status = document.getElementById('editStatus').value;
    
    if (currentEditUserId) {
        // 編輯現有用戶
        const userIndex = users.findIndex(u => u.id === currentEditUserId);
        if (userIndex === -1) return;
        
        users[userIndex].username = username;
        users[userIndex].role = role;
        users[userIndex].status = status;
        users[userIndex].name = username === 'admin' ? '系統管理員' : 
                               role === 'reviewer' ? `${username}審核員` : `${username}查看員`;
        
        if (password) {
            users[userIndex].password = password;
        }
    } else {
        // 添加新用戶
        const newUser = {
            id: Math.max(...users.map(u => u.id)) + 1,
            username: username,
            password: password,
            role: role,
            status: status,
            lastLogin: '從未登入',
            name: role === 'admin' ? '系統管理員' : 
                  role === 'reviewer' ? `${username}審核員` : `${username}查看員`
        };
        
        users.push(newUser);
    }
    
    // 重新渲染用戶列表
    renderUserManagement();
    
    // 關閉模態框
    const modal = bootstrap.Modal.getInstance(document.getElementById('userModal'));
    modal.hide();
    
    alert('用戶已保存');
}

// 刪除用戶
function deleteUser(userId) {
    if (currentUser.id === userId) {
        alert('不能刪除當前登入的用戶');
        return;
    }
    
    if (confirm('確定要刪除此用戶嗎？')) {
        users = users.filter(u => u.id !== userId);
        renderUserManagement();
        alert('用戶已刪除');
    }
}

// 渲染公眾信息列表
function renderPublicMessages() {
    const container = document.getElementById('publicMessageList');
    const filteredMessages = messages.filter(msg => msg.status !== 'pending');
    
    if (filteredMessages.length === 0) {
        container.innerHTML = '<div class="alert alert-info">暫無已審核的信息</div>';
        return;
    }
    
    container.innerHTML = filteredMessages.map(message => `
        <div class="card message-card status-${message.status}">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <h5 class="card-title">${message.content}</h5>
                    <span class="badge ${getStatusBadgeClass(message.status)}">
                        ${getStatusText(message.status)}
                    </span>
                </div>
                <p class="card-text">
                    <small class="text-muted">
                        <i class="fas fa-source me-1"></i>來源: ${message.source}
                        <span class="ms-2"><i class="fas fa-clock me-1"></i>${message.verifyTime}</span>
                    </small>
                </p>
                ${message.notes ? `<p class="card-text"><small>審核備註: ${message.notes}</small></p>` : ''}
                ${message.reviewedBy ? `<p class="card-text"><small>審核人: ${getUserName(message.reviewedBy)}</small></p>` : ''}
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">
                        <i class="fas fa-share-alt me-1"></i>轉發次數: ${message.forwardCount}
                    </small>
                    <span class="badge ${getCredibilityBadgeClass(message.credibility)}">
                        可信度: ${getCredibilityText(message.credibility)}
                    </span>
                </div>
            </div>
        </div>
    `).join('');
}

// 渲染待審核信息
function renderPendingMessages() {
    const container = document.getElementById('pendingMessageList');
    const pendingMessages = messages.filter(msg => msg.status === 'pending');
    
    // 更新待審核計數
    document.getElementById('pendingCount').textContent = pendingMessages.length;
    
    if (pendingMessages.length === 0) {
        container.innerHTML = '<div class="alert alert-success">暫無待審核的信息</div>';
        return;
    }
    
    container.innerHTML = pendingMessages.map(message => `
        <div class="card message-card status-pending">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <h5 class="card-title">${message.content}</h5>
                    ${currentUser.role !== 'viewer' ? `
                        <button class="btn btn-sm btn-outline-primary" onclick="openReviewModal(${message.id})">
                            <i class="fas fa-clipboard-check me-1"></i>審核
                        </button>
                    ` : ''}
                </div>
                <p class="card-text">
                    <small class="text-muted">
                        <i class="fas fa-source me-1"></i>來源: ${message.source}
                        <span class="ms-2"><i class="fas fa-clock me-1"></i>提交時間: ${message.submitTime}</span>
                    </small>
                </p>
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">
                        <i class="fas fa-share-alt me-1"></i>轉發次數: ${message.forwardCount}
                    </small>
                    <span class="badge bg-secondary">${message.category}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// 渲染管理員信息列表
function renderAdminMessages() {
    const container = document.getElementById('adminMessageList');
    
    if (messages.length === 0) {
        container.innerHTML = '<div class="alert alert-info">暫無信息</div>';
        return;
    }
    
    container.innerHTML = messages.map(message => `
        <div class="card message-card status-${message.status} mb-3">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <h5 class="card-title">${message.content}</h5>
                    <div>
                        <span class="badge ${getStatusBadgeClass(message.status)} me-1">
                            ${getStatusText(message.status)}
                        </span>
                        ${message.status === 'pending' && currentUser.role !== 'viewer' ? 
                          `<button class="btn btn-sm btn-outline-primary" onclick="openReviewModal(${message.id})">
                            <i class="fas fa-clipboard-check me-1"></i>審核
                           </button>` : ''}
                    </div>
                </div>
                <p class="card-text">
                    <small class="text-muted">
                        <i class="fas fa-source me-1"></i>來源: ${message.source}
                        <span class="ms-2"><i class="fas fa-clock me-1"></i>${message.submitTime}</span>
                        ${message.verifyTime ? `<span class="ms-2">審核: ${message.verifyTime}</span>` : ''}
                    </small>
                </p>
                ${message.notes ? `<p class="card-text"><small>審核備註: ${message.notes}</small></p>` : ''}
                ${message.reviewedBy ? `<p class="card-text"><small>審核人: ${getUserName(message.reviewedBy)}</small></p>` : ''}
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">
                        <i class="fas fa-share-alt me-1"></i>轉發次數: ${message.forwardCount}
                    </small>
                    <div>
                        <span class="badge ${getCredibilityBadgeClass(message.credibility)} me-1">
                            可信度: ${getCredibilityText(message.credibility)}
                        </span>
                        <span class="badge bg-secondary">${message.category}</span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// 打開審核模態框
function openReviewModal(messageId) {
    if (currentUser.role === 'viewer') {
        alert('查看者無權進行審核操作');
        return;
    }
    
    const message = messages.find(msg => msg.id === messageId);
    if (!message) return;
    
    currentReviewId = messageId;
    
    document.getElementById('reviewContent').textContent = message.content;
    document.getElementById('reviewSource').textContent = message.source;
    document.getElementById('reviewStatus').value = message.status;
    document.getElementById('reviewNotes').value = message.notes || '';
    document.getElementById('sourceCredibility').value = message.credibility;
    
    const modal = new bootstrap.Modal(document.getElementById('reviewModal'));
    modal.show();
}

// 保存審核結果
function saveReview() {
    const status = document.getElementById('reviewStatus').value;
    const notes = document.getElementById('reviewNotes').value;
    const credibility = document.getElementById('sourceCredibility').value;
    
    const messageIndex = messages.findIndex(msg => msg.id === currentReviewId);
    if (messageIndex === -1) return;
    
    messages[messageIndex].status = status;
    messages[messageIndex].notes = notes;
    messages[messageIndex].credibility = credibility;
    messages[messageIndex].verifyTime = new Date().toLocaleString('zh-Hant');
    messages[messageIndex].reviewedBy = currentUser.id;
    
    // 更新儀表板
    updateDashboard();
    
    // 重新渲染相關視圖
    renderPublicMessages();
    renderPendingMessages();
    renderAdminMessages();
    
    // 關閉模態框
    const modal = bootstrap.Modal.getInstance(document.getElementById('reviewModal'));
    modal.hide();
    
    // 顯示成功消息
    alert('審核結果已保存！');
}

// 更新儀表板
function updateDashboard() {
    const total = messages.length;
    const pending = messages.filter(msg => msg.status === 'pending').length;
    const verified = messages.filter(msg => msg.status === 'verified').length;
    const falseMsg = messages.filter(msg => msg.status === 'false').length;
    
    document.getElementById('totalMessages').textContent = total;
    document.getElementById('pendingMessages').textContent = pending;
    document.getElementById('verifiedMessages').textContent = verified;
    document.getElementById('falseMessages').textContent = falseMsg;
    
    // 更新圖表數據
    updateCharts();
}

// 初始化圖表
function initializeCharts() {
    // 狀態分佈圖
    const statusCtx = document.getElementById('statusChart').getContext('2d');
    window.statusChart = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
            labels: ['已證實', '不實信息', '待審核'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: ['#27ae60', '#e74c3c', '#f39c12']
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
    
    // 來源可信度圖
    const sourceCtx = document.getElementById('sourceChart').getContext('2d');
    window.sourceChart = new Chart(sourceCtx, {
        type: 'bar',
        data: {
            labels: ['高可信度', '中等可信度', '低可信度'],
            datasets: [{
                label: '信息數量',
                data: [0, 0, 0],
                backgroundColor: ['#27ae60', '#f39c12', '#e74c3c']
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
    
    // 處理時間圖
    const timeCtx = document.getElementById('timeChart').getContext('2d');
    window.timeChart = new Chart(timeCtx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: '平均處理時間(分鐘)',
                data: [],
                borderColor: '#3498db',
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
    
    // 類別分佈圖
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    window.categoryChart = new Chart(categoryCtx, {
        type: 'pie',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: ['#3498db', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6']
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// 更新圖表數據
function updateCharts() {
    // 狀態分佈
    const verifiedCount = messages.filter(msg => msg.status === 'verified').length;
    const falseCount = messages.filter(msg => msg.status === 'false').length;
    const pendingCount = messages.filter(msg => msg.status === 'pending').length;
    
    window.statusChart.data.datasets[0].data = [verifiedCount, falseCount, pendingCount];
    window.statusChart.update();
    
    // 來源可信度
    const highCred = messages.filter(msg => msg.credibility === 'high').length;
    const mediumCred = messages.filter(msg => msg.credibility === 'medium').length;
    const lowCred = messages.filter(msg => msg.credibility === 'low').length;
    
    window.sourceChart.data.datasets[0].data = [highCred, mediumCred, lowCred];
    window.sourceChart.update();
}

// 更新分析圖表
function updateAnalyticsCharts() {
    // 類別分佈
    const categories = [...new Set(messages.map(msg => msg.category))];
    const categoryCounts = categories.map(cat => 
        messages.filter(msg => msg.category === cat).length
    );
    
    window.categoryChart.data.labels = categories;
    window.categoryChart.data.datasets[0].data = categoryCounts;
    window.categoryChart.update();
}

// 篩選公眾信息
function filterPublicMessages() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    
    let filtered = messages.filter(msg => msg.status !== 'pending');
    
    if (searchTerm) {
        filtered = filtered.filter(msg => 
            msg.content.toLowerCase().includes(searchTerm) || 
            msg.source.toLowerCase().includes(searchTerm)
        );
    }
    
    if (statusFilter !== 'all') {
        filtered = filtered.filter(msg => msg.status === statusFilter);
    }
    
    // 渲染篩選後的結果
    const container = document.getElementById('publicMessageList');
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="alert alert-info">沒有找到符合條件的信息</div>';
        return;
    }
    
    container.innerHTML = filtered.map(message => `
        <div class="card message-card status-${message.status}">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <h5 class="card-title">${message.content}</h5>
                    <span class="badge ${getStatusBadgeClass(message.status)}">
                        ${getStatusText(message.status)}
                    </span>
                </div>
                <p class="card-text">
                    <small class="text-muted">
                        <i class="fas fa-source me-1"></i>來源: ${message.source}
                        <span class="ms-2"><i class="fas fa-clock me-1"></i>${message.verifyTime}</span>
                    </small>
                </p>
                ${message.notes ? `<p class="card-text"><small>審核備註: ${message.notes}</small></p>` : ''}
                ${message.reviewedBy ? `<p class="card-text"><small>審核人: ${getUserName(message.reviewedBy)}</small></p>` : ''}
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">
                        <i class="fas fa-share-alt me-1"></i>轉發次數: ${message.forwardCount}
                    </small>
                    <span class="badge ${getCredibilityBadgeClass(message.credibility)}">
                        可信度: ${getCredibilityText(message.credibility)}
                    </span>
                </div>
            </div>
        </div>
    `).join('');
}

// 篩選管理員信息
function filterAdminMessages() {
    const searchTerm = document.getElementById('adminSearch').value.toLowerCase();
    
    let filtered = messages;
    
    if (searchTerm) {
        filtered = messages.filter(msg => 
            msg.content.toLowerCase().includes(searchTerm) || 
            msg.source.toLowerCase().includes(searchTerm) ||
            (msg.notes && msg.notes.toLowerCase().includes(searchTerm))
        );
    }
    
    // 渲染篩選後的結果
    const container = document.getElementById('adminMessageList');
    
    if (filtered.length === 0) {
        container.innerHTML = '<div class="alert alert-info">沒有找到符合條件的信息</div>';
        return;
    }
    
    container.innerHTML = filtered.map(message => `
        <div class="card message-card status-${message.status} mb-3">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <h5 class="card-title">${message.content}</h5>
                    <div>
                        <span class="badge ${getStatusBadgeClass(message.status)} me-1">
                            ${getStatusText(message.status)}
                        </span>
                        ${message.status === 'pending' && currentUser.role !== 'viewer' ? 
                          `<button class="btn btn-sm btn-outline-primary" onclick="openReviewModal(${message.id})">
                            <i class="fas fa-clipboard-check me-1"></i>審核
                           </button>` : ''}
                    </div>
                </div>
                <p class="card-text">
                    <small class="text-muted">
                        <i class="fas fa-source me-1"></i>來源: ${message.source}
                        <span class="ms-2"><i class="fas fa-clock me-1"></i>${message.submitTime}</span>
                        ${message.verifyTime ? `<span class="ms-2">審核: ${message.verifyTime}</span>` : ''}
                    </small>
                </p>
                ${message.notes ? `<p class="card-text"><small>審核備註: ${message.notes}</small></p>` : ''}
                ${message.reviewedBy ? `<p class="card-text"><small>審核人: ${getUserName(message.reviewedBy)}</small></p>` : ''}
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">
                        <i class="fas fa-share-alt me-1"></i>轉發次數: ${message.forwardCount}
                    </small>
                    <div>
                        <span class="badge ${getCredibilityBadgeClass(message.credibility)} me-1">
                            可信度: ${getCredibilityText(message.credibility)}
                        </span>
                        <span class="badge bg-secondary">${message.category}</span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// 工具函數
function getStatusText(status) {
    const statusMap = {
        'verified': '已證實',
        'false': '不實信息',
        'pending': '待審核'
    };
    return statusMap[status] || '未知';
}

function getStatusBadgeClass(status) {
    const classMap = {
        'verified': 'bg-success',
        'false': 'bg-danger',
        'pending': 'bg-warning'
    };
    return classMap[status] || 'bg-secondary';
}

function getCredibilityText(credibility) {
    const credMap = {
        'high': '高',
        'medium': '中',
        'low': '低'
    };
    return credMap[credibility] || '未知';
}

function getCredibilityBadgeClass(credibility) {
    const classMap = {
        'high': 'bg-success',
        'medium': 'bg-warning',
        'low': 'bg-danger'
    };
    return classMap[credibility] || 'bg-secondary';
}

function getRoleText(role) {
    const roleMap = {
        'admin': '管理員',
        'reviewer': '審核員',
        'viewer': '查看者'
    };
    return roleMap[role] || '未知';
}

function getRoleBadgeClass(role) {
    const classMap = {
        'admin': 'bg-danger',
        'reviewer': 'bg-warning',
        'viewer': 'bg-info'
    };
    return classMap[role] || 'bg-secondary';
}

function getUserName(userId) {
    const user = users.find(u => u.id === userId);
    return user ? user.name : '未知用戶';
}