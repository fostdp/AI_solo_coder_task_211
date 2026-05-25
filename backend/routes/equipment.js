const express = require('express');
const router = express.Router();
const store = require('../data/store');

router.get('/', (req, res) => {
  const equipment = store.getAllEquipment();
  res.json(equipment);
});

router.get('/:id', (req, res) => {
  const { id } = req.params;
  const equipment = store.getEquipmentById(id);
  if (!equipment) {
    return res.status(404).json({ error: 'Equipment not found' });
  }
  res.json(equipment);
});

router.get('/qr/:qrCode', (req, res) => {
  const { qrCode } = req.params;
  const equipment = store.getEquipmentByQR(qrCode);
  if (!equipment) {
    return res.status(404).json({ error: 'Equipment not found' });
  }
  res.json(equipment);
});

router.put('/:id/status', (req, res) => {
  const { id } = req.params;
  const { status, user, duration } = req.body;
  
  const validStatuses = [
    store.EquipmentStatus.AVAILABLE,
    store.EquipmentStatus.IN_USE,
    store.EquipmentStatus.MAINTENANCE
  ];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  
  const updated = store.updateEquipmentStatus(id, status, user, duration);
  if (!updated) {
    return res.status(404).json({ error: 'Equipment not found' });
  }
  
  res.json(updated);
});

router.post('/:id/start-use', (req, res) => {
  const { id } = req.params;
  const { user, duration } = req.body;
  
  if (!user || !duration) {
    return res.status(400).json({ error: 'User and duration are required' });
  }
  
  const equipment = store.getEquipmentById(id);
  if (!equipment) {
    return res.status(404).json({ error: 'Equipment not found' });
  }
  
  if (equipment.status !== store.EquipmentStatus.AVAILABLE) {
    return res.status(400).json({ error: 'Equipment is not available' });
  }
  
  const updated = store.updateEquipmentStatus(
    id,
    store.EquipmentStatus.IN_USE,
    user,
    duration
  );
  
  res.json(updated);
});

router.post('/:id/end-use', (req, res) => {
  const { id } = req.params;
  
  const equipment = store.getEquipmentById(id);
  if (!equipment) {
    return res.status(404).json({ error: 'Equipment not found' });
  }
  
  const updated = store.updateEquipmentStatus(
    id,
    store.EquipmentStatus.AVAILABLE
  );
  
  res.json(updated);
});

module.exports = router;
