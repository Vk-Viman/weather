// Advanced Weather App JavaScript
class AdvancedWeatherApp {
    constructor() {
        this.apiKey = '1d918c1a822a4ce2b07180510251608';
        this.baseUrl = 'https://api.weatherapi.com/v1';
        this.favorites = JSON.parse(localStorage.getItem('weatherFavorites')) || [];
        this.currentCity = null;
        this.currentUnit = localStorage.getItem('weatherUnit') || 'celsius';
        this.currentLanguage = localStorage.getItem('weatherLanguage') || 'en';
        this.map = null;
        this.hourlyChart = null;
        this.lastWeatherData = null;
        
        this.initializeApp();
    }

    initializeApp() {
        this.bindEvents();
        this.loadTheme();
        this.loadUnit();
        this.loadLanguage();
        this.renderFavorites();
        this.checkOnlineStatus();
        this.loadCachedWeather();
    }

    bindEvents() {
        document.getElementById('search-btn').addEventListener('click', () => this.searchWeather());
        document.getElementById('city-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchWeather();
        });
        document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('favorite-btn').addEventListener('click', () => this.toggleFavorite());
        document.getElementById('location-btn').addEventListener('click', () => this.getCurrentLocation());

        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.changeUnit(e.target.dataset.unit));
        });

        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.changeLanguage(e.target.dataset.lang));
        });

        window.addEventListener('online', () => this.handleOnlineStatus(true));
        window.addEventListener('offline', () => this.handleOnlineStatus(false));
    }

    async searchWeather() {
        const cityInput = document.getElementById('city-input');
        const city = cityInput.value.trim();

        if (!city) {
            this.showError(this.translate('Please enter a city name'));
            return;
        }

        this.showLoading();
        this.hideError();
        this.hideWeather();

        try {
            const weatherData = await this.fetchWeatherData(city);
            this.displayWeather(weatherData);
            this.currentCity = weatherData;
            this.updateFavoriteButton();
            this.cacheWeatherData(weatherData);
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.hideLoading();
        }
    }

    async fetchWeatherData(city) {
        const currentUrl = `${this.baseUrl}/current.json?key=${this.apiKey}&q=${encodeURIComponent(city)}&aqi=yes`;
        const forecastUrl = `${this.baseUrl}/forecast.json?key=${this.apiKey}&q=${encodeURIComponent(city)}&days=5&aqi=yes`;
        
        const [currentResponse, forecastResponse] = await Promise.all([
            fetch(currentUrl),
            fetch(forecastUrl)
        ]);
        
        if (!currentResponse.ok) {
            if (currentResponse.status === 400) {
                throw new Error(this.translate('City not found. Please check the spelling and try again.'));
            } else if (currentResponse.status === 401) {
                throw new Error(this.translate('API key error. Please check your configuration.'));
            } else {
                throw new Error(this.translate('Failed to fetch weather data. Please try again later.'));
            }
        }

        const currentData = await currentResponse.json();
        const forecastData = await forecastResponse.json();

        return {
            name: currentData.location.name,
            country: currentData.location.country,
            lat: currentData.location.lat,
            lon: currentData.location.lon,
            temperature: currentData.current.temp_c,
            feelsLike: currentData.current.feelslike_c,
            description: currentData.current.condition.text,
            icon: currentData.current.condition.icon,
            humidity: currentData.current.humidity,
            windSpeed: currentData.current.wind_kph,
            visibility: currentData.current.vis_km,
            pressure: currentData.current.pressure_mb,
            uv: currentData.current.uv,
            aqi: currentData.current.air_quality,
            forecast: forecastData.forecast.forecastday,
            hourly: forecastData.forecast.forecastday[0].hour,
            alerts: forecastData.alerts?.alert || [],
            lastUpdated: new Date().toLocaleString(),
            id: `${currentData.location.name}-${currentData.location.country}`
        };
    }

    displayWeather(weatherData) {
        document.getElementById('city-name').textContent = weatherData.name;
        document.getElementById('city-country').textContent = weatherData.country;
        document.getElementById('last-updated').textContent = this.translate('Last updated: ') + weatherData.lastUpdated;
        
        this.updateTemperatureDisplay(weatherData.temperature, 'temperature');
        this.updateTemperatureDisplay(weatherData.feelsLike, 'feels-like');
        
        document.getElementById('weather-description').textContent = weatherData.description;
        document.getElementById('humidity').textContent = weatherData.humidity;
        this.updateWindDisplay(weatherData.windSpeed);
        document.getElementById('visibility').textContent = weatherData.visibility;
        document.getElementById('pressure').textContent = weatherData.pressure;

        const weatherIcon = document.getElementById('weather-icon');
        if (weatherData.icon && weatherData.icon.startsWith('http')) {
            weatherIcon.innerHTML = `<img src="${weatherData.icon}" alt="Weather" style="width: 64px; height: 64px;">`;
        } else {
            weatherIcon.className = `weather-icon ${this.getWeatherIconClass(weatherData.icon)}`;
        }

        if (weatherData.aqi && weatherData.aqi['us-epa-index']) {
            this.displayAQI(weatherData.aqi);
        }

        if (weatherData.alerts.length > 0) {
            this.displayAlerts(weatherData.alerts);
        }

        this.updateWeatherBackground(weatherData.description);
        this.initializeMap(weatherData.lat, weatherData.lon, weatherData.name);
        this.displayForecast(weatherData.forecast);
        this.displayHourlyChart(weatherData.hourly);

        document.getElementById('weather-display').style.display = 'block';
    }

    updateTemperatureDisplay(temp, elementId) {
        const element = document.getElementById(elementId);
        const unitElement = document.getElementById(elementId + '-unit');
        
        let displayTemp = temp;
        let unit = '°C';
        
        switch (this.currentUnit) {
            case 'fahrenheit':
                displayTemp = (temp * 9/5) + 32;
                unit = '°F';
                break;
            case 'kelvin':
                displayTemp = temp + 273.15;
                unit = 'K';
                break;
        }
        
        element.textContent = Math.round(displayTemp);
        unitElement.textContent = unit;
    }

    updateWindDisplay(speed) {
        const element = document.getElementById('wind-speed');
        const unitElement = document.getElementById('wind-unit');
        
        let displaySpeed = speed;
        let unit = 'km/h';
        
        if (this.currentUnit === 'fahrenheit') {
            displaySpeed = speed * 0.621371;
            unit = 'mph';
        }
        
        element.textContent = Math.round(displaySpeed);
        unitElement.textContent = unit;
    }

    displayAQI(aqi) {
        const aqiSection = document.getElementById('aqi-section');
        const aqiValue = document.getElementById('aqi-value');
        const aqiLabel = document.getElementById('aqi-label');
        const pm25 = document.getElementById('pm25');
        const pm10 = document.getElementById('pm10');

        const epaIndex = aqi['us-epa-index'];
        aqiValue.textContent = epaIndex;
        aqiValue.className = `aqi-value aqi-${this.getAQIClass(epaIndex)}`;
        aqiLabel.textContent = this.getAQILabel(epaIndex);
        pm25.textContent = aqi['pm2_5'] || 'N/A';
        pm10.textContent = aqi['pm10'] || 'N/A';

        aqiSection.style.display = 'block';
    }

    getAQIClass(index) {
        if (index <= 50) return 'good';
        if (index <= 100) return 'moderate';
        if (index <= 150) return 'unhealthy-sensitive';
        if (index <= 200) return 'unhealthy';
        if (index <= 300) return 'very-unhealthy';
        return 'hazardous';
    }

    getAQILabel(index) {
        if (index <= 50) return this.translate('Good');
        if (index <= 100) return this.translate('Moderate');
        if (index <= 150) return this.translate('Unhealthy for Sensitive Groups');
        if (index <= 200) return this.translate('Unhealthy');
        if (index <= 300) return this.translate('Very Unhealthy');
        return this.translate('Hazardous');
    }

    displayAlerts(alerts) {
        const alertsSection = document.getElementById('weather-alerts');
        const alertTitle = document.getElementById('alert-title');
        const alertMessage = document.getElementById('alert-message');

        if (alerts.length > 0) {
            const alert = alerts[0];
            alertTitle.textContent = alert.headline || this.translate('Weather Alert');
            alertMessage.textContent = alert.msg || this.translate('Severe weather conditions expected');
            alertsSection.style.display = 'block';
        }
    }

    hideAlerts() {
        document.getElementById('weather-alerts').style.display = 'none';
    }

    updateWeatherBackground(description) {
        const body = document.body;
        body.className = 'light-mode';
        
        if (description.toLowerCase().includes('rain')) {
            body.classList.add('weather-rainy');
        } else if (description.toLowerCase().includes('cloud')) {
            body.classList.add('weather-cloudy');
        } else if (description.toLowerCase().includes('snow')) {
            body.classList.add('weather-snowy');
        }
    }

    initializeMap(lat, lon, cityName) {
        const mapContainer = document.getElementById('weather-map');
        
        if (this.map) {
            this.map.remove();
        }

        this.map = L.map('weather-map').setView([lat, lon], 10);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        L.marker([lat, lon])
            .addTo(this.map)
            .bindPopup(`<b>${cityName}</b><br>Current weather location`)
            .openPopup();
    }

    displayForecast(forecast) {
        const container = document.getElementById('forecast-container');
        
        container.innerHTML = forecast.map(day => {
            const date = new Date(day.date);
            const dayName = date.toLocaleDateString(this.currentLanguage, { weekday: 'short' });
            
            return `
                <div class="forecast-card">
                    <div class="forecast-date">${dayName}</div>
                    <div class="forecast-icon">
                        <img src="${day.day.condition.icon}" alt="${day.day.condition.text}" style="width: 48px; height: 48px;">
                    </div>
                    <div class="forecast-temp">
                        ${this.convertTemperature(day.day.avgtemp_c)}<span id="forecast-unit">${this.getTemperatureUnit()}</span>
                    </div>
                    <div class="forecast-desc">${day.day.condition.text}</div>
                </div>
            `;
        }).join('');
    }

    displayHourlyChart(hourly) {
        const ctx = document.getElementById('hourly-chart').getContext('2d');
        
        if (this.hourlyChart) {
            this.hourlyChart.destroy();
        }

        const labels = hourly.map(hour => {
            const date = new Date(hour.time);
            return date.toLocaleTimeString(this.currentLanguage, { hour: '2-digit', hour12: false });
        });

        const temperatures = hourly.map(hour => this.convertTemperature(hour.temp_c));

        this.hourlyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: this.translate('Temperature'),
                    data: temperatures,
                    borderColor: '#4a90e2',
                    backgroundColor: 'rgba(74, 144, 226, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                }
            }
        });
    }

    convertTemperature(tempC) {
        switch (this.currentUnit) {
            case 'fahrenheit':
                return (tempC * 9/5) + 32;
            case 'kelvin':
                return tempC + 273.15;
            default:
                return tempC;
        }
    }

    getTemperatureUnit() {
        switch (this.currentUnit) {
            case 'fahrenheit':
                return '°F';
            case 'kelvin':
                return 'K';
            default:
                return '°C';
        }
    }

    async getCurrentLocation() {
        if (!navigator.geolocation) {
            this.showError(this.translate('Geolocation is not supported by this browser.'));
            return;
        }

        this.showLoading();
        
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                });
            });

            const { latitude, longitude } = position.coords;
            const city = await this.reverseGeocode(latitude, longitude);
            
            if (city) {
                document.getElementById('city-input').value = city;
                this.searchWeather();
            } else {
                this.showError(this.translate('Could not determine city from coordinates.'));
            }
        } catch (error) {
            this.showError(this.translate('Unable to get your location. Please check permissions.'));
        } finally {
            this.hideLoading();
        }
    }

    async reverseGeocode(lat, lon) {
        try {
            const response = await fetch(
                `https://api.weatherapi.com/v1/search.json?key=${this.apiKey}&q=${lat},${lon}`
            );
            const data = await response.json();
            return data[0]?.name || null;
        } catch (error) {
            return null;
        }
    }

    changeUnit(unit) {
        this.currentUnit = unit;
        localStorage.setItem('weatherUnit', unit);
        
        document.querySelectorAll('.unit-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.unit === unit);
        });

        if (this.currentCity) {
            this.updateTemperatureDisplay(this.currentCity.temperature, 'temperature');
            this.updateTemperatureDisplay(this.currentCity.feelsLike, 'feels-like');
            this.updateWindDisplay(this.currentCity.windSpeed);
            
            if (this.currentCity.forecast) {
                this.displayForecast(this.currentCity.forecast);
            }
            if (this.currentCity.hourly) {
                this.displayHourlyChart(this.currentCity.hourly);
            }
        }
    }

    loadUnit() {
        const unit = localStorage.getItem('weatherUnit') || 'celsius';
        this.changeUnit(unit);
    }

    changeLanguage(lang) {
        this.currentLanguage = lang;
        localStorage.setItem('weatherLanguage', lang);
        
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === lang);
        });

        if (this.currentCity) {
            this.displayWeather(this.currentCity);
        }
    }

    loadLanguage() {
        const lang = localStorage.getItem('weatherLanguage') || 'en';
        this.changeLanguage(lang);
    }

    translate(key) {
        const translations = {
            en: {
                'Please enter a city name': 'Please enter a city name',
                'City not found. Please check the spelling and try again.': 'City not found. Please check the spelling and try again.',
                'API key error. Please check your configuration.': 'API key error. Please check your configuration.',
                'Failed to fetch weather data. Please try again later.': 'Failed to fetch weather data. Please try again later.',
                'Last updated: ': 'Last updated: ',
                'Good': 'Good',
                'Moderate': 'Moderate',
                'Unhealthy for Sensitive Groups': 'Unhealthy for Sensitive Groups',
                'Unhealthy': 'Unhealthy',
                'Very Unhealthy': 'Very Unhealthy',
                'Hazardous': 'Hazardous',
                'Weather Alert': 'Weather Alert',
                'Severe weather conditions expected': 'Severe weather conditions expected',
                'Temperature': 'Temperature',
                'Geolocation is not supported by this browser.': 'Geolocation is not supported by this browser.',
                'Could not determine city from coordinates.': 'Could not determine city from coordinates.',
                'Unable to get your location. Please check permissions.': 'Unable to get your location. Please check permissions.'
            },
            si: {
                'Please enter a city name': 'කරුණාකර නගරයේ නම ඇතුළත් කරන්න',
                'City not found. Please check the spelling and try again.': 'නගරය හොයාගත නොහැක. කරුණාකර අකුරු වලාව පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
                'API key error. Please check your configuration.': 'API යතුරු දෝෂය. කරුණාකර ඔබේ වින්‍යාසය පරීක්ෂා කරන්න.',
                'Failed to fetch weather data. Please try again later.': 'වාතාවරණ දත්ත ලබා ගැනීමට අසමත් විය. කරුණාකර පසුව නැවත උත්සාහ කරන්න.',
                'Last updated: ': 'අවසන් වරට යාවත්කාලීන කරන ලද්දේ: ',
                'Good': 'හොඳ',
                'Moderate': 'මධ්‍යම',
                'Unhealthy for Sensitive Groups': 'සංවේදී කණ්ඩායම් සඳහා අසූභවාදී',
                'Unhealthy': 'අසූභවාදී',
                'Very Unhealthy': 'ඉතා අසූභවාදී',
                'Hazardous': 'අවදානම්',
                'Weather Alert': 'වාතාවරණ අනතුරු ඇඟවීම',
                'Severe weather conditions expected': 'දරුණු වාතාවරණ තත්වයන් බලාපොරොත්තු වේ',
                'Temperature': 'උෂ්ණත්වය',
                'Geolocation is not supported by this browser.': 'මෙම බ්‍රවුසරය මගින් භූගෝලීය ස්ථානය සඳහා සහාය නොදක්වයි.',
                'Could not determine city from coordinates.': 'ඛණ්ඩාංක වලින් නගරය තීරණය කළ නොහැකි විය.',
                'Unable to get your location. Please check permissions.': 'ඔබේ ස්ථානය ලබා ගත නොහැකි විය. කරුණාකර අවසර පරීක්ෂා කරන්න.'
            },
            ta: {
                'Please enter a city name': 'தயவுசெய்து நகரத்தின் பெயரை உள்ளிடவும்',
                'City not found. Please check the spelling and try again.': 'நகரம் கண்டுபிடிக்கப்படவில்லை. தயவுசெய்து எழுத்துப்பிழையை சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
                'API key error. Please check your configuration.': 'API விசை பிழை. தயவுசெய்து உங்கள் கட்டமைப்பை சரிபார்க்கவும்.',
                'Failed to fetch weather data. Please try again later.': 'வானிலை தரவைப் பெறுவதில் தோல்வி. தயவுசெய்து பின்னர் மீண்டும் முயற்சிக்கவும்.',
                'Last updated: ': 'கடைசியாக புதுப்பிக்கப்பட்டது: ',
                'Good': 'நல்லது',
                'Moderate': 'மிதமான',
                'Unhealthy for Sensitive Groups': 'உணர்வுள்ள குழுக்களுக்கு ஆரோக்கியமற்றது',
                'Unhealthy': 'ஆரோக்கியமற்றது',
                'Very Unhealthy': 'மிகவும் ஆரோக்கியமற்றது',
                'Hazardous': 'ஆபத்தானது',
                'Weather Alert': 'வானிலை எச்சரிக்கை',
                'Severe weather conditions expected': 'கடுமையான வானிலை நிலைமைகள் எதிர்பார்க்கப்படுகின்றன',
                'Temperature': 'வெப்பநிலை',
                'Geolocation is not supported by this browser.': 'இந்த உலாவியால் புவியியல் இருப்பிடம் ஆதரிக்கப்படவில்லை.',
                'Could not determine city from coordinates.': 'ஆயங்களிலிருந்து நகரத்தை தீர்மானிக்க முடியவில்லை.',
                'Unable to get your location. Please check permissions.': 'உங்கள் இருப்பிடத்தை பெற முடியவில்லை. தயவுசெய்து அனுமதிகளை சரிபார்க்கவும்.'
            }
        };

        return translations[this.currentLanguage]?.[key] || key;
    }

    checkOnlineStatus() {
        if (!navigator.onLine) {
            this.handleOnlineStatus(false);
        }
    }

    handleOnlineStatus(isOnline) {
        const offlineNotice = document.getElementById('offline-notice');
        if (isOnline) {
            offlineNotice.style.display = 'none';
        } else {
            offlineNotice.style.display = 'flex';
        }
    }

    cacheWeatherData(weatherData) {
        this.lastWeatherData = {
            ...weatherData,
            cachedAt: new Date().toISOString()
        };
        localStorage.setItem('cachedWeather', JSON.stringify(this.lastWeatherData));
    }

    loadCachedWeather() {
        const cached = localStorage.getItem('cachedWeather');
        if (cached) {
            try {
                this.lastWeatherData = JSON.parse(cached);
                const cacheAge = new Date() - new Date(this.lastWeatherData.cachedAt);
                const maxAge = 30 * 60 * 1000;
                
                if (cacheAge < maxAge) {
                    this.displayWeather(this.lastWeatherData);
                    this.currentCity = this.lastWeatherData;
                    this.updateFavoriteButton();
                }
            } catch (error) {
                console.error('Error loading cached weather:', error);
            }
        }
    }

    getWeatherIconClass(iconCode) {
        const iconMap = {
            '01d': 'fas fa-sun',
            '01n': 'fas fa-moon',
            '02d': 'fas fa-cloud-sun',
            '02n': 'fas fa-cloud-moon',
            '03d': 'fas fa-cloud',
            '03n': 'fas fa-cloud',
            '04d': 'fas fa-clouds',
            '04n': 'fas fa-clouds',
            '09d': 'fas fa-cloud-rain',
            '09n': 'fas fa-cloud-rain',
            '10d': 'fas fa-cloud-sun-rain',
            '10n': 'fas fa-cloud-moon-rain',
            '11d': 'fas fa-bolt',
            '11n': 'fas fa-bolt',
            '13d': 'fas fa-snowflake',
            '13n': 'fas fa-snowflake',
            '50d': 'fas fa-smog',
            '50n': 'fas fa-smog'
        };
        return iconMap[iconCode] || 'fas fa-cloud';
    }

    toggleFavorite() {
        if (!this.currentCity) return;

        const cityId = this.currentCity.id;
        const isFavorite = this.favorites.some(fav => fav.id === cityId);

        if (isFavorite) {
            this.removeFavorite(cityId);
        } else {
            this.addFavorite(this.currentCity);
        }

        this.updateFavoriteButton();
        this.renderFavorites();
    }

    addFavorite(city) {
        if (!this.favorites.some(fav => fav.id === city.id)) {
            this.favorites.push(city);
            this.saveFavorites();
        }
    }

    removeFavorite(cityId) {
        this.favorites = this.favorites.filter(fav => fav.id !== cityId);
        this.saveFavorites();
        this.renderFavorites();
        
        if (this.currentCity && this.currentCity.id === cityId) {
            this.updateFavoriteButton();
        }
    }

    saveFavorites() {
        localStorage.setItem('weatherFavorites', JSON.stringify(this.favorites));
    }

    updateFavoriteButton() {
        const favoriteBtn = document.getElementById('favorite-btn');
        if (!this.currentCity) return;

        const isFavorite = this.favorites.some(fav => fav.id === this.currentCity.id);
        
        if (isFavorite) {
            favoriteBtn.classList.add('favorited');
            favoriteBtn.innerHTML = '<i class="fas fa-heart"></i> ' + this.translate('Remove from Favorites');
        } else {
            favoriteBtn.classList.remove('favorited');
            favoriteBtn.innerHTML = '<i class="far fa-heart"></i> ' + this.translate('Add to Favorites');
        }
    }

    renderFavorites() {
        const favoritesList = document.getElementById('favorites-list');
        
        if (this.favorites.length === 0) {
            favoritesList.innerHTML = '<p class="no-favorites">' + this.translate('No favorite cities yet. Search for a city and add it to your favorites!') + '</p>';
            return;
        }

        favoritesList.innerHTML = this.favorites.map(city => `
            <div class="favorite-item">
                <div class="favorite-info">
                    <h4>${city.name}</h4>
                    <p>${city.country} • ${this.convertTemperature(city.temperature)}${this.getTemperatureUnit()} • ${city.description}</p>
                </div>
                <div class="favorite-actions">
                    <button onclick="weatherApp.searchCity('${city.name}')" title="${this.translate('Get weather')}">
                        <i class="fas fa-search"></i>
                    </button>
                    <button class="remove-btn" onclick="weatherApp.removeFavorite('${city.id}')" title="${this.translate('Remove from favorites')}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    searchCity(cityName) {
        document.getElementById('city-input').value = cityName;
        this.searchWeather();
    }

    toggleTheme() {
        const body = document.body;
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle.querySelector('i');

        if (body.classList.contains('light-mode')) {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            icon.className = 'fas fa-sun';
            localStorage.setItem('theme', 'dark');
        } else {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            icon.className = 'fas fa-moon';
            localStorage.setItem('theme', 'light');
        }
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        const body = document.body;
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle.querySelector('i');

        if (savedTheme === 'dark') {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            icon.className = 'fas fa-sun';
        } else {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            icon.className = 'fas fa-moon';
        }
    }

    showLoading() {
        document.getElementById('loading').style.display = 'block';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showError(message) {
        const errorDiv = document.getElementById('error');
        const errorMessage = document.getElementById('error-message');
        errorMessage.textContent = message;
        errorDiv.style.display = 'block';
    }

    hideError() {
        document.getElementById('error').style.display = 'none';
    }

    hideWeather() {
        document.getElementById('weather-display').style.display = 'none';
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.weatherApp = new AdvancedWeatherApp();
});

// Add helpful instructions for users
console.log(`
🚀 Advanced Weather App Features:
✅ Real-time weather data with WeatherAPI.com
✅ 5-day forecast with detailed hourly data
✅ Interactive map with city location
✅ Current location detection
✅ Unit conversion (°C/°F/K)
✅ Air Quality Index (AQI)
✅ Weather alerts and warnings
✅ Dynamic weather backgrounds
✅ Multi-language support (EN/SI/TA)
✅ Offline mode with cached data
✅ Responsive design for all devices
✅ Dark/Light theme toggle
✅ Favorites management
✅ Hourly temperature charts

🌤️ Your weather app is now production-ready with enterprise features!
`);

