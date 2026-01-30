const cron = require('node-cron');
const SRTReservation = require('../modules/srt');
const KORAILReservation = require('../modules/korail');
const SlackNotifier = require('./slackNotifier');

class ReservationScheduler {
  constructor(config) {
    this.config = config;
    this.isRunning = false;
    this.task = null;
    this.slackNotifier = new SlackNotifier(
      config.slackWebhookUrl, 
      config.enableSlackNotifications
    );
  }

  async start() {
    if (this.isRunning) {
      console.log('스케줄러가 이미 실행 중입니다.');
      return;
    }

    const cronExpression = `*/${this.config.checkInterval} * * * *`;
    console.log(`예약 스케줄러 시작: ${cronExpression}`);

    this.task = cron.schedule(cronExpression, async () => {
      await this.executeReservation();
    });

    this.isRunning = true;
    console.log('예약 스케줄러가 시작되었습니다.');

    // Slack 알림 전송
    await this.slackNotifier.sendSchedulerStatus('started', {
      '예약 정보': `${this.config.departureStation} → ${this.config.arrivalStation}`,
      '예약일자': this.config.reservationDate,
      '확인주기': `${this.config.checkInterval}분`
    });
  }

  async stop() {
    if (this.task) {
      this.task.stop();
      this.task = null;
    }
    this.isRunning = false;
    console.log('예약 스케줄러가 중지되었습니다.');

    // Slack 알림 전송
    await this.slackNotifier.sendSchedulerStatus('stopped', {
      '중지 시간': new Date().toLocaleString('ko-KR')
    });
  }

  async executeReservation() {
    console.log(`[${new Date().toLocaleString()}] 예약 시도 시작...`);
    
    try {
      // 항상 SRT 먼저 시도
      const srtSuccess = await this.trySRTReservation();
      if (srtSuccess) {
        return;
      }
      
      // SRT 실패 시 즉시 KORAIL 시도
      console.log('SRT 예약 실패 - KORAIL 예약을 시도합니다.');
      const korailSuccess = await this.tryKORAILReservation();
      if (korailSuccess) {
        return;
      }
      
      console.log('모든 예약 시도가 실패했습니다. 다음 주기에 다시 시도합니다.');
      
      // Slack 알림 전송
      await this.slackNotifier.sendReservationFailure(
        'SRT와 KORAIL 모두에서 예약 가능한 좌석을 찾지 못했습니다.',
        `${this.config.checkInterval}분 후 재시도`
      );
      
    } catch (error) {
      console.error('예약 실행 중 오류 발생:', error.message);
      
      // Slack 에러 알림 전송
      await this.slackNotifier.sendSchedulerStatus('error', {
        '오류 내용': error.message,
        '발생 시간': new Date().toLocaleString('ko-KR')
      });
    }
  }

  async trySRTReservation() {
    console.log('SRT 예약 시도...');
    
    try {
      const srtReservation = new SRTReservation(this.config.srtId, this.config.srtPassword);
      await srtReservation.init();
      
      const loginSuccess = await srtReservation.login();
      if (!loginSuccess) {
        console.log('SRT 로그인 실패 - KORAIL로 전환합니다.');
        await srtReservation.close();
        return false;
      }

      const trains = await srtReservation.searchTrain(
        this.config.departureStation,
        this.config.arrivalStation,
        this.config.reservationDate
      );

      console.log(`SRT에서 ${trains.length}개의 열차를 찾았습니다.`);

      let hasAvailableSeats = false;
      for (let i = 0; i < trains.length; i++) {
        const train = trains[i];
        console.log(`SRT 열차 ${i + 1}: ${train.time} ${train.trainNumber} (${train.seatStatus})`);
        
        if (train.reservationButton && (train.seatStatus.includes('예약가능') || train.seatStatus.includes('예약'))) {
          hasAvailableSeats = true;
          console.log('SRT 예약 가능한 열차를 찾았습니다. 예약 시도...');
          const success = await srtReservation.reserveTrain(i);
          
          if (success) {
            console.log('SRT 예약이 완료되었습니다. 스케줄러를 중지합니다.');
            
            // Slack 알림 전송
            await this.slackNotifier.sendReservationSuccess(train, 'SRT');
            
            await this.stop();
            await srtReservation.close();
            return true;
          }
        }
      }

      await srtReservation.close();
      
      if (!hasAvailableSeats) {
        console.log('SRT에 예약 가능한 좌석이 없습니다. KORAIL로 전환합니다.');
      } else {
        console.log('SRT 예약이 실패했습니다. KORAIL로 전환합니다.');
      }
      return false;
      
    } catch (error) {
      console.error('SRT 예약 중 오류 발생:', error.message);
      console.log('SRT 예약 오류 - KORAIL로 전환합니다.');
      return false;
    }
  }

  async tryKORAILReservation() {
    console.log('KORAIL 예약 시도...');
    
    try {
      const korailReservation = new KORAILReservation(this.config.korailId, this.config.korailPassword);
      await korailReservation.init();
      
      const loginSuccess = await korailReservation.login();
      if (!loginSuccess) {
        await korailReservation.close();
        return false;
      }

      const trains = await korailReservation.searchTrain(
        this.config.departureStation,
        this.config.arrivalStation,
        this.config.reservationDate
      );

      console.log(`KORAIL에서 ${trains.length}개의 열차를 찾았습니다.`);

      for (let i = 0; i < trains.length; i++) {
        const train = trains[i];
        console.log(`KORAIL 열차 ${i + 1}: ${train.time} ${train.trainNumber} (${train.seatStatus})`);
        
        if (train.reservationButton && (train.seatStatus.includes('예약가능') || train.seatStatus.includes('예약'))) {
          console.log('KORAIL 예약 가능한 열차를 찾았습니다. 예약 시도...');
          const success = await korailReservation.reserveTrain(i);
          
          if (success) {
            console.log('KORAIL 예약이 완료되었습니다. 스케줄러를 중지합니다.');
            
            // Slack 알림 전송
            await this.slackNotifier.sendReservationSuccess(train, 'KORAIL');
            
            await this.stop();
            await korailReservation.close();
            return true;
          }
        }
      }

      await korailReservation.close();
      
    } catch (error) {
      console.error('KORAIL 예약 중 오류:', error.message);
    }
    
    return false;
  }

  async tryOnce() {
    console.log('단일 예약 시도...');
    await this.executeReservation();
  }
}

module.exports = ReservationScheduler;