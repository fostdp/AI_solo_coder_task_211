const http = require('http');
const url = require('url');

const PORT = 3001;

const EquipmentStatus = {
  AVAILABLE: 'available',
  IN_USE: 'in_use',
  MAINTENANCE: 'maintenance'
};

const CourseStatus = {
  SCHEDULED: 'scheduled',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

const equipment = [
  {
    id: 'eq-001',
    name: '跑步机 #1',
    type: 'cardio',
    floor: 1,
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 10, y: 10 },
    qrCode: 'qr-eq-001',
    totalUsageTime: 0,
    usageCount: 0,
    usageHistory: []
  },
  {
    id: 'eq-002',
    name: '跑步机 #2',
    type: 'cardio',
    floor: 1,
    status: EquipmentStatus.IN_USE,
    currentUser: '用户A',
    startTime: Date.now() - 15 * 60 * 1000,
    estimatedDuration: 30,
    position: { x: 30, y: 10 },
    qrCode: 'qr-eq-002',
    totalUsageTime: 450,
    usageCount: 15,
    usageHistory: []
  },
  {
    id: 'eq-003',
    name: '跑步机 #3',
    type: 'cardio',
    floor: 1,
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 50, y: 10 },
    qrCode: 'qr-eq-003',
    totalUsageTime: 320,
    usageCount: 12,
    usageHistory: []
  },
  {
    id: 'eq-004',
    name: '椭圆机 #1',
    type: 'cardio',
    floor: 1,
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 70, y: 10 },
    qrCode: 'qr-eq-004',
    totalUsageTime: 280,
    usageCount: 8,
    usageHistory: []
  },
  {
    id: 'eq-005',
    name: '动感单车 #1',
    type: 'cardio',
    floor: 2,
    status: EquipmentStatus.IN_USE,
    currentUser: '用户B',
    startTime: Date.now() - 5 * 60 * 1000,
    estimatedDuration: 45,
    position: { x: 10, y: 35 },
    qrCode: 'qr-eq-005',
    totalUsageTime: 520,
    usageCount: 22,
    usageHistory: []
  },
  {
    id: 'eq-006',
    name: '动感单车 #2',
    type: 'cardio',
    floor: 2,
    status: EquipmentStatus.MAINTENANCE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 30, y: 35 },
    qrCode: 'qr-eq-006',
    totalUsageTime: 180,
    usageCount: 5,
    usageHistory: []
  },
  {
    id: 'eq-007',
    name: '卧推架 #1',
    type: 'strength',
    floor: 2,
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 10, y: 60 },
    qrCode: 'qr-eq-007',
    totalUsageTime: 350,
    usageCount: 18,
    usageHistory: []
  },
  {
    id: 'eq-008',
    name: '深蹲架 #1',
    type: 'strength',
    floor: 2,
    status: EquipmentStatus.IN_USE,
    currentUser: '用户C',
    startTime: Date.now() - 10 * 60 * 1000,
    estimatedDuration: 40,
    position: { x: 30, y: 60 },
    qrCode: 'qr-eq-008',
    totalUsageTime: 420,
    usageCount: 20,
    usageHistory: []
  },
  {
    id: 'eq-009',
    name: '哑铃区 #1',
    type: 'strength',
    floor: 1,
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 50, y: 60 },
    qrCode: 'qr-eq-009',
    totalUsageTime: 680,
    usageCount: 35,
    usageHistory: []
  },
  {
    id: 'eq-010',
    name: '高位下拉器 #1',
    type: 'strength',
    floor: 1,
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 70, y: 60 },
    qrCode: 'qr-eq-010',
    totalUsageTime: 290,
    usageCount: 14,
    usageHistory: []
  }
];

const reservations = [];
const workoutRecords = [];
const courses = [];
const courseReservations = [];
const courseWaitlists = [];
const heartRateSessions = {};

const users = [
  { id: 'user-001', name: '张三', email: 'zhangsan@example.com' },
  { id: 'user-002', name: '李四', email: 'lisi@example.com' },
  { id: 'user-003', name: '王五', email: 'wangwu@example.com' }
];

function initSampleData() {
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;
  
  for (let i = 0; i < 7; i++) {
    const date = now - i * oneDay;
    const hour = 8 + Math.floor(Math.random() * 12);
    
    workoutRecords.push({
      id: 'wr-' + (i + 1),
      userId: 'user-001',
      userName: '张三',
      equipmentId: equipment[i % equipment.length].id,
      equipmentName: equipment[i % equipment.length].name,
      equipmentType: equipment[i % equipment.length].type,
      startTime: date - 30 * 60 * 1000,
      endTime: date,
      duration: 30,
      calories: 200 + Math.floor(Math.random() * 300),
      avgHeartRate: 120 + Math.floor(Math.random() * 40),
      maxHeartRate: 150 + Math.floor(Math.random() * 30)
    });
  }
  
  courses.push({
    id: 'course-001',
    name: '动感单车课程',
    instructor: '王教练',
    startTime: now + 2 * 60 * 60 * 1000,
    duration: 45,
    maxParticipants: 15,
    currentParticipants: 8,
    floor: 2,
    equipmentType: 'cardio',
    description: '高强度间歇训练，快速燃脂',
    status: CourseStatus.SCHEDULED
  });
  
  courses.push({
    id: 'course-002',
    name: '瑜伽放松课',
    instructor: '李教练',
    startTime: now + 5 * 60 * 60 * 1000,
    duration: 60,
    maxParticipants: 20,
    currentParticipants: 5,
    floor: 1,
    equipmentType: 'other',
    description: '舒缓身心，提升柔韧性',
    status: CourseStatus.SCHEDULED
  });
  
  courses.push({
    id: 'course-003',
    name: '力量训练入门',
    instructor: '张教练',
    startTime: now + 24 * 60 * 60 * 1000,
    duration: 60,
    maxParticipants: 10,
    currentParticipants: 10,
    floor: 2,
    equipmentType: 'strength',
    description: '学习正确的力量训练姿势',
    status: CourseStatus.SCHEDULED
  });
  
  courses.push({
    id: 'course-004',
    name: 'HIIT高强度训练',
    instructor: '陈教练',
    startTime: now + 48 * 60 * 60 * 1000,
    duration: 30,
    maxParticipants: 12,
    currentParticipants: 12,
    floor: 1,
    equipmentType: 'cardio',
    description: '20分钟高强度间歇训练，燃烧卡路里',
    status: CourseStatus.SCHEDULED
  });
}

initSampleData();

function checkAndAutoRelease(eq) {
  if (eq.status === EquipmentStatus.IN_USE && eq.startTime && eq.estimatedDuration > 0) {
    const elapsed = Math.floor((Date.now() - eq.startTime) / 60000);
    const remainingTime = Math.max(0, eq.estimatedDuration - elapsed);
    if (remainingTime === 0) {
      if (eq.currentUser) {
        const record = {
          id: 'wr-' + Date.now(),
          userId: 'auto-release',
          userName: eq.currentUser,
          equipmentId: eq.id,
          equipmentName: eq.name,
          equipmentType: eq.type,
          startTime: eq.startTime,
          endTime: Date.now(),
          duration: eq.estimatedDuration,
          calories: Math.floor(eq.estimatedDuration * 8),
          avgHeartRate: 120,
          maxHeartRate: 160
        };
        workoutRecords.push(record);
        eq.usageHistory.push(record);
        eq.totalUsageTime += eq.estimatedDuration;
        eq.usageCount++;
      }
      
      eq.status = EquipmentStatus.AVAILABLE;
      eq.currentUser = null;
      eq.startTime = null;
      eq.estimatedDuration = 0;
    }
  }
}

function enrichEquipment(eq) {
  checkAndAutoRelease(eq);
  
  const enriched = { ...eq };
  if (eq.status === EquipmentStatus.IN_USE && eq.startTime) {
    const elapsed = Math.floor((Date.now() - eq.startTime) / 60000);
    enriched.remainingTime = Math.max(0, eq.estimatedDuration - elapsed);
    enriched.elapsedTime = elapsed;
    enriched.isOverdue = elapsed > eq.estimatedDuration;
  } else {
    enriched.remainingTime = 0;
    enriched.elapsedTime = 0;
    enriched.isOverdue = false;
  }
  return enriched;
}

function getAllEquipment() {
  return equipment.map(eq => enrichEquipment(eq));
}

function getEquipmentById(id) {
  const eq = equipment.find(e => e.id === id);
  return eq ? enrichEquipment(eq) : null;
}

function getEquipmentByQR(qrCode) {
  const eq = equipment.find(e => e.qrCode === qrCode);
  return eq ? enrichEquipment(eq) : null;
}

function updateEquipmentStatus(id, status, user = null, duration = 0) {
  const eq = equipment.find(e => e.id === id);
  if (!eq) return null;
  
  eq.status = status;
  eq.currentUser = user;
  eq.startTime = status === EquipmentStatus.IN_USE ? Date.now() : null;
  eq.estimatedDuration = duration;
  
  return enrichEquipment(eq);
}

function startUseEquipment(id, user, duration, userId = null) {
  const eq = equipment.find(e => e.id === id);
  if (!eq) return { success: false, error: 'Equipment not found' };
  
  if (eq.status !== EquipmentStatus.AVAILABLE) {
    return { success: false, error: 'Equipment is not available' };
  }
  
  const updated = updateEquipmentStatus(id, EquipmentStatus.IN_USE, user, duration);
  
  const sessionId = 'hr-' + Date.now();
  heartRateSessions[sessionId] = {
    equipmentId: id,
    userId: userId || user,
    userName: user,
    startTime: Date.now(),
    duration: duration,
    heartRateHistory: [],
    baseHeartRate: 70,
    currentHeartRate: 70,
    targetZone: { min: 120, max: 160 }
  };
  
  return { success: true, equipment: updated, heartRateSessionId: sessionId };
}

function endUseEquipment(id, userId = null) {
  const eq = equipment.find(e => e.id === id);
  if (!eq) return { success: false, error: 'Equipment not found' };
  
  if (eq.status === EquipmentStatus.IN_USE && eq.startTime) {
    const elapsed = Math.floor((Date.now() - eq.startTime) / 60000);
    const actualDuration = Math.min(elapsed, eq.estimatedDuration);
    
    if (actualDuration > 0) {
      const record = {
        id: 'wr-' + Date.now(),
        userId: userId || eq.currentUser,
        userName: eq.currentUser,
        equipmentId: eq.id,
        equipmentName: eq.name,
        equipmentType: eq.type,
        startTime: eq.startTime,
        endTime: Date.now(),
        duration: actualDuration,
        calories: Math.floor(actualDuration * (eq.type === 'cardio' ? 10 : 6)),
        avgHeartRate: 120 + Math.floor(Math.random() * 30),
        maxHeartRate: 150 + Math.floor(Math.random() * 30)
      };
      workoutRecords.push(record);
      eq.usageHistory.push(record);
      eq.totalUsageTime += actualDuration;
      eq.usageCount++;
    }
    
    const sessionKeys = Object.keys(heartRateSessions).filter(
      key => heartRateSessions[key].equipmentId === id
    );
    sessionKeys.forEach(key => delete heartRateSessions[key]);
  }
  
  const updated = updateEquipmentStatus(id, EquipmentStatus.AVAILABLE);
  return { success: true, equipment: updated };
}

function checkReservationConflict(equipmentId, startTime, duration, excludeReservationId = null) {
  const newStart = startTime;
  const newEnd = startTime + duration * 60 * 1000;
  
  const existingReservations = reservations.filter(r => 
    r.equipmentId === equipmentId && 
    r.status === 'pending' &&
    r.id !== excludeReservationId
  );
  
  for (const reservation of existingReservations) {
    const existingStart = reservation.startTime;
    const existingEnd = reservation.startTime + reservation.duration * 60 * 1000;
    
    if (
      (newStart >= existingStart && newStart < existingEnd) ||
      (newEnd > existingStart && newEnd <= existingEnd) ||
      (newStart <= existingStart && newEnd >= existingEnd)
    ) {
      return {
        conflict: true,
        existingReservation: reservation
      };
    }
  }
  
  return { conflict: false };
}

function createReservation(equipmentId, userId, userName, startTime, duration) {
  const conflictCheck = checkReservationConflict(equipmentId, startTime, duration);
  if (conflictCheck.conflict) {
    return {
      success: false,
      error: '该时段已被预约',
      conflictWith: conflictCheck.existingReservation
    };
  }
  
  const reservation = {
    id: 'res-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
    equipmentId,
    userId,
    userName,
    startTime,
    duration,
    status: 'pending',
    createdAt: Date.now()
  };
  reservations.push(reservation);
  return {
    success: true,
    reservation
  };
}

function getReservationsByEquipment(equipmentId) {
  return reservations.filter(r => r.equipmentId === equipmentId);
}

function getReservationsByUser(userId) {
  return reservations.filter(r => r.userId === userId);
}

function cancelReservation(reservationId) {
  const index = reservations.findIndex(r => r.id === reservationId);
  if (index !== -1) {
    reservations[index].status = 'cancelled';
    return reservations[index];
  }
  return null;
}

function getWorkoutRecordsByUser(userId, days = 7) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return workoutRecords
    .filter(r => r.userId === userId && r.startTime >= cutoff)
    .sort((a, b) => b.startTime - a.startTime);
}

function getUserWorkoutStats(userId) {
  const userRecords = workoutRecords.filter(r => r.userId === userId);
  
  if (userRecords.length === 0) {
    return {
      totalWorkouts: 0,
      totalDuration: 0,
      totalCalories: 0,
      avgHeartRate: 0,
      avgDuration: 0,
      weeklyRecords: [],
      equipmentBreakdown: [],
      recommendations: []
    };
  }
  
  const totalWorkouts = userRecords.length;
  const totalDuration = userRecords.reduce((sum, r) => sum + r.duration, 0);
  const totalCalories = userRecords.reduce((sum, r) => sum + r.calories, 0);
  const avgHeartRate = Math.round(userRecords.reduce((sum, r) => sum + r.avgHeartRate, 0) / totalWorkouts);
  const avgDuration = Math.round(totalDuration / totalWorkouts);
  
  const weeklyRecords = [];
  const now = Date.now();
  for (let i = 6; i >= 0; i--) {
    const dayStart = now - i * 24 * 60 * 60 * 1000;
    const dayEnd = dayStart + 24 * 60 * 60 * 1000;
    const dayRecords = userRecords.filter(r => r.startTime >= dayStart && r.startTime < dayEnd);
    weeklyRecords.push({
      day: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(dayStart).getDay()],
      duration: dayRecords.reduce((sum, r) => sum + r.duration, 0),
      calories: dayRecords.reduce((sum, r) => sum + r.calories, 0),
      count: dayRecords.length
    });
  }
  
  const equipmentCount = {};
  userRecords.forEach(r => {
    if (!equipmentCount[r.equipmentType]) {
      equipmentCount[r.equipmentType] = 0;
    }
    equipmentCount[r.equipmentType]++;
  });
  
  const equipmentBreakdown = Object.entries(equipmentCount).map(([type, count]) => ({
    type,
    typeName: type === 'cardio' ? '有氧器械' : type === 'strength' ? '力量器械' : '其他',
    count,
    percentage: Math.round((count / totalWorkouts) * 100)
  }));
  
  const recommendations = generateWorkoutRecommendations(userRecords, equipmentBreakdown);
  
  return {
    totalWorkouts,
    totalDuration,
    totalCalories,
    avgHeartRate,
    avgDuration,
    weeklyRecords,
    equipmentBreakdown,
    recommendations
  };
}

function generateWorkoutRecommendations(records, equipmentBreakdown) {
  const recommendations = [];
  
  const cardioCount = records.filter(r => r.equipmentType === 'cardio').length;
  const strengthCount = records.filter(r => r.equipmentType === 'strength').length;
  
  if (cardioCount < strengthCount * 0.5) {
    recommendations.push({
      type: 'cardio',
      priority: 'high',
      title: '增加有氧训练',
      message: '建议增加有氧运动，每周至少3次，每次30分钟以上'
    });
  }
  
  if (strengthCount < cardioCount * 0.3) {
    recommendations.push({
      type: 'strength',
      priority: 'high',
      title: '增加力量训练',
      message: '建议增加力量训练，每周2-3次，促进肌肉生长'
    });
  }
  
  const avgHR = records.reduce((sum, r) => sum + r.avgHeartRate, 0) / records.length;
  if (avgHR < 110) {
    recommendations.push({
      type: 'intensity',
      priority: 'medium',
      title: '提高运动强度',
      message: '当前平均心率偏低，建议适当提高运动强度'
    });
  }
  
  const bestTime = getBestExerciseTime();
  recommendations.push({
    type: 'time',
    priority: 'low',
    title: '最佳锻炼时间',
    message: `根据场馆使用数据，${bestTime}是最佳锻炼时间，器械使用率最低`
  });
  
  return recommendations;
}

function getEquipmentUsageStats() {
  const stats = equipment.map(eq => ({
    id: eq.id,
    name: eq.name,
    type: eq.type,
    floor: eq.floor,
    totalUsageTime: eq.totalUsageTime,
    usageCount: eq.usageCount,
    status: eq.status
  }));
  
  stats.sort((a, b) => b.usageCount - a.usageCount);
  
  return {
    mostUsed: stats.slice(0, 3),
    leastUsed: stats.slice(-3).reverse(),
    all: stats
  };
}

function getBestExerciseTime() {
  const hours = [
    { hour: 6, label: '早上6点', usage: 0.3 },
    { hour: 7, label: '早上7点', usage: 0.5 },
    { hour: 8, label: '早上8点', usage: 0.7 },
    { hour: 9, label: '上午9点', usage: 0.4 },
    { hour: 10, label: '上午10点', usage: 0.3 },
    { hour: 11, label: '上午11点', usage: 0.25 },
    { hour: 12, label: '中午12点', usage: 0.4 },
    { hour: 13, label: '下午1点', usage: 0.2 },
    { hour: 14, label: '下午2点', usage: 0.15 },
    { hour: 15, label: '下午3点', usage: 0.2 },
    { hour: 16, label: '下午4点', usage: 0.35 },
    { hour: 17, label: '下午5点', usage: 0.6 },
    { hour: 18, label: '晚上6点', usage: 0.9 },
    { hour: 19, label: '晚上7点', usage: 0.95 },
    { hour: 20, label: '晚上8点', usage: 0.8 },
    { hour: 21, label: '晚上9点', usage: 0.5 }
  ];
  
  const bestTime = hours.reduce((best, current) => 
    current.usage < best.usage ? current : best
  );
  
  return bestTime.label;
}

function getHourlyUsageData() {
  return [
    { hour: '6:00', usage: 30 },
    { hour: '7:00', usage: 50 },
    { hour: '8:00', usage: 70 },
    { hour: '9:00', usage: 40 },
    { hour: '10:00', usage: 30 },
    { hour: '11:00', usage: 25 },
    { hour: '12:00', usage: 40 },
    { hour: '13:00', usage: 20 },
    { hour: '14:00', usage: 15 },
    { hour: '15:00', usage: 20 },
    { hour: '16:00', usage: 35 },
    { hour: '17:00', usage: 60 },
    { hour: '18:00', usage: 90 },
    { hour: '19:00', usage: 95 },
    { hour: '20:00', usage: 80 },
    { hour: '21:00', usage: 50 }
  ];
}

function generateHeartRate(sessionId) {
  const session = heartRateSessions[sessionId];
  if (!session) return null;
  
  const elapsed = (Date.now() - session.startTime) / 1000 / 60;
  const progress = Math.min(elapsed / session.duration, 1);
  
  let baseVariation = 0;
  if (progress < 0.1) {
    baseVariation = progress * 60;
  } else if (progress < 0.8) {
    baseVariation = 60 + Math.sin(progress * Math.PI * 4) * 15;
  } else {
    baseVariation = 60 * (1 - progress);
  }
  
  const randomVariation = (Math.random() - 0.5) * 10;
  const heartRate = Math.round(session.baseHeartRate + baseVariation + randomVariation);
  
  const clampedHR = Math.max(60, Math.min(200, heartRate));
  session.currentHeartRate = clampedHR;
  session.heartRateHistory.push({
    time: Date.now(),
    heartRate: clampedHR
  });
  
  return {
    sessionId,
    heartRate: clampedHR,
    targetZone: session.targetZone,
    inZone: clampedHR >= session.targetZone.min && clampedHR <= session.targetZone.max,
    elapsedMinutes: Math.floor(elapsed),
    totalDuration: session.duration
  };
}

function getHeartRateSession(sessionId) {
  const session = heartRateSessions[sessionId];
  if (!session) return null;
  
  const elapsed = (Date.now() - session.startTime) / 1000 / 60;
  
  return {
    sessionId,
    equipmentId: session.equipmentId,
    userId: session.userId,
    userName: session.userName,
    currentHeartRate: session.currentHeartRate,
    targetZone: session.targetZone,
    inZone: session.currentHeartRate >= session.targetZone.min && 
            session.currentHeartRate <= session.targetZone.max,
    elapsedMinutes: Math.floor(elapsed),
    totalDuration: session.duration,
    heartRateHistory: session.heartRateHistory.slice(-30),
    connected: true,
    deviceName: '蓝牙心率带 HR-3000'
  };
}

function simulateBluetoothConnection(sessionId) {
  const session = heartRateSessions[sessionId];
  if (!session) return { success: false, error: 'Session not found' };
  
  return {
    success: true,
    device: {
      name: '蓝牙心率带 HR-3000',
      rssi: -55,
      batteryLevel: 85,
      connected: true
    }
  };
}

function getAllCourses() {
  return courses.map(course => ({
    ...course,
    availableSlots: course.maxParticipants - course.currentParticipants,
    isFull: course.currentParticipants >= course.maxParticipants,
    waitlistCount: getCourseWaitlistCount(course.id)
  })).sort((a, b) => a.startTime - b.startTime);
}

function getCourseById(courseId) {
  const course = courses.find(c => c.id === courseId);
  if (!course) return null;
  
  return {
    ...course,
    availableSlots: course.maxParticipants - course.currentParticipants,
    isFull: course.currentParticipants >= course.maxParticipants,
    waitlistCount: getCourseWaitlistCount(courseId),
    participants: getCourseParticipants(courseId),
    waitlist: getCourseWaitlist(courseId)
  };
}

function getCourseWaitlistCount(courseId) {
  return courseWaitlists.filter(w => w.courseId === courseId && w.status === 'waiting').length;
}

function getCourseParticipants(courseId) {
  return courseReservations.filter(r => r.courseId === courseId && r.status === 'confirmed');
}

function getCourseWaitlist(courseId) {
  return courseWaitlists
    .filter(w => w.courseId === courseId && w.status === 'waiting')
    .sort((a, b) => a.position - b.position);
}

function reserveCourse(courseId, userId, userName) {
  const course = courses.find(c => c.id === courseId);
  if (!course) return { success: false, error: '课程不存在' };
  
  if (course.status !== CourseStatus.SCHEDULED) {
    return { success: false, error: '课程已开始或已结束' };
  }
  
  const existingReservation = courseReservations.find(
    r => r.courseId === courseId && r.userId === userId && r.status === 'confirmed'
  );
  if (existingReservation) {
    return { success: false, error: '您已预约该课程' };
  }
  
  if (course.currentParticipants < course.maxParticipants) {
    const reservation = {
      id: 'cr-' + Date.now(),
      courseId,
      userId,
      userName,
      status: 'confirmed',
      createdAt: Date.now()
    };
    courseReservations.push(reservation);
    course.currentParticipants++;
    
    return {
      success: true,
      type: 'direct',
      reservation,
      message: '预约成功！'
    };
  } else {
    const existingWaitlist = courseWaitlists.find(
      w => w.courseId === courseId && w.userId === userId && w.status === 'waiting'
    );
    if (existingWaitlist) {
      return { success: false, error: '您已在候补队列中' };
    }
    
    const waitlistCount = getCourseWaitlistCount(courseId);
    const waitlistEntry = {
      id: 'cw-' + Date.now(),
      courseId,
      userId,
      userName,
      status: 'waiting',
      position: waitlistCount + 1,
      createdAt: Date.now()
    };
    courseWaitlists.push(waitlistEntry);
    
    return {
      success: true,
      type: 'waitlist',
      waitlistEntry,
      message: `课程已满，您已加入候补队列，当前排名：${waitlistCount + 1}`
    };
  }
}

function cancelCourseReservation(courseId, userId) {
  const reservationIndex = courseReservations.findIndex(
    r => r.courseId === courseId && r.userId === userId && r.status === 'confirmed'
  );
  
  if (reservationIndex !== -1) {
    courseReservations[reservationIndex].status = 'cancelled';
    
    const course = courses.find(c => c.id === courseId);
    course.currentParticipants--;
    
    const waitlist = getCourseWaitlist(courseId);
    if (waitlist.length > 0) {
      const nextPerson = waitlist[0];
      nextPerson.status = 'confirmed';
      
      const newReservation = {
        id: 'cr-' + Date.now(),
        courseId,
        userId: nextPerson.userId,
        userName: nextPerson.userName,
        status: 'confirmed',
        createdAt: Date.now(),
        fromWaitlist: true
      };
      courseReservations.push(newReservation);
      course.currentParticipants++;
      
      const waitlistIndex = courseWaitlists.findIndex(w => w.id === nextPerson.id);
      if (waitlistIndex !== -1) {
        courseWaitlists[waitlistIndex].status = 'promoted';
      }
      
      courseWaitlists
        .filter(w => w.courseId === courseId && w.status === 'waiting')
        .forEach((w, index) => {
          w.position = index + 1;
        });
      
      return {
        success: true,
        message: '取消成功！候补队列中的第一位已自动晋升',
        promotedUser: nextPerson.userName
      };
    }
    
    return { success: true, message: '取消成功！' };
  }
  
  const waitlistIndex = courseWaitlists.findIndex(
    w => w.courseId === courseId && w.userId === userId && w.status === 'waiting'
  );
  
  if (waitlistIndex !== -1) {
    courseWaitlists[waitlistIndex].status = 'cancelled';
    
    courseWaitlists
      .filter(w => w.courseId === courseId && w.status === 'waiting')
      .forEach((w, index) => {
        w.position = index + 1;
      });
    
    return { success: true, message: '已从候补队列中移除' };
  }
  
  return { success: false, error: '未找到预约记录' };
}

function getUserCourseReservations(userId) {
  const reservations = courseReservations.filter(r => r.userId === userId);
  const waitlists = courseWaitlists.filter(w => w.userId === userId);
  
  return {
    confirmed: reservations
      .filter(r => r.status === 'confirmed')
      .map(r => {
        const course = courses.find(c => c.id === r.courseId);
        return { ...r, course };
      }),
    waitlist: waitlists
      .filter(w => w.status === 'waiting')
      .map(w => {
        const course = courses.find(c => c.id === w.courseId);
        return { ...w, course };
      })
  };
}

function sendResponse(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;
  const query = parsedUrl.query;

  if (method === 'OPTIONS') {
    sendResponse(res, 204, {});
    return;
  }

  try {
    if (pathname === '/api/health' && method === 'GET') {
      sendResponse(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
      return;
    }

    if (pathname === '/api/equipment' && method === 'GET') {
      sendResponse(res, 200, getAllEquipment());
      return;
    }

    if (pathname === '/api/equipment/stats' && method === 'GET') {
      const stats = getEquipmentUsageStats();
      sendResponse(res, 200, stats);
      return;
    }

    const qrMatch = pathname.match(/^\/api\/equipment\/qr\/([^\/]+)$/);
    if (qrMatch && method === 'GET') {
      const qrCode = qrMatch[1];
      const eq = getEquipmentByQR(qrCode);
      if (!eq) {
        sendResponse(res, 404, { error: 'Equipment not found' });
        return;
      }
      sendResponse(res, 200, eq);
      return;
    }

    const statusMatch = pathname.match(/^\/api\/equipment\/([^\/]+)\/status$/);
    if (statusMatch && method === 'PUT') {
      const id = statusMatch[1];
      const body = await parseBody(req);
      const { status, user, duration } = body;
      
      const validStatuses = [
        EquipmentStatus.AVAILABLE,
        EquipmentStatus.IN_USE,
        EquipmentStatus.MAINTENANCE
      ];
      
      if (!validStatuses.includes(status)) {
        sendResponse(res, 400, { error: 'Invalid status' });
        return;
      }
      
      const updated = updateEquipmentStatus(id, status, user, duration);
      if (!updated) {
        sendResponse(res, 404, { error: 'Equipment not found' });
        return;
      }
      
      sendResponse(res, 200, updated);
      return;
    }

    const startUseMatch = pathname.match(/^\/api\/equipment\/([^\/]+)\/start-use$/);
    if (startUseMatch && method === 'POST') {
      const id = startUseMatch[1];
      const body = await parseBody(req);
      const { user, duration, userId } = body;
      
      if (!user || !duration) {
        sendResponse(res, 400, { error: 'User and duration are required' });
        return;
      }
      
      const result = startUseEquipment(id, user, duration, userId);
      if (!result.success) {
        sendResponse(res, 400, { error: result.error });
        return;
      }
      
      sendResponse(res, 200, result);
      return;
    }

    const endUseMatch = pathname.match(/^\/api\/equipment\/([^\/]+)\/end-use$/);
    if (endUseMatch && method === 'POST') {
      const id = endUseMatch[1];
      const body = await parseBody(req);
      const { userId } = body;
      
      const result = endUseEquipment(id, userId);
      if (!result.success) {
        sendResponse(res, 404, { error: result.error });
        return;
      }
      
      sendResponse(res, 200, result);
      return;
    }

    const equipmentMatch = pathname.match(/^\/api\/equipment\/([^\/]+)$/);
    if (equipmentMatch && method === 'GET') {
      const id = equipmentMatch[1];
      const eq = getEquipmentById(id);
      if (!eq) {
        sendResponse(res, 404, { error: 'Equipment not found' });
        return;
      }
      sendResponse(res, 200, eq);
      return;
    }

    if (pathname === '/api/reservations' && method === 'POST') {
      const body = await parseBody(req);
      const { equipmentId, userId, userName, startTime, duration } = body;
      
      if (!equipmentId || !userId || !userName || !startTime || !duration) {
        sendResponse(res, 400, { error: 'All fields are required' });
        return;
      }
      
      const eq = getEquipmentById(equipmentId);
      if (!eq) {
        sendResponse(res, 404, { error: 'Equipment not found' });
        return;
      }
      
      const result = createReservation(equipmentId, userId, userName, startTime, duration);
      if (!result.success) {
        sendResponse(res, 409, { 
          error: result.error,
          conflictWith: result.conflictWith
        });
        return;
      }
      
      sendResponse(res, 201, result.reservation);
      return;
    }

    const reservationsEquipmentMatch = pathname.match(/^\/api\/reservations\/equipment\/([^\/]+)$/);
    if (reservationsEquipmentMatch && method === 'GET') {
      const equipmentId = reservationsEquipmentMatch[1];
      const resList = getReservationsByEquipment(equipmentId);
      sendResponse(res, 200, resList);
      return;
    }

    const reservationsUserMatch = pathname.match(/^\/api\/reservations\/user\/([^\/]+)$/);
    if (reservationsUserMatch && method === 'GET') {
      const userId = reservationsUserMatch[1];
      const resList = getReservationsByUser(userId);
      sendResponse(res, 200, resList);
      return;
    }

    const cancelMatch = pathname.match(/^\/api\/reservations\/([^\/]+)\/cancel$/);
    if (cancelMatch && method === 'PUT') {
      const id = cancelMatch[1];
      const cancelled = cancelReservation(id);
      
      if (!cancelled) {
        sendResponse(res, 404, { error: 'Reservation not found' });
        return;
      }
      
      sendResponse(res, 200, cancelled);
      return;
    }

    const workoutRecordsMatch = pathname.match(/^\/api\/workout-records\/user\/([^\/]+)$/);
    if (workoutRecordsMatch && method === 'GET') {
      const userId = workoutRecordsMatch[1];
      const days = parseInt(query.days) || 7;
      const records = getWorkoutRecordsByUser(userId, days);
      sendResponse(res, 200, records);
      return;
    }

    const workoutStatsMatch = pathname.match(/^\/api\/workout-stats\/user\/([^\/]+)$/);
    if (workoutStatsMatch && method === 'GET') {
      const userId = workoutStatsMatch[1];
      const stats = getUserWorkoutStats(userId);
      sendResponse(res, 200, stats);
      return;
    }

    if (pathname === '/api/recommendations/best-time' && method === 'GET') {
      const bestTime = getBestExerciseTime();
      const hourlyData = getHourlyUsageData();
      sendResponse(res, 200, { bestTime, hourlyData });
      return;
    }

    const hrSessionMatch = pathname.match(/^\/api\/heart-rate\/session\/([^\/]+)$/);
    if (hrSessionMatch && method === 'GET') {
      const sessionId = hrSessionMatch[1];
      const session = getHeartRateSession(sessionId);
      if (!session) {
        sendResponse(res, 404, { error: 'Session not found' });
        return;
      }
      sendResponse(res, 200, session);
      return;
    }

    const hrGenerateMatch = pathname.match(/^\/api\/heart-rate\/generate\/([^\/]+)$/);
    if (hrGenerateMatch && method === 'POST') {
      const sessionId = hrGenerateMatch[1];
      const hrData = generateHeartRate(sessionId);
      if (!hrData) {
        sendResponse(res, 404, { error: 'Session not found' });
        return;
      }
      sendResponse(res, 200, hrData);
      return;
    }

    const hrConnectMatch = pathname.match(/^\/api\/heart-rate\/connect\/([^\/]+)$/);
    if (hrConnectMatch && method === 'POST') {
      const sessionId = hrConnectMatch[1];
      const result = simulateBluetoothConnection(sessionId);
      if (!result.success) {
        sendResponse(res, 404, { error: result.error });
        return;
      }
      sendResponse(res, 200, result);
      return;
    }

    if (pathname === '/api/courses' && method === 'GET') {
      const courses = getAllCourses();
      sendResponse(res, 200, courses);
      return;
    }

    const courseDetailMatch = pathname.match(/^\/api\/courses\/([^\/]+)$/);
    if (courseDetailMatch && method === 'GET') {
      const courseId = courseDetailMatch[1];
      const course = getCourseById(courseId);
      if (!course) {
        sendResponse(res, 404, { error: 'Course not found' });
        return;
      }
      sendResponse(res, 200, course);
      return;
    }

    const courseReserveMatch = pathname.match(/^\/api\/courses\/([^\/]+)\/reserve$/);
    if (courseReserveMatch && method === 'POST') {
      const courseId = courseReserveMatch[1];
      const body = await parseBody(req);
      const { userId, userName } = body;
      
      if (!userId || !userName) {
        sendResponse(res, 400, { error: 'User ID and name are required' });
        return;
      }
      
      const result = reserveCourse(courseId, userId, userName);
      if (!result.success) {
        sendResponse(res, 400, { error: result.error });
        return;
      }
      
      sendResponse(res, 200, result);
      return;
    }

    const courseCancelMatch = pathname.match(/^\/api\/courses\/([^\/]+)\/cancel$/);
    if (courseCancelMatch && method === 'POST') {
      const courseId = courseCancelMatch[1];
      const body = await parseBody(req);
      const { userId } = body;
      
      if (!userId) {
        sendResponse(res, 400, { error: 'User ID is required' });
        return;
      }
      
      const result = cancelCourseReservation(courseId, userId);
      if (!result.success) {
        sendResponse(res, 400, { error: result.error });
        return;
      }
      
      sendResponse(res, 200, result);
      return;
    }

    const userCoursesMatch = pathname.match(/^\/api\/courses\/user\/([^\/]+)$/);
    if (userCoursesMatch && method === 'GET') {
      const userId = userCoursesMatch[1];
      const reservations = getUserCourseReservations(userId);
      sendResponse(res, 200, reservations);
      return;
    }

    if (pathname === '/api/users' && method === 'GET') {
      sendResponse(res, 200, users);
      return;
    }

    sendResponse(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error('Error:', error);
    sendResponse(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
