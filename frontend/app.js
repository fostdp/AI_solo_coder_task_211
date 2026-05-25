let equipmentList = [];
let filteredEquipment = [];
let currentUser = null;
let currentReservationEquipment = null;
let refreshInterval = null;
let currentFloor = 'all';
let users = [];
let currentTab = 'equipment';
let heartRateSessionId = null;
let heartRateInterval = null;

const StatusLabels = {
  available: '空闲',
  in_use: '使用中',
  maintenance: '维护中'
};

const TypeLabels = {
  cardio: '有氧器械',
  strength: '力量器械',
  other: '其他'
};

const TypeIcons = {
  cardio: '🏃',
  strength: '🏋️',
  other: '💪'
};

document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
});

async function initializeApp() {
  setupEventListeners();
  await loadUsers();
  loadEquipment();
  startAutoRefresh();
}

function setupEventListeners() {
  document.getElementById('typeFilter').addEventListener('change', applyFilters);
  document.getElementById('statusFilter').addEventListener('change', applyFilters);
  document.getElementById('scanQRBtn').addEventListener('click', openQRModal);
  document.getElementById('reservationForm').addEventListener('submit', handleReservationSubmit);
  document.getElementById('userSelector').addEventListener('change', handleUserChange);
  document.getElementById('courseTypeFilter').addEventListener('change', loadCourses);
  
  document.querySelectorAll('.floor-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.floor-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      currentFloor = e.target.dataset.floor;
      applyFilters();
    });
  });
  
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      switchTab(e.target.dataset.tab);
    });
  });
}

async function loadUsers() {
  try {
    users = await api.getUsers();
    const selector = document.getElementById('userSelector');
    selector.innerHTML = '<option value="">选择用户</option>';
    users.forEach(user => {
      selector.innerHTML += `<option value="${user.id}">${user.name}</option>`;
    });
  } catch (error) {
    console.error('Failed to load users:', error);
  }
}

function handleUserChange(e) {
  currentUser = e.target.value ? users.find(u => u.id === e.target.value) : null;
  
  if (currentUser) {
    loadWorkoutStats();
    loadUserCourses();
    loadRecommendations();
  }
}

function switchTab(tabName) {
  currentTab = tabName;
  
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.tab === tabName) {
      btn.classList.add('active');
    }
  });
  
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  
  document.getElementById(`tab-${tabName}`).classList.add('active');
  
  if (tabName === 'workout' && currentUser) {
    loadWorkoutStats();
  } else if (tabName === 'courses') {
    loadCourses();
  } else if (tabName === 'recommendations') {
    loadRecommendations();
  }
}

async function loadEquipment() {
  try {
    equipmentList = await api.getAllEquipment();
    applyFilters();
  } catch (error) {
    console.error('Failed to load equipment:', error);
    showError('加载器械数据失败');
  }
}

function startAutoRefresh() {
  refreshInterval = setInterval(async () => {
    try {
      equipmentList = await api.getAllEquipment();
      applyFilters();
      
      if (heartRateSessionId) {
        updateHeartRate();
      }
    } catch (error) {
      console.error('Auto refresh failed:', error);
    }
  }, 5000);
}

function applyFilters() {
  const typeFilter = document.getElementById('typeFilter').value;
  const statusFilter = document.getElementById('statusFilter').value;

  filteredEquipment = equipmentList.filter(eq => {
    const floorMatch = currentFloor === 'all' || eq.floor === parseInt(currentFloor);
    const typeMatch = typeFilter === 'all' || eq.type === typeFilter;
    const statusMatch = statusFilter === 'all' || eq.status === statusFilter.replace('-', '_');
    return floorMatch && typeMatch && statusMatch;
  });

  updateMapTitle();
  renderEquipmentMap();
  renderEquipmentList();
  updateStats();
}

function updateMapTitle() {
  const mapContainer = document.querySelector('.gym-map-container h2');
  let title = '场馆地图';
  if (currentFloor !== 'all') {
    title += ` - 第${currentFloor}层`;
  }
  mapContainer.textContent = title;
}

function renderEquipmentMap() {
  const mapContainer = document.getElementById('gymMap');
  const mapArea = mapContainer.querySelector('.map-area');
  
  const existingMarkers = mapArea.querySelectorAll('.equipment-marker');
  existingMarkers.forEach(marker => marker.remove());

  filteredEquipment.forEach(eq => {
    const marker = document.createElement('div');
    marker.className = `equipment-marker ${eq.status}`;
    marker.style.left = `${eq.position.x}%`;
    marker.style.top = `${eq.position.y}%`;
    
    let content = `<span class="icon">${TypeIcons[eq.type] || '💪'}</span>`;
    content += `<span>${eq.name.split(' ')[0]}</span>`;
    
    if (eq.status === 'in_use' && eq.remainingTime > 0) {
      content += `<span class="time-badge">${eq.remainingTime}分钟</span>`;
    }
    
    marker.innerHTML = content;
    marker.addEventListener('click', () => openEquipmentDetail(eq.id));
    
    mapArea.appendChild(marker);
  });
}

function renderEquipmentList() {
  const listContainer = document.getElementById('equipmentList');
  listContainer.innerHTML = '';

  filteredEquipment.forEach(eq => {
    const card = document.createElement('div');
    card.className = `equipment-card ${eq.status}`;
    
    let statusInfo = '';
    if (eq.status === 'in_use') {
      statusInfo = `<span>使用者: ${eq.currentUser}</span>`;
      if (eq.remainingTime > 0) {
        statusInfo += `<span>剩余时间: ${eq.remainingTime}分钟</span>`;
      }
    }

    card.innerHTML = `
      <h4>${TypeIcons[eq.type] || '💪'} ${eq.name} <span style="font-size: 0.8rem; color: #666;">(第${eq.floor}层)</span></h4>
      <div class="card-details">
        <span>类型: ${TypeLabels[eq.type] || eq.type}</span>
        <span class="status-badge ${eq.status}">${StatusLabels[eq.status]}</span>
        ${statusInfo}
      </div>
    `;
    
    card.addEventListener('click', () => openEquipmentDetail(eq.id));
    listContainer.appendChild(card);
  });
}

function updateStats() {
  const total = equipmentList.length;
  const available = equipmentList.filter(eq => eq.status === 'available').length;
  const inUse = equipmentList.filter(eq => eq.status === 'in_use').length;
  const maintenance = equipmentList.filter(eq => eq.status === 'maintenance').length;

  document.getElementById('totalCount').textContent = total;
  document.getElementById('availableCount').textContent = available;
  document.getElementById('inUseCount').textContent = inUse;
  document.getElementById('maintenanceCount').textContent = maintenance;
}

async function openEquipmentDetail(equipmentId) {
  try {
    const equipment = await api.getEquipmentById(equipmentId);
    const reservations = await api.getReservationsByEquipment(equipmentId);
    
    renderEquipmentModal(equipment, reservations);
    document.getElementById('equipmentModal').classList.remove('hidden');
  } catch (error) {
    console.error('Failed to load equipment detail:', error);
    showError('加载器械详情失败');
  }
}

function renderEquipmentModal(equipment, reservations) {
  document.getElementById('modalTitle').textContent = equipment.name;
  
  let actionsHTML = '';
  
  if (equipment.status === 'available') {
    actionsHTML = `
      <div class="modal-actions">
        <button class="btn btn-success" onclick="startUsing('${equipment.id}')">开始使用</button>
        <button class="btn btn-primary" onclick="openReservationModal('${equipment.id}')">预约</button>
      </div>
    `;
  } else if (equipment.status === 'in_use') {
    actionsHTML = `
      <div class="timer-display">
        <div class="time">${equipment.remainingTime}:00</div>
        <div class="label">预计剩余时间</div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-danger" onclick="endUsing('${equipment.id}')">结束使用</button>
      </div>
    `;
  } else {
    actionsHTML = `<p style="color: #e74c3c; text-align: center; padding: 1rem;">器械正在维护中，暂不可用</p>`;
  }

  let reservationsHTML = '';
  const pendingReservations = reservations.filter(r => r.status === 'pending');
  if (pendingReservations.length > 0) {
    reservationsHTML = `
      <div class="detail-section">
        <h4>预约列表</h4>
        <div class="reservation-list">
          ${pendingReservations.map(r => `
            <div class="reservation-item">
              <span class="user">${r.userName}</span>
              <span class="time">${formatDateTime(r.startTime)} (${r.duration}分钟)</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  document.getElementById('modalContent').innerHTML = `
    <div class="equipment-detail">
      <div class="detail-section">
        <h4>基本信息</h4>
        <div class="detail-row">
          <span class="label">名称:</span>
          <span class="value">${equipment.name}</span>
        </div>
        <div class="detail-row">
          <span class="label">楼层:</span>
          <span class="value">第${equipment.floor}层</span>
        </div>
        <div class="detail-row">
          <span class="label">类型:</span>
          <span class="value">${TypeLabels[equipment.type] || equipment.type}</span>
        </div>
        <div class="detail-row">
          <span class="label">状态:</span>
          <span class="value status-badge ${equipment.status}">${StatusLabels[equipment.status]}</span>
        </div>
        ${equipment.status === 'in_use' ? `
          <div class="detail-row">
            <span class="label">当前使用者:</span>
            <span class="value">${equipment.currentUser}</span>
          </div>
          <div class="detail-row">
            <span class="label">已使用:</span>
            <span class="value">${equipment.elapsedTime}分钟</span>
          </div>
        ` : ''}
      </div>
      ${reservationsHTML}
      ${actionsHTML}
    </div>
  `;
}

function closeModal() {
  document.getElementById('equipmentModal').classList.add('hidden');
}

async function startUsing(equipmentId) {
  if (!currentUser) {
    showError('请先在顶部选择用户');
    return;
  }
  
  const duration = prompt('预计使用时长（分钟）:', '30');
  if (!duration || isNaN(duration)) return;

  try {
    const result = await api.startUseEquipment(equipmentId, currentUser.name, parseInt(duration), currentUser.id);
    
    if (result.heartRateSessionId) {
      heartRateSessionId = result.heartRateSessionId;
      startHeartRateMonitoring();
    }
    
    closeModal();
    loadEquipment();
    showSuccess('开始使用成功！心率监测已启动');
  } catch (error) {
    console.error('Failed to start using:', error);
    showError('开始使用失败');
  }
}

async function endUsing(equipmentId) {
  if (!confirm('确认结束使用？')) return;

  try {
    await api.endUseEquipment(equipmentId, currentUser ? currentUser.id : null);
    stopHeartRateMonitoring();
    closeModal();
    loadEquipment();
    
    if (currentUser) {
      loadWorkoutStats();
    }
    
    showSuccess('结束使用成功！');
  } catch (error) {
    console.error('Failed to end using:', error);
    showError('结束使用失败');
  }
}

function openQRModal() {
  const qrOptions = document.getElementById('qrOptions');
  qrOptions.innerHTML = equipmentList.map(eq => `
    <div class="qr-option" onclick="scanQR('${eq.qrCode}')">
      <div class="qr-icon">📱</div>
      <div class="qr-name">${eq.name}</div>
      <div class="qr-status status-badge ${eq.status}">${StatusLabels[eq.status]}</div>
    </div>
  `).join('');
  
  document.getElementById('qrModal').classList.remove('hidden');
}

function closeQRModal() {
  document.getElementById('qrModal').classList.add('hidden');
}

async function scanQR(qrCode) {
  closeQRModal();
  
  try {
    const equipment = await api.getEquipmentByQR(qrCode);
    openEquipmentDetail(equipment.id);
  } catch (error) {
    console.error('Failed to scan QR:', error);
    showError('扫码失败');
  }
}

function openReservationModal(equipmentId) {
  const equipment = equipmentList.find(eq => eq.id === equipmentId);
  if (!equipment) return;

  currentReservationEquipment = equipment;
  document.getElementById('reservationEquipmentName').textContent = equipment.name;
  
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.getElementById('reserveTime').min = now.toISOString().slice(0, 16);
  
  document.getElementById('reservationModal').classList.remove('hidden');
}

function closeReservationModal() {
  document.getElementById('reservationModal').classList.add('hidden');
  currentReservationEquipment = null;
}

async function handleReservationSubmit(event) {
  event.preventDefault();
  
  if (!currentReservationEquipment) return;
  if (!currentUser) {
    showError('请先在顶部选择用户');
    return;
  }

  const userName = document.getElementById('userName').value;
  const reserveTime = document.getElementById('reserveTime').value;
  const duration = parseInt(document.getElementById('duration').value);

  if (!userName || !reserveTime || !duration) {
    showError('请填写完整信息');
    return;
  }

  try {
    await api.createReservation(
      currentReservationEquipment.id,
      currentUser.id,
      userName,
      new Date(reserveTime).getTime(),
      duration
    );
    
    closeReservationModal();
    closeModal();
    loadEquipment();
    showSuccess('预约成功！');
  } catch (error) {
    console.error('Failed to create reservation:', error);
    if (error.status === 409 && error.conflictWith) {
      const conflictTime = formatDateTime(error.conflictWith.startTime);
      showError(`预约失败！该时段已被 ${error.conflictWith.userName} 预约（${conflictTime}，${error.conflictWith.duration}分钟）`);
    } else {
      showError(error.message || '预约失败');
    }
  }
}

function startHeartRateMonitoring() {
  const widget = document.getElementById('heartRateWidget');
  widget.classList.remove('hidden');
  document.getElementById('heartRateStatus').textContent = '正在连接蓝牙心率带...';
  
  api.connectHeartRateDevice(heartRateSessionId).then(() => {
    document.getElementById('heartRateStatus').textContent = '已连接: 蓝牙心率带 HR-3000';
  }).catch(() => {
    document.getElementById('heartRateStatus').textContent = '连接中...';
  });
  
  updateHeartRate();
  heartRateInterval = setInterval(updateHeartRate, 2000);
}

async function updateHeartRate() {
  if (!heartRateSessionId) return;
  
  try {
    const hrData = await api.generateHeartRate(heartRateSessionId);
    if (!hrData) {
      stopHeartRateMonitoring();
      return;
    }
    
    document.getElementById('currentHeartRate').textContent = hrData.heartRate;
    document.getElementById('heartRateZone').textContent = `${hrData.targetZone.min}-${hrData.targetZone.max} BPM`;
    
    const progress = (hrData.elapsedMinutes / hrData.totalDuration) * 100;
    document.getElementById('hrProgressBar').style.width = `${progress}%`;
    
    document.getElementById('hrElapsed').textContent = formatTime(hrData.elapsedMinutes);
    document.getElementById('hrTotal').textContent = formatTime(hrData.totalDuration);
    
    if (hrData.inZone) {
      document.getElementById('currentHeartRate').style.color = '#27ae60';
    } else if (hrData.heartRate > hrData.targetZone.max) {
      document.getElementById('currentHeartRate').style.color = '#e74c3c';
    } else {
      document.getElementById('currentHeartRate').style.color = '#f39c12';
    }
  } catch (error) {
    console.error('Failed to update heart rate:', error);
  }
}

function stopHeartRateMonitoring() {
  if (heartRateInterval) {
    clearInterval(heartRateInterval);
    heartRateInterval = null;
  }
  heartRateSessionId = null;
  closeHeartRateWidget();
}

function closeHeartRateWidget() {
  document.getElementById('heartRateWidget').classList.add('hidden');
}

function formatTime(minutes) {
  const mins = Math.floor(minutes);
  const secs = Math.round((minutes - mins) * 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function loadWorkoutStats() {
  if (!currentUser) {
    document.getElementById('workoutStats').innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">👤</div>
        <p>请先在顶部选择用户以查看运动记录</p>
      </div>
    `;
    return;
  }
  
  try {
    const stats = await api.getWorkoutStats(currentUser.id);
    const records = await api.getWorkoutRecords(currentUser.id, 7);
    
    renderWorkoutStats(stats);
    renderWeeklyChart(stats.weeklyRecords);
    renderWorkoutRecords(records);
    renderEquipmentBreakdown(stats.equipmentBreakdown);
  } catch (error) {
    console.error('Failed to load workout stats:', error);
  }
}

function renderWorkoutStats(stats) {
  document.getElementById('totalWorkouts').textContent = stats.totalWorkouts;
  document.getElementById('totalDuration').textContent = stats.totalDuration;
  document.getElementById('totalCalories').textContent = stats.totalCalories;
  document.getElementById('avgHeartRate').textContent = stats.avgHeartRate;
}

function renderWeeklyChart(weeklyRecords) {
  const container = document.getElementById('weeklyChart');
  const maxDuration = Math.max(...weeklyRecords.map(r => r.duration), 60);
  
  container.innerHTML = weeklyRecords.map(day => `
    <div class="chart-bar">
      <span class="value">${day.duration}</span>
      <div class="bar" style="height: ${(day.duration / maxDuration) * 100}%"></div>
      <span class="label">${day.day}</span>
    </div>
  `).join('');
}

function renderWorkoutRecords(records) {
  const container = document.getElementById('workoutRecordsList');
  
  if (records.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 1rem;">
        <p>暂无运动记录</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = records.map(record => `
    <div class="record-item">
      <div class="record-info">
        <div class="record-equipment">${TypeIcons[record.equipmentType] || '💪'} ${record.equipmentName}</div>
        <div class="record-time">${formatDateTime(record.startTime)}</div>
      </div>
      <div class="record-metrics">
        <div class="metric">
          <span class="metric-value">${record.duration}</span>
          <span class="metric-label">分钟</span>
        </div>
        <div class="metric">
          <span class="metric-value">${record.calories}</span>
          <span class="metric-label">卡路里</span>
        </div>
        <div class="metric">
          <span class="metric-value">${record.avgHeartRate}</span>
          <span class="metric-label">平均心率</span>
        </div>
      </div>
    </div>
  `).join('');
}

function renderEquipmentBreakdown(breakdown) {
  const container = document.getElementById('equipmentBreakdown');
  
  if (breakdown.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 1rem;">
        <p>暂无器械使用数据</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = breakdown.map(item => `
    <div class="breakdown-item">
      <span class="type-name">${item.typeName}</span>
      <div class="progress">
        <div class="progress-bar ${item.type}" style="width: ${item.percentage}%"></div>
      </div>
      <span class="percentage">${item.percentage}%</span>
    </div>
  `).join('');
}

async function loadCourses() {
  try {
    const courses = await api.getAllCourses();
    const typeFilter = document.getElementById('courseTypeFilter').value;
    
    const filtered = typeFilter === 'all' 
      ? courses 
      : courses.filter(c => c.equipmentType === typeFilter);
    
    renderCoursesList(filtered);
    
    if (currentUser) {
      loadUserCourses();
    }
  } catch (error) {
    console.error('Failed to load courses:', error);
  }
}

function renderCoursesList(courses) {
  const container = document.getElementById('coursesList');
  
  if (courses.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📚</div>
        <p>暂无可用课程</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = courses.map(course => {
    let availabilityBadge = '';
    if (course.isFull) {
      availabilityBadge = `<span class="availability-badge full">已满员</span>`;
    } else if (course.waitlistCount > 0) {
      availabilityBadge = `<span class="availability-badge waitlist">候补: ${course.waitlistCount}人</span>`;
    } else {
      availabilityBadge = `<span class="availability-badge available">剩余: ${course.availableSlots}位</span>`;
    }
    
    return `
      <div class="course-card ${course.isFull ? 'full' : ''}" onclick="openCourseDetail('${course.id}')">
        <div class="course-name">${course.name}</div>
        <div class="course-instructor">👨‍🏫 ${course.instructor}</div>
        <div class="course-details">
          <span class="course-detail">📅 ${formatDateTime(course.startTime)}</span>
          <span class="course-detail">⏱️ ${course.duration}分钟</span>
          <span class="course-detail">📍 第${course.floor}层</span>
          <span class="course-detail">👥 ${course.currentParticipants}/${course.maxParticipants}</span>
        </div>
        <div class="course-availability">
          ${availabilityBadge}
        </div>
      </div>
    `;
  }).join('');
}

async function loadUserCourses() {
  if (!currentUser) return;
  
  try {
    const reservations = await api.getUserCourseReservations(currentUser.id);
    renderUserCourses(reservations);
  } catch (error) {
    console.error('Failed to load user courses:', error);
  }
}

function renderUserCourses(reservations) {
  const container = document.getElementById('myCoursesList');
  const all = [...reservations.confirmed, ...reservations.waitlist];
  
  if (all.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 1rem;">
        <p>暂无预约课程</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = all.map(item => `
    <div class="my-course-item">
      <div class="course-info">
        <div class="course-title">${item.course.name}</div>
        <div class="course-time">${formatDateTime(item.course.startTime)} · ${item.course.instructor}</div>
      </div>
      <span class="status-tag ${item.status}">
        ${item.status === 'confirmed' ? '已预约' : `候补 #${item.position}`}
      </span>
      <button class="btn btn-danger" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;" 
              onclick="event.stopPropagation(); cancelCourseReservation('${item.course.id}')">
        取消
      </button>
    </div>
  `).join('');
}

async function openCourseDetail(courseId) {
  try {
    const course = await api.getCourseById(courseId);
    renderCourseModal(course);
    document.getElementById('courseModal').classList.remove('hidden');
  } catch (error) {
    console.error('Failed to load course detail:', error);
  }
}

function renderCourseModal(course) {
  document.getElementById('courseModalTitle').textContent = course.name;
  
  let actionBtn = '';
  if (currentUser) {
    const userReserved = course.participants?.some(p => p.userId === currentUser.id);
    const userInWaitlist = course.waitlist?.some(w => w.userId === currentUser.id);
    
    if (userReserved) {
      actionBtn = `<button class="btn btn-secondary" disabled>已预约</button>`;
    } else if (userInWaitlist) {
      actionBtn = `<button class="btn btn-secondary" disabled>已在候补队列</button>`;
    } else if (course.isFull) {
      actionBtn = `<button class="btn btn-primary" onclick="reserveCourse('${course.id}')">加入候补</button>`;
    } else {
      actionBtn = `<button class="btn btn-success" onclick="reserveCourse('${course.id}')">立即预约</button>`;
    }
  } else {
    actionBtn = `<button class="btn btn-secondary" disabled>请先选择用户</button>`;
  }
  
  document.getElementById('courseModalContent').innerHTML = `
    <div class="course-detail-modal">
      <div class="course-instructor">👨‍🏫 ${course.instructor}</div>
      <p style="color: #666;">${course.description}</p>
      
      <div class="detail-section">
        <h4>课程信息</h4>
        <div class="detail-row">
          <span class="label">时间:</span>
          <span class="value">${formatDateTime(course.startTime)}</span>
        </div>
        <div class="detail-row">
          <span class="label">时长:</span>
          <span class="value">${course.duration} 分钟</span>
        </div>
        <div class="detail-row">
          <span class="label">地点:</span>
          <span class="value">第${course.floor}层</span>
        </div>
        <div class="detail-row">
          <span class="label">人数:</span>
          <span class="value">${course.currentParticipants}/${course.maxParticipants} 人</span>
        </div>
        <div class="detail-row">
          <span class="label">类型:</span>
          <span class="value">${TypeLabels[course.equipmentType] || course.equipmentType}</span>
        </div>
      </div>
      
      ${course.waitlist && course.waitlist.length > 0 ? `
        <div class="detail-section">
          <h4>候补队列 (${course.waitlist.length}人)</h4>
          <div class="reservation-list">
            ${course.waitlist.slice(0, 5).map(w => `
              <div class="reservation-item">
                <span class="user">#${w.position} ${w.userName}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
      
      <div class="course-actions">
        ${actionBtn}
        <button class="btn btn-secondary" onclick="closeCourseModal()">关闭</button>
      </div>
    </div>
  `;
}

function closeCourseModal() {
  document.getElementById('courseModal').classList.add('hidden');
}

async function reserveCourse(courseId) {
  if (!currentUser) {
    showError('请先在顶部选择用户');
    return;
  }
  
  try {
    const result = await api.reserveCourse(courseId, currentUser.id, currentUser.name);
    closeCourseModal();
    loadCourses();
    showSuccess(result.message);
  } catch (error) {
    console.error('Failed to reserve course:', error);
    showError(error.message || '预约失败');
  }
}

async function cancelCourseReservation(courseId) {
  if (!currentUser) return;
  if (!confirm('确认取消该课程？')) return;
  
  try {
    const result = await api.cancelCourseReservation(courseId, currentUser.id);
    loadCourses();
    showSuccess(result.message);
  } catch (error) {
    console.error('Failed to cancel course:', error);
    showError(error.message || '取消失败');
  }
}

async function loadRecommendations() {
  try {
    const timeRec = await api.getBestExerciseTimeRecommendation();
    const equipmentStats = await api.getEquipmentUsageStats();
    let workoutStats = { recommendations: [] };
    
    if (currentUser) {
      const userStats = await api.getWorkoutStats(currentUser.id);
      workoutStats = userStats || { recommendations: [] };
    }
    
    renderBestTime(timeRec?.bestTime || '加载中...');
    renderHourlyUsageChart(timeRec?.hourlyData || []);
    renderEquipmentRanking(equipmentStats?.mostUsed || []);
    renderPersonalRecommendations(workoutStats?.recommendations || []);
  } catch (error) {
    console.error('Failed to load recommendations:', error);
  }
}

function renderBestTime(bestTime) {
  document.getElementById('bestTimeText').textContent = bestTime;
}

function renderHourlyUsageChart(hourlyData) {
  const container = document.getElementById('hourlyUsageChart');
  
  if (!hourlyData || hourlyData.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 1rem;">
        <p>暂无使用率数据</p>
      </div>
    `;
    return;
  }
  
  const maxUsage = Math.max(...hourlyData.map(d => d.usage));
  
  container.innerHTML = hourlyData.map(data => `
    <div class="chart-bar">
      <span class="value">${data.usage}%</span>
      <div class="bar" style="height: ${(data.usage / maxUsage) * 100}%"></div>
      <span class="label">${data.hour}</span>
    </div>
  `).join('');
}

function renderEquipmentRanking(equipment) {
  const container = document.getElementById('mostUsedEquipment');
  
  if (!equipment || equipment.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 1rem;">
        <p>暂无器械排行数据</p>
      </div>
    `;
    return;
  }
  
  container.innerHTML = `
    <div class="ranking-list">
      ${equipment.map((eq, index) => `
        <div class="ranking-item">
          <span class="rank ${index < 3 ? 'top-' + (index + 1) : 'other'}">${index + 1}</span>
          <span class="equipment-name">${TypeIcons[eq.type] || '💪'} ${eq.name}</span>
          <span class="usage-count">使用 ${eq.usageCount} 次</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderPersonalRecommendations(recommendations) {
  const container = document.getElementById('personalRecommendations');
  
  if (!recommendations || recommendations.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="padding: 1rem;">
        <p>${currentUser ? '暂无个性化建议，继续保持运动！' : '请先选择用户以查看个性化建议'}</p>
      </div>
    `;
    return;
  }
  
  const iconMap = {
    cardio: '🏃',
    strength: '🏋️',
    intensity: '⚡',
    time: '⏰',
    other: '💡'
  };
  
  container.innerHTML = recommendations.map(rec => `
    <div class="recommendation-item ${rec.priority}">
      <div class="rec-icon">${iconMap[rec.type] || iconMap.other}</div>
      <div class="rec-content">
        <div class="rec-title">${rec.title}</div>
        <div class="rec-message">${rec.message}</div>
      </div>
    </div>
  `).join('');
}

function formatDateTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function showSuccess(message) {
  alert('✅ ' + message);
}

function showError(message) {
  alert('❌ ' + message);
}
