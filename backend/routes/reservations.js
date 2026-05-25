const express = require('express');
const router = express.Router();
const store = require('../data/store');

router.post('/', (req, res) => {
  const { equipmentId, userId, userName, startTime, duration } = req.body;
  
  if (!equipmentId || !userId || !userName || !startTime || !duration) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  
  const equipment = store.getEquipmentById(equipmentId);
  if (!equipment) {
    return res.status(404).json({ error: 'Equipment not found' });
  }
  
  const reservation = store.createReservation(
    equipmentId,
    userId,
    userName,
    startTime,
    duration
  );
  
  res.status(201).json(reservation);
});

router.get('/equipment/:equipmentId', (req, res) => {
  const { equipmentId } = req.params;
  const reservations = store.getReservationsByEquipment(equipmentId);
  res.json(reservations);
});

router.get('/user/:userId', (req, res) => {
  const { userId } = req.params;
  const reservations = store.getReservationsByUser(userId);
  res.json(reservations);
});

router.put('/:id/cancel', (req, res) => {
  const { id } = req.params;
  const cancelled = store.cancelReservation(id);
  
  if (!cancelled) {
    return res.status(404).json({ error: 'Reservation not found' });
  }
  
  res.json(cancelled);
});

module.exports = router;
