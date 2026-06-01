let cinemaActiveIntervals = [];
    let cinemaComputedStore = [];
    let cinemaCurrentLangIdx = 0;

    function cinemaJumpToLang(idx) {
        const strings = document.querySelectorAll('.cinema-subtext');
        const indicators = document.querySelectorAll('.cinema-dot');
        
        strings[cinemaCurrentLangIdx].classList.remove('cinema-active-lang');
        indicators[cinemaCurrentLangIdx].classList.remove('cinema-active-dot');
        
        cinemaCurrentLangIdx = idx;
        
        strings[cinemaCurrentLangIdx].classList.add('cinema-active-lang');
        indicators[cinemaCurrentLangIdx].classList.add('cinema-active-dot');
    }

    setInterval(() => {
        const strings = document.querySelectorAll('.cinema-subtext');
        if(strings.length > 0) {
            let nextIdx = (cinemaCurrentLangIdx + 1) % strings.length;
            cinemaJumpToLang(nextIdx);
        }
    }, 5000);

    function calculateHaversineKM(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
        return (R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)))).toFixed(1);
    }

    function cinemaStartGeolocate() {
        const btn = document.getElementById('cinemaLocBtn');
        const loader = document.getElementById('cinemaBtnLoader');
        const txt = document.getElementById('cinemaBtnTxt');

        btn.disabled = true;
        loader.style.display = 'inline-block';
        txt.innerText = 'GPS Analiz Qilinmoqda...';

        if (!navigator.geolocation) {
            alert("Sizning brauzeringiz xavfsiz GPS koordinatalarini olishni qo'llamaydi.");
            cinemaResetBtn();
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                cinemaProcessSorting(pos.coords.latitude, pos.coords.longitude);
            },
            () => {
                alert("GPS ruxsati rad etildi. Standart (Jizzax) markazi bo'yicha masofalar hisoblanadi.");
                cinemaProcessSorting(40.1158, 67.8422);
            }, 
            { enableHighAccuracy: true }
        );
    }

    function cinemaResetBtn() {
        document.getElementById('cinemaLocBtn').disabled = false;
        document.getElementById('cinemaBtnLoader').style.display = 'none';
        document.getElementById('cinemaBtnTxt').innerText = 'Joylashuvni Qayta Aniqlash';
    }

    function cinemaProcessSorting(userLat, userLng) {
        cinemaComputedStore = cinemaDatabase.map(item => {
            const distance = calculateHaversineKM(userLat, userLng, item.lat, item.lng);
            return { ...item, distance: parseFloat(distance) };
        }).sort((a, b) => a.distance - b.distance);

        const grid = document.getElementById('cinemaGridUI');
        grid.style.display = 'grid';
        
        cinemaRenderList();
        grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
        cinemaResetBtn();
    }

    function cinemaRenderList() {
        const container = document.getElementById('cinemaListFeed');
        container.innerHTML = '';

        cinemaComputedStore.forEach((cinema, idx) => {
            container.innerHTML += `
                <div class="cinema-item-card" id="cinema-node-${idx}" onclick="cinemaSelectNode(${idx})">
                    <div class="cinema-item-header">
                        <span class="cinema-item-title">${cinema.name}</span>
                        <span class="cinema-distance-badge">📍 ${cinema.distance} km</span>
                    </div>
                    <p style="font-size:0.9rem; color:var(--text-muted); text-align:left;">Mavjud faol seanslar: ${cinema.movies.length} ta premyera</p>
                </div>
            `;
        });
    }

    function cinemaSelectNode(idx) {
        document.querySelectorAll('.cinema-item-card').forEach(card => card.classList.remove('cinema-active-item'));
        document.getElementById(`cinema-node-${idx}`).classList.add('cinema-active-item');

        cinemaActiveIntervals.forEach(clearInterval);
        cinemaActiveIntervals = [];

        const cinema = cinemaComputedStore[idx];
        const showcase = document.getElementById('cinemaShowcaseDeck');

        let moviesFeedHTML = '';
        cinema.movies.forEach((movie, mIdx) => {
            const componentTimerId = `dashboard-clock-${mIdx}`;
            moviesFeedHTML += `
                <div class="cinema-show-row">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:10px;">
                        <h4 style="font-size:1.15rem; color:#fff; font-weight:600; text-align:left;">${movie.title}</h4>
                        <span style="color:#ffbe21; font-weight:700; white-space:nowrap;">${movie.rating}</span>
                    </div>
                    <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:12px; text-align:left;">📅 Kunlar: ${movie.days} | ⏰ Vaqti: ${movie.targetTime.substring(0,5)}</p>
                    
                    <div class="cinema-timer-flex">
                        <div class="cinema-timer-unit"><div class="cinema-timer-val" id="${componentTimerId}-hr">00</div><div class="cinema-timer-lbl">Soat</div></div>
                        <div class="cinema-timer-unit"><div class="cinema-timer-val" id="${componentTimerId}-min">00</div><div class="cinema-timer-lbl">Min</div></div>
                        <div class="cinema-timer-unit"><div class="cinema-timer-val" id="${componentTimerId}-sec">00</div><div class="cinema-timer-lbl">Sek</div></div>
                    </div>
                </div>
            `;
            cinemaSetupClock(movie.targetTime, componentTimerId);
        });

        showcase.innerHTML = `
            <img src="${cinema.img}" class="cinema-media-banner" alt="Cinema Dynamic Cover">
            <h2 style="font-size:1.4rem; color:#fff; font-weight:700; margin-bottom:6px; text-align:left;">${cinema.name}</h2>
            <p style="color:var(--primary-glow); font-size:0.88rem; margin-bottom:20px; font-family:monospace; text-align:left;">GEO: ${cinema.lat}, ${cinema.lng}</p>
            <h3 style="font-size:1rem; color:#fff; font-weight:600; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:15px; padding-bottom:6px; border-bottom:1px solid rgba(255,255,255,0.08); text-align:left;">Seanslar Jadvali</h3>
            ${moviesFeedHTML}
        `;

        if (window.innerWidth <= 992) {
            showcase.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function cinemaSetupClock(timeString, clockElementId) {
        function updateClock() {
            const currentInstant = new Date();
            const executionTarget = new Date();
            const splitSegments = timeString.split(':');
            
            executionTarget.setHours(parseInt(splitSegments[0]), parseInt(splitSegments[1]), parseInt(splitSegments[2]), 0);

            if (executionTarget < currentInstant) {
                executionTarget.setDate(executionTarget.getDate() + 1);
            }

            const deltaDistance = executionTarget - currentInstant;

            const computedHours = Math.floor(deltaDistance / (1000 * 60 * 60));
            const computedMinutes = Math.floor((deltaDistance % (1000 * 60 * 60)) / (1000 * 60));
            const computedSeconds = Math.floor((deltaDistance % (1000 * 60)) / 1000);

            const domHr = document.getElementById(`${clockElementId}-hr`);
            const domMin = document.getElementById(`${clockElementId}-min`);
            const domSec = document.getElementById(`${clockElementId}-sec`);

            if (domHr && domMin && domSec) {
                domHr.innerText = computedHours < 10 ? '0' + computedHours : computedHours;
                domMin.innerText = computedMinutes < 10 ? '0' + computedMinutes : computedMinutes;
                domSec.innerText = computedSeconds < 10 ? '0' + computedSeconds : computedSeconds;
            }
        }

        updateClock();
        const persistentThread = setInterval(updateClock, 1000);
        cinemaActiveIntervals.push(persistentThread);
    }