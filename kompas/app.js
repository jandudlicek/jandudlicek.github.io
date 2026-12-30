
    (() => {
      const svgNS = 'http://www.w3.org/2000/svg';
      const ticks = document.getElementById('ticks');
      const labels = document.getElementById('degreeLabels');
      const needle = document.getElementById('needle');
      const headingEl = document.getElementById('heading');
      const directionEl = document.getElementById('directionName');
      const statusEl = document.getElementById('status');
      const startButton = document.getElementById('startButton');
      const calibrateButton = document.getElementById('calibrateButton');
      let listening = false;
      let hasReading = false;
      let lastHeading = null;
      let smoothHeading = null;
      let lastEventAt = 0;
      let permissionRequested = false;

      // Stupnice je pevná; pouze magnetická střelka se otáčí.
      for (let deg = 0; deg < 360; deg += 5) {
        const a = (deg - 90) * Math.PI / 180;
        const major = deg % 45 === 0;
        const cardinal = deg % 90 === 0;
        const r1 = cardinal ? 151 : major ? 156 : 162;
        const r2 = 171;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', 200 + Math.cos(a) * r1);
        line.setAttribute('y1', 200 + Math.sin(a) * r1);
        line.setAttribute('x2', 200 + Math.cos(a) * r2);
        line.setAttribute('y2', 200 + Math.sin(a) * r2);
        line.setAttribute('class', 'tick' + (major ? ' major' : '') + (cardinal ? ' cardinal' : ''));
        ticks.appendChild(line);
        if (deg % 30 === 0 && deg !== 0 && deg !== 90 && deg !== 180 && deg !== 270) {
          const rr = 140;
          const text = document.createElementNS(svgNS, 'text');
          text.setAttribute('x', 200 + Math.cos(a) * rr);
          text.setAttribute('y', 200 + Math.sin(a) * rr);
          text.setAttribute('class', 'degree-label');
          text.textContent = String(deg);
          labels.appendChild(text);
        }
      }

      function directionFor(deg) {
        const dirs = ['S','SSV','SV','VSV','V','VJV','JV','JJV','J','JJZ','JZ','ZJZ','Z','ZSZ','SZ','SSZ'];
        return dirs[Math.round(deg / 22.5) % 16];
      }
      function normalize(deg) { return ((deg % 360) + 360) % 360; }
      function smooth(current, next) {
        const delta = ((next - current + 540) % 360) - 180;
        return normalize(current + delta * 0.22);
      }
      function setReading(deg, accuracy) {
        deg = normalize(deg);
        if (!Number.isFinite(deg)) return;
        smoothHeading = smoothHeading === null ? deg : smooth(smoothHeading, deg);
        lastHeading = deg;
        hasReading = true;
        lastEventAt = Date.now();needle.style.visibility='visible';
        needle.setAttribute('transform', `rotate(${-smoothHeading} 200 200)`);
        headingEl.textContent = String(Math.round(deg)%360).padStart(3, '0');
        directionEl.textContent = directionFor(deg);
        if (Number.isFinite(accuracy) && accuracy >= 0) {
          statusEl.textContent = accuracy <= 15 ? `Senzor aktivní · přesnost přibližně ±${Math.round(accuracy)}°` : `Senzor aktivní · horší přesnost (±${Math.round(accuracy)}°). Zkus kalibraci.`;
        } else {
          statusEl.textContent = 'Senzor aktivní · přesnost senzoru není dostupná.';
        }
        calibrateButton.hidden = false;
      }
      function onOrientation(event) {
        let heading = null;
        let accuracy = null;
        if (typeof event.webkitCompassHeading === 'number') {
          heading = event.webkitCompassHeading + ((screen.orientation && screen.orientation.angle) || window.orientation || 0);
          accuracy = event.webkitCompassAccuracy;
        } else if (typeof event.alpha === 'number' && event.absolute === true) {
          // Použij pouze absolutní orientaci; relativní alpha není kompasový azimut.
          const screenAngle = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
          heading = 360 - event.alpha + screenAngle;
          accuracy = event.accuracy;
        }
        if (heading !== null) setReading(heading, accuracy);
      }
      function onAbsoluteOrientation(event) {
        if (typeof event.alpha === 'number' && typeof event.webkitCompassHeading !== 'number') onOrientation(event);
      }
      function onVisibility() {
        if (document.visibilityState === 'visible' && listening && Date.now() - lastEventAt > 2500) {
          statusEl.textContent = 'Čekám na data ze senzoru. Zkontroluj oprávnění a zkus telefonem pomalu opsat osmičku.';
        }
      }
      let watch;
      function stop(){
        clearInterval(watch);listening=false;hasReading=false;smoothHeading=null;
        window.removeEventListener('deviceorientationabsolute',onAbsoluteOrientation,true);
        window.removeEventListener('deviceorientation',onOrientation,true);
        document.removeEventListener('visibilitychange',onVisibility);
        headingEl.textContent=directionEl.textContent='—';needle.style.visibility='hidden';
        startButton.textContent='SPUSTIT KOMPAS';statusEl.textContent='Měření zastaveno.';
      }
      window.addEventListener('pagehide',stop);
      async function start() {
        if(listening){stop();return}
        if (!('DeviceOrientationEvent' in window)) {
          statusEl.textContent = 'Tento prohlížeč neposkytuje přístup k orientačnímu senzoru.';
          return;
        }
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          try {
            const permission = await DeviceOrientationEvent.requestPermission();
            if (permission !== 'granted') {
              statusEl.textContent = 'Přístup k senzoru nebyl povolen. Povol jej v nastavení prohlížeče.';
              return;
            }
          } catch (error) {
            statusEl.textContent = 'Nepodařilo se získat oprávnění k senzoru.';
            return;
          }
        }
        if (listening) return;
        window.addEventListener('deviceorientationabsolute', onAbsoluteOrientation, true);
        window.addEventListener('deviceorientation', onOrientation, true);
        document.addEventListener('visibilitychange', onVisibility);
        listening = true;
        startButton.textContent='ZASTAVIT KOMPAS';statusEl.textContent='Připojuji senzor…';
        lastEventAt=Date.now();
        watch=setInterval(()=>{if(Date.now()-lastEventAt>3500){
          headingEl.textContent=directionEl.textContent='—';needle.style.visibility='hidden';smoothHeading=null;hasReading=false;
          statusEl.textContent='Chybí aktuální směr. Pohni telefonem nebo restartuj měření.';
        }},500);
      }
      startButton.addEventListener('click', start);
      calibrateButton.addEventListener('click', () => {
        statusEl.textContent = 'Pomalu pohybuj telefonem ve vzduchu ve tvaru osmičky. Potom jej drž vodorovně a dál od kovových předmětů.';
      });
      if (!window.isSecureContext) {
        statusEl.textContent = 'Prohlížeč vyžaduje zabezpečené připojení HTTPS, aby mohl číst orientační senzory.';
      }
      })();
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline režim není dostupný',error));
}
for(const el of document.querySelectorAll('button[title],a[title]')){
  if(!el.hasAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title);
}
