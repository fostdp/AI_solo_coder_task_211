const API_BASE_URL = 'http://localhost:3001/api';

const api = {
  async getAllEquipment() {
    const response = await fetch(`${API_BASE_URL}/equipment`);
    return response.json();
  },

  async getEquipmentById(id) {
    const response = await fetch(`${API_BASE_URL}/equipment/${id}`);
    return response.json();
  },

  async getEquipmentByQR(qrCode) {
    const response = await fetch(`${API_BASE_URL}/equipment/qr/${qrCode}`);
    return response.json();
  },

  async updateEquipmentStatus(id, status, user = null, duration = 0) {
    const response = await fetch(`${API_BASE_URL}/equipment/${id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status, user, duration })
    });
    return response.json();
  },

  async startUseEquipment(id, user, duration, userId = null) {
    const response = await fetch(`${API_BASE_URL}/equipment/${id}/start-use`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ user, duration, userId })
    });
    return response.json();
  },

  async endUseEquipment(id, userId = null) {
    const response = await fetch(`${API_BASE_URL}/equipment/${id}/end-use`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId })
    });
    return response.json();
  },

  async createReservation(equipmentId, userId, userName, startTime, duration) {
    const response = await fetch(`${API_BASE_URL}/reservations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ equipmentId, userId, userName, startTime, duration })
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      const error = new Error(data.error || '预约失败');
      error.status = response.status;
      error.conflictWith = data.conflictWith;
      throw error;
    }
    
    return data;
  },

  async getReservationsByEquipment(equipmentId) {
    const response = await fetch(`${API_BASE_URL}/reservations/equipment/${equipmentId}`);
    return response.json();
  },

  async getReservationsByUser(userId) {
    const response = await fetch(`${API_BASE_URL}/reservations/user/${userId}`);
    return response.json();
  },

  async cancelReservation(reservationId) {
    const response = await fetch(`${API_BASE_URL}/reservations/${reservationId}/cancel`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    return response.json();
  },

  async getWorkoutRecords(userId, days = 7) {
    const response = await fetch(`${API_BASE_URL}/workout-records/user/${userId}?days=${days}`);
    return response.json();
  },

  async getWorkoutStats(userId) {
    const response = await fetch(`${API_BASE_URL}/workout-stats/user/${userId}`);
    return response.json();
  },

  async getEquipmentUsageStats() {
    const response = await fetch(`${API_BASE_URL}/equipment/stats`);
    return response.json();
  },

  async getBestExerciseTimeRecommendation() {
    const response = await fetch(`${API_BASE_URL}/recommendations/best-time`);
    return response.json();
  },

  async getHeartRateSession(sessionId) {
    const response = await fetch(`${API_BASE_URL}/heart-rate/session/${sessionId}`);
    return response.json();
  },

  async generateHeartRate(sessionId) {
    const response = await fetch(`${API_BASE_URL}/heart-rate/generate/${sessionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    return response.json();
  },

  async connectHeartRateDevice(sessionId) {
    const response = await fetch(`${API_BASE_URL}/heart-rate/connect/${sessionId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    return response.json();
  },

  async getAllCourses() {
    const response = await fetch(`${API_BASE_URL}/courses`);
    return response.json();
  },

  async getCourseById(courseId) {
    const response = await fetch(`${API_BASE_URL}/courses/${courseId}`);
    return response.json();
  },

  async reserveCourse(courseId, userId, userName) {
    const response = await fetch(`${API_BASE_URL}/courses/${courseId}/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId, userName })
    });
    return response.json();
  },

  async cancelCourseReservation(courseId, userId) {
    const response = await fetch(`${API_BASE_URL}/courses/${courseId}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId })
    });
    return response.json();
  },

  async getUserCourseReservations(userId) {
    const response = await fetch(`${API_BASE_URL}/courses/user/${userId}`);
    return response.json();
  },

  async getUsers() {
    const response = await fetch(`${API_BASE_URL}/users`);
    return response.json();
  }
};
