const roundCoord=x=>Math.round(x*100)/100;
let requestNo=0, snapshotTime=null;
const savedKey='eink-weather-last-location',cacheKey='eink-weather-forecast-v8';
async function fetchWithDeadline(url){
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),10000);
  try{
    const response=await fetch(url,{signal:control.signal,referrerPolicy:'no-referrer',credentials:'omit'});
    if(!response.ok)throw Error('HTTP '+response.status);
    const data=await response.json();
    return {ok:true,json:async()=>data}
  }finally{clearTimeout(timer)}
}
let retryTarget=null,searchRetry='',searchTicket=0,receivedAt=null;
const maxAge=6*60*60*1000;
function showAge(){
  const stamp=snapshotTime||receivedAt;
  const stale=stamp&&Date.now()-stamp>maxAge;
  const en=state.language==='en';
  const notice=document.getElementById('offline');
  notice.textContent=stamp&&(snapshotTime||stale)?
    (stale?(en?'Warning: forecast over 6 hours old':'Pozor, předpověď je starší než 6 hodin'):
    (en?'Saved forecast':'Uložená předpověď'))+' · '+new Date(stamp).toLocaleString(en?'en-GB':'cs-CZ'):'';
}
function networkMessage(err){
  const en=state.language==='en';
  if(!navigator.onLine)return en?'You are offline. Check your connection.':'Jsi offline. Zkontroluj připojení k internetu.';
  if(err?.name==='AbortError')return en?'The request timed out. Try again.':'Server nestihl odpovědět. Zkus to znovu.';
  return en?'Could not load data. Try again later.':'Data se nepodařilo načíst. Zkus to prosím později.';
}
function refreshLast(){
  if(searchRetry)return searchCity(searchRetry);
  if(retryTarget)return fetchWeather(...retryTarget);
  return fetchWeather(state.lat,state.lon,state.city,state.countryCode);
}
window.addEventListener('online',refreshLast);
window.addEventListener('pageshow',showAge);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)showAge()});
setInterval(showAge,60000);
const locationHelp=document.getElementById('location-help');
locationHelp.addEventListener('click',()=>{
  const text=document.getElementById('privacy');
  text.hidden=!text.hidden;
  locationHelp.setAttribute('aria-expanded',String(!text.hidden));
});
function privacyUI(){
  const en=state.language==='en';
  locationHelp.textContent=en?'How we use your location':'Jak používáme polohu';
  document.getElementById('forget').textContent=en?'Forget last location':'Zapomenout poslední polohu';
  document.getElementById('privacy').textContent=en?'BigDataCloud and Open-Meteo receive GPS rounded to 0.01°. This device saves the last location and forecast. Delete favourites separately.':'BigDataCloud a Open-Meteo dostanou polohu zaokrouhlenou na 0,01°. Zařízení uloží poslední polohu a předpověď. Oblíbená místa smažeš zvlášť.';
  showAge();
  for(const [id,key] of [['geo-btn','myLocation'],['refresh-btn','refresh']])document.getElementById(id).setAttribute('aria-label',tr(key));
}
document.getElementById('forget').addEventListener('click',()=>{
  requestNo++;
  try{localStorage.removeItem(savedKey);localStorage.removeItem(cacheKey)}catch(_){}
  location.reload();
});
const state = {
      unit: 'C',
      city: 'Praha',
      countryCode: 'CZ',
      lat: 50.0755,
      lon: 14.4378,
      weatherData: null,
      selectedDayIndex: 0,
      language: 'cs',
      favorites: []
    };

    const WMO_CODES = {
      0: { text: 'Jasno', icon: 'sun' },
      1: { text: 'Převážně jasno', icon: 'sun-cloud' },
      2: { text: 'Polojasno', icon: 'cloud-sun' },
      3: { text: 'Zataženo', icon: 'cloud' },
      45: { text: 'Mlha', icon: 'fog' },
      48: { text: 'Námrazová mlha', icon: 'fog' },
      51: { text: 'Slabé mrholení', icon: 'drizzle' },
      53: { text: 'Mírné mrholení', icon: 'drizzle' },
      55: { text: 'Husté mrholení', icon: 'drizzle' },
      61: { text: 'Slabý déšť', icon: 'rain' },
      63: { text: 'Mírný déšť', icon: 'rain' },
      65: { text: 'Silný déšť', icon: 'rain' },
      71: { text: 'Slabé sněžení', icon: 'snow' },
      73: { text: 'Mírné sněžení', icon: 'snow' },
      75: { text: 'Silné sněžení', icon: 'snow' },
      80: { text: 'Slabé přeháňky', icon: 'rain' },
      81: { text: 'Mírné přeháňky', icon: 'rain' },
      82: { text: 'Průtrž mračen', icon: 'rain' },
      85: { text: 'Sněhové přeháňky', icon: 'snow' },
      86: { text: 'Silné sněhové přeháňky', icon: 'snow' },
      95: { text: 'Bouřka', icon: 'thunder' },
      96: { text: 'Bouřka s krupobitím', icon: 'thunder' },
      99: { text: 'Silná bouřka', icon: 'thunder' }
    };

    const I18N = {
      cs: {
        title:'Počasí', searchPlaceholder:'Vyhledat město...', search:'Hledat', myLocation:'Moje poloha', refresh:'Obnovit', favorites:'OBLÍBENÁ:', noFavorites:'Žádná uložená místa (max 3)', save:'Uložit', saved:'Uloženo',
        feels:'Pociťovaná:', maxmin:'Max / Min:', precip:'Srážky', humidity:'Vlhkost', wind:'Vítr', pressure:'Tlak', uv:'UV Index', astronomy:'Astronomie (Slunce & Měsíc)', sunrise:'Východ Slunce', sunset:'Západ Slunce', moonrise:'Východ Měsíce', moonset:'Západ Měsíce', moonphase:'Fáze Měsíce', hourly:'Hodinová předpověď (24 h)', daily:'Předpověď na 15 dní', loading:'NAČÍTÁM DATA...', errorTitle:'CHYBA PŘI NAČÍTÁNÍ', errorMessage:'Město nebylo nalezeno nebo došlo k výpadku sítě.', retry:'Zkusit znovu', notAvailable:'Předpověď pro tento den není k dispozici.', currentLocation:'Zjišťuji vaši polohu...', loadingData:'NAČÍTÁM DATA...', noGeo:'Váš prohlížeč nepodporuje geolokaci.', noLocation:'Nepodařilo se získat vaši polohu.', denied:'Přístup k poloze byl zamítnut. Povol přístup v nastavení prohlížeče.', favoriteLimit:'Můžeš mít uložena maximálně 3 oblíbená místa.', notFound:q=>`Město "${q}" nebylo nalezeno.`, uvLow:'Nízký', uvModerate:'Mírný', uvHigh:'Vysoký', uvVeryHigh:'Velmi vysoký', illumination:'osvětlení', themeDark:'TMAVÝ REŽIM', themeLight:'SVĚTLÝ REŽIM', themeTitle:'Přepnout vzhled', footerQuote:'„Jediné, o čem musíme rozhodnout, je, co uděláme s časem, který nám byl dán.“', languageTitle:'Switch to English',
        wmo:['Jasno','Převážně jasno','Polojasno','Zataženo','Mlha','Námrazová mlha','Slabé mrholení','Mírné mrholení','Husté mrholení','Slabý déšť','Mírný déšť','Silný déšť','Slabé sněžení','Mírné sněžení','Silné sněžení','Slabé přeháňky','Mírné přeháňky','Průtrž mračen','Sněhové přeháňky','Silné sněhové přeháňky','Bouřka','Bouřka s krupobitím','Silná bouřka']
      },
      en: {
        title:'Weather', searchPlaceholder:'Search for a city...', search:'Search', myLocation:'My location', refresh:'Refresh', favorites:'FAVORITES:', noFavorites:'No saved locations (max 3)', save:'Save', saved:'Saved',
        feels:'Feels like:', maxmin:'High / Low:', precip:'Precipitation', humidity:'Humidity', wind:'Wind', pressure:'Pressure', uv:'UV Index', astronomy:'Astronomy (Sun & Moon)', sunrise:'Sunrise', sunset:'Sunset', moonrise:'Moonrise', moonset:'Moonset', moonphase:'Moon phase', hourly:'Hourly forecast (24 h)', daily:'15-day forecast', loading:'LOADING WEATHER...', errorTitle:'LOADING ERROR', errorMessage:'City not found or a network error occurred.', retry:'Try again', notAvailable:'Forecast for this day is unavailable.', currentLocation:'Finding your location...', loadingData:'LOADING WEATHER...', noGeo:'Your browser does not support geolocation.', noLocation:'Could not determine your location.', denied:'Location access was denied. Allow access in your browser settings.', favoriteLimit:'You can save up to 3 favorite locations.', notFound:q=>`City "${q}" was not found.`, uvLow:'Low', uvModerate:'Moderate', uvHigh:'High', uvVeryHigh:'Very high', illumination:'illumination', themeDark:'DARK MODE', themeLight:'LIGHT MODE', themeTitle:'Toggle appearance', footerQuote:'“All we have to decide is what to do with the time that is given us.”', languageTitle:'Přepnout do češtiny',
        wmo:['Clear sky','Mainly clear','Partly cloudy','Overcast','Fog','Depositing rime fog','Light drizzle','Moderate drizzle','Dense drizzle','Light rain','Moderate rain','Heavy rain','Light snowfall','Moderate snowfall','Heavy snowfall','Light rain showers','Moderate rain showers','Violent rain showers','Snow showers','Heavy snow showers','Thunderstorm','Thunderstorm with hail','Heavy thunderstorm']
      }
    };
    const tr = key => (I18N[state.language] || I18N.cs)[key];
    function applyLanguage() {privacyUI();
      const en = state.language === 'en';
      const set = (selector, value) => { const el = document.querySelector(selector); if (el) el.textContent = value; };
      document.documentElement.lang = state.language;
      document.title = tr('title');
      set('h1', en ? 'WEATHER' : 'POČASÍ');
      set('#footer-quote', tr('footerQuote'));
      set('#search-form button[type="submit"]', tr('search'));
      set('#geo-btn span', tr('myLocation')); set('#refresh-btn span', tr('refresh'));
      set('#favorites-bar > span', tr('favorites'));
      set('#loading-text', tr('loading'));
      set('#fav-btn-label', isCurrentCityFavorite() ? tr('saved') : tr('save'));
      const favButton=document.getElementById('fav-toggle-btn'); if(favButton) favButton.title=en?'Save / remove from favorites':'Uložit / odebrat z oblíbených';
      set('#weather-data .current-feels-label', tr('feels'));
      set('#weather-data .current-maxmin-label', tr('maxmin'));
      const labels = document.querySelectorAll('#weather-data .metric-label');
      ['precip','humidity','wind','pressure','uv'].forEach((k,i)=>{if(labels[i]) labels[i].textContent=tr(k)});
      const headings = document.querySelectorAll('#astro-section h3 span, #hourly-section h3 span, #weather-data > div:last-child h3');
      set('#astro-section h3 span:first-child', tr('astronomy'));
      set('#hourly-section h3 span:first-child', tr('hourly'));
      const dailyHeading = document.querySelector('#daily-forecast-heading'); if(dailyHeading) dailyHeading.textContent=tr('daily');
      const astroLabels = document.querySelectorAll('#astro-section .astro-label');
      ['sunrise','sunset','moonrise','moonset','moonphase'].forEach((k,i)=>{if(astroLabels[i]) astroLabels[i].textContent=tr(k)});
      set('#error-state > p:first-child', tr('errorTitle')); set('#error-message', tr('errorMessage')); set('#error-retry-btn', tr('retry'));
      const input=document.getElementById('city-input'); if(input) input.placeholder=tr('searchPlaceholder');
      const lang=document.getElementById('language-toggle'); if(lang){lang.textContent=en?'🇨🇿':'🇬🇧';lang.title=tr('languageTitle');lang.setAttribute('aria-label',tr('languageTitle'));}
      if(state.weatherData) renderWeather();
      else renderFavorites();
    }

    function getEInkIconSVG(iconType, sizeClass = "w-full h-full") {
      const svgHeader = `<svg class="${sizeClass} fill-current" viewBox="0 0 24 24">`;
      const svgFooter = `</svg>`;

      switch(iconType) {
        case 'sun':
          return `${svgHeader}<path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm0 8c-1.65 0-3-1.35-3-3s1.35-3 3-3 3 1.35 3 3-1.35 3-3 3zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41s-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41s-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/>${svgFooter}`;
        case 'sun-cloud':
        case 'cloud-sun':
          return `${svgHeader}<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4c-1.48 0-2.85.43-4.01 1.17l1.46 1.46C10.21 6.23 11.08 6 12 6c3.04 0 5.5 2.46 5.5 5.5v.5h.5c1.66 0 3 1.34 3 3 0 1.13-.64 2.11-1.58 2.62l1.43 1.43C21.9 18.17 22 17.11 22 16c0-2.97-2.16-5.43-5-5.91V10c0-.02-.01-.04-.01-.06zM19.36 10.04z"/><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4c-3.03 0-5.68 2.02-6.52 4.88C2.53 9.22 0 11.83 0 15c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM19 19H6c-2.21 0-4-1.79-4-4 0-2.05 1.53-3.76 3.56-3.97l1.07-.11.5-.95C7.88 8.49 9.8 7 12 7c2.76 0 5 2.24 5 5v1h1.5c1.38 0 2.5 1.12 2.5 2.5S19.88 19 19 19z"/>${svgFooter}`;
        case 'cloud':
          return `${svgHeader}<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM19 18H6c-2.21 0-4-1.79-4-4 0-2.05 1.53-3.76 3.56-3.97l1.07-.11.5-.95C7.88 7.49 9.8 6 12 6c2.76 0 5 2.24 5 5v1h1.5c1.38 0 2.5 1.12 2.5 2.5S20.38 18 19 18z"/>${svgFooter}`;
        case 'rain':
        case 'drizzle':
          return `${svgHeader}<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM19 18H6c-2.21 0-4-1.79-4-4 0-2.05 1.53-3.76 3.56-3.97l1.07-.11.5-.95C7.88 7.49 9.8 6 12 6c2.76 0 5 2.24 5 5v1h1.5c1.38 0 2.5 1.12 2.5 2.5S20.38 18 19 18zM7 20l-2 3h2l2-3H7zm4 0l-2 3h2l2-3h-2zm4 0l-2 3h2l2-3h-2z"/>${svgFooter}`;
        case 'snow':
          return `${svgHeader}<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4c-2.76 0-5.22 1.41-6.65 3.56C2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM6 20c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm6 0c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm6 0c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>${svgFooter}`;
        case 'thunder':
          return `${svgHeader}<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM11 23l3-6h-3l2-5h-4l-1 5h3l-2 6z"/>${svgFooter}`;
        case 'fog':
        default:
          return `${svgHeader}<path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM3 21h18v2H3zm0-3h18v2H3z"/>${svgFooter}`;
      }
    }

    function convertTemp(celsius) {
      if (state.unit === 'F') {
        return Math.round((celsius * 9/5) + 32);
      }
      return Math.round(celsius);
    }

    function getMoonPhaseCzech(date) {
      if (typeof SunCalc === 'undefined') return { name: state.language === 'en' ? 'Moon' : 'Měsíc', icon: '🌔', pct: 50 };
      const illum = SunCalc.getMoonIllumination(date);
      const phase = illum.phase;
      const fraction = Math.round(illum.fraction * 100);
      const names = state.language === 'en'
        ? ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent']
        : ['Nov', 'Dorůstající srp', 'První čtvrť', 'Dorůstající měsíc', 'Úplněk', 'Ubývající měsíc', 'Poslední čtvrť', 'Ubývající srp'];
      let idx = 0;
      if (phase < 0.03 || phase > 0.97) idx = 0;
      else if (phase < 0.22) idx = 1;
      else if (phase <= 0.28) idx = 2;
      else if (phase < 0.47) idx = 3;
      else if (phase <= 0.53) idx = 4;
      else if (phase < 0.72) idx = 5;
      else if (phase <= 0.78) idx = 6;
      else idx = 7;
      return { name: names[idx], icon: ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][idx], pct: fraction };
    }

    function getMoonTimesFormatted(day, lat, lon, zone) {
      const result = {rise:'--:--', set:'--:--'};
      if (typeof SunCalc === 'undefined' || !zone) return result;
      try {
        const fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit',
          hour:'2-digit', minute:'2-digit', hourCycle:'h23'
        });
        // A local calendar day may overlap adjacent UTC dates, including DST changes.
        const midnight = Date.parse(day+'T00:00:00Z');
        for (const offset of [-1,0,1]) {
          const times = SunCalc.getMoonTimes(new Date(midnight+offset*86400000),lat,lon,true);
          for (const key of ['rise','set']) {
            if (!times[key] || isNaN(times[key])) continue;
            const p = Object.fromEntries(fmt.formatToParts(times[key]).map(x=>[x.type,x.value]));
            if (p.year+'-'+p.month+'-'+p.day === day) result[key]=p.hour+':'+p.minute;
          }
        }
      } catch (_) { /* Invalid forecast zone: keep placeholders. */ }
      return result;
    }

    function changeSelectedDaySmoothly(newIdx) {
      if (state.selectedDayIndex === newIdx) return;
      state.selectedDayIndex = newIdx;

      const astroSection = document.getElementById('astro-section');
      const hourlySection = document.getElementById('hourly-section');

      astroSection.style.opacity = '0.2';
      hourlySection.style.opacity = '0.2';

      setTimeout(() => {
        renderDaySelectorBar();
        renderAstroPanel();
        renderHourlyForSelectedDay();
        renderDailyForecastTable();

        astroSection.style.opacity = '1';
        hourlySection.style.opacity = '1';
      }, 150);
    }

    /* --- OBLÍBENÁ MÍSTA --- */
    function isValidFavorite(item) {
      return !!item && typeof item === 'object' && !Array.isArray(item) &&
        typeof item.name === 'string' && item.name.trim().length > 0 && item.name.length <= 120 &&
        Number.isFinite(item.lat) && item.lat >= -90 && item.lat <= 90 &&
        Number.isFinite(item.lon) && item.lon >= -180 && item.lon <= 180 &&
        (item.countryCode == null || (typeof item.countryCode === 'string' && /^[a-z]{0,3}$/i.test(item.countryCode)));
    }

    function initFavorites() {
      try {
        const saved = localStorage.getItem('eink-weather-favorites');
        const parsed = saved ? JSON.parse(saved) : [];
        state.favorites = Array.isArray(parsed) ? parsed.filter(isValidFavorite).slice(0, 3) : [];
      } catch (_) {
        state.favorites = [];
      }
      renderFavorites();
    }

    function saveFavorites() {
      state.favorites = Array.isArray(state.favorites) ? state.favorites.filter(isValidFavorite).slice(0, 3) : [];
      try { localStorage.setItem('eink-weather-favorites', JSON.stringify(state.favorites)); }
      catch (_) { /* Oblíbená místa zůstanou dostupná do obnovení stránky. */ }
      renderFavorites();
      updateFavoriteStar();
    }

    function isCurrentCityFavorite() {
      const city = String(state.city || '').toLocaleLowerCase('cs-CZ');
      return state.favorites.some(f => isValidFavorite(f) &&
        ((Math.abs(f.lat - state.lat) < 0.01 && Math.abs(f.lon - state.lon) < 0.01) || f.name.toLocaleLowerCase('cs-CZ') === city));
    }

    function toggleFavorite() {
      const isFav = isCurrentCityFavorite();
      if (isFav) {
        state.favorites = state.favorites.filter(f => !(Math.abs(f.lat - state.lat) < 0.01 && Math.abs(f.lon - state.lon) < 0.01) && f.name.toLowerCase() !== state.city.toLowerCase());
      } else {
        if (state.favorites.filter(isValidFavorite).length >= 3) {
          alert(tr('favoriteLimit'));
          return;
        }
        state.favorites.push({
          name: state.city,
          countryCode: state.countryCode,
          lat: state.lat,
          lon: state.lon
        });
      }
      saveFavorites();
    }

    function updateFavoriteStar() {
      const icon = document.getElementById('fav-star-icon');
      const label = document.getElementById('fav-btn-label');
      const isFav = isCurrentCityFavorite();

      if (icon && label) {
        if (isFav) {
          icon.className = 'ph-fill ph-star text-sm';
          label.textContent = tr('saved');
        } else {
          icon.className = 'ph-bold ph-star text-sm';
          label.textContent = tr('save');
        }
      }
    }

    function renderFavorites() {
      const listContainer = document.getElementById('favorites-list');
      if (!listContainer) return;
      listContainer.innerHTML = '';

      if (state.favorites.length === 0) {
        listContainer.innerHTML = `<span class="italic opacity-60 text-xs">${tr('noFavorites')}</span>`;
        return;
      }

      state.favorites.filter(isValidFavorite).forEach((fav) => {
        const isCurrent = (Math.abs(fav.lat - state.lat) < 0.01 && Math.abs(fav.lon - state.lon) < 0.01) || fav.name.toLocaleLowerCase('cs-CZ') === String(state.city || '').toLocaleLowerCase('cs-CZ');
        
        const pill = document.createElement('div');
        pill.className = `flex items-center eink-border transition-colors ${
          isCurrent 
            ? 'bg-black text-white font-bold' 
            : 'hover:bg-black/10'
        }`;

        const nameBtn = document.createElement('button');
        nameBtn.type = 'button';
        nameBtn.className = 'px-2.5 py-1 flex items-center gap-1.5 text-xs sm:text-sm font-mono';
        nameBtn.innerHTML = '<i class="ph-bold ph-map-pin text-xs"></i><span></span>';
        nameBtn.querySelector('span').textContent = String(fav.name ?? '');
        nameBtn.addEventListener('click', () => {
          fetchWeather(fav.lat, fav.lon, fav.name, fav.countryCode);
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'px-1.5 py-1 border-l border-current hover:bg-black/20 transition-colors text-xs';
        removeBtn.title = 'Odebrat z oblíbených';
        removeBtn.innerHTML = '<i class="ph-bold ph-x"></i>';
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.favorites = state.favorites.filter(f => f !== fav);
          saveFavorites();
        });

        pill.appendChild(nameBtn);
        pill.appendChild(removeBtn);
        listContainer.appendChild(pill);
      });
    }

    /* --- GEOLOKACE --- */
    function useCurrentLocation() {
      if (!navigator.geolocation) {
        alert(tr('noGeo'));
        return;
      }

      document.getElementById('loading-state').classList.remove('hidden');
      document.getElementById('loading-text').textContent = tr('currentLocation');
      document.getElementById('weather-data').classList.add('hidden');
      document.getElementById('error-state').classList.add('hidden');

      searchTicket++;searchRetry='';const gpsRequest=++requestNo; navigator.geolocation.getCurrentPosition(
        async (position) => {
          if(gpsRequest!==requestNo)return;const lat = roundCoord(position.coords.latitude);
          const lon = roundCoord(position.coords.longitude);

          let cityName = 'Moje poloha';
          let countryCode = '';

          try {
            const geoRes = await fetchWithDeadline(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=cs`);
            if (geoRes.ok) {
              const geoData = await geoRes.json();
              cityName = geoData.city || geoData.locality || geoData.localityInfo?.administrative?.[2]?.name || 'Moje poloha';
              countryCode = geoData.countryCode || '';
            }
          } catch (e) {
            console.warn('Reverzní geokódování se nezdařilo, používám výchozí název polohy.');
          }

          document.getElementById('loading-text').textContent = tr('loadingData');
          if(gpsRequest===requestNo)fetchWeather(lat, lon, cityName, countryCode);
        },
        (error) => {
          if(gpsRequest!==requestNo)return;
          document.getElementById('loading-state').classList.add('hidden');
          document.getElementById('loading-text').textContent = tr('loadingData');
          if (state.weatherData) document.getElementById('weather-data').classList.remove('hidden');
          else fetchWeather(state.lat,state.lon,state.city,state.countryCode);

          let errMsg = tr('noLocation');
          if (error.code === error.PERMISSION_DENIED) {
            errMsg = tr('denied');
          }
          alert(errMsg);
        },
        { enableHighAccuracy: false, timeout: 10000 }
      );
    }

    async function fetchWeather(lat, lon, cityName = state.city, countryCode = state.countryCode) {
      lat=roundCoord(lat);lon=roundCoord(lon);
      const ticket=++requestNo;searchTicket++;searchRetry='';
      retryTarget=[lat,lon,cityName,countryCode];snapshotTime=null;receivedAt=null;privacyUI();
      document.getElementById('loading-state').classList.remove('hidden');
      document.getElementById('weather-data').classList.add('hidden');
      document.getElementById('error-state').classList.add('hidden');

      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m,uv_index&hourly=temperature_2m,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_sum,sunrise,sunset&forecast_days=16&timezone=auto`;
        
        const response = await fetchWithDeadline(url);
        if (!response.ok) throw new Error("Chyba při komunikaci s meteo serverem.");

        const data = await response.json();
        if(ticket!==requestNo)return;
        if(!data.current||!data.daily?.time?.length||!data.hourly?.time?.length)throw Error('Data');
        receivedAt=Date.now();state.weatherData = data;
        state.city = cityName;
        state.countryCode = countryCode;
        state.lat = lat;
        state.lon = lon;
        try { localStorage.setItem('eink-weather-last-location', JSON.stringify({ city: cityName, countryCode, lat, lon })); } catch (_) {}

        document.getElementById('loading-state').classList.add('hidden');
        document.getElementById('weather-data').classList.remove('hidden');

        renderWeather();
        try{localStorage.setItem(cacheKey,JSON.stringify({data,time:receivedAt,lat,lon,cityName,countryCode}))}catch(_){}
      } catch (err) {
        if(ticket!==requestNo)return;
        try{
          const old=JSON.parse(localStorage.getItem(cacheKey));
          if(old && old.lat===lat&&old.lon===lon&&old.time){
            snapshotTime=old.time;
            Object.assign(state,{lat,lon,city:old.cityName,countryCode:old.countryCode,weatherData:old.data});
            renderWeather();privacyUI();
            document.getElementById('loading-state').classList.add('hidden');
            document.getElementById('weather-data').classList.remove('hidden');return;
          }
        }catch(_){}
        console.error(err);
        document.getElementById('loading-state').classList.add('hidden');
        document.getElementById('error-state').classList.remove('hidden');
        document.getElementById('error-message').textContent = networkMessage(err);
      }
    }

    /* --- AUTOCOMPLETE & VYHLEDÁVÁNÍ --- */
    let debounceTimer = null, suggestionId = 0;
    function dismissSuggestions(){
      clearTimeout(debounceTimer);
      ++suggestionId;
      const list = document.getElementById('autocomplete-list');
      list.classList.add('hidden');
      list.replaceChildren();
    }

    function initAutocomplete() {
      const input = document.getElementById('city-input');
      const list = document.getElementById('autocomplete-list');

      input.addEventListener('input', (e) => {
        dismissSuggestions();
        const query = e.target.value.trim();
        if (query.length < 2) return;
        debounceTimer = setTimeout(() => {
          fetchSuggestions(query);
        }, 250);
      });

      document.addEventListener('click', (e) => {
        if (!input.contains(e.target) && !list.contains(e.target)) {
          dismissSuggestions();
        }
      });
    }

    async function fetchSuggestions(query) {
      const id = ++suggestionId;
      const list = document.getElementById('autocomplete-list');
      try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=${state.language}&format=json`;
        const res = await fetchWithDeadline(geoUrl);
        const data = await res.json();

        if (id !== suggestionId) return;
        if (data.results && data.results.length > 0) {
          renderSuggestions(data.results);
        } else {
          list.classList.add('hidden');
          list.innerHTML = '';
        }
      } catch (err) {
        console.error('Chyba při načítání našeptávače:', err);
      }
    }

    /* --- BEZPEČNÉ SKLÁDÁNÍ DOM BEZ XSS --- */
    function renderSuggestions(results) {
      const list = document.getElementById('autocomplete-list');
      list.innerHTML = '';

      results.forEach((item) => {
        const div = document.createElement('div');
        div.className = 'p-2.5 hover:bg-black/10 cursor-pointer flex flex-col justify-center transition-colors';

        const header = document.createElement('div');
        header.className = 'font-bold text-xs sm:text-sm flex items-center justify-between';

        const nameSpan = document.createElement('span');
        nameSpan.textContent = item.name;

        const countrySpan = document.createElement('span');
        countrySpan.className = 'opacity-60 text-[10px] uppercase';
        countrySpan.textContent = item.country_code || '';

        header.appendChild(nameSpan);
        header.appendChild(countrySpan);
        div.appendChild(header);

        const detailsParts = [item.admin2, item.admin1, item.country].filter(Boolean);
        if (detailsParts.length > 0) {
          const detailsDiv = document.createElement('div');
          detailsDiv.className = 'text-[10px] sm:text-xs opacity-70 italic mt-0.5';
          detailsDiv.textContent = detailsParts.join(', ');
          div.appendChild(detailsDiv);
        }

        div.addEventListener('click', () => {
          const input = document.getElementById('city-input');
          input.value = item.name;
          dismissSuggestions();
          fetchWeather(item.latitude, item.longitude, item.name, item.country_code || '');
        });

        list.appendChild(div);
      });

      list.classList.remove('hidden');
    }

    async function searchCity(query) {
      if (!query.trim()) return;
      const serial=++searchTicket;
      ++requestNo;searchRetry=query;
      try {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=${state.language}&format=json`;
        const res = await fetchWithDeadline(geoUrl);
        const data = await res.json();

        if (data.results && data.results.length > 0) {
          if(serial!==searchTicket)return;const location = data.results[0];
          fetchWeather(location.latitude, location.longitude, location.name, location.country_code || '');
        } else {
          if(serial===searchTicket)searchRetry='';
          throw Object.assign(new Error(),{unknownCity:true});
        }
      } catch (err) {
        if(serial!==searchTicket)return;
        document.getElementById('loading-state').classList.add('hidden');
        document.getElementById('error-state').classList.remove('hidden');
        document.getElementById('weather-data').classList.add('hidden');
        document.getElementById('error-message').textContent = err.unknownCity?tr('notFound')(query):networkMessage(err);
      }
    }

    function renderWeather() {
      const data = state.weatherData;
      if (!data) return;

      if (state.selectedDayIndex >= data.daily.time.length) state.selectedDayIndex = 0;
      const current = data.current;
      const daily = data.daily;

      document.getElementById('city-name').textContent = state.city;
      document.getElementById('country-code').textContent = state.countryCode ? state.countryCode.toUpperCase() : '';

      const today = new Date(data.current.time);
      const formattedDate = today.toLocaleDateString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
      document.getElementById('weather-date').textContent = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

      const wmo = WMO_CODES[current.weather_code] || { text: state.language === 'en' ? 'Unknown' : 'Neznámo', icon: 'cloud' };
      const wmoIndex = [0,1,2,3,45,48,51,53,55,61,63,65,71,73,75,80,81,82,85,86,95,96,99].indexOf(Number(current.weather_code));
      if (wmoIndex >= 0) wmo.text = tr('wmo')[wmoIndex];
      document.getElementById('weather-condition').textContent = wmo.text;
      document.getElementById('weather-icon-main').innerHTML = getEInkIconSVG(wmo.icon);

      document.getElementById('current-temp').textContent = convertTemp(current.temperature_2m);
      document.getElementById('feels-like').textContent = `${convertTemp(current.apparent_temperature)}°${state.unit}`;
      document.getElementById('temp-max').textContent = `${convertTemp(daily.temperature_2m_max[0])}°${state.unit}`;
      document.getElementById('temp-min').textContent = `${convertTemp(daily.temperature_2m_min[0])}°${state.unit}`;
      document.getElementById('temp-unit').textContent = `°${state.unit}`;

      document.getElementById('precip-val').textContent = `${current.precipitation} mm`;
      document.getElementById('humidity-val').textContent = `${current.relative_humidity_2m}%`;
      document.getElementById('wind-val').textContent = `${Math.round(current.wind_speed_10m)} km/h`;
      document.getElementById('pressure-val').textContent = `${Math.round(current.surface_pressure)} hPa`;
      
      const uv = current.uv_index !== undefined ? current.uv_index : 0;
      let uvLabel = 'Nízký';
      if (uv >= 3 && uv < 6) uvLabel = tr('uvModerate');
      else if (uv >= 6 && uv < 8) uvLabel = tr('uvHigh');
      else if (uv >= 8) uvLabel = tr('uvVeryHigh');
      else uvLabel = tr('uvLow');
      document.getElementById('uv-val').textContent = `${Math.round(uv)} (${uvLabel})`;

      renderDaySelectorBar();
      renderAstroPanel();
      renderHourlyForSelectedDay();
      renderDailyForecastTable();
      
      updateFavoriteStar();
      renderFavorites();
    }

    function renderDaySelectorBar() {
      const data = state.weatherData;
      if (!data || !data.daily) return;

      const barContainer = document.getElementById('day-selector-bar');
      barContainer.innerHTML = '';

      const daysCount = Math.min(15, data.daily.time.length);

      for (let idx = 0; idx < daysCount; idx++) {
        const timeStr = data.daily.time[idx];
        const dateObj = new Date(timeStr + 'T00:00:00');
        
        const dayName = dateObj.toLocaleDateString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { weekday: 'short' });
        const dayNum = dateObj.getDate();
        const monthNum = dateObj.getMonth() + 1;
        
        const cleanDay = dayName.charAt(0).toUpperCase() + dayName.slice(1).replace('.', '');
        const buttonLabel = `${cleanDay} ${dayNum}.${monthNum}.`;

        const isSelected = idx === state.selectedDayIndex;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `px-3 py-1.5 text-xs sm:text-sm font-mono font-bold whitespace-nowrap transition-colors border ${
          isSelected 
            ? 'bg-black text-white border-black' 
            : 'bg-transparent border-current hover:bg-black/10'
        }`;

        btn.textContent = buttonLabel;

        btn.addEventListener('click', () => {
          changeSelectedDaySmoothly(idx);
        });

        barContainer.appendChild(btn);
      }
    }

    function renderAstroPanel() {
      const data = state.weatherData;
      if (!data) return;

      const dayIdx = state.selectedDayIndex;
      const targetDateStr = data.daily.time[dayIdx];
      const targetDate = new Date(targetDateStr + 'T12:00:00');

      const sunriseIso = data.daily.sunrise[dayIdx];
      const sunsetIso = data.daily.sunset[dayIdx];
      
      const formatIsoTime = (iso) => iso ? new Date(iso).toLocaleTimeString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { hour: '2-digit', minute: '2-digit' }) : '--:--';
      
      document.getElementById('sunrise-val').textContent = formatIsoTime(sunriseIso);
      document.getElementById('sunset-val').textContent = formatIsoTime(sunsetIso);

      const moonTimes = getMoonTimesFormatted(targetDateStr, state.lat, state.lon, data.timezone);
      document.getElementById('moonrise-val').textContent = moonTimes.rise;
      document.getElementById('moonset-val').textContent = moonTimes.set;

      const moonPhase = getMoonPhaseCzech(targetDate);
      document.getElementById('moon-phase-icon').textContent = moonPhase.icon;
      document.getElementById('moon-phase-name').textContent = moonPhase.name;
      document.getElementById('moon-phase-pct').textContent = `${tr('illumination')} ${moonPhase.pct}%`;

      const formattedLabel = targetDate.toLocaleDateString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });
      document.getElementById('astro-day-label').textContent = `(${formattedLabel.charAt(0).toUpperCase() + formattedLabel.slice(1)})`;
    }

    function renderHourlyForSelectedDay() {
      const data = state.weatherData;
      if (!data || !data.hourly) return;

      const hourlyContainer = document.getElementById('hourly-container');
      hourlyContainer.innerHTML = '';

      const dayIdx = state.selectedDayIndex;
      const targetDateStr = data.daily.time[dayIdx];

      const dObj = new Date(targetDateStr + 'T00:00:00');
      const formattedLabel = dObj.toLocaleDateString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });
      document.getElementById('hourly-day-label').textContent = `(${formattedLabel.charAt(0).toUpperCase() + formattedLabel.slice(1)})`;

      const matchingIndices = [];
      data.hourly.time.forEach((timeStr, idx) => {
        if (timeStr.startsWith(targetDateStr)) {
          matchingIndices.push(idx);
        }
      });

      if (matchingIndices.length === 0) {
        hourlyContainer.innerHTML = `<div class="font-mono text-xs opacity-70 p-2">${tr('notAvailable')}</div>`;
        return;
      }

      let targetCard = null;
      const currentHour = new Date(state.weatherData.current.time).getHours();

      matchingIndices.forEach((i) => {
        const timeObj = new Date(data.hourly.time[i]);
        const timeStr = timeObj.toLocaleTimeString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { hour: '2-digit', minute: '2-digit' });
        const tempVal = convertTemp(data.hourly.temperature_2m[i]);
        const code = data.hourly.weather_code[i];
        const subWmo = WMO_CODES[code] || { icon: 'cloud' };
        const precipProb = data.hourly.precipitation_probability?.[i];

        const hourCard = document.createElement('div');
        hourCard.className = 'flex-none w-16 sm:w-20 p-2 eink-border flex flex-col items-center justify-between space-y-1 font-mono text-xs text-center';
        hourCard.innerHTML = `
          <span class="opacity-80">${timeStr}</span>
          <div class="w-6 h-6 sm:w-7 sm:h-7 my-1">${getEInkIconSVG(subWmo.icon)}</div>
          <span class="font-bold text-sm sm:text-base">${tempVal}°</span>
          <span class="text-[10px] opacity-70">${Number.isFinite(precipProb) ? precipProb + "%" : "—"}</span>
        `;

        if (dayIdx === 0 && timeObj.getHours() === currentHour) {
          targetCard = hourCard;
        }

        hourlyContainer.appendChild(hourCard);
      });

      if (targetCard) {
        requestAnimationFrame(() => {
          const containerRect = hourlyContainer.getBoundingClientRect();
          const cardRect = targetCard.getBoundingClientRect();
          hourlyContainer.scrollLeft += (cardRect.left - containerRect.left);
        });
      }
    }

    function renderDailyForecastTable() {
      const data = state.weatherData;
      if (!data || !data.daily) return;

      const daily = data.daily;
      const dailyContainer = document.getElementById('daily-container');
      dailyContainer.innerHTML = '';

      const daysCount = Math.min(15, daily.time.length);

      const slicedMins = daily.temperature_2m_min.slice(0, daysCount);
      const slicedMaxs = daily.temperature_2m_max.slice(0, daysCount);
      const globalMin = Math.min(...slicedMins);
      const globalMax = Math.max(...slicedMaxs);
      const tempRange = (globalMax - globalMin) || 1;

      for (let i = 0; i < daysCount; i++) {
        const dateObj = new Date(daily.time[i] + 'T00:00:00');
        const fullDayName = dateObj.toLocaleDateString(state.language === 'en' ? 'en-GB' : 'cs-CZ', { weekday: 'short', day: 'numeric', month: 'numeric' });
        const capDayName = fullDayName.charAt(0).toUpperCase() + fullDayName.slice(1);

        const dayCode = daily.weather_code[i];
        const dayWmo = WMO_CODES[dayCode] || { icon: 'cloud' };
        const minT = convertTemp(daily.temperature_2m_min[i]);
        const maxT = convertTemp(daily.temperature_2m_max[i]);

        const leftPercent = Math.max(0, ((daily.temperature_2m_min[i] - globalMin) / tempRange) * 100);
        const widthPercent = Math.min(100 - leftPercent, Math.max(10, ((daily.temperature_2m_max[i] - daily.temperature_2m_min[i]) / tempRange) * 100));

        const isSelected = i === state.selectedDayIndex;
        const activeClass = isSelected 
          ? 'eink-border-thick bg-black/10' 
          : 'eink-border hover:bg-black/5';

        const row = document.createElement('div');
        row.className = `p-2.5 sm:p-3 cursor-pointer transition-all flex items-center justify-between font-mono text-xs sm:text-sm gap-2 sm:gap-4 ${activeClass}`;
        
        row.innerHTML = `
          <div class="w-28 sm:w-32 font-bold capitalize flex items-center space-x-1.5">
            <span class="selected-marker text-xs"></span><span class="day-label"></span>
          </div>
          <div class="w-6 h-6 flex-none weather-icon"></div>
          <div class="flex-1 flex items-center space-x-2 px-2">
            <span class="w-8 text-right font-bold min-temp"></span>
            <div class="flex-1 h-3 bg-neutral-300 rounded-none relative overflow-hidden border border-current">
              <div class="absolute top-0 bottom-0 bg-current eink-dither temp-range"></div>
            </div>
            <span class="w-8 font-bold max-temp"></span>
          </div>
        `;
        row.querySelector('.selected-marker').textContent = isSelected ? '►' : '';
        row.querySelector('.day-label').textContent = capDayName;
        row.querySelector('.weather-icon').innerHTML = getEInkIconSVG(dayWmo.icon);
        row.querySelector('.min-temp').textContent = `${minT}°`;
        row.querySelector('.max-temp').textContent = `${maxT}°`;
        const rangeBar = row.querySelector('.temp-range');
        rangeBar.style.left = `${leftPercent}%`;
        rangeBar.style.width = `${widthPercent}%`;

        row.addEventListener('click', () => {
          changeSelectedDaySmoothly(i);
        });

        dailyContainer.appendChild(row);
      }
    }

    document.addEventListener('DOMContentLoaded', () => {
      let savedLanguage = 'cs'; let savedLocation = null;
      try { savedLanguage = localStorage.getItem('eink-weather-language') || 'cs'; savedLocation = JSON.parse(localStorage.getItem('eink-weather-last-location') || 'null'); } catch (_) {}
      state.language = savedLanguage === 'en' ? 'en' : 'cs';
      
      initFavorites();
      state.favorites.forEach(f=>{f.lat=roundCoord(f.lat);f.lon=roundCoord(f.lon)});saveFavorites();
      if(savedLocation && Number.isFinite(savedLocation.lat)&&Number.isFinite(savedLocation.lon)){
        savedLocation.lat=roundCoord(savedLocation.lat);savedLocation.lon=roundCoord(savedLocation.lon);
        try{localStorage.setItem(savedKey,JSON.stringify(savedLocation))}catch(_){}
      }
      initAutocomplete();
      applyLanguage();

      // Restore last used location, or use Prague on first launch.
      if (savedLocation && typeof savedLocation.city === 'string' && Number.isFinite(savedLocation.lat) && Number.isFinite(savedLocation.lon)) {
        fetchWeather(savedLocation.lat, savedLocation.lon, savedLocation.city, savedLocation.countryCode || '');
      } else {
        fetchWeather(50.0755, 14.4378, 'Praha', 'CZ');
      }

      // Tlačítko GPS polohy
      document.getElementById('geo-btn').addEventListener('click', useCurrentLocation);

      // Tlačítko oblíbených
      document.getElementById('fav-toggle-btn').addEventListener('click', toggleFavorite);

      // Vyhledávací formulář
      document.getElementById('search-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('city-input');
        dismissSuggestions();
        if (input.value.trim()) {
          searchCity(input.value.trim());
        }
      });

      // Tlačítko Obnovit
      document.getElementById('refresh-btn').addEventListener('click', () => {
        fetchWeather(state.lat, state.lon, state.city, state.countryCode);
      });

      // Tlačítko Zkusit znovu při chybě
      document.getElementById('error-retry-btn').addEventListener('click',refreshLast);

      // Přepínač jednotek °C / °F
      document.getElementById('unit-toggle').addEventListener('click', () => {
        state.unit = state.unit === 'C' ? 'F' : 'C';
        if (state.weatherData) {
          renderWeather();
        }
      });

      // Language toggle
      document.getElementById('language-toggle').addEventListener('click', () => {
        state.language = state.language === 'cs' ? 'en' : 'cs';
        try { localStorage.setItem('eink-weather-language', state.language); } catch (_) {}
        applyLanguage();
      });
    });
  
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./service-worker.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline režim není dostupný',error));
}
for(const el of document.querySelectorAll('button[title],a[title]')){
  if(!el.hasAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title);
}
