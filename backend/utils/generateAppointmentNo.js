function generateAppointmentNo() {
  const timestamp = Date.now();
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${timestamp}${randomDigits}`;
}

module.exports = generateAppointmentNo;
