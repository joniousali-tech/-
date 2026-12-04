const $ = (id) => document.getElementById(id);
let activePlace = { name: "باکو", admin: "جمهوری آذربایجان", latitude: 40.4093, longitude: 49.8671, timezone: "Asia/Baku" };

const weatherCodes = {
  0:["آسمان صاف","☀️"],1:["عمدتاً صاف","🌤️"],2:["نیمه‌ابری","⛅"],3:["ابری","☁️"],
  45:["مه‌آلود","🌫️"],48:["مه یخ‌زده","🌫️"],51:["نم‌نم باران خفیف","🌦️"],53:["نم‌نم باران","🌦️"],55:["نم‌نم باران شدید","🌧️"],
  56:["باران یخ‌زن خفیف","🌧️"],57:["باران یخ‌زن","🌧️"],61:["باران خفیف","🌦️"],63:["باران","🌧️"],65:["باران شدید","🌧️"],
  66:["باران یخ‌زن خفیف","🌧️"],67:["باران یخ‌زن شدید","🌧️"],71:["برف خفیف","🌨️"],73:["برف","🌨️"],75:["برف سنگین","❄️"],77:["دانه‌های برف","🌨️"],
  80:["رگبار خفیف","🌦️"],81:["رگبار","🌧️"],82:["رگبار شدید","⛈️"],85:["رگبار برف خفیف","🌨️"],86:["رگبار برف شدید","❄️"],
   해당: ["نامشخص","🌡️"],95:["رعدوبرق","⛈️"],96:["رعدوبرق و تگرگ خفیف","⛈️"],99:["رعدوبرق و تگرگ شدید","⛈️"]
};
function condition(code){ return weatherCodes[code] || ["شرایط متغیر","🌡️"]; }
function faNum(value, digits=0){ return Number(value).toLocaleString("fa-IR",{maximumFractionDigits:digits,minimumFractionDigits:digits}); }
function dayName(date){ return new Date(date+"T12:00:00").toLocaleDateString("fa-IR",{weekday:"long"}); }
function shortTime(date){ return new Date(date).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit"}); }
function shortDate(date){ return new Date(date+"T12:00:00").toLocaleDateString("fa-IR",{day:"numeric",month:"short"}); }
function showError(message){ $("weatherPanel").innerHTML=`<div class="error">${message}</div>`; }
async function loadWeather(){
  $("weatherPanel").innerHTML='<div class="loading"><span class="spinner"></span> در حال دریافت اطلاعات هواشناسی...</div>';
  $("daily").innerHTML='<div class="loading">در حال دریافت پیش‌بینی...</div>';
  $("hourly").innerHTML='<div class="loading">در حال دریافت پیش‌بینی...</div>';
  const params = new URLSearchParams({
    latitude:activePlace.latitude, longitude:activePlace.longitude,
    current:"temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m",
    hourly:"temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m",
    daily:"weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
    timezone:activePlace.timezone || "auto", forecast_days:"7", forecast_hours:"24", wind_speed_unit:"kmh"
  });
  try{
    const response=await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if(!response.ok) throw new Error("پاسخ سرویس هواشناسی موفق نبود.");
    const data=await response.json();
    renderCurrent(data); renderDaily(data); renderHourly(data); renderMetrics(data);
    $("updatedAt").textContent=`زمان دریافت داده‌ها: ${new Date().toLocaleString("fa-IR")}`;
    $("searchStatus").textContent="اطلاعات با موفقیت دریافت شد.";
  }catch(err){
    showError("دریافت اطلاعات ممکن نشد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید. "+err.message);
    $("daily").innerHTML=""; $("hourly").innerHTML=""; $("metrics").innerHTML="";
  }
}
function renderCurrent(d){
  const c=d.current, [desc,icon]=condition(c.weather_code);
  $("weatherPanel").innerHTML=`
  <div class="current-top"><div class="place"><h2>${activePlace.name}</h2><p>${activePlace.admin||"موقعیت انتخاب‌شده"} · ${shortDate(c.time.slice(0,10))} · ${shortTime(c.time)}</p></div><span class="tag">وضعیت فعلی</span></div>
  <div class="weather-main"><div class="weather-icon">${icon}</div><div><div class="temp">${faNum(c.temperature_2m)}<sup>°C</sup></div><div class="condition">${desc}</div><div class="feels">دمای محسوس ${faNum(c.apparent_temperature)}°</div></div></div>
  <div class="current-bottom">
    <div class="quick-stat"><span>رطوبت نسبی</span><b>${faNum(c.relative_humidity_2m)}٪</b></div>
    <div class="quick-stat"><span>سرعت باد</span><b>${faNum(c.wind_speed_10m)} km/h</b></div>
    <div class="quick-stat"><span>فشار سطح دریا</span><b>${faNum(c.pressure_msl)} hPa</b></div>
    <div class="quick-stat"><span>پوشش ابر</span><b>${faNum(c.cloud_cover)}٪</b></div>
  </div>`;
}
function renderDaily(d){
  $("daily").innerHTML=d.daily.time.map((date,i)=>{
    const [desc,icon]=condition(d.daily.weather_code[i]);
    return `<article class="day-card"><div class="day">${i===0?"امروز":dayName(date)}</div><div class="dicon" title="${desc}">${icon}</div><div class="range">${faNum(d.daily.temperature_2m_max[i])}° <span class="low">${faNum(d.daily.temperature_2m_min[i])}°</span></div><div class="rain">احتمال بارش ${faNum(d.daily.precipitation_probability_max[i]??0)}٪</div></article>`;
  }).join("");
}
function renderHourly(d){
  $("hourly").innerHTML=d.hourly.time.slice(0,24).map((time,i)=>{
    const [desc,icon]=condition(d.hourly.weather_code[i]);
    return `<article class="hour-card"><div class="time">${i===0?"اکنون":shortTime(time)}</div><div class="hicon" title="${desc}">${icon}</div><b>${faNum(d.hourly.temperature_2m[i])}°</b><small>بارش ${faNum(d.hourly.precipitation_probability[i]??0)}٪</small></article>`;
  }).join("");
}
function renderMetrics(d){
  const c=d.current, daily=d.daily;
  const metrics=[
    ["دمای محسوس",`${faNum(c.apparent_temperature)} °C`],["بارش فعلی",`${faNum(c.precipitation,1)} mm`],
    ["شدت تندباد",`${faNum(c.wind_gusts_10m)} km/h`],["جهت باد",`${faNum(c.wind_direction_10m)}°`],
    ["شاخص UV امروز",faNum(daily.uv_index_max[0],1)],["طلوع خورشید",shortTime(daily.sunrise[0])],
    ["غروب خورشید",shortTime(daily.sunset[0])],["بیشینه دما",`${faNum(daily.temperature_2m_max[0])} °C`],
    ["کمینه دما",`${faNum(daily.temperature_2m_min[0])} °C`]
  ];
  $("metrics").innerHTML=metrics.map(([k,v])=>`<div class="metric"><span>${k}</span><b>${v}</b></div>`).join("");
}
async function searchCity(){
  const q=$("cityInput").value.trim(); if(!q){$("searchStatus").textContent="لطفاً نام یک شهر را وارد کنید.";return;}
  $("searchStatus").textContent="در حال جست‌وجوی شهر...";
  try{
    const url=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=fa&format=json`;
    const r=await fetch(url); if(!r.ok) throw new Error();
    const result=await r.json(); const p=result.results?.[0];
    if(!p){$("searchStatus").textContent="شهری با این نام پیدا نشد. املای دیگری را امتحان کنید.";return;}
    activePlace={name:p.name,admin:[p.admin1,p.country].filter(Boolean).join("، "),latitude:p.latitude,longitude:p.longitude,timezone:p.timezone};
    await loadWeather();
  }catch(e){$("searchStatus").textContent="خطا در جست‌وجوی شهر. اتصال اینترنت را بررسی کنید.";}
}
$("searchBtn").addEventListener("click",searchCity);
$("cityInput").addEventListener("keydown",e=>{if(e.key==="Enter")searchCity();});
$("locateBtn").addEventListener("click",()=>{
  if(!navigator.geolocation){$("searchStatus").textContent="مرورگر شما موقعیت‌یابی را پشتیبانی نمی‌کند.";return;}
  $("searchStatus").textContent="در حال دریافت موقعیت شما...";
  navigator.geolocation.getCurrentPosition(async pos=>{
    activePlace={name:"موقعیت فعلی شما",admin:"مختصات دستگاه",latitude:pos.coords.latitude,longitude:pos.coords.longitude,timezone:"auto"};
    await loadWeather();
  },()=>{$("searchStatus").textContent="دسترسی به موقعیت رد شد یا ممکن نیست. نام شهر را جست‌وجو کنید.";},{enableHighAccuracy:true,timeout:10000});
});
$("year").textContent=new Date().getFullYear();
loadWeather();
