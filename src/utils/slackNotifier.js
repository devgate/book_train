const axios = require('axios');

class SlackNotifier {
  constructor(webhookUrl, enabled = true) {
    this.webhookUrl = webhookUrl;
    this.enabled = enabled && webhookUrl;
  }

  async sendNotification(message, color = 'info') {
    if (!this.enabled) {
      console.log('Slack 알림이 비활성화되어 있거나 URL이 설정되지 않았습니다.');
      return false;
    }

    try {
      const payload = {
        attachments: [
          {
            color: this.getColorCode(color),
            text: message,
            ts: Math.floor(Date.now() / 1000)
          }
        ]
      };

      const response = await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });

      console.log('Slack 알림 전송 성공');
      return true;
    } catch (error) {
      console.error('Slack 알림 전송 실패:', error.message);
      return false;
    }
  }

  async sendReservationSuccess(trainInfo, provider) {
    if (!this.enabled) return false;

    const payload = {
      attachments: [
        {
          color: 'good',
          title: '🎉 열차 예약 성공!',
          fields: [
            {
              title: '예약사',
              value: provider,
              short: true
            },
            {
              title: '열차번호',
              value: trainInfo.trainNumber || '정보 없음',
              short: true
            },
            {
              title: '출발',
              value: `${trainInfo.departureStation} ${trainInfo.time}`,
              short: true
            },
            {
              title: '도착',
              value: `${trainInfo.arrivalStation} ${trainInfo.arrivalTime || '정보 없음'}`,
              short: true
            },
            {
              title: '예약 시간',
              value: new Date().toLocaleString('ko-KR'),
              short: false
            }
          ],
          footer: '열차 자동 예약 프로그램',
          ts: Math.floor(Date.now() / 1000)
        }
      ]
    };

    try {
      await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });
      console.log('예약 성공 알림 전송 완료');
      return true;
    } catch (error) {
      console.error('예약 성공 알림 전송 실패:', error.message);
      return false;
    }
  }

  async sendReservationFailure(reason, nextAttempt = null) {
    if (!this.enabled) return false;

    const payload = {
      attachments: [
        {
          color: 'warning',
          title: '❌ 예약 실패',
          text: '모든 예약 시도가 실패했습니다.',
          fields: [
            {
              title: '실패 사유',
              value: reason,
              short: false
            },
            {
              title: '다음 시도',
              value: nextAttempt || '설정된 주기에 따라 재시도',
              short: false
            }
          ],
          footer: '열차 자동 예약 프로그램',
          ts: Math.floor(Date.now() / 1000)
        }
      ]
    };

    try {
      await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });
      console.log('예약 실패 알림 전송 완료');
      return true;
    } catch (error) {
      console.error('예약 실패 알림 전송 실패:', error.message);
      return false;
    }
  }

  async sendSchedulerStatus(status, details = {}) {
    if (!this.enabled) return false;

    const statusInfo = {
      started: {
        title: '🚀 스케줄러 시작',
        color: 'good',
        text: '열차 자동 예약 스케줄러가 시작되었습니다.'
      },
      stopped: {
        title: '⏹️ 스케줄러 중지',
        color: 'danger',
        text: '열차 자동 예약 스케줄러가 중지되었습니다.'
      },
      error: {
        title: '⚠️ 프로그램 오류',
        color: 'danger',
        text: '프로그램 실행 중 오류가 발생했습니다.'
      }
    };

    const info = statusInfo[status] || statusInfo.error;

    const payload = {
      attachments: [
        {
          color: info.color,
          title: info.title,
          text: info.text,
          fields: Object.keys(details).map(key => ({
            title: key,
            value: details[key],
            short: true
          })),
          footer: '열차 자동 예약 프로그램',
          ts: Math.floor(Date.now() / 1000)
        }
      ]
    };

    try {
      await axios.post(this.webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });
      console.log(`${status} 상태 알림 전송 완료`);
      return true;
    } catch (error) {
      console.error(`${status} 상태 알림 전송 실패:`, error.message);
      return false;
    }
  }

  getColorCode(color) {
    const colorMap = {
      success: 'good',
      info: 'good',
      warning: 'warning',
      error: 'danger',
      danger: 'danger'
    };
    return colorMap[color] || 'good';
  }
}

module.exports = SlackNotifier;