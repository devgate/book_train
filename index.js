#!/usr/bin/env node

const { config, validateConfig } = require('./src/config/config');
const ReservationScheduler = require('./src/utils/scheduler');

function displayUsage() {
  console.log(`
열차 자동 예약 프로그램

사용법:
  node index.js [옵션]

옵션:
  --start     스케줄러 시작 (주기적 예약 시도)
  --once      단일 예약 시도
  --help      도움말 표시

환경 설정:
  1. .env.example를 .env로 복사
  2. .env 파일에 필요한 정보 입력
  
예제:
  node index.js --once    # 단일 예약 시도
  node index.js --start   # 스케줄러 시작
`);
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.length === 0) {
    displayUsage();
    return;
  }

  if (!validateConfig()) {
    process.exit(1);
  }

  console.log('='.repeat(50));
  console.log('열차 자동 예약 프로그램');
  console.log('='.repeat(50));
  console.log(`예약 정보:`);
  console.log(`  - 우선순위: SRT 우선`);
  console.log(`  - 출발역: ${config.departureStation}`);
  console.log(`  - 도착역: ${config.arrivalStation}`);
  console.log(`  - 예약일: ${config.reservationDate}`);
  console.log(`  - 확인주기: ${config.checkInterval}분`);
  console.log(`  - 자동 KORAIL 전환: ${config.autoSwitchToKorail ? '활성' : '비활성'}`);
  console.log(`  - Slack 알림: ${config.enableSlackNotifications ? '활성' : '비활성'}`);
  console.log(`  - 현재 시간대 우선순위: ${config.getCurrentTimeSlot()}`);
  console.log('='.repeat(50));

  const scheduler = new ReservationScheduler(config);

  if (args.includes('--start')) {
    console.log('스케줄러 모드로 실행합니다...');
    scheduler.start();
    
    process.on('SIGINT', () => {
      console.log('\\n프로그램을 종료합니다...');
      scheduler.stop();
      process.exit(0);
    });
    
    process.on('SIGTERM', () => {
      console.log('\\n프로그램을 종료합니다...');
      scheduler.stop();
      process.exit(0);
    });
    
    // 프로세스가 계속 실행되도록 유지
    await new Promise(() => {});
    
  } else if (args.includes('--once')) {
    console.log('단일 예약 시도 모드로 실행합니다...');
    await scheduler.tryOnce();
    console.log('예약 시도가 완료되었습니다.');
    
  } else {
    console.error('알 수 없는 옵션입니다. --help를 확인해주세요.');
    process.exit(1);
  }
}

main().catch(error => {
  console.error('프로그램 실행 중 오류 발생:', error);
  process.exit(1);
});