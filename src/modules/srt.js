const puppeteer = require('puppeteer');
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

class SRTReservation {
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
      console.log('SRT 로그인 시도 중...');
      await this.page.goto('https://etk.srail.kr/cmn/main/login.do');
      
      await this.page.waitForSelector('#srchDvNm01', { timeout: 10000 });
      
      await this.page.type('#srchDvNm01', this.id);
      await this.page.type('#srchDvNm02', this.password);
      
      await this.page.click('.btn_login');
      await this.page.waitForNavigation({ timeout: 10000 });
      
      console.log('SRT 로그인 성공');
      return true;
    } catch (error) {
      console.error('SRT 로그인 실패:', error.message);
      return false;
    }
  }

  async searchTrain(departureStation, arrivalStation, date, time) {
    try {
      console.log(`SRT 열차 검색: ${departureStation} -> ${arrivalStation}, ${date} ${time}`);
      
      await this.page.goto('https://etk.srail.kr/hpr/hprMain.do');
      await this.page.waitForSelector('.btn_tab.btn_tab1.on', { timeout: 10000 });
      
      await this.page.select('#dptStnCdSelect', departureStation);
      await this.page.select('#arvStnCdSelect', arrivalStation);
      await this.page.evaluate((date) => {
        document.querySelector('#dptDtTm').value = date;
      }, date.replace(/-/g, ''));
      
      await this.page.click('#search_top_tag');
      await delay(2000);
      
      const trains = await this.page.evaluate(() => {
        const trainRows = document.querySelectorAll('.result_tbl.standard tbody tr');
        return Array.from(trainRows).map(row => {
          const cells = row.querySelectorAll('td');
          if (cells.length > 0) {
            return {
              time: cells[0]?.textContent?.trim(),
              trainNumber: cells[1]?.textContent?.trim(),
              departureStation: cells[2]?.textContent?.trim(),
              arrivalStation: cells[3]?.textContent?.trim(),
              seatStatus: cells[4]?.textContent?.trim(),
              reservationButton: row.querySelector('.btn_reserve') ? true : false
            };
          }
          return null;
        }).filter(train => train !== null);
      });
      
      return trains;
    } catch (error) {
      console.error('SRT 열차 검색 실패:', error.message);
      return [];
    }
  }

  async reserveTrain(trainIndex) {
    try {
      console.log(`SRT 열차 예약 시도 (인덱스: ${trainIndex})`);
      
      const trains = await this.page.$$('.result_tbl.standard tbody tr');
      if (trains.length <= trainIndex) {
        console.log('예약 가능한 열차가 없습니다.');
        return false;
      }
      
      const reserveButton = await trains[trainIndex].$('.btn_reserve');
      if (reserveButton) {
        await reserveButton.click();
        await delay(1000);
        
        const confirmButton = await this.page.$('.btn_confirm');
        if (confirmButton) {
          await confirmButton.click();
          await delay(2000);
          
          console.log('SRT 열차 예약 성공!');
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error('SRT 열차 예약 실패:', error.message);
      return false;
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

module.exports = SRTReservation;