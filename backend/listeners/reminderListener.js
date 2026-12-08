const appointmentEvents = require('../events/appointmentEvents');

let isRegistered = false;

const registerReminderListener = () => {
  if (isRegistered) return;
  isRegistered = true;

  appointmentEvents.on('appointment-booked', (data) => {
    try {
      const startTimestamp = new Date().toISOString();
      console.log(
        `[REMINDER] start ${startTimestamp} | appointmentNo=${data.appointmentNo} doctor="${data.doctorName}" date=${data.date} timeSlot=${data.timeSlot}`
      );

      setTimeout(() => {
        try {
          const doneTimestamp = new Date().toISOString();
          console.log(
            `[REMINDER] done ${doneTimestamp} | SMS reminder sent for ${data.appointmentNo} (${data.doctorName}, ${data.date} ${data.timeSlot})`
          );
        } catch (asyncErr) {
          console.error('[REMINDER] async error:', asyncErr.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[REMINDER] error:', err.message);
    }
  });
};

module.exports = registerReminderListener;
