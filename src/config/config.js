require('dotenv').config();

function parseTimeSlots(timeSlotsString) {
  try {
    return JSON.parse(timeSlotsString);
  } catch (error) {
    return [
      {"start": "06:00", "end": "09:00", "priority": "SRT"},
      {"start": "09:00", "end": "12:00", "priority": "SRT"},
      {"start": "12:00", "end": "15:00", "priority": "SRT"},
      {"start": "15:00", "end": "18:00", "priority": "SRT"},
      {"start": "18:00", "end": "21:00", "priority": "SRT"},
      {"start": "21:00", "end": "24:00", "priority": "SRT"}
    ];
  }
}

function getCurrentTimeSlot() {
  const now = new Date();
  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  
  const timeSlots = parseTimeSlots(process.env.TIME_SLOTS);
  
  for (const slot of timeSlots) {
    if (currentTime >= slot.start && currentTime < slot.end) {
      return slot.priority;
    }
  }
  
  return process.env.DEFAULT_PRIORITY || 'SRT';
}

const config = {
  srtId: process.env.SRT_ID,
  srtPassword: process.env.SRT_PASSWORD,
  korailId: process.env.KORAIL_ID,
  korailPassword: process.env.KORAIL_PASSWORD,
  reservationDate: process.env.RESERVATION_DATE,
  departureStation: process.env.DEPARTURE_STATION,
  arrivalStation: process.env.ARRIVAL_STATION,
  checkInterval: parseInt(process.env.CHECK_INTERVAL) || 5,
  timeSlots: parseTimeSlots(process.env.TIME_SLOTS),
  defaultPriority: process.env.DEFAULT_PRIORITY || 'SRT',
  autoSwitchToKorail: process.env.AUTO_SWITCH_TO_KORAIL !== 'false',
  slackWebhookUrl: process.env.SLACK_WEBHOOK_URL,
  enableSlackNotifications: process.env.ENABLE_SLACK_NOTIFICATIONS !== 'false',
  getCurrentTimeSlot
};

function validateConfig() {
  const requiredFields = [];
  
  if (!config.srtId || !config.srtPassword) {
    requiredFields.push('SRT_ID, SRT_PASSWORD');
  }
  
  if (!config.korailId || !config.korailPassword) {
    requiredFields.push('KORAIL_ID, KORAIL_PASSWORD');
  }

  const generalFields = ['reservationDate', 'departureStation', 'arrivalStation'];
  generalFields.forEach(field => {
    if (!config[field]) {
      requiredFields.push(field);
    }
  });

  if (requiredFields.length > 0) {
    console.error('필수 설정 값이 누락되었습니다:', requiredFields.join(', '));
    console.error('.env 파일을 확인해주세요.');
    console.log('현재 설정값:');
    console.log('- reservationDate:', config.reservationDate);
    console.log('- departureStation:', config.departureStation);
    console.log('- arrivalStation:', config.arrivalStation);
    return false;
  }

  return true;
}

module.exports = {
  config,
  validateConfig
};