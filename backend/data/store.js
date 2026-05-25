const { v4: uuidv4 } = require('uuid');

const EquipmentStatus = {
  AVAILABLE: 'available',
  IN_USE: 'in_use',
  MAINTENANCE: 'maintenance'
};

const equipment = [
  {
    id: 'eq-001',
    name: '跑步机 #1',
    type: 'cardio',
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 10, y: 10 },
    qrCode: 'qr-eq-001'
  },
  {
    id: 'eq-002',
    name: '跑步机 #2',
    type: 'cardio',
    status: EquipmentStatus.IN_USE,
    currentUser: '用户A',
    startTime: Date.now() - 15 * 60 * 1000,
    estimatedDuration: 30,
    position: { x: 30, y: 10 },
    qrCode: 'qr-eq-002'
  },
  {
    id: 'eq-003',
    name: '跑步机 #3',
    type: 'cardio',
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 50, y: 10 },
    qrCode: 'qr-eq-003'
  },
  {
    id: 'eq-004',
    name: '椭圆机 #1',
    type: 'cardio',
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 70, y: 10 },
    qrCode: 'qr-eq-004'
  },
  {
    id: 'eq-005',
    name: '动感单车 #1',
    type: 'cardio',
    status: EquipmentStatus.IN_USE,
    currentUser: '用户B',
    startTime: Date.now() - 5 * 60 * 1000,
    estimatedDuration: 45,
    position: { x: 10, y: 35 },
    qrCode: 'qr-eq-005'
  },
  {
    id: 'eq-006',
    name: '动感单车 #2',
    type: 'cardio',
    status: EquipmentStatus.MAINTENANCE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 30, y: 35 },
    qrCode: 'qr-eq-006'
  },
  {
    id: 'eq-007',
    name: '卧推架 #1',
    type: 'strength',
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 10, y: 60 },
    qrCode: 'qr-eq-007'
  },
  {
    id: 'eq-008',
    name: '深蹲架 #1',
    type: 'strength',
    status: EquipmentStatus.IN_USE,
    currentUser: '用户C',
    startTime: Date.now() - 10 * 60 * 1000,
    estimatedDuration: 40,
    position: { x: 30, y: 60 },
    qrCode: 'qr-eq-008'
  },
  {
    id: 'eq-009',
    name: '哑铃区 #1',
    type: 'strength',
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 50, y: 60 },
    qrCode: 'qr-eq-009'
  },
  {
    id: 'eq-010',
    name: '高位下拉器 #1',
    type: 'strength',
    status: EquipmentStatus.AVAILABLE,
    currentUser: null,
    startTime: null,
    estimatedDuration: 0,
    position: { x: 70, y: 60 },
    qrCode: 'qr-eq-010'
  }
];

const reservations = [];

const store = {
  EquipmentStatus,
  equipment,
  reservations,
  
  getAllEquipment() {
    return this.equipment.map(eq => this.enrichEquipment(eq));
  },
  
  getEquipmentById(id) {
    const eq = this.equipment.find(e => e.id === id);
    return eq ? this.enrichEquipment(eq) : null;
  },
  
  getEquipmentByQR(qrCode) {
    const eq = this.equipment.find(e => e.qrCode === qrCode);
    return eq ? this.enrichEquipment(eq) : null;
  },
  
  updateEquipmentStatus(id, status, user = null, duration = 0) {
    const eq = this.equipment.find(e => e.id === id);
    if (!eq) return null;
    
    eq.status = status;
    eq.currentUser = user;
    eq.startTime = status === EquipmentStatus.IN_USE ? Date.now() : null;
    eq.estimatedDuration = duration;
    
    return this.enrichEquipment(eq);
  },
  
  createReservation(equipmentId, userId, userName, startTime, duration) {
    const reservation = {
      id: uuidv4(),
      equipmentId,
      userId,
      userName,
      startTime,
      duration,
      status: 'pending',
      createdAt: Date.now()
    };
    this.reservations.push(reservation);
    return reservation;
  },
  
  getReservationsByEquipment(equipmentId) {
    return this.reservations.filter(r => r.equipmentId === equipmentId);
  },
  
  getReservationsByUser(userId) {
    return this.reservations.filter(r => r.userId === userId);
  },
  
  cancelReservation(reservationId) {
    const index = this.reservations.findIndex(r => r.id === reservationId);
    if (index !== -1) {
      this.reservations[index].status = 'cancelled';
      return this.reservations[index];
    }
    return null;
  },
  
  enrichEquipment(eq) {
    const enriched = { ...eq };
    if (eq.status === EquipmentStatus.IN_USE && eq.startTime) {
      const elapsed = Math.floor((Date.now() - eq.startTime) / 60000);
      enriched.remainingTime = Math.max(0, eq.estimatedDuration - elapsed);
      enriched.elapsedTime = elapsed;
    } else {
      enriched.remainingTime = 0;
      enriched.elapsedTime = 0;
    }
    return enriched;
  }
};

module.exports = store;
