# 열차 자동 예약 프로그램

SRT와 KORAIL 열차를 특정 날짜와 시간에 맞춰 자동으로 예약해주는 프로그램입니다.

## 기능

- SRT 및 KORAIL 예약 자동화
- 주기적인 예약 시도 (크론 스케줄링)
- 예약 가능 좌석이 나타나면 자동 예약
- Puppeteer 기반의 웹 자동화

## 설치

```bash
# 의존성 설치
npm install

# 설정 파일 복사
cp .env.example .env
```

## 설정

`.env` 파일에 필요한 정보를 입력합니다:

```env
# SRT 설정
SRT_ID=your_srt_id
SRT_PASSWORD=your_srt_password

# KORAIL 설정
KORAIL_ID=your_korail_id
KORAIL_PASSWORD=your_korail_password

# 예약 설정
RESERVATION_DATE=2024-02-15
DEPARTURE_STATION=서울
ARRIVAL_STATION=부산
DEPARTURE_TIME=14:00
TRAIN_TYPE=SRT

# 스케줄링 설정 (분 단위)
CHECK_INTERVAL=5
```

## 사용법

### 단일 예약 시도
```bash
node index.js --once
```

### 스케줄러 시작 (주기적 예약 시도)
```bash
node index.js --start
```

### 도움말
```bash
node index.js --help
```

## 주요 설정 값

- `RESERVATION_DATE`: 예약할 날짜 (YYYY-MM-DD 형식)
- `DEPARTURE_STATION`: 출발역 (예: 서울, 부산)
- `ARRIVAL_STATION`: 도착역 (예: 부산, 서울)
- `TIME_SLOTS`: 시간대별 우선순위 설정 (JSON 형식)
- `DEFAULT_PRIORITY`: 기본 우선순위 (SRT)
- `CHECK_INTERVAL`: 예약 시도 주기 (분 단위)
- `AUTO_SWITCH_TO_KORAIL`: SRT 실패 시 KORAIL 자동 전환 (true/false)
- `SLACK_WEBHOOK_URL`: Slack 웹훅 URL
- `ENABLE_SLACK_NOTIFICATIONS`: Slack 알림 활성화 (true/false)

## 시간대별 설정

`TIME_SLOTS`는 JSON 형식으로 시간대별 우선순위를 설정할 수 있습니다:

```env
TIME_SLOTS='[
  {"start": "06:00", "end": "09:00", "priority": "SRT"},
  {"start": "09:00", "end": "12:00", "priority": "SRT"},
  {"start": "12:00", "end": "15:00", "priority": "SRT"},
  {"start": "15:00", "end": "18:00", "priority": "SRT"},
  {"start": "18:00", "end": "21:00", "priority": "SRT"},
  {"start": "21:00", "end": "24:00", "priority": "SRT"}
]'
```

## 우선순위 동작 방식

1. **SRT 우선**: 항상 SRT 예약을 먼저 시도
2. **자동 전환**: SRT 예약 실패 시 즉시 KORAIL로 전환
3. **자동 중지**: 예약 성공 시 스케줄러 자동 중지

## 자동 전환 기능

`AUTO_SWITCH_TO_KORAIL=true`로 설정하면:
- SRT에 예약 가능한 좌석이 없을 경우 즉시 KORAIL로 전환
- SRT 예약 과정에서 오류 발생 시 KORAIL로 전환
- 좌석이 있는데도 예약 실패 시 KORAIL로 전환

## Slack 알림 기능

### 설정 방법

1. **Slack 웹훅 생성**:
   - Slack 워크스페이스에서 "Incoming Webhook" 앱 추가
   - 알림을 받을 채널 선택
   - 웹훅 URL 복사

2. **환경 변수 설정**:
   ```env
   SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
   ENABLE_SLACK_NOTIFICATIONS=true
   ```

### 알림 종류

- **🎉 예약 성공**: 예약된 열차 정보, 예약 시간
- **❌ 예약 실패**: 실패 사유, 다음 시도 시간  
- **🚀 스케줄러 시작**: 프로그램 시작 정보
- **⏹️ 스케줄러 중지**: 프로그램 중지 정보
- **⚠️ 오류 발생**: 에러 메시지, 발생 시간

### Slack 메시지 예시

**성공 메시지:**
```
🎉 열차 예약 성공!
예약사: SRT
열차번호: SRT 000
출발: 서울 14:00
도착: 부산 16:30
예약 시간: 2026-01-30 14:30:00
```

## 주의사항

- 본 프로그램은 교육용으로만 사용해주세요.
- 실제 예약 시 웹사이트의 정책을 준수해야 합니다.
- 과도한 자동화 시도는 서비스 이용 약관에 위반될 수 있습니다.
- 프로그램 사용으로 발생하는 문제에 대한 책임은 사용자에게 있습니다.

## 시스템 요구사항

- Node.js 14 이상
- Puppeteer가 설치되어야 함 (npm install 시 자동 설치)

## 라이선스

MIT License