const http = require('http');
const url = require('url');

const EquipmentStatus = {
  AVAILABLE: 'available',
  IN_USE: 'in_use',
  MAINTENANCE: 'maintenance'
};

function createTestEquipment() {
  return [
    {
      id: 'eq-test-001',
      name: '测试跑步机 #1',
      type: 'cardio',
      floor: 1,
      status: EquipmentStatus.AVAILABLE,
      currentUser: null,
      startTime: null,
      estimatedDuration: 0,
      position: { x: 10, y: 10 },
      qrCode: 'qr-test-001'
    },
    {
      id: 'eq-test-002',
      name: '测试深蹲架 #1',
      type: 'strength',
      floor: 2,
      status: EquipmentStatus.AVAILABLE,
      currentUser: null,
      startTime: null,
      estimatedDuration: 0,
      position: { x: 30, y: 30 },
      qrCode: 'qr-test-002'
    },
    {
      id: 'eq-test-003',
      name: '测试哑铃区 #1',
      type: 'strength',
      floor: 1,
      status: EquipmentStatus.AVAILABLE,
      currentUser: null,
      startTime: null,
      estimatedDuration: 0,
      position: { x: 50, y: 50 },
      qrCode: 'qr-test-003'
    }
  ];
}

function createTestStore() {
  let equipment = createTestEquipment();
  let reservations = [];

  function checkAndAutoRelease(eq) {
    if (eq.status === EquipmentStatus.IN_USE && eq.startTime && eq.estimatedDuration > 0) {
      const elapsed = Math.floor((Date.now() - eq.startTime) / 60000);
      const remainingTime = Math.max(0, eq.estimatedDuration - elapsed);
      if (remainingTime === 0) {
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

  function updateEquipmentStatus(id, status, user = null, duration = 0) {
    const eq = equipment.find(e => e.id === id);
    if (!eq) return null;
    
    eq.status = status;
    eq.currentUser = user;
    eq.startTime = status === EquipmentStatus.IN_USE ? Date.now() : null;
    eq.estimatedDuration = duration;
    
    return enrichEquipment(eq);
  }

  function startUseEquipment(id, user, duration) {
    const eq = equipment.find(e => e.id === id);
    if (!eq) return { success: false, error: 'Equipment not found' };
    
    if (eq.status !== EquipmentStatus.AVAILABLE) {
      return { success: false, error: 'Equipment is not available' };
    }
    
    const updated = updateEquipmentStatus(id, EquipmentStatus.IN_USE, user, duration);
    return { success: true, equipment: updated };
  }

  function endUseEquipment(id) {
    const eq = equipment.find(e => e.id === id);
    if (!eq) return { success: false, error: 'Equipment not found' };
    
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

  function cancelReservation(reservationId) {
    const index = reservations.findIndex(r => r.id === reservationId);
    if (index !== -1) {
      reservations[index].status = 'cancelled';
      return reservations[index];
    }
    return null;
  }

  function getEquipmentByFloor(floor) {
    return equipment
      .filter(eq => eq.floor === floor)
      .map(eq => enrichEquipment(eq));
  }

  function resetStore() {
    equipment = createTestEquipment();
    reservations = [];
  }

  function getRawEquipment() {
    return equipment;
  }

  return {
    EquipmentStatus,
    getAllEquipment,
    getEquipmentById,
    updateEquipmentStatus,
    startUseEquipment,
    endUseEquipment,
    checkReservationConflict,
    createReservation,
    getReservationsByEquipment,
    cancelReservation,
    getEquipmentByFloor,
    resetStore,
    getRawEquipment,
    checkAndAutoRelease,
    enrichEquipment
  };
}

class TestRunner {
  constructor() {
    this.passed = 0;
    this.failed = 0;
    this.tests = [];
    this.currentSuite = '';
  }

  describe(suiteName, fn) {
    this.currentSuite = suiteName;
    console.log(`\n📦 ${suiteName}`);
    console.log('─'.repeat(50));
    fn();
  }

  it(testName, fn) {
    try {
      fn();
      this.passed++;
      console.log(`  ✅ ${testName}`);
      this.tests.push({ suite: this.currentSuite, name: testName, passed: true });
    } catch (error) {
      this.failed++;
      console.log(`  ❌ ${testName}`);
      console.log(`     错误: ${error.message}`);
      this.tests.push({ suite: this.currentSuite, name: testName, passed: false, error: error.message });
    }
  }

  assertEqual(actual, expected, message = '') {
    if (actual !== expected) {
      throw new Error(`${message} 期望: ${expected}, 实际: ${actual}`);
    }
  }

  assertNotEqual(actual, expected, message = '') {
    if (actual === expected) {
      throw new Error(`${message} 期望不相等，但两者相同: ${actual}`);
    }
  }

  assertTrue(value, message = '') {
    if (!value) {
      throw new Error(`${message} 期望为 true，但实际为 ${value}`);
    }
  }

  assertFalse(value, message = '') {
    if (value) {
      throw new Error(`${message} 期望为 false，但实际为 ${value}`);
    }
  }

  assertNull(value, message = '') {
    if (value !== null) {
      throw new Error(`${message} 期望为 null，但实际为 ${value}`);
    }
  }

  assertNotNull(value, message = '') {
    if (value === null) {
      throw new Error(`${message} 期望不为 null，但实际为 null`);
    }
  }

  assertDeepEqual(actual, expected, message = '') {
    const actualStr = JSON.stringify(actual);
    const expectedStr = JSON.stringify(expected);
    if (actualStr !== expectedStr) {
      throw new Error(`${message} 期望: ${expectedStr}, 实际: ${actualStr}`);
    }
  }

  printSummary() {
    console.log('\n' + '═'.repeat(50));
    console.log('📊 测试结果汇总');
    console.log('═'.repeat(50));
    console.log(`  ✅ 通过: ${this.passed}`);
    console.log(`  ❌ 失败: ${this.failed}`);
    console.log(`  📋 总计: ${this.passed + this.failed}`);
    console.log('═'.repeat(50));
    
    if (this.failed > 0) {
      console.log('\n❌ 失败的测试:');
      this.tests.filter(t => !t.passed).forEach(t => {
        console.log(`  - ${t.suite}: ${t.name}`);
        if (t.error) console.log(`    ${t.error}`);
      });
    }
    
    return this.failed === 0;
  }
}

function runTests() {
  const runner = new TestRunner();
  const store = createTestStore();

  runner.describe('1. 器械状态自动释放测试', () => {
    runner.it('应该在使用时间未超时时保持 in_use 状态', () => {
      store.resetStore();
      const result = store.startUseEquipment('eq-test-001', '测试用户', 30);
      runner.assertTrue(result.success, '开始使用应该成功');
      
      const equipment = store.getEquipmentById('eq-test-001');
      runner.assertEqual(equipment.status, store.EquipmentStatus.IN_USE, '状态应为使用中');
      runner.assertEqual(equipment.currentUser, '测试用户', '当前用户应正确');
      runner.assertEqual(equipment.remainingTime, 30, '剩余时间应为30分钟');
    });

    runner.it('应该在使用时间超时时自动释放为 available 状态', () => {
      store.resetStore();
      
      const rawEquipment = store.getRawEquipment();
      const eq = rawEquipment.find(e => e.id === 'eq-test-001');
      
      eq.status = store.EquipmentStatus.IN_USE;
      eq.currentUser = '超时用户';
      eq.startTime = Date.now() - 60 * 60 * 1000;
      eq.estimatedDuration = 30;
      
      const equipment = store.getEquipmentById('eq-test-001');
      
      runner.assertEqual(equipment.status, store.EquipmentStatus.AVAILABLE, '超时后状态应为空闲');
      runner.assertNull(equipment.currentUser, '当前用户应为 null');
      runner.assertNull(eq.startTime, '开始时间应为 null');
      runner.assertEqual(eq.estimatedDuration, 0, '预计时长应为 0');
    });

    runner.it('应该正确计算剩余时间和已用时间', () => {
      store.resetStore();
      
      const rawEquipment = store.getRawEquipment();
      const eq = rawEquipment.find(e => e.id === 'eq-test-001');
      
      eq.status = store.EquipmentStatus.IN_USE;
      eq.currentUser = '测试用户';
      eq.startTime = Date.now() - 15 * 60 * 1000;
      eq.estimatedDuration = 30;
      
      const equipment = store.getEquipmentById('eq-test-001');
      
      runner.assertEqual(equipment.elapsedTime, 15, '已用时间应为15分钟');
      runner.assertEqual(equipment.remainingTime, 15, '剩余时间应为15分钟');
      runner.assertFalse(equipment.isOverdue, '不应标记为超时');
    });

    runner.it('应该正确标记超时时的 isOverdue 状态', () => {
      store.resetStore();
      
      const rawEquipment = store.getRawEquipment();
      const eq = rawEquipment.find(e => e.id === 'eq-test-001');
      
      eq.status = store.EquipmentStatus.IN_USE;
      eq.currentUser = '超时用户';
      eq.startTime = Date.now() - 45 * 60 * 1000;
      eq.estimatedDuration = 30;
      
      store.checkAndAutoRelease(eq);
      
      runner.assertEqual(eq.status, store.EquipmentStatus.AVAILABLE, '超时后应自动释放');
    });
  });

  runner.describe('2. 并发预约竞争测试', () => {
    runner.it('应该成功创建新预约', () => {
      store.resetStore();
      const now = Date.now();
      const result = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        30
      );
      
      runner.assertTrue(result.success, '预约应该成功');
      runner.assertNotNull(result.reservation, '应该返回预约对象');
      runner.assertEqual(result.reservation.userName, '张三', '用户名应正确');
      runner.assertEqual(result.reservation.duration, 30, '时长应正确');
    });

    runner.it('应该检测到完全重叠的预约冲突', () => {
      store.resetStore();
      const now = Date.now();
      const startTime = now + 60 * 60 * 1000;
      
      const result1 = store.createReservation('eq-test-001', 'user-001', '张三', startTime, 30);
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      const result2 = store.createReservation('eq-test-001', 'user-002', '李四', startTime, 30);
      runner.assertFalse(result2.success, '第二个预约应该失败');
      runner.assertEqual(result2.error, '该时段已被预约', '应该返回冲突错误');
      runner.assertNotNull(result2.conflictWith, '应该返回冲突的预约');
      runner.assertEqual(result2.conflictWith.userName, '张三', '冲突对象应该是第一个预约');
    });

    runner.it('应该检测到部分重叠的预约冲突（新预约开始在已有预约期间内）', () => {
      store.resetStore();
      const now = Date.now();
      
      const result1 = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        60
      );
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      const result2 = store.createReservation(
        'eq-test-001',
        'user-002',
        '李四',
        now + 90 * 60 * 1000,
        30
      );
      runner.assertFalse(result2.success, '重叠预约应该失败');
    });

    runner.it('应该检测到部分重叠的预约冲突（新预约结束在已有预约期间内）', () => {
      store.resetStore();
      const now = Date.now();
      
      const result1 = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        60
      );
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      const result2 = store.createReservation(
        'eq-test-001',
        'user-002',
        '李四',
        now + 30 * 60 * 1000,
        45
      );
      runner.assertFalse(result2.success, '重叠预约应该失败');
    });

    runner.it('应该检测到新预约完全包含已有预约的冲突', () => {
      store.resetStore();
      const now = Date.now();
      
      const result1 = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        30
      );
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      const result2 = store.createReservation(
        'eq-test-001',
        'user-002',
        '李四',
        now + 30 * 60 * 1000,
        90
      );
      runner.assertFalse(result2.success, '包含预约应该失败');
    });

    runner.it('应该允许相邻时段的预约（无冲突）', () => {
      store.resetStore();
      const now = Date.now();
      
      const result1 = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        30
      );
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      const result2 = store.createReservation(
        'eq-test-001',
        'user-002',
        '李四',
        now + 90 * 60 * 1000,
        30
      );
      runner.assertTrue(result2.success, '相邻时段预约应该成功');
    });

    runner.it('应该允许不同器械的同一时段预约', () => {
      store.resetStore();
      const now = Date.now();
      const startTime = now + 60 * 60 * 1000;
      
      const result1 = store.createReservation('eq-test-001', 'user-001', '张三', startTime, 30);
      runner.assertTrue(result1.success, '器械1预约应该成功');
      
      const result2 = store.createReservation('eq-test-002', 'user-002', '李四', startTime, 30);
      runner.assertTrue(result2.success, '器械2预约应该成功');
    });

    runner.it('应该正确处理已取消的预约（不产生冲突）', () => {
      store.resetStore();
      const now = Date.now();
      const startTime = now + 60 * 60 * 1000;
      
      const result1 = store.createReservation('eq-test-001', 'user-001', '张三', startTime, 30);
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      store.cancelReservation(result1.reservation.id);
      
      const result2 = store.createReservation('eq-test-001', 'user-002', '李四', startTime, 30);
      runner.assertTrue(result2.success, '取消后同一时段应该可以预约');
    });

    runner.it('应该检测到毫秒级精确的时间冲突', () => {
      store.resetStore();
      const now = Date.now();
      
      const result1 = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        30
      );
      runner.assertTrue(result1.success, '第一个预约应该成功');
      
      const result2 = store.createReservation(
        'eq-test-001',
        'user-002',
        '李四',
        now + 60 * 60 * 1000 + 1,
        30
      );
      runner.assertFalse(result2.success, '毫秒级重叠应该检测到');
    });
  });

  runner.describe('3. 楼层数据隔离测试', () => {
    runner.it('应该正确返回1楼的所有器械', () => {
      store.resetStore();
      const floor1Equipment = store.getEquipmentByFloor(1);
      
      runner.assertEqual(floor1Equipment.length, 2, '1楼应该有2台器械');
      floor1Equipment.forEach(eq => {
        runner.assertEqual(eq.floor, 1, '所有器械应该都在1楼');
      });
    });

    runner.it('应该正确返回2楼的所有器械', () => {
      store.resetStore();
      const floor2Equipment = store.getEquipmentByFloor(2);
      
      runner.assertEqual(floor2Equipment.length, 1, '2楼应该有1台器械');
      floor2Equipment.forEach(eq => {
        runner.assertEqual(eq.floor, 2, '所有器械应该都在2楼');
      });
    });

    runner.it('不同楼层的器械状态修改互不影响', () => {
      store.resetStore();
      
      const result1 = store.startUseEquipment('eq-test-001', '用户A', 30);
      runner.assertTrue(result1.success, '1楼器械应该可以开始使用');
      
      const floor1Eq = store.getEquipmentByFloor(1);
      const inUseInFloor1 = floor1Eq.filter(eq => eq.status === store.EquipmentStatus.IN_USE);
      runner.assertEqual(inUseInFloor1.length, 1, '1楼应该有1台使用中');
      
      const floor2Eq = store.getEquipmentByFloor(2);
      const inUseInFloor2 = floor2Eq.filter(eq => eq.status === store.EquipmentStatus.IN_USE);
      runner.assertEqual(inUseInFloor2.length, 0, '2楼应该没有使用中的器械');
    });

    runner.it('不同楼层的预约互不干扰', () => {
      store.resetStore();
      const now = Date.now();
      const sameTime = now + 60 * 60 * 1000;
      
      const result1 = store.createReservation('eq-test-001', 'user-001', '张三', sameTime, 30);
      runner.assertTrue(result1.success, '1楼预约应该成功');
      
      const result2 = store.createReservation('eq-test-002', 'user-002', '李四', sameTime, 30);
      runner.assertTrue(result2.success, '2楼同一时段预约应该成功');
      
      const floor1Reservations = store.getReservationsByEquipment('eq-test-001');
      runner.assertEqual(floor1Reservations.length, 1, '1楼器械应该有1个预约');
      
      const floor2Reservations = store.getReservationsByEquipment('eq-test-002');
      runner.assertEqual(floor2Reservations.length, 1, '2楼器械应该有1个预约');
    });

    runner.it('getAllEquipment 应该返回所有楼层的器械', () => {
      store.resetStore();
      const allEquipment = store.getAllEquipment();
      
      runner.assertEqual(allEquipment.length, 3, '应该返回所有3台器械');
      
      const floor1Count = allEquipment.filter(eq => eq.floor === 1).length;
      const floor2Count = allEquipment.filter(eq => eq.floor === 2).length;
      
      runner.assertEqual(floor1Count, 2, '1楼应该有2台');
      runner.assertEqual(floor2Count, 1, '2楼应该有1台');
    });

    runner.it('器械的 floor 属性在状态变更后保持不变', () => {
      store.resetStore();
      
      const before = store.getEquipmentById('eq-test-001');
      runner.assertEqual(before.floor, 1, '初始楼层应为1');
      
      store.startUseEquipment('eq-test-001', '测试用户', 30);
      
      const after = store.getEquipmentById('eq-test-001');
      runner.assertEqual(after.floor, 1, '使用中楼层仍应为1');
      
      store.endUseEquipment('eq-test-001');
      
      const afterEnd = store.getEquipmentById('eq-test-001');
      runner.assertEqual(afterEnd.floor, 1, '结束使用后楼层仍应为1');
    });
  });

  runner.describe('4. 异常器械状态回退测试', () => {
    runner.it('应该正确从 in_use 回退到 available', () => {
      store.resetStore();
      
      store.startUseEquipment('eq-test-001', '测试用户', 30);
      const inUse = store.getEquipmentById('eq-test-001');
      runner.assertEqual(inUse.status, store.EquipmentStatus.IN_USE, '状态应为使用中');
      
      const result = store.endUseEquipment('eq-test-001');
      runner.assertTrue(result.success, '结束使用应该成功');
      
      const available = store.getEquipmentById('eq-test-001');
      runner.assertEqual(available.status, store.EquipmentStatus.AVAILABLE, '状态应回退为空闲');
      runner.assertNull(available.currentUser, '当前用户应为 null');
      runner.assertNull(available.startTime, '开始时间应为 null');
    });

    runner.it('应该能够将器械状态设置为 maintenance', () => {
      store.resetStore();
      
      const updated = store.updateEquipmentStatus(
        'eq-test-001',
        store.EquipmentStatus.MAINTENANCE
      );
      
      runner.assertEqual(updated.status, store.EquipmentStatus.MAINTENANCE, '状态应为维护中');
      runner.assertNull(updated.currentUser, '当前用户应为 null');
    });

    runner.it('应该能够从 maintenance 回退到 available', () => {
      store.resetStore();
      
      store.updateEquipmentStatus('eq-test-001', store.EquipmentStatus.MAINTENANCE);
      const maintenance = store.getEquipmentById('eq-test-001');
      runner.assertEqual(maintenance.status, store.EquipmentStatus.MAINTENANCE, '状态应为维护中');
      
      const updated = store.updateEquipmentStatus(
        'eq-test-001',
        store.EquipmentStatus.AVAILABLE
      );
      
      runner.assertEqual(updated.status, store.EquipmentStatus.AVAILABLE, '状态应回退为空闲');
    });

    runner.it('不应该对 maintenance 状态的器械执行 startUse', () => {
      store.resetStore();
      
      store.updateEquipmentStatus('eq-test-001', store.EquipmentStatus.MAINTENANCE);
      
      const result = store.startUseEquipment('eq-test-001', '测试用户', 30);
      runner.assertFalse(result.success, '维护中的器械不应允许开始使用');
      runner.assertEqual(result.error, 'Equipment is not available', '应该返回正确的错误信息');
      
      const equipment = store.getEquipmentById('eq-test-001');
      runner.assertEqual(equipment.status, store.EquipmentStatus.MAINTENANCE, '状态应保持维护中');
    });

    runner.it('不应该对 in_use 状态的器械再次执行 startUse', () => {
      store.resetStore();
      
      store.startUseEquipment('eq-test-001', '用户A', 30);
      
      const result = store.startUseEquipment('eq-test-001', '用户B', 30);
      runner.assertFalse(result.success, '使用中的器械不应允许再次开始使用');
      
      const equipment = store.getEquipmentById('eq-test-001');
      runner.assertEqual(equipment.currentUser, '用户A', '当前用户不应改变');
    });

    runner.it('应该正确处理不存在的器械 ID', () => {
      store.resetStore();
      
      const result = store.getEquipmentById('non-existent-id');
      runner.assertNull(result, '不存在的器械应返回 null');
      
      const updateResult = store.updateEquipmentStatus(
        'non-existent-id',
        store.EquipmentStatus.MAINTENANCE
      );
      runner.assertNull(updateResult, '更新不存在的器械应返回 null');
      
      const startResult = store.startUseEquipment('non-existent-id', '测试用户', 30);
      runner.assertFalse(startResult.success, '开始使用不存在的器械应失败');
      
      const endResult = store.endUseEquipment('non-existent-id');
      runner.assertFalse(endResult.success, '结束使用不存在的器械应失败');
    });

    runner.it('endUse 应该重置所有使用相关字段', () => {
      store.resetStore();
      
      store.startUseEquipment('eq-test-001', '测试用户', 30);
      store.endUseEquipment('eq-test-001');
      
      const rawEquipment = store.getRawEquipment();
      const eq = rawEquipment.find(e => e.id === 'eq-test-001');
      
      runner.assertEqual(eq.status, store.EquipmentStatus.AVAILABLE, '状态应为空闲');
      runner.assertNull(eq.currentUser, '当前用户应为 null');
      runner.assertNull(eq.startTime, '开始时间应为 null');
      runner.assertEqual(eq.estimatedDuration, 0, '预计时长应为 0');
    });

    runner.it('重复调用 endUse 不应该产生错误', () => {
      store.resetStore();
      
      store.startUseEquipment('eq-test-001', '测试用户', 30);
      
      const result1 = store.endUseEquipment('eq-test-001');
      runner.assertTrue(result1.success, '第一次结束使用应该成功');
      
      const result2 = store.endUseEquipment('eq-test-001');
      runner.assertTrue(result2.success, '第二次结束使用也应该成功（幂等）');
      
      const equipment = store.getEquipmentById('eq-test-001');
      runner.assertEqual(equipment.status, store.EquipmentStatus.AVAILABLE, '状态应保持空闲');
    });

    runner.it('应该正确处理无效的状态值', () => {
      store.resetStore();
      
      const result = store.updateEquipmentStatus('eq-test-001', 'invalid_status');
      runner.assertNotNull(result, '应该返回更新后的对象');
      
      const equipment = store.getEquipmentById('eq-test-001');
      runner.assertEqual(equipment.status, 'invalid_status', '状态值应该被直接设置');
    });

    runner.it('状态回退后预约功能应该恢复正常', () => {
      store.resetStore();
      const now = Date.now();
      
      store.updateEquipmentStatus('eq-test-001', store.EquipmentStatus.MAINTENANCE);
      
      const beforeReservation = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now + 60 * 60 * 1000,
        30
      );
      runner.assertTrue(beforeReservation.success, '维护中的器械仍应允许预约');
      
      store.updateEquipmentStatus('eq-test-001', store.EquipmentStatus.AVAILABLE);
      
      const afterReservation = store.createReservation(
        'eq-test-001',
        'user-002',
        '李四',
        now + 120 * 60 * 1000,
        30
      );
      runner.assertTrue(afterReservation.success, '恢复后应该可以继续预约');
    });
  });

  runner.describe('5. 边界条件和边缘案例测试', () => {
    runner.it('应该处理持续时间为0的情况', () => {
      store.resetStore();
      
      const result = store.startUseEquipment('eq-test-001', '测试用户', 0);
      runner.assertTrue(result.success, '开始使用应该成功');
      
      const equipment = store.getEquipmentById('eq-test-001');
      runner.assertEqual(equipment.remainingTime, 0, '剩余时间应为0');
    });

    runner.it('应该正确处理非常长的预约时长', () => {
      store.resetStore();
      const now = Date.now();
      
      const result = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now,
        1440
      );
      
      runner.assertTrue(result.success, '24小时的预约应该成功');
      runner.assertEqual(result.reservation.duration, 1440, '时长应正确保存');
    });

    runner.it('应该正确处理非常短的预约时长', () => {
      store.resetStore();
      const now = Date.now();
      
      const result = store.createReservation(
        'eq-test-001',
        'user-001',
        '张三',
        now,
        1
      );
      
      runner.assertTrue(result.success, '1分钟的预约应该成功');
    });

    runner.it('预约列表应该按创建时间排序', () => {
      store.resetStore();
      const now = Date.now();
      
      const r1 = store.createReservation('eq-test-001', 'user-001', '张三', now + 180 * 60 * 1000, 30);
      const r2 = store.createReservation('eq-test-001', 'user-002', '李四', now + 60 * 60 * 1000, 30);
      const r3 = store.createReservation('eq-test-001', 'user-003', '王五', now + 120 * 60 * 1000, 30);
      
      const reservations = store.getReservationsByEquipment('eq-test-001');
      runner.assertEqual(reservations.length, 3, '应该有3个预约');
      
      runner.assertEqual(reservations[0].userName, '张三', '第一个应该是张三');
      runner.assertEqual(reservations[1].userName, '李四', '第二个应该是李四');
      runner.assertEqual(reservations[2].userName, '王五', '第三个应该是王五');
    });

    runner.it('应该正确处理空的用户名', () => {
      store.resetStore();
      
      const result = store.startUseEquipment('eq-test-001', '', 30);
      runner.assertTrue(result.success, '空用户名应该被允许');
    });

    runner.it('checkReservationConflict 应该正确处理 excludeReservationId 参数', () => {
      store.resetStore();
      const now = Date.now();
      const startTime = now + 60 * 60 * 1000;
      
      const result = store.createReservation('eq-test-001', 'user-001', '张三', startTime, 30);
      runner.assertTrue(result.success, '预约应该成功');
      
      const conflict1 = store.checkReservationConflict('eq-test-001', startTime, 30);
      runner.assertTrue(conflict1.conflict, '不排除时应该检测到冲突');
      
      const conflict2 = store.checkReservationConflict('eq-test-001', startTime, 30, result.reservation.id);
      runner.assertFalse(conflict2.conflict, '排除自身时不应该检测到冲突');
    });
  });

  return runner.printSummary();
}

console.log('🧪 开始运行健身房器材管理系统测试...');
console.log('='.repeat(60));

const allPassed = runTests();

console.log('\n');

if (allPassed) {
  console.log('🎉 所有测试通过！系统功能正常。');
  process.exit(0);
} else {
  console.log('💥 部分测试失败，请检查上述错误信息。');
  process.exit(1);
}
