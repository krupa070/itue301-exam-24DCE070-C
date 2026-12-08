const appointmentEvents = require('../events/appointmentEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    if (!payload || !payload.appointmentNo) {
      throw new Error('Missing appointment details for reminder.');
    }

    const { appointmentNo, doctorName, date, timeSlot } = payload;
    console.log(
      `[REMINDER] start | ${new Date().toISOString()} | Appointment #${appointmentNo} with ${doctorName} on ${date} at ${timeSlot}`
    );

    await delay(2000);

    console.log(
      `[REMINDER] done | ${new Date().toISOString()} | SMS reminder sent for Appointment #${appointmentNo}`
    );
  } catch (err) {
    console.error(
      `[REMINDER] error | ${new Date().toISOString()} | ${err.message}`
    );
  }
});
