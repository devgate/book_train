const puppeteer = require('puppeteer');
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

class KORAILReservation {
  constructor(id, password) {
    this.id = id;
    this.password = password;
    this.browser = null;
    this.page = null;
  }

  async init() {
    this.browser = await puppeteer.launch({ 
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1280, height: 800 });
  }

  async login() {
    try {
      console.log('KORAIL 로그인 시도 중...');
      await this.page.goto('https://www.letskorail.com/ebizprd/EbizPrdTicketpr21100W_pr21110.do');
      
      await this.page.waitForSelector('#txtMember', { timeout: 10000 });
      
      await this.page.type('#txtMember', this.id);
      await this.page.type('#txtPwd', this.password);
      
      await this.page.click('.btn_login');
      await this.page.waitForNavigation({ timeout: 10000 });
      
      console.log('KORAIL 로그인 성공');
      return true;
    } catch (error) {
      console.error('KORAIL 로그인 실패:', error.message);
      return false;
    }
  }

  async searchTrain(departureStation, arrivalStation, date, time) {
    try {
      console.log(`KORAIL 열차 검색: ${departureStation} -> ${arrivalStation}, ${date} ${time}`);
      
      await this.page.goto('https://www.letskorail.com/ebizprd/EbizPrdTicketpr21100W_pr21110.do');
      await this.page.waitForSelector('#txtGoStart', { timeout: 10000 });
      
      await this.page.select('#txtGoStart', departureStation);
      await this.page.select('#txtGoEnd', arrivalStation);
      await this.page.evaluate((date) => {
        document.querySelector('#selGoYear').value = date.substring(0, 4);
        document.querySelector('#selGoMonth').value = date.substring(5, 7);
        document.querySelector('#selGoDay').value = date.substring(8, 10);
      }, date);
      
      await this.page.click('.btn_wrap.btn_small.btn_search');
      await delay(3000);
      
      const trains = await this.page.evaluate(() => {
        const trainRows = document.querySelectorAll('.tbl_res tbody tr');
        return Array.from(trainRows).map(row => {
          const cells = row.querySelectorAll('td');
          if (cells.length > 0) {
            const reserveBtn = row.querySelector('a[href*="javascript:fnreserve"]');
            return {
              time: cells[1]?.textContent?.trim(),
              trainNumber: cells[2]?.textContent?.trim(),
              trainType: cells[0]?.textContent?.trim(),
              departureStation: cells[3]?.textContent?.trim(),
              arrivalStation: cells[4]?.textContent?.trim(),
              seatStatus: cells[5]?.textContent?.trim(),
              reservationButton: reserveBtn ? true : false
            };
          }
          return null;
        }).filter(train => train !== null);
      });
      
      return trains;
    } catch (error) {
      console.error('KORAIL 열차 검색 실패:', error.message);
      return [];
    }
  }

  async reserveTrain(trainIndex) {
    try {
      console.log(`KORAIL 열차 예약 시도 (인덱스: ${trainIndex})`);
      
      const trains = await this.page.$$('.tbl_res tbody tr');
      if (trains.length <= trainIndex) {
        console.log('예약 가능한 열차가 없습니다.');
        return false;
      }
      
      const reserveButton = await trains[trainIndex].$('a[href*="javascript:fnreserve"]');
      if (reserveButton) {
        await reserveButton.click();
        await delay(2000);
        
        // 예약 확인 버튼 찾기
        const confirmButton = await this.page.$('.btn_mint.btn_center');
        if (confirmButton) {
          await confirmButton.click();
          await delay(2000);
          
          // 최종 확인 버튼
          const finalConfirm = await this.page.$('.btn_mint.btn_center');
          if (finalConfirm) {
            await finalConfirm.click();
            await delay(3000);
          }
          
          console.log('KORAIL 열차 예약 성공!');
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('KORAIL 열차 예약 실패:', error.message);
      return false;
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

module.exports = KORAILReservation;